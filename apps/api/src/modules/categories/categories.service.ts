import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ListQueryDto } from '../../common/dto/list-query.dto.js';
import type { Paginated } from '../../common/dto/paginated-response.dto.js';
import { containsInsensitive, type ListSpec, paginate } from '../../common/pagination/list.js';
import { Prisma } from '../../generated/prisma/client.js';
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
    // Orden de árbol (padre seguido de sus hijas): se resuelve con SQL en `findHierarchy`.
    hierarchy: () => ({ position: 'asc' }),
  },
  defaultSortBy: 'hierarchy',
  tieBreaker: { id: 'asc' },
};

/** Escapa los comodines de LIKE para buscar el texto tal cual. */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, (char) => `\\${char}`);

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
    if ((query.sortBy ?? LIST_SPEC.defaultSortBy) === 'hierarchy') {
      return paginate(query, LIST_SPEC, (args) => this.findHierarchy(query, args), toDto);
    }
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

  /**
   * Orden jerárquico: cada categoría principal seguida de sus hijas (a cualquier profundidad),
   * y entre hermanas por `position` y nombre. Se calcula en la BD con una CTE recursiva para
   * que la paginación siga siendo del servidor; después se cargan las filas con Prisma.
   */
  private async findHierarchy(
    query: ListQueryDto,
    { skip, take }: { skip: number; take: number },
  ): Promise<[CategoryRow[], number]> {
    const search = query.search ? `%${escapeLike(query.search)}%` : null;
    const matches = Prisma.sql`${search}::text IS NULL OR c.name ILIKE ${search}`;
    const [ordered, [{ total }]] = await Promise.all([
      this.prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
        WITH RECURSIVE tree AS (
          SELECT c.id, ARRAY[lpad(c.position::text, 4, '0') || ' ' || c.name] AS path
          FROM categories c
          WHERE c.parent_id IS NULL
          UNION ALL
          SELECT c.id, t.path || (lpad(c.position::text, 4, '0') || ' ' || c.name)
          FROM categories c
          JOIN tree t ON c.parent_id = t.id
        )
        SELECT t.id
        FROM tree t
        JOIN categories c ON c.id = t.id
        WHERE ${matches}
        ORDER BY t.path COLLATE "und-x-icu", t.id
        LIMIT ${take} OFFSET ${skip}
      `),
      this.prisma.$queryRaw<{ total: number }[]>(
        Prisma.sql`SELECT count(*)::int AS total FROM categories c WHERE ${matches}`,
      ),
    ]);
    const ids = ordered.map((row) => row.id);
    const rows = await this.prisma.category.findMany({ where: { id: { in: ids } }, include });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return [ids.flatMap((id) => byId.get(id) ?? []), total];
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
