/**
 * Validación y tipado de las variables de entorno que lee la API.
 * Mantener sincronizado con apps/api/.env.example.
 */
export interface Env {
  DATABASE_URL: string;
  PORT: number;
  CORS_ORIGIN: string[];
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
}

const DURATION_PATTERN = /^\d+(ms|s|m|h|d|w|y)?$/;

export function validateEnv(raw: Record<string, unknown>): Env {
  const errors: string[] = [];
  const read = (key: string): string | undefined => {
    const value = raw[key];
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
  };

  const databaseUrl = read('DATABASE_URL');
  if (!databaseUrl) errors.push('DATABASE_URL es obligatoria');

  const port = Number(read('PORT') ?? 3001);
  if (!Number.isInteger(port) || port <= 0) errors.push('PORT debe ser un entero positivo');

  const jwtSecret = read('JWT_SECRET');
  if (!jwtSecret || jwtSecret.length < 32)
    errors.push('JWT_SECRET debe tener al menos 32 caracteres');

  const jwtExpiresIn = read('JWT_EXPIRES_IN') ?? '1d';
  if (!DURATION_PATTERN.test(jwtExpiresIn)) {
    errors.push('JWT_EXPIRES_IN debe ser una duración como 3600, 15m, 12h o 1d');
  }

  const corsOrigin = (read('CORS_ORIGIN') ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (errors.length > 0) {
    throw new Error(`Configuración inválida:\n- ${errors.join('\n- ')}`);
  }

  return {
    DATABASE_URL: databaseUrl!,
    PORT: port,
    CORS_ORIGIN: corsOrigin,
    JWT_SECRET: jwtSecret!,
    JWT_EXPIRES_IN: jwtExpiresIn,
  };
}
