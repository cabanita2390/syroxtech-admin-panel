import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Paginated } from '../../common/dto/paginated-response.dto.js';
import {
  buildExportArgs,
  containsInsensitive,
  type ListSpec,
  paginate,
} from '../../common/pagination/list.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  CreateProductDto,
  ProductDto,
  ProductListQueryDto,
  UpdateProductDto,
} from './dto/product.dto.js';

const select = {
  id: true,
  name: true,
  description: true,
  gender: true,
  status: true,
  price: true,
  imageUrl: true,
  createdAt: true,
  updatedAt: true,
  brand: { select: { id: true, name: true } },
  category: { select: { id: true, name: true } },
} satisfies Prisma.ProductSelect;
type ProductRow = Prisma.ProductGetPayload<{ select: typeof select }>;

const LIST_SPEC: ListSpec<Prisma.ProductOrderByWithRelationInput> = {
  sort: {
    name: (order) => ({ name: order }),
    price: (order) => ({ price: order }),
    status: (order) => ({ status: order }),
    gender: (order) => ({ gender: order }),
    brand: (order) => ({ brand: { name: order } }),
    category: (order) => ({ category: { name: order } }),
    createdAt: (order) => ({ createdAt: order }),
  },
  defaultSortBy: 'name',
  tieBreaker: { id: 'asc' },
};

const toDto = (product: ProductRow): ProductDto => ({
  ...product,
  price: product.price.toNumber(),
});

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Búsqueda y filtros (comunes al listado y a la exportación). */
  private where(query: ProductListQueryDto): Prisma.ProductWhereInput {
    return {
      name: containsInsensitive(query.search),
      status: query.status,
      brandId: query.brandId,
      categoryId: query.categoryId,
    };
  }

  findAll(query: ProductListQueryDto): Promise<Paginated<ProductDto>> {
    const where = this.where(query);
    return paginate(
      query,
      LIST_SPEC,
      (args) =>
        this.prisma.$transaction([
          this.prisma.product.findMany({ where, select, ...args }),
          this.prisma.product.count({ where }),
        ]),
      toDto,
    );
  }

  /** Todos los productos que coinciden con la búsqueda y los filtros, en el orden del listado. */
  async findForExport(query: ProductListQueryDto): Promise<ProductDto[]> {
    const rows = await this.prisma.product.findMany({
      where: this.where(query),
      select,
      ...buildExportArgs(query, LIST_SPEC),
    });
    return rows.map(toDto);
  }

  async findOne(id: string): Promise<ProductDto> {
    const product = await this.prisma.product.findUnique({ where: { id }, select });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return toDto(product);
  }

  async create(dto: CreateProductDto): Promise<ProductDto> {
    await this.assertReferences(dto);
    return toDto(await this.prisma.product.create({ data: dto, select }));
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductDto> {
    await this.findOne(id);
    await this.assertReferences(dto);
    return toDto(await this.prisma.product.update({ where: { id }, data: dto, select }));
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    const sales = await this.prisma.saleItem.count({ where: { productId: id } });
    if (sales > 0) {
      throw new ConflictException(
        `No se puede eliminar "${product.name}" porque aparece en ${sales} venta(s). Puedes marcarlo como Inactivo.`,
      );
    }
    await this.prisma.product.delete({ where: { id } });
  }

  /** Devuelve 400 con un mensaje claro si la marca o la categoría no existen. */
  private async assertReferences({
    brandId,
    categoryId,
  }: Pick<UpdateProductDto, 'brandId' | 'categoryId'>): Promise<void> {
    const [brand, category] = await Promise.all([
      brandId ? this.prisma.brand.count({ where: { id: brandId } }) : 1,
      categoryId ? this.prisma.category.count({ where: { id: categoryId } }) : 1,
    ]);
    if (!brand) throw new BadRequestException('La marca no existe');
    if (!category) throw new BadRequestException('La categoría no existe');
  }
}
