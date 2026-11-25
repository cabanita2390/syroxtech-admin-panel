import type { ReactNode } from 'react';

/** Definición declarativa de una columna de `DataTable`. */
export interface DataTableColumn<T> {
  id: string;
  header: string;
  /** Clave de orden del API (`sortBy`). Si se define, el encabezado es ordenable. */
  sortKey?: string;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  /** Clases extra para el ancho u ocultar en pantallas chicas (`hidden md:table-cell`). */
  className?: string;
}
