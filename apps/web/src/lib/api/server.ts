import 'server-only';
import { serverConfig } from '@/config/server';
import { getSessionToken } from '@/lib/auth/session';
import { ApiError } from './errors';

/**
 * Fetch al API desde el servidor de Next (server components), con el token de la cookie.
 * Siempre lanza `ApiError`: si el API no responde (ECONNREFUSED, timeout), un 503.
 */
export async function serverApiFetch<T>(path: string): Promise<T> {
  const token = await getSessionToken();
  const response = await fetch(`${serverConfig.apiUrl}${path}`, {
    headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  }).catch(() => {
    throw ApiError.unreachable();
  });
  if (!response.ok) throw await ApiError.fromResponse(response);
  return (await response.json()) as T;
}
