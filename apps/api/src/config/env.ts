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
  /** Sin clave el asistente responde 503 con un mensaje claro y el resto del API funciona igual. */
  OPENAI_API_KEY?: string;
  /**
   * Nombre de la tienda (marca blanca) que usa el asistente. Debe coincidir con
   * NEXT_PUBLIC_APP_NAME de la web: es el nombre que el usuario ve en el panel.
   */
  STORE_NAME: string;
  /** true si STORE_NAME no se configuró y se usa el valor genérico (se avisa al arrancar). */
  STORE_NAME_IS_DEFAULT: boolean;
  ASSISTANT_MODEL: string;
  /** Mensajes por usuario y por día (UTC) y por minuto: la demo es pública y el saldo, limitado. */
  ASSISTANT_DAILY_LIMIT: number;
  ASSISTANT_PER_MINUTE_LIMIT: number;
  ASSISTANT_MAX_OUTPUT_TOKENS: number;
  ASSISTANT_TIMEOUT_MS: number;
}

/** Nombre genérico si no se configura STORE_NAME (se avisa al arrancar). */
export const DEFAULT_STORE_NAME = 'Mi tienda';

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

  const positiveInt = (key: string, fallback: number): number => {
    const value = Number(read(key) ?? fallback);
    if (!Number.isInteger(value) || value <= 0) errors.push(`${key} debe ser un entero positivo`);
    return value;
  };
  const assistantDailyLimit = positiveInt('ASSISTANT_DAILY_LIMIT', 20);
  const assistantPerMinuteLimit = positiveInt('ASSISTANT_PER_MINUTE_LIMIT', 5);
  const assistantMaxOutputTokens = positiveInt('ASSISTANT_MAX_OUTPUT_TOKENS', 2000);
  const assistantTimeoutMs = positiveInt('ASSISTANT_TIMEOUT_MS', 45_000);

  const storeName = read('STORE_NAME');
  if (storeName !== undefined && storeName.length > 60) {
    errors.push('STORE_NAME admite hasta 60 caracteres');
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
    OPENAI_API_KEY: read('OPENAI_API_KEY'),
    STORE_NAME: storeName ?? DEFAULT_STORE_NAME,
    STORE_NAME_IS_DEFAULT: storeName === undefined,
    ASSISTANT_MODEL: read('ASSISTANT_MODEL') ?? 'gpt-6-luna',
    ASSISTANT_DAILY_LIMIT: assistantDailyLimit,
    ASSISTANT_PER_MINUTE_LIMIT: assistantPerMinuteLimit,
    ASSISTANT_MAX_OUTPUT_TOKENS: assistantMaxOutputTokens,
    ASSISTANT_TIMEOUT_MS: assistantTimeoutMs,
  };
}
