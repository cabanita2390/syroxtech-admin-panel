import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

export const ADMIN = { email: 'e2e@admin.com', password: 'E2e-Password1', name: 'E2E Admin' };

export interface TestContext {
  app: INestApplication<App>;
  prisma: PrismaService;
  /** Cliente HTTP con el token del admin ya puesto. */
  api: ReturnType<typeof authed>;
}

/**
 * Levanta la misma app que main.ts (prefijo, pipes, filtro) sobre la base de pruebas limpia.
 * `configure` permite reemplazar providers (por ejemplo, el proveedor de IA por uno simulado).
 */
export async function createTestContext(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
): Promise<TestContext> {
  const moduleRef = await configure(Test.createTestingModule({ imports: [AppModule] })).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: false });
  configureApp(app);
  await app.init();

  const prisma = app.get(PrismaService);
  await resetDatabase(prisma);

  const login = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: ADMIN.email, password: ADMIN.password })
    .expect(200);

  return { app, prisma, api: authed(app, (login.body as { accessToken: string }).accessToken) };
}

/** Vacía todas las tablas y crea el usuario admin de los tests. */
export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE sale_status_changes, sale_items, sales, customers, products, categories, brands, users RESTART IDENTITY CASCADE',
  );
  await prisma.user.create({
    data: {
      email: ADMIN.email,
      name: ADMIN.name,
      passwordHash: await bcrypt.hash(ADMIN.password, 4),
    },
  });
}

function authed(app: INestApplication<App>, token: string) {
  const server = app.getHttpServer();
  const auth = { Authorization: `Bearer ${token}` };
  return {
    get: (url: string) => request(server).get(`/api${url}`).set(auth),
    post: (url: string, body?: object) =>
      request(server)
        .post(`/api${url}`)
        .set(auth)
        .send(body ?? {}),
    patch: (url: string, body: object) => request(server).patch(`/api${url}`).set(auth).send(body),
    delete: (url: string) => request(server).delete(`/api${url}`).set(auth),
  };
}
