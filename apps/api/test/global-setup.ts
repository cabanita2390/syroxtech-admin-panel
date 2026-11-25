import { execSync } from 'node:child_process';
import pg from 'pg';
import { resolveTestDatabaseUrl } from './test-database.js';

/** Crea la base de pruebas si no existe y le aplica las migraciones. Corre una vez por ejecución. */
export default async function globalSetup(): Promise<void> {
  const testUrl = resolveTestDatabaseUrl();
  const url = new URL(testUrl);
  const dbName = url.pathname.slice(1);

  const admin = new URL(testUrl);
  admin.pathname = '/postgres';
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      dbName,
    ]);
    if (!rowCount) await client.query(`CREATE DATABASE "${dbName}"`);
  } finally {
    await client.end();
  }

  execSync('npx prisma migrate deploy', {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: testUrl },
  });
}
