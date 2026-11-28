import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { defineConfig, devices } from '@playwright/test';

/**
 * Tests e2e del panel: prueban los flujos como un usuario real contra el stack de verdad
 * (API + PostgreSQL + build de producción de Next).
 *
 * Antes de correrlos: `npm run build` (API y web). Playwright levanta tres servidores:
 * - API en :3301 contra una base propia `*_e2e`, que se migra y se siembra de cero
 *   en cada corrida (el seed borra los datos de negocio: nunca apunta a la base de desarrollo).
 * - Web en :3300 apuntando a ese API.
 * - Web en :3302 apuntando a un puerto cerrado, para probar la pantalla de "API caído".
 */
const ROOT = path.resolve(import.meta.dirname, '../..');
const API_PORT = 3301;
const WEB_PORT = 3300;
const WEB_NO_API_PORT = 3302;

/** E2E_DATABASE_URL, o la DATABASE_URL de apps/api/.env con el sufijo `_e2e` en el nombre. */
function resolveDatabaseUrl(): string {
  let url = process.env.E2E_DATABASE_URL;
  if (!url) {
    const envFile = path.join(ROOT, 'apps/api/.env');
    const base = existsSync(envFile)
      ? parseEnv(readFileSync(envFile, 'utf8')).DATABASE_URL
      : process.env.DATABASE_URL;
    if (!base) throw new Error('Define E2E_DATABASE_URL o DATABASE_URL en apps/api/.env');
    const parsed = new URL(base);
    parsed.pathname = `${parsed.pathname}_e2e`;
    url = parsed.toString();
  }
  if (!new URL(url).pathname.endsWith('_e2e')) {
    throw new Error(`La base de los e2e debe terminar en _e2e (el seed la vacía): ${url}`);
  }
  return url;
}

const DATABASE_URL = resolveDatabaseUrl();
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  // Los tests comparten una base: en serie, para que sean deterministas.
  fullyParallel: false,
  workers: 1,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-MX',
    // En local se puede usar el Chrome instalado: PLAYWRIGHT_CHANNEL=chrome.
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: process.env.PLAYWRIGHT_CHANNEL,
        storageState: 'e2e/.auth/admin.json',
      },
      dependencies: ['setup'],
    },
  ],
  webServer: [
    {
      // Migrar, sembrar y arrancar en ese orden (el API necesita la base lista).
      command:
        'npm run prisma:deploy -w @admin/api && npm run prisma:seed -w @admin/api && npm run start -w @admin/api',
      cwd: ROOT,
      url: `http://localhost:${API_PORT}/api/health`,
      env: {
        DATABASE_URL,
        PORT: String(API_PORT),
        JWT_SECRET: 'e2e-only-secret-not-used-anywhere-else-0123456789',
        JWT_EXPIRES_IN: '1h',
        SEED_ADMIN_EMAIL: 'admin@admin.com',
        SEED_ADMIN_PASSWORD: 'Admin123!',
        // Nunca un proveedor de IA real en los e2e (aunque apps/api/.env tenga clave).
        OPENAI_API_KEY: '',
      },
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      // Build standalone (como en producción); `next start` no sirve para esa salida.
      command: 'node scripts/start-standalone.mjs',
      url: `http://localhost:${WEB_PORT}/login`,
      env: {
        PORT: String(WEB_PORT),
        API_URL: `http://localhost:${API_PORT}/api`,
        COOKIE_SECURE: 'false',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // Build standalone (como en producción); `next start` no sirve para esa salida.
      command: 'node scripts/start-standalone.mjs',
      url: `http://localhost:${WEB_NO_API_PORT}/login`,
      // Puerto 9 (discard): nadie escucha, como un API apagado.
      env: {
        PORT: String(WEB_NO_API_PORT),
        API_URL: 'http://127.0.0.1:9/api',
        COOKIE_SECURE: 'false',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
