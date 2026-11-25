import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, createTestContext, type TestContext } from './utils.js';

describe('Auth (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('GET /health es público', async () => {
    const res = await request(ctx.app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', database: 'up' });
  });

  it('rechaza rutas protegidas sin token (401 con formato uniforme)', async () => {
    const res = await request(ctx.app.getHttpServer()).get('/api/categories').expect(401);
    expect(res.body).toMatchObject({
      statusCode: 401,
      error: 'UNAUTHORIZED',
      message: 'Falta el token de acceso',
      path: '/api/categories',
    });
  });

  it('rechaza un token inválido', async () => {
    await request(ctx.app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-jwt')
      .expect(401);
  });

  it('login correcto devuelve un JWT válido (email sin distinguir mayúsculas)', async () => {
    const res = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: ADMIN.email.toUpperCase(), password: ADMIN.password })
      .expect(200);

    expect(res.body).toMatchObject({
      accessToken: expect.any(String),
      user: { email: ADMIN.email, name: ADMIN.name },
    });

    const me = await request(ctx.app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${res.body.accessToken}`)
      .expect(200);
    expect(me.body).toMatchObject({ email: ADMIN.email, name: ADMIN.name });
  });

  it('login con contraseña incorrecta devuelve 401 genérico', async () => {
    const res = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: ADMIN.email, password: 'wrong-password' })
      .expect(401);
    expect(res.body.message).toBe('Correo o contraseña incorrectos');
  });

  it('login con datos inválidos devuelve 400 con details', async () => {
    const res = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'not-an-email' })
      .expect(400);
    expect(res.body.details).toEqual(
      expect.arrayContaining([
        { field: 'email', message: 'El correo electrónico no es válido' },
        { field: 'password', message: 'La contraseña es obligatoria' },
      ]),
    );
  });
});
