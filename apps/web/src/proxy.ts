import { NextResponse, type NextRequest } from 'next/server';
import { HOME_ROUTE } from '@/config/navigation';
import { GUEST_ONLY_ROUTES, PUBLIC_ROUTES, SESSION_COOKIE } from '@/config/session';

/**
 * Protección optimista de rutas (Next 16 `proxy`, antes `middleware`): solo mira si existe
 * la cookie de sesión. La validación real del token la hace el API; si responde 401,
 * el BFF borra la cookie y el usuario vuelve al login.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const isPublic = PUBLIC_ROUTES.includes(pathname);

  if (!hasSession && !isPublic) {
    const login = new URL('/login', request.url);
    if (pathname !== '/') login.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  if (hasSession && GUEST_ONLY_ROUTES.includes(pathname)) {
    return NextResponse.redirect(new URL(HOME_ROUTE, request.url));
  }
  // Las páginas dependen de la sesión: que el navegador no las guarde (ni en el bfcache),
  // para que "atrás" después de salir vuelva a pasar por esta verificación.
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
  return response;
}

export const config = {
  // Todo excepto los route handlers (/api/*), los assets de Next y los archivos estáticos.
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)',
  ],
};
