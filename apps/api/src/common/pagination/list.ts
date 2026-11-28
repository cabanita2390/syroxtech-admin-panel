import { BadRequestException } from '@nestjs/common';
import { MAX_EXPORT_ROWS } from '../export/csv.js';
import type { ListQueryDto, SortOrder } from '../dto/list-query.dto.js';
import type { Paginated } from '../dto/paginated-response.dto.js';

/** Lista blanca de campos ordenables: clave pública -> `orderBy` de Prisma. */
export type SortMap<TOrderBy> = Record<string, (order: SortOrder) => TOrderBy>;

export interface ListSpec<TOrderBy> {
  sort: SortMap<TOrderBy>;
  defaultSortBy: string;
  defaultSortOrder?: SortOrder;
  /** Desempate para que la paginación sea estable cuando hay valores repetidos. */
  tieBreaker: TOrderBy;
}

export interface ListArgs<TOrderBy> {
  skip: number;
  take: number;
  orderBy: TOrderBy[];
}

export function buildListArgs<TOrderBy>(
  query: ListQueryDto,
  spec: ListSpec<TOrderBy>,
): ListArgs<TOrderBy> {
  const allowed = Object.keys(spec.sort);
  const sortBy = query.sortBy ?? spec.defaultSortBy;
  if (!allowed.includes(sortBy)) {
    throw new BadRequestException(`sortBy debe ser uno de: ${allowed.join(', ')}`);
  }
  const order = query.sortBy ? query.sortOrder : (spec.defaultSortOrder ?? query.sortOrder);

  return {
    skip: (query.page - 1) * query.pageSize,
    take: query.pageSize,
    orderBy: [spec.sort[sortBy](order), spec.tieBreaker],
  };
}

/**
 * Ejecuta un listado paginado. Cada servicio decide cómo consultar (`run`)
 * y cómo exponer cada fila (`map`); aquí vive la lógica común de orden y paginación.
 */
export async function paginate<TRow, TOut, TOrderBy>(
  query: ListQueryDto,
  spec: ListSpec<TOrderBy>,
  run: (args: ListArgs<TOrderBy>) => Promise<[TRow[], number]>,
  map: (row: TRow) => TOut,
): Promise<Paginated<TOut>> {
  const [rows, total] = await run(buildListArgs(query, spec));
  return {
    data: rows.map(map),
    meta: {
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

/**
 * Mismo orden (y la misma lista blanca de `sortBy`) que el listado, sin paginar:
 * la exportación respeta la búsqueda, los filtros y el orden que el usuario ve.
 */
export function buildExportArgs<TOrderBy>(
  query: ListQueryDto,
  spec: ListSpec<TOrderBy>,
): { orderBy: TOrderBy[]; take: number } {
  return { orderBy: buildListArgs(query, spec).orderBy, take: MAX_EXPORT_ROWS };
}

/** Filtro `contains` sin distinguir mayúsculas, o `undefined` si no hay búsqueda. */
export function containsInsensitive(search?: string) {
  return search ? { contains: search, mode: 'insensitive' as const } : undefined;
}
