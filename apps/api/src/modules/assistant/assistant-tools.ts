import { Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { type FieldError, flattenValidationErrors } from '../../common/validation.js';
import { Prisma, ProductStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { BrandsService } from '../brands/brands.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import { type DateRange, DashboardService } from '../dashboard/dashboard.service.js';
import { CreateProductDto } from '../products/dto/product.dto.js';
import { ProductsService } from '../products/products.service.js';
import { CreateSaleDto } from '../sales/dto/sale.dto.js';
import type { AssistantProposal } from './dto/assistant.dto.js';
import type { JsonSchema, ToolDefinition } from './llm/llm-provider.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RANGE_DAYS = 3 * 366;
const DEFAULT_DAYS = 30;

/** Error que se devuelve al modelo (no a la UI) para que corrija los argumentos. */
class ToolInputError extends Error {}

type Args = Record<string, unknown>;

interface Period extends Required<DateRange> {
  /** Fechas inclusivas (UTC) tal como se citan en la respuesta. */
  desde: string;
  hasta: string;
}

/** Contexto de una conversación: las herramientas de acción dejan aquí sus propuestas. */
export interface ToolRunContext {
  proposals: AssistantProposal[];
}

interface AssistantTool {
  definition: ToolDefinition;
  execute: (args: Args, ctx: ToolRunContext) => Promise<unknown>;
}

// --- Esquemas JSON (modo estricto: todo requerido; lo opcional admite null) ---------------

const nullable = (type: string, description: string) => ({ type: [type, 'null'], description });
const object = (properties: Record<string, unknown>): JsonSchema => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const periodProps = {
  desde: nullable('string', 'Fecha inicial inclusiva YYYY-MM-DD (UTC). null = hace 30 días.'),
  hasta: nullable('string', 'Fecha final inclusiva YYYY-MM-DD (UTC). null = hoy.'),
};
const limitProp = nullable('integer', 'Cantidad máxima de resultados (1 a 20). null = 5.');

// --- Lectura segura de argumentos ---------------------------------------------------------

const optionalString = (args: Args, key: string): string | undefined => {
  const value = args[key];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
};

const limit = (args: Args, fallback = 5): number => {
  const value = args.limite;
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new ToolInputError('limite debe ser un entero');
  }
  return Math.min(Math.max(value, 1), 20);
};

const parseDate = (value: string, key: string): Date => {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!DATE_PATTERN.test(value) || Number.isNaN(date.getTime())) {
    throw new ToolInputError(`${key} debe tener el formato YYYY-MM-DD`);
  }
  return date;
};

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** [desde, hasta] inclusivos en UTC → rango [from, to) para las consultas. */
export function parsePeriod(desdeRaw: unknown, hastaRaw: unknown, now = new Date()): Period {
  const today = parseDate(isoDay(now), 'hoy');
  const hasta = typeof hastaRaw === 'string' ? parseDate(hastaRaw, 'hasta') : today;
  const desde =
    typeof desdeRaw === 'string'
      ? parseDate(desdeRaw, 'desde')
      : new Date(hasta.getTime() - (DEFAULT_DAYS - 1) * DAY_MS);
  if (desde > hasta) throw new ToolInputError('desde no puede ser posterior a hasta');
  if ((hasta.getTime() - desde.getTime()) / DAY_MS > MAX_RANGE_DAYS) {
    throw new ToolInputError('El período no puede superar 3 años');
  }
  return {
    from: desde,
    to: new Date(hasta.getTime() + DAY_MS),
    desde: isoDay(desde),
    hasta: isoDay(hasta),
  };
}

const percentChange = (current: number, previous: number): number | null =>
  previous === 0 ? null : Math.round(((current - previous) / previous) * 1000) / 10;

/** Valida un payload con el mismo DTO que usa el endpoint de creación. */
async function validateDto<T extends object>(
  cls: new () => T,
  payload: object,
): Promise<{ value: T; errors: FieldError[] }> {
  const value = plainToInstance(cls, payload);
  const errors = await validate(value, { whitelist: true, forbidNonWhitelisted: true });
  return { value, errors: flattenValidationErrors(errors) };
}

/**
 * Herramientas que el modelo puede llamar. Las de lectura reutilizan los servicios del API
 * (los números salen de la base de datos, no del modelo). Las de acción solo validan y
 * devuelven una propuesta: la creación real la confirma el usuario en el panel.
 */
