/**
 * Sesión y acceso a rutas. Sin `server-only` porque también lo usa `proxy.ts`,
 * que corre aparte y no puede importar módulos de solo servidor.
 */

/** Cookie httpOnly donde vive el JWT. */
export const SESSION_COOKIE = 'admin_session';

/** Rutas accesibles sin sesión. */
export const PUBLIC_ROUTES = ['/login', '/privacidad'];

/** Rutas que, con sesión iniciada, redirigen al panel. */
export const GUEST_ONLY_ROUTES = ['/login'];
