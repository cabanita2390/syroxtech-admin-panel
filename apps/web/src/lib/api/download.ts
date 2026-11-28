import { toQueryString } from './client';
import { ApiError } from './errors';
import type { ListParams } from './types';

/** Nombre del archivo desde `Content-Disposition` (o el de respaldo). */
function fileName(response: Response, fallback: string): string {
  const header = response.headers.get('Content-Disposition') ?? '';
  return /filename="([^"]+)"/.exec(header)?.[1] ?? fallback;
}

/**
 * Descarga un archivo del API (vía BFF, con la sesión de la cookie) con los mismos
 * parámetros del listado, sin paginación: búsqueda, filtros y orden actuales.
 */
export async function downloadExport(
  path: string,
  params: ListParams,
  fallbackName: string,
): Promise<void> {
  // Sin paginación: el archivo trae todas las filas que coinciden.
  const filters = { ...params, page: undefined, pageSize: undefined };
  const response = await fetch(`/api/proxy${path}${toQueryString(filters)}`);
  if (!response.ok) throw await ApiError.fromResponse(response);

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName(response, fallbackName);
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
