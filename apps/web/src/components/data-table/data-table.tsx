'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, Inbox, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getErrorMessage } from '@/lib/api/errors';
import type { Paginated } from '@/lib/api/types';
import { cn } from '@/lib/utils';
import { DataTablePagination } from './data-table-pagination';
import { DataTableSearch } from './data-table-search';
import type { DataTableColumn } from './types';
import type { TableState } from './use-table-state';

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  /** Estado de la URL (useTableState). */
  state: TableState;
  /** Query de TanStack con la respuesta paginada del API. */
  query: Pick<
    UseQueryResult<Paginated<T>>,
    'data' | 'isPending' | 'isError' | 'error' | 'refetch' | 'isFetching'
  >;
  getRowKey: (row: T) => string;
  /** Acciones por fila (columna "Acciones" a la derecha). */
  rowActions?: (row: T) => ReactNode;
  searchPlaceholder?: string;
  /** Nombre en plural para "Mostrando X de Y {itemLabel}". */
  itemLabel?: string;
  emptyMessage?: string;
  /** Controles extra junto al buscador (filtros, etc.). */
  toolbar?: ReactNode;
}

const alignClass = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

/**
 * Tabla genérica con búsqueda, orden y paginación del lado del servidor.
 * Muestra estados de carga (skeleton), vacío y error con reintento.
 */
export function DataTable<T>({
  columns,
  state,
  query,
  getRowKey,
  rowActions,
  searchPlaceholder,
  itemLabel = 'registros',
  emptyMessage = 'No hay registros para mostrar.',
  toolbar,
}: DataTableProps<T>) {
  const { params } = state;
  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const colSpan = columns.length + (rowActions ? 1 : 0);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <DataTableSearch
          value={params.search ?? ''}
          onChange={state.setSearch}
          placeholder={searchPlaceholder}
        />
        {toolbar}
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {meta ? `Mostrando ${rows.length} de ${meta.total} ${itemLabel}` : ' '}
      </p>

      <div
        className={cn(
          'overflow-hidden rounded-md border transition-opacity',
          query.isFetching && !query.isPending && 'opacity-70',
        )}
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => (
                <TableHead
                  key={column.id}
                  className={cn(alignClass[column.align ?? 'left'], column.className)}
                  aria-sort={sortAria(params, column.sortKey)}
                >
                  {column.sortKey ? (
                    <SortButton
                      label={column.header}
                      direction={params.sortBy === column.sortKey ? params.sortOrder : undefined}
                      onClick={() => state.toggleSort(column.sortKey!)}
                      align={column.align}
                    />
                  ) : (
                    column.header
                  )}
                </TableHead>
              ))}
              {rowActions && (
                <TableHead className="w-px text-right text-muted-foreground">Acciones</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isPending ? (
              <LoadingRows columns={colSpan} rows={Math.min(params.pageSize, 10)} />
            ) : query.isError ? (
              <StateRow colSpan={colSpan}>
                <AlertCircle className="size-6 text-destructive" />
                <p className="font-medium">No se pudo cargar el listado de {itemLabel}</p>
                <p className="text-sm text-muted-foreground">{getErrorMessage(query.error)}</p>
                <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                  <RotateCw className="size-4" /> Reintentar
                </Button>
              </StateRow>
            ) : rows.length === 0 ? (
              <StateRow colSpan={colSpan}>
                <Inbox className="size-6 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {params.search ? `No hay resultados para "${params.search}".` : emptyMessage}
                </p>
              </StateRow>
            ) : (
              rows.map((row) => (
                <TableRow key={getRowKey(row)}>
                  {columns.map((column) => (
                    <TableCell
                      key={column.id}
                      className={cn(alignClass[column.align ?? 'left'], column.className)}
                    >
                      {column.cell(row)}
                    </TableCell>
                  ))}
                  {rowActions && <TableCell className="text-right">{rowActions(row)}</TableCell>}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {meta && meta.total > 0 && (
        <DataTablePagination
          meta={meta}
          onPageChange={state.setPage}
          onPageSizeChange={state.setPageSize}
        />
      )}
    </div>
  );
}

function sortAria(params: TableState['params'], sortKey?: string) {
  if (!sortKey || params.sortBy !== sortKey) return undefined;
  return params.sortOrder === 'desc' ? 'descending' : 'ascending';
}

function SortButton({
  label,
  direction,
  onClick,
  align,
}: {
  label: string;
  direction?: 'asc' | 'desc';
  onClick: () => void;
  align?: DataTableColumn<unknown>['align'];
}) {
  const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm font-medium hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        align === 'right' && 'flex-row-reverse',
      )}
    >
      {label}
      <Icon
        className={cn('size-3.5', direction ? 'text-foreground' : 'text-muted-foreground/60')}
      />
    </button>
  );
}

function LoadingRows({ columns, rows }: { columns: number; rows: number }) {
  return Array.from({ length: rows }, (_, row) => (
    <TableRow key={row} className="hover:bg-transparent">
      {Array.from({ length: columns }, (_, col) => (
        <TableCell key={col}>
          <Skeleton className="h-5 w-full max-w-40" />
        </TableCell>
      ))}
    </TableRow>
  ));
}

function StateRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="h-48">
        <div className="flex flex-col items-center justify-center gap-2 text-center">
          {children}
        </div>
      </TableCell>
    </TableRow>
  );
}
