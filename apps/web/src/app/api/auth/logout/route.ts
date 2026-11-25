import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookie } from '@/lib/auth/session';

/** Cierra la sesión desde el cliente (botón "Salir"). */
export function POST() {
  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(response);
  return response;
}

/**
 * Cierra la sesión y redirige al login. Lo usan los server components cuando el API
 * responde 401 (token expirado), ya que durante el render no pueden borrar cookies.
 */
export function GET(request: NextRequest) {
  const url = new URL('/login', request.url);
  url.searchParams.set('expired', '1');
  const response = NextResponse.redirect(url);
  clearSessionCookie(response);
  return response;
}
