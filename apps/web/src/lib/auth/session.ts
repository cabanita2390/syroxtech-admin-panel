import 'server-only';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { serverConfig } from '@/config/server';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(serverConfig.sessionCookie)?.value;
}

/**
 * Guarda el JWT en una cookie httpOnly (el JavaScript del navegador nunca lo ve).
 * `persistent` = "Mantener sesión iniciada": la cookie dura lo mismo que el token;
 * si no, es una cookie de sesión que se borra al cerrar el navegador.
 */
export function setSessionCookie(response: NextResponse, token: string, persistent: boolean): void {
  response.cookies.set(serverConfig.sessionCookie, token, {
    httpOnly: true,
    secure: serverConfig.secureCookies,
    sameSite: 'lax',
    path: '/',
    ...(persistent ? { maxAge: secondsUntilExpiry(token) } : {}),
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.delete(serverConfig.sessionCookie);
}

/** Segundos hasta el `exp` del JWT (sin verificar la firma: eso lo hace el API). */
function secondsUntilExpiry(token: string): number {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'),
    ) as { exp?: number };
    if (payload.exp) return Math.max(0, payload.exp - Math.floor(Date.now() / 1000));
  } catch {
    // Token con formato inesperado: se usa el valor por defecto.
  }
  return 60 * 60 * 24;
}
