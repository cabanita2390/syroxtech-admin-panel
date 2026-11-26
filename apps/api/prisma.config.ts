import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // El CLI (migraciones) necesita una conexión directa. Con un pooler en modo transacción
    // (por ejemplo Neon, cuya URL pooled lleva "-pooler") se define DATABASE_URL_UNPOOLED;
    // la app sigue usando DATABASE_URL. Sin pooler basta con DATABASE_URL.
    url: process.env.DATABASE_URL_UNPOOLED || env('DATABASE_URL'),
  },
});
