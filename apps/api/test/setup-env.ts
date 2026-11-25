import { resolveTestDatabaseUrl } from './test-database.js';

// Se ejecuta antes de importar la app: ConfigModule no pisa variables ya definidas,
// así que la API de los tests apunta siempre a la base de pruebas.
process.env.DATABASE_URL = resolveTestDatabaseUrl();
process.env.JWT_SECRET ??= 'e2e-test-secret-with-at-least-32-characters';
process.env.JWT_EXPIRES_IN ??= '1h';
