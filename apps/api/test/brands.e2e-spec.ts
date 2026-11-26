import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestContext, type TestContext } from './utils.js';

describe('Brands (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('crea una marca y rechaza un nombre duplicado con 409', async () => {
    const created = await ctx.api.post('/brands', { name: 'Adidas' }).expect(201);
    expect(created.body).toMatchObject({ name: 'Adidas', productsCount: 0 });

    const duplicate = await ctx.api.post('/brands', { name: ' Adidas ' }).expect(409);
    expect(duplicate.body).toMatchObject({
      statusCode: 409,
      message: 'Ya existe una marca con ese nombre',
    });
  });

  it('compara el nombre sin distinguir mayúsculas', async () => {
    const reebok = await ctx.api.post('/brands', { name: 'Reebok' }).expect(201);
    await ctx.api.post('/brands', { name: 'REEBOK' }).expect(409);
    // Cambiar solo las mayúsculas de la propia marca sí está permitido.
    await ctx.api.patch(`/brands/${reebok.body.id}`, { name: 'reebok' }).expect(200);
    await ctx.api.delete(`/brands/${reebok.body.id}`).expect(204);
  });

  it('la BD también impide duplicados sin distinguir mayúsculas (carrera entre escrituras)', async () => {
    // Directo con Prisma, sin la validación previa del servicio.
    await ctx.prisma.brand.create({ data: { name: 'Fila' } });
    await expect(ctx.prisma.brand.create({ data: { name: 'FILA' } })).rejects.toMatchObject({
      code: 'P2002',
    });
  });

  it('rechaza con 409 renombrar a un nombre que ya existe', async () => {
    const nike = await ctx.api.post('/brands', { name: 'Nike' }).expect(201);
    await ctx.api.patch(`/brands/${nike.body.id}`, { name: 'Adidas' }).expect(409);
  });

  it('bloquea con 409 eliminar una marca con productos', async () => {
    const brand = await ctx.api.post('/brands', { name: 'Puma' }).expect(201);
    await ctx.prisma.product.create({
      data: { name: 'P', gender: 'MEN', price: 1, brandId: brand.body.id },
    });

    const res = await ctx.api.delete(`/brands/${brand.body.id}`).expect(409);
    expect(res.body.message).toMatch(/tiene 1 producto/);
  });

  it('ordena por cantidad de productos', async () => {
    const res = await ctx.api.get('/brands?sortBy=productsCount&sortOrder=desc').expect(200);
    expect(res.body.data[0]).toMatchObject({ name: 'Puma', productsCount: 1 });
    expect(res.body.meta.total).toBe(4); // Adidas, Fila, Nike, Puma
  });
});
