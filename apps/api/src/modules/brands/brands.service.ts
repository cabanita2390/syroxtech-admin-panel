import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { ListQueryDto } from '../../common/dto/list-query.dto.js';
import type { Paginated } from '../../common/dto/paginated-response.dto.js';
import { isUniqueViolation } from '../../common/prisma-errors.js';
import { containsInsensitive, type ListSpec, paginate } from '../../common/pagination/list.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { BrandDto, CreateBrandDto, UpdateBrandDto } from './dto/brand.dto.js';

const DUPLICATE_NAME = 'Ya existe una marca con ese nombre';

const include = { _count: { select: { products: true } } } satisfies Prisma.BrandInclude;
type BrandRow = Prisma.BrandGetPayload<{ include: typeof include }>;

const LIST_SPEC: ListSpec<Prisma.BrandOrderByWithRelationInput> = {
  sort: {
    name: (order) => ({ name: order }),
    productsCount: (order) => ({ products: { _count: order } }),
    createdAt: (order) => ({ createdAt: order }),
  },
  defaultSortBy: 'name',
  tieBreaker: { id: 'asc' },
};

const toDto = ({ _count, ...brand }: BrandRow): BrandDto => ({
  ...brand,
  productsCount: _count.products,
});

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: ListQueryDto): Promise<Paginated<BrandDto>> {
    const where: Prisma.BrandWhereInput = { name: containsInsensitive(query.search) };
    return paginate(
      query,
      LIST_SPEC,
      (args) =>
        this.prisma.$transaction([
          this.prisma.brand.findMany({ where, include, ...args }),
          this.prisma.brand.count({ where }),
        ]),
      toDto,
    );
  }

  async findOne(id: string): Promise<BrandDto> {
    const brand = await this.prisma.brand.findUnique({ where: { id }, include });
    if (!brand) throw new NotFoundException('Marca no encontrada');
    return toDto(brand);
  }

  async create(dto: CreateBrandDto): Promise<BrandDto> {
    return this.withUniqueName(dto.name, null, () =>
      this.prisma.brand.create({ data: dto, include }),
    );
  }

  async update(id: string, dto: UpdateBrandDto): Promise<BrandDto> {
    await this.findOne(id);
    return this.withUniqueName(dto.name, id, () =>
      this.prisma.brand.update({ where: { id }, data: dto, include }),
    );
  }

  async remove(id: string): Promise<void> {
    const brand = await this.findOne(id);
    if (brand.productsCount > 0) {
      throw new ConflictException(
        `No se puede eliminar la marca "${brand.name}" porque tiene ${brand.productsCount} producto(s) asociados`,
      );
    }
    await this.prisma.brand.delete({ where: { id } });
  }

  /**
   * El nombre es único sin distinguir mayúsculas ("Nike" y "nike" son la misma marca).
   * El índice único de la BD sigue cubriendo la carrera entre dos escrituras simultáneas.
   */
  private async withUniqueName(
    name: string | undefined,
    excludeId: string | null,
    write: () => Promise<BrandRow>,
  ): Promise<BrandDto> {
    if (name !== undefined) {
      const duplicate = await this.prisma.brand.findFirst({
        where: {
          name: { equals: name, mode: 'insensitive' },
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      });
      if (duplicate) throw new ConflictException(DUPLICATE_NAME);
    }
    try {
      return toDto(await write());
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_NAME);
      }
      throw error;
    }
  }
}