@Injectable()
export class AssistantToolsService {
  private readonly tools: Record<string, AssistantTool>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly dashboard: DashboardService,
    private readonly products: ProductsService,
    private readonly brands: BrandsService,
    private readonly categories: CategoriesService,
  ) {
    this.tools = Object.fromEntries(this.build().map((tool) => [tool.definition.name, tool]));
  }

  get definitions(): ToolDefinition[] {
    return Object.values(this.tools).map((tool) => tool.definition);
  }

  /** Ejecuta una herramienta. Nunca lanza: los errores vuelven al modelo como texto. */
  async execute(name: string, rawArgs: string, ctx: ToolRunContext): Promise<string> {
    const tool = this.tools[name];
    if (!tool) return JSON.stringify({ error: `Herramienta desconocida: ${name}` });
    try {
      const args = JSON.parse(rawArgs || '{}') as unknown;
      if (typeof args !== 'object' || args === null)
        throw new ToolInputError('Argumentos inválidos');
      return JSON.stringify(await tool.execute(args as Args, ctx));
    } catch (error) {
      if (error instanceof ToolInputError || error instanceof SyntaxError) {
        return JSON.stringify({ error: error.message });
      }
      throw error;
    }
  }

  private build(): AssistantTool[] {
    return [
      {
        definition: {
          name: 'resumen_ventas',
          description:
            'Ventas (no canceladas), ingresos (solo ventas pagadas) y ticket promedio de un período, más el detalle por método de pago.',
          parameters: object(periodProps),
        },
        execute: (args) => this.salesSummary(parsePeriod(args.desde, args.hasta)),
      },
      {
        definition: {
          name: 'productos_mas_vendidos',
          description: 'Productos con más unidades vendidas en un período (ventas no canceladas).',
          parameters: object({ ...periodProps, limite: limitProp }),
        },
        execute: async (args) => {
          const period = parsePeriod(args.desde, args.hasta);
          const rows = await this.dashboard.topProducts({ ...period, limit: limit(args) });
          return {
            periodo: { desde: period.desde, hasta: period.hasta },
            productos: rows.map((row) => ({
              id: row.productId,
              nombre: row.name,
              unidades: row.unitsSold,
              ingresos: row.revenue,
            })),
          };
        },
      },
      {
        definition: {
          name: 'productos_con_pocas_ventas',
          description:
            'Productos ACTIVOS con menos unidades vendidas en un período (incluye los que no vendieron nada). Útil para recomendar promociones.',
          parameters: object({ ...periodProps, limite: limitProp }),
        },
        execute: (args) => this.slowMovers(parsePeriod(args.desde, args.hasta), limit(args)),
      },
      {
        definition: {
          name: 'comparar_periodos',
          description:
            'Compara ventas, ingresos y ticket promedio de dos períodos (a = actual, b = anterior) con la variación porcentual.',
          parameters: object({
            a_desde: { type: 'string', description: 'Inicio del período A, YYYY-MM-DD' },
            a_hasta: { type: 'string', description: 'Fin del período A, YYYY-MM-DD' },
            b_desde: { type: 'string', description: 'Inicio del período B, YYYY-MM-DD' },
            b_hasta: { type: 'string', description: 'Fin del período B, YYYY-MM-DD' },
          }),
        },
        execute: async (args) => {
          const a = parsePeriod(args.a_desde, args.a_hasta);
          const b = parsePeriod(args.b_desde, args.b_hasta);
          const [ma, mb] = await Promise.all([
            this.dashboard.metrics(a),
            this.dashboard.metrics(b),
          ]);
          return {
            a: { desde: a.desde, hasta: a.hasta, ...ma },
            b: { desde: b.desde, hasta: b.hasta, ...mb },
            variacionPorcentual: {
              ventas: percentChange(ma.salesCount, mb.salesCount),
              ingresos: percentChange(ma.revenue, mb.revenue),
              ticketPromedio: percentChange(ma.averageTicket, mb.averageTicket),
            },
          };
        },
      },
      {
        definition: {
          name: 'mejores_clientes',
          description:
            'Clientes que más gastaron en un período (solo ventas pagadas y no canceladas), con su número de compras.',
          parameters: object({ ...periodProps, limite: limitProp }),
        },
        execute: (args) => this.topCustomers(parsePeriod(args.desde, args.hasta), limit(args)),
      },
      {
        definition: {
          name: 'buscar_productos',
          description:
            'Busca productos por nombre (máximo 10). Devuelve id, precio, estado, marca y categoría.',
          parameters: object({ texto: { type: 'string', description: 'Texto a buscar' } }),
        },
        execute: async (args) => {
          const result = await this.products.findAll({
            page: 1,
            pageSize: 10,
            search: optionalString(args, 'texto'),
            sortOrder: 'asc',
          });
          return {
            total: result.meta.total,
            productos: result.data.map((p) => ({
              id: p.id,
              nombre: p.name,
              precio: p.price,
              estado: p.status,
              genero: p.gender,
              marca: p.brand.name,
              categoria: p.category?.name ?? null,
            })),
          };
        },
      },
      {
        definition: {
          name: 'listar_marcas_y_categorias',
          description:
            'Marcas y categorías con sus ids. Úsala antes de proponer un producto para usar ids válidos.',
          parameters: object({}),
        },
        execute: async () => {
          const query = { page: 1, pageSize: 100, sortOrder: 'asc' as const };
          const [brands, categories] = await Promise.all([
            this.brands.findAll(query),
            this.categories.findAll(query),
          ]);
          return {
            marcas: brands.data.map((b) => ({ id: b.id, nombre: b.name })),
            categorias: categories.data.map((c) => ({
              id: c.id,
              nombre: c.name,
              padre: c.parent?.name ?? null,
            })),
          };
        },
      },
      {
        definition: {
          name: 'proponer_producto',
          description:
            'Prepara una PROPUESTA de producto nuevo para que el usuario la revise y confirme en el panel. No crea nada.',
          parameters: object({
            nombre: { type: 'string', description: 'Nombre del producto' },
            descripcion: nullable('string', 'Descripción corta'),
            genero: { type: 'string', enum: ['MEN', 'WOMEN', 'KIDS', 'UNISEX'] },
            precio: { type: 'number', description: 'Precio, máximo 2 decimales' },
            marca_id: { type: 'string', description: 'id de una marca existente' },
            categoria_id: nullable('string', 'id de una categoría existente'),
            estado: { type: ['string', 'null'], enum: ['ACTIVE', 'INACTIVE', null] },
          }),
        },
        execute: (args, ctx) => this.proposeProduct(args, ctx),
      },
      {
        definition: {
          name: 'proponer_venta',
          description:
            'Prepara una PROPUESTA de venta para que el usuario la revise y confirme en el panel. No registra nada. El total final lo calcula el servidor al confirmar.',
          parameters: object({
            cliente_nombre: { type: 'string' },
            cliente_email: { type: 'string' },
            items: {
              type: 'array',
              items: object({
                producto_id: { type: 'string', description: 'id de un producto activo' },
                cantidad: { type: 'integer' },
              }),
            },
            metodo_pago: { type: 'string', enum: ['CARD', 'CASH', 'TRANSFER'] },
          }),
        },
        execute: (args, ctx) => this.proposeSale(args, ctx),
      },
    ];
  }

  private async salesSummary(period: Period) {
    const where: Prisma.SaleWhereInput = {
      createdAt: { gte: period.from, lt: period.to },
      status: { not: 'CANCELLED' },
    };
    const [metrics, cancelled, byMethod, pendingPayment] = await Promise.all([
      this.dashboard.metrics(period),
      this.prisma.sale.count({
        where: { createdAt: { gte: period.from, lt: period.to }, status: 'CANCELLED' },
      }),
      this.prisma.sale.groupBy({
        by: ['paymentMethod'],
        where: { ...where, paymentStatus: 'PAID' },
        _count: true,
        _sum: { total: true },
      }),
      this.prisma.sale.count({ where: { ...where, paymentStatus: { not: 'PAID' } } }),
    ]);
    return {
      periodo: { desde: period.desde, hasta: period.hasta },
      ventas: metrics.salesCount,
      ingresos: metrics.revenue,
      ticketPromedio: metrics.averageTicket,
      ventasCanceladas: cancelled,
      ventasSinPagar: pendingPayment,
      ingresosPorMetodoDePago: byMethod.map((row) => ({
        metodo: row.paymentMethod,
        ventas: row._count,
        ingresos: row._sum.total?.toNumber() ?? 0,
      })),
    };
  }

  private async slowMovers(period: Period, take: number) {
    const rows = await this.prisma.$queryRaw<
      { id: string; name: string; price: Prisma.Decimal; unitsSold: number }[]
    >(Prisma.sql`
      SELECT p.id, p.name, p.price, COALESCE(SUM(si.quantity), 0)::int AS "unitsSold"
      FROM products p
      LEFT JOIN sale_items si ON si.product_id = p.id
        AND EXISTS (
          SELECT 1 FROM sales s
          WHERE s.id = si.sale_id AND s.status <> 'CANCELLED'
            AND s.created_at >= ${period.from} AND s.created_at < ${period.to}
        )
      WHERE p.status = ${ProductStatus.ACTIVE}::"ProductStatus"
      GROUP BY p.id
      ORDER BY "unitsSold" ASC, p.name
      LIMIT ${take}
    `);
    return {
      periodo: { desde: period.desde, hasta: period.hasta },
      productos: rows.map((row) => ({
        id: row.id,
        nombre: row.name,
        precio: Number(row.price),
        unidades: row.unitsSold,
      })),
    };
  }

  private async topCustomers(period: Period, take: number) {
    const rows = await this.prisma.$queryRaw<
      { name: string; email: string; purchases: number; spent: Prisma.Decimal }[]
    >(Prisma.sql`
      SELECT c.name, c.email, COUNT(s.id)::int AS purchases, SUM(s.total) AS spent
      FROM sales s
      JOIN customers c ON c.id = s.customer_id
      WHERE s.status <> 'CANCELLED' AND s.payment_status = 'PAID'
        AND s.created_at >= ${period.from} AND s.created_at < ${period.to}
      GROUP BY c.id
      ORDER BY spent DESC, purchases DESC, c.name
      LIMIT ${take}
    `);
    return {
      periodo: { desde: period.desde, hasta: period.hasta },
      clientes: rows.map((row) => ({
        nombre: row.name,
        email: row.email,
        compras: row.purchases,
        gastado: Number(row.spent),
      })),
    };
  }

  private async proposeProduct(args: Args, ctx: ToolRunContext) {
    const payload = {
      name: args.nombre,
      description: optionalString(args, 'descripcion') ?? null,
      gender: args.genero,
      price: args.precio,
      status: args.estado ?? 'ACTIVE',
      brandId: args.marca_id,
      categoryId: optionalString(args, 'categoria_id') ?? null,
    };
    const { value, errors } = await validateDto(CreateProductDto, payload);
    if (errors.length > 0) return { error: 'Datos inválidos', detalles: errors };

    const [brand, category] = await Promise.all([
      this.prisma.brand.findUnique({
        where: { id: value.brandId },
        select: { id: true, name: true },
      }),
      value.categoryId
        ? this.prisma.category.findUnique({
            where: { id: value.categoryId },
            select: { id: true, name: true },
          })
        : null,
    ]);
    if (!brand) return { error: 'La marca no existe: usa listar_marcas_y_categorias' };
    if (value.categoryId && !category) {
      return { error: 'La categoría no existe: usa listar_marcas_y_categorias' };
    }

    ctx.proposals.push({
      type: 'product',
      // Normalizado por el DTO (nombre sin espacios sobrantes), igual que lo guardaría el endpoint.
      payload: {
        name: value.name,
        description: value.description ?? null,
        gender: value.gender,
        price: value.price,
        status: value.status ?? 'ACTIVE',
        brandId: value.brandId,
        categoryId: value.categoryId ?? null,
      },
      summary: `${value.name} · ${brand.name}${category ? ` · ${category.name}` : ''} · ${value.price}`,
      display: { brand, category },
    });
    return {
      ok: true,
      mensaje: 'Propuesta lista. NO se creó nada: el usuario la revisará y confirmará en el panel.',
    };
  }

  private async proposeSale(args: Args, ctx: ToolRunContext) {
    const items = Array.isArray(args.items) ? (args.items as Args[]) : [];
    const payload = {
      customer: { name: args.cliente_nombre, email: args.cliente_email },
      items: items.map((item) => ({ productId: item.producto_id, quantity: item.cantidad })),
      paymentMethod: args.metodo_pago,
    };
    const { value, errors } = await validateDto(CreateSaleDto, payload);
    if (errors.length > 0) return { error: 'Datos inválidos', detalles: errors };

    const ids = [...new Set(value.items.map((item) => item.productId))];
    const products = await this.prisma.product.findMany({
      where: { id: { in: ids }, status: ProductStatus.ACTIVE },
      select: { id: true, name: true, price: true },
    });
    if (products.length !== ids.length) {
      return { error: 'Algún producto no existe o está inactivo: usa buscar_productos' };
    }
    const byId = new Map(products.map((p) => [p.id, p]));
    const estimatedTotal = value.items.reduce(
      (sum, item) => sum + byId.get(item.productId)!.price.toNumber() * item.quantity,
      0,
    );
    const lines = value.items.map((item) => `${item.quantity} × ${byId.get(item.productId)!.name}`);

    // Normalizado (email en minúsculas, nombre sin espacios) como lo guardaría el endpoint.
    ctx.proposals.push({
      type: 'sale',
      payload: {
        customer: value.customer,
        items: value.items.map(({ productId, quantity }) => ({ productId, quantity })),
        paymentMethod: value.paymentMethod,
      },
      summary: `${value.customer.name} · ${lines.join(', ')}`,
      estimatedTotal: Math.round(estimatedTotal * 100) / 100,
      display: {
        products: products.map((p) => ({ id: p.id, name: p.name, price: p.price.toNumber() })),
      },
    });
    return {
      ok: true,
      totalEstimado: Math.round(estimatedTotal * 100) / 100,
      mensaje:
        'Propuesta lista. NO se registró nada: el usuario la revisará y confirmará en el panel.',
    };
  }
}
