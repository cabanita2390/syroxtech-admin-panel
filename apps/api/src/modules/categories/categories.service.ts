import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ListQueryDto } from '../../common/dto/list-query.dto.js';
import type { Paginated } from '../../common/dto/paginated-response.dto.js';
import { containsInsensitive, type ListSpec, paginate } from '../../common/pagination/list.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CategoryDto, CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';

const include = {
  parent: { select: { id: true, name: true } },
  _count: { select: { children: true, products: true } },
} satisfies Prisma.CategoryInclude;
type CategoryRow = Prisma.CategoryGetPayload<{ include: typeof include }>;

const LIST_SPEC: ListSpec<Prisma.CategoryOrderByWithRelationInput> = {
  sort: {
    position: (order) => ({ position: order }),
    name: (order) => ({ name: order }),
    subcategoriesCount: (order) => ({ children: { _count: order } }),
    parent: (order) => ({ parent: { name: order } }),
    createdAt: (order) => ({ createdAt: order }),
  },
  defaultSortBy: 'position',
  tieBreaker: { id: 'asc' },
};

const toDto = ({ _count, ...category }: CategoryRow): CategoryDto => ({
  ...category,
  subcategoriesCount: _count.children,
  productsCount: _count.products,
});

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: ListQueryDto): Promise<Paginated<CategoryDto>> {
    const where: Prisma.CategoryWhereInput = { name: containsInsensitive(query.search) };
    return paginate(
      query,
      LIST_SPEC,
      (args) =>
        this.prisma.$transaction([
          this.prisma.category.findMany({ where, include, ...args }),
          this.prisma.category.count({ where }),
        ]),
      toDto,
    );
  }

  async findOne(id: string): Promise<CategoryDto> {
    const category = await this.prisma.category.findUnique({ where: { id }, include });
    if (!category) throw new NotFoundException('Categoría no encontrada');
    return toDto(category);
  }

  async create(dto: CreateCategoryDto): Promise<CategoryDto> {
    if (dto.parentId) await this.assertParentExists(dto.parentId);
    return toDto(await this.prisma.category.create({ data: dto, include }));
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryDto> {
    await this.findOne(id);
    if (dto.parentId) await this.assertValidParent(id, dto.parentId);
    return toDto(await this.prisma.category.update({ where: { id }, data: dto, include }));
  }

  async remove(id: string): Promise<void> {
    const category = await this.findOne(id);
    if (category.subcategoriesCount > 0) {
      throw new ConflictException(
        `No se puede eliminar "${category.name}" porque tiene ${category.subcategoriesCount} subcategoría(s). Elimínalas o muévelas primero.`,
      );
    }
    if (category.productsCount > 0) {
      throw new ConflictException(
        `No se puede eliminar "${category.name}" porque tiene ${category.productsCount} producto(s) asociados.`,
      );
    }
    await this.prisma.category.delete({ where: { id } });
  }

  private async assertParentExists(parentId: string): Promise<void> {
    const exists = await this.prisma.category.count({ where: { id: parentId } });
    if (!exists) throw new BadRequestException('La categoría padre no existe');
  }

  /** Evita ciclos: el nuevo padre no puede ser la propia categoría ni una de sus descendientes. */
  private async assertValidParent(id: string, parentId: string): Promise<void> {
    if (parentId === id) {
      throw new BadRequestException('Una categoría no puede ser su propia categoría padre');
    }
    await this.assertParentExists(parentId);

    let current: string | null = parentId;
    while (current) {
      const node: { parentId: string | null } | null = await this.prisma.category.findUnique({
        where: { id: current },
        select: { parentId: true },
      });
      if (node?.parentId === id) {
        throw new BadRequestException(
          'La categoría padre no puede ser una subcategoría de la propia categoría',
        );
      }
      current = node?.parentId ?? null;
    }
  }
}
