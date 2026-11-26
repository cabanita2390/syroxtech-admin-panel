import 'server-only';
import { SESSION_COOKIE } from './session';

/**
 * Configuración solo del servidor de Next (route handlers, BFF y server components).
 * `server-only` hace fallar el build si algún componente cliente la importa.
 */
export const serverConfig = {
  /** URL base del API, con el prefijo /api. Nunca se expone al navegador. */
  apiUrl: (process.env.API_URL || 'http://localhost:3001/api').replace(/\/$/, ''),
  sessionCookie: SESSION_COOKIE,
  secureCookies: process.env.NODE_ENV === 'production',
} as const;
