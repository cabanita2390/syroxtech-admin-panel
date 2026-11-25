import 'server-only';
import { serverConfig } from '@/config/server';
import { getSessionToken } from '@/lib/auth/session';
import { ApiError } from './errors';

/** Fetch al API desde el servidor de Next (server components), con el token de la cookie. */
export async function serverApiFetch<T>(path: string): Promise<T> {
  const token = await getSessionToken();
  const response = await fetch(`${serverConfig.apiUrl}${path}`, {
    headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: 'no-store',
  });
  if (!response.ok) throw await ApiError.fromResponse(response);
  return (await response.json()) as T;
}
