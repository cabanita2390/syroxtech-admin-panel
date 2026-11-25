import { NextResponse, type NextRequest } from 'next/server';

/** Debe coincidir con `serverConfig.sessionCookie` (el proxy no puede importar módulos server-only). */
const SESSION_COOKIE = 'admin_session';
const PUBLIC_PATHS = ['/login'];

/**
 * Protección optimista de rutas (Next 16 `proxy`, antes `middleware`): solo mira si existe
 * la cookie de sesión. La validación real del token la hace el API; si responde 401,
 * el BFF borra la cookie y el usuario vuelve al login.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const isPublic = PUBLIC_PATHS.includes(pathname);

  if (!hasSession && !isPublic) {
    const login = new URL('/login', request.url);
    if (pathname !== '/') login.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  if (hasSession && isPublic) {
    return NextResponse.redirect(new URL('/ventas', request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Todo excepto los route handlers (/api/*), los assets de Next y los archivos estáticos.
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)',
  ],
};
