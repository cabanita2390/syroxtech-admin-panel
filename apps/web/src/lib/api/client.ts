import { ApiError } from './errors';
import type { ListParams } from './types';

/** Todas las llamadas del navegador pasan por el BFF de Next, que agrega el token desde la cookie. */
const BFF_PREFIX = '/api/proxy';

export function toQueryString(params: Partial<ListParams>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

/**
 * Fetch tipado contra el API (vía BFF). Lanza `ApiError` si la respuesta no es 2xx.
 * Ante un 401 la sesión ya fue borrada por el BFF: se redirige al login.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BFF_PREFIX}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });

  if (response.status === 401 && typeof window !== 'undefined') {
    // Navegación dura a propósito (y `replace`, para que "atrás" no vuelva a la página protegida):
    // descarta la caché y el estado del cliente de la sesión vencida.
    window.location.replace(
      `/login?expired=1&next=${encodeURIComponent(window.location.pathname)}`,
    );
  }
  if (!response.ok) throw await ApiError.fromResponse(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path: string) => apiFetch<void>(path, { method: 'DELETE' }),
};
