/** Contratos comunes del API (ver apps/api/src/common). */

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export type SortOrder = 'asc' | 'desc';

/** Parámetros comunes de los listados (búsqueda, orden y paginación del servidor). */
export interface ListParams {
  page: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortOrder?: SortOrder;
  /** Filtros adicionales propios de cada recurso (por ejemplo `status`). */
  [filter: string]: string | number | undefined;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  details?: FieldError[];
}
