import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ListQueryDto } from '../../common/dto/list-query.dto.js';
import type { Paginated } from '../../common/dto/paginated-response.dto.js';
import {
  buildExportArgs,
  containsInsensitive,
  type ListSpec,
  paginate,
} from '../../common/pagination/list.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PaymentStatus, ProductStatus, SaleStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  CreateSaleDto,
  SaleDetailDto,
  SaleDto,
  SaleItemInputDto,
  UpdateSaleStatusDto,
} from './dto/sale.dto.js';
import { canTransition, SALE_STATUS_LABEL, SALE_TRANSITIONS } from './sale-status.js';

const listInclude = {
  customer: { select: { id: true, name: true, email: true } },
  items: { select: { quantity: true } },
} satisfies Prisma.SaleInclude;

const detailInclude = {
  customer: { select: { id: true, name: true, email: true } },
  items: {
    select: {
      id: true,
      productId: true,
      quantity: true,
      unitPrice: true,
      product: { select: { name: true } },
    },
  },
  statusChanges: {
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      note: true,
      createdAt: true,
      user: { select: { id: true, name: true } },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.SaleInclude;

type SaleListRow = Prisma.SaleGetPayload<{ include: typeof listInclude }>;
type SaleDetailRow = Prisma.SaleGetPayload<{ include: typeof detailInclude }>;

const LIST_SPEC: ListSpec<Prisma.SaleOrderByWithRelationInput> = {
  sort: {
    createdAt: (order) => ({ createdAt: order }),
    customer: (order) => ({ customer: { name: order } }),
    orderNumber: (order) => ({ id: order }),
    status: (order) => ({ status: order }),
    total: (order) => ({ total: order }),
    paymentStatus: (order) => ({ paymentStatus: order }),
  },
  defaultSortBy: 'createdAt',
  defaultSortOrder: 'desc',
  tieBreaker: { id: 'asc' },
};

/** N.º de orden visible: los primeros 8 hex del UUID en mayúsculas. */
export const orderNumber = (id: string) => id.replace(/-/g, '').slice(0, 8).toUpperCase();

function toBaseDto(sale: SaleListRow | SaleDetailRow): SaleDto {
  return {
    id: sale.id,
    orderNumber: orderNumber(sale.id),
    customer: sale.customer,
    status: sale.status,
    paymentMethod: sale.paymentMethod,
    paymentStatus: sale.paymentStatus,
    total: sale.total.toNumber(),
    itemsCount: sale.items.reduce((sum, item) => sum + item.quantity, 0),
    createdAt: sale.createdAt,
  };
}

function toDetailDto(sale: SaleDetailRow): SaleDetailDto {
  return {
    ...toBaseDto(sale),
    items: sale.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.product.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice.toNumber(),
      subtotal: item.unitPrice.mul(item.quantity).toNumber(),
    })),
    history: sale.statusChanges,
    allowedTransitions: [...SALE_TRANSITIONS[sale.status]],
  };
}

