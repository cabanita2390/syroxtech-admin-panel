'use client';

import type { Route } from 'next';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

/**
 * Un parámetro de la URL como estado (por ejemplo `?venta=<id>` para abrir un detalle).
 * Conserva el resto de los parámetros (página, búsqueda, orden) y permite enlazar
 * directamente al estado abierto.
 */
export function useSearchParam(name: string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = searchParams.get(name) ?? undefined;

  const setValue = useCallback(
    (next: string | undefined) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set(name, next);
      else params.delete(name);
      const query = params.toString();
      router.replace(`${pathname}${query ? `?${query}` : ''}` as Route, { scroll: false });
    },
    [name, pathname, router, searchParams],
  );

  return [value, setValue] as const;
}
