'use client';

import type { Route } from 'next';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import type { ListParams, SortOrder } from '@/lib/api/types';

export const PAGE_SIZES = [10, 20, 50] as const;

interface TableStateOptions {
  defaultPageSize?: number;
  /** Orden inicial. Si se omite, se usa el orden por defecto del API. */
  defaultSortBy?: string;
  defaultSortOrder?: SortOrder;
}

export interface TableState {
  /** Parámetros listos para el API (`?page=&pageSize=&search=&sortBy=&sortOrder=`). */
  params: ListParams;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  setSearch: (search: string) => void;
  /** Cicla el orden de una columna: ascendente → descendente → orden por defecto. */
  toggleSort: (sortKey: string) => void;
  /** Vuelve a la primera página, sin búsqueda y con el orden por defecto. */
  reset: () => void;
}

const toPositiveInt = (value: string | null, fallback: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

/**
 * Estado de una tabla (página, tamaño, búsqueda y orden) guardado en la URL:
 * se puede compartir, sobrevive a recargas y funciona con atrás/adelante del navegador.
 */
export function useTableState({
  defaultPageSize = 10,
  defaultSortBy,
  defaultSortOrder = 'asc',
}: TableStateOptions = {}): TableState {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = useMemo<ListParams>(() => {
    const sortBy = searchParams.get('sortBy') ?? defaultSortBy;
    const sortOrder = (searchParams.get('sortOrder') as SortOrder | null) ?? defaultSortOrder;
    return {
      page: toPositiveInt(searchParams.get('page'), 1),
      pageSize: toPositiveInt(searchParams.get('pageSize'), defaultPageSize),
      search: searchParams.get('search') ?? undefined,
      ...(sortBy ? { sortBy, sortOrder } : {}),
    };
  }, [searchParams, defaultPageSize, defaultSortBy, defaultSortOrder]);

  const update = useCallback(
    (changes: Record<string, string | number | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined || value === '') next.delete(key);
        else next.set(key, String(value));
      }
      if (next.get('page') === '1') next.delete('page');
      if (next.get('pageSize') === String(defaultPageSize)) next.delete('pageSize');
      const query = next.toString();
      router.replace(`${pathname}${query ? `?${query}` : ''}` as Route, { scroll: false });
    },
    [router, pathname, searchParams, defaultPageSize],
  );

  return {
    params,
    setPage: (page) => update({ page }),
    setPageSize: (pageSize) => update({ pageSize, page: undefined }),
    setSearch: (search) => update({ search: search.trim() || undefined, page: undefined }),
    toggleSort: (sortKey) => {
      const active = searchParams.get('sortBy') === sortKey;
      const order = searchParams.get('sortOrder');
      if (!active) update({ sortBy: sortKey, sortOrder: 'asc', page: undefined });
      else if (order !== 'desc') update({ sortOrder: 'desc', page: undefined });
      else update({ sortBy: undefined, sortOrder: undefined, page: undefined });
    },
    reset: () =>
      update({ page: undefined, search: undefined, sortBy: undefined, sortOrder: undefined }),
  };
}