/** Une ítems repetidos del mismo producto sumando sus cantidades. */
function mergeItems(items: SaleItemInputDto[]): Map<string, number> {
  const merged = new Map<string, number>();
  for (const { productId, quantity } of items) {
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }
  return merged;
}

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Búsqueda por nombre o email del cliente (común al listado y a la exportación). */
  private where(query: ListQueryDto): Prisma.SaleWhereInput {
    const search = containsInsensitive(query.search);
    return search ? { customer: { OR: [{ name: search }, { email: search }] } } : {};
  }

  findAll(query: ListQueryDto): Promise<Paginated<SaleDto>> {
    const where = this.where(query);
    return paginate(
      query,
      LIST_SPEC,
      (args) =>
        this.prisma.$transaction([
          this.prisma.sale.findMany({ where, include: listInclude, ...args }),
          this.prisma.sale.count({ where }),
        ]),
      toBaseDto,
    );
  }

  /**
   * "Gestionar Orden": cambia el estado si la transición es válida y registra el cambio
   * (estado anterior y nuevo, nota, usuario y fecha) en la misma transacción. El update
   * es condicional al estado leído: si otro usuario lo cambió entre medio, responde 409
   * en lugar de pisar su cambio.
   */
  async updateStatus(id: string, dto: UpdateSaleStatusDto, userId: string): Promise<SaleDetailDto> {
    await this.prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({ where: { id }, select: { status: true } });
      if (!sale) throw new NotFoundException('Venta no encontrada');
      if (!canTransition(sale.status, dto.status)) {
        throw new ConflictException(
          sale.status === dto.status
            ? `La venta ya está en "${SALE_STATUS_LABEL[dto.status]}"`
            : `No se puede pasar una venta de "${SALE_STATUS_LABEL[sale.status]}" a "${SALE_STATUS_LABEL[dto.status]}"`,
        );
      }
      const { count } = await tx.sale.updateMany({
        where: { id, status: sale.status },
        data: { status: dto.status },
      });
      if (count === 0) {
        throw new ConflictException(
          'La venta cambió mientras la editabas. Recarga e intenta de nuevo.',
        );
      }
      await tx.saleStatusChange.create({
        data: {
          saleId: id,
          fromStatus: sale.status,
          toStatus: dto.status,
          note: dto.note ?? null,
          userId,
        },
      });
    });
    return this.findOne(id);
  }

  /** Todas las ventas que coinciden con la búsqueda, en el orden del listado (para CSV). */
  async findForExport(query: ListQueryDto): Promise<SaleDto[]> {
    const sales = await this.prisma.sale.findMany({
      where: this.where(query),
      include: listInclude,
      ...buildExportArgs(query, LIST_SPEC),
    });
    return sales.map(toBaseDto);
  }

  /** Las últimas ventas (más recientes primero), para el dashboard. */
  async findRecent(limit: number): Promise<SaleDto[]> {
    const sales = await this.prisma.sale.findMany({
      include: listInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: limit,
    });
    return sales.map(toBaseDto);
  }

  async findOne(id: string): Promise<SaleDetailDto> {
    const sale = await this.prisma.sale.findUnique({ where: { id }, include: detailInclude });
    if (!sale) throw new NotFoundException('Venta no encontrada');
    return toDetailDto(sale);
  }

  /**
   * "Generar Venta": en una sola transacción valida los productos, calcula el total
   * con el precio actual (que queda congelado en cada ítem), hace upsert del cliente
   * por email y crea la venta con sus ítems.
   */
  async create(dto: CreateSaleDto): Promise<SaleDetailDto> {
    const quantities = mergeItems(dto.items);
    const productIds = [...quantities.keys()];

    const sale = await this.prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true, price: true, status: true },
      });

      const missing = productIds.filter((id) => !products.some((p) => p.id === id));
      if (missing.length > 0) {
        throw new BadRequestException(`Productos no encontrados: ${missing.join(', ')}`);
      }
      const inactive = products.filter((p) => p.status !== ProductStatus.ACTIVE);
      if (inactive.length > 0) {
        throw new BadRequestException(
          `No se pueden vender productos inactivos: ${inactive.map((p) => p.name).join(', ')}`,
        );
      }

      const items = products.map((product) => ({
        productId: product.id,
        quantity: quantities.get(product.id)!,
        unitPrice: product.price,
      }));
      const total = items.reduce(
        (sum, item) => sum.add(item.unitPrice.mul(item.quantity)),
        new Prisma.Decimal(0),
      );

      const customer = await tx.customer.upsert({
        where: { email: dto.customer.email },
        update: { name: dto.customer.name },
        create: { name: dto.customer.name, email: dto.customer.email },
        select: { id: true },
      });

      return tx.sale.create({
        data: {
          customerId: customer.id,
          paymentMethod: dto.paymentMethod,
          status: SaleStatus.PREPARING,
          paymentStatus: PaymentStatus.PAID,
          total,
          items: { create: items },
        },
        include: detailInclude,
      });
    });

    return toDetailDto(sale);
  }
}
