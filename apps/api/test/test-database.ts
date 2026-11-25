import { config } from 'dotenv';

/**
 * URL de la base de pruebas. Usa TEST_DATABASE_URL si existe; si no, deriva
 * `<base>_test` de DATABASE_URL (mismo servidor, otra base).
 * Nunca devuelve la base de desarrollo: el nombre debe terminar en `_test`.
 */
export function resolveTestDatabaseUrl(): string {
  config({ quiet: true }); // apps/api/.env, sin sobrescribir lo que ya venga del entorno

  const explicit = process.env.TEST_DATABASE_URL;
  const base = process.env.DATABASE_URL;
  if (!explicit && !base) {
    throw new Error('Define TEST_DATABASE_URL o DATABASE_URL para correr los tests e2e');
  }

  const url = new URL(explicit ?? base!);
  if (!explicit) url.pathname = `${url.pathname}_test`;

  const dbName = url.pathname.slice(1);
  if (!dbName.endsWith('_test')) {
    throw new Error(`La base de pruebas debe terminar en "_test" (recibido: "${dbName}")`);
  }
  return url.toString();
}
