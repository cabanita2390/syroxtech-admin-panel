'use client';

import type { Route } from 'next';
import { useSearchParams } from 'next/navigation';

const PARAM = 'returnTo';

/**
 * Enlace a una página de formulario que recuerda los filtros del listado actual
 * (página, búsqueda y orden) para volver a ellos al guardar o cancelar.
 */
export function useHrefWithReturnTo() {
  const searchParams = useSearchParams();
  const listQuery = searchParams.toString();
  return (href: string) =>
    (listQuery ? `${href}?${PARAM}=${encodeURIComponent(listQuery)}` : href) as Route;
}

/**
 * Ruta del listado con los filtros que tenía al salir. Solo se acepta un query string
 * que se agrega a `listPath` (una ruta fija), así que no permite redirigir a otro sitio.
 */
export function useReturnTo(listPath: string): Route {
  const searchParams = useSearchParams();
  const listQuery = new URLSearchParams(searchParams.get(PARAM) ?? '').toString();
  return (listQuery ? `${listPath}?${listQuery}` : listPath) as Route;
}
