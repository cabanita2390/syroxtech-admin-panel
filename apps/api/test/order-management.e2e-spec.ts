import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestContext, type TestContext } from './utils.js';

describe('Gestionar Orden (e2e)', () => {
  let ctx: TestContext;
  let productId: string;

  /** Crea una venta nueva (estado inicial PREPARING) y devuelve su id. */
  const newSale = async () => {
    const res = await ctx.api
      .post('/sales', {
        customer: { name: 'Cliente Orden', email: 'orden@example.com' },
        paymentMethod: 'CARD',
        items: [{ productId, quantity: 1 }],
      })
      .expect(201);
    return res.body.id as string;
  };

  beforeAll(async () => {
    ctx = await createTestContext();
    const brand = await ctx.prisma.brand.create({ data: { name: 'Marca Orden' } });
    const product = await ctx.prisma.product.create({
      data: { name: 'Tenis Orden', price: 100, gender: 'UNISEX', brandId: brand.id },
    });
    productId = product.id;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('una venta nueva no tiene historial y puede enviarse o cancelarse', async () => {
    const id = await newSale();
    const res = await ctx.api.get(`/sales/${id}`).expect(200);
    expect(res.body.status).toBe('PREPARING');
    expect(res.body.history).toEqual([]);
    expect(res.body.allowedTransitions).toEqual(['SHIPPED', 'CANCELLED']);
  });

  it('flujo completo: En Preparación → Enviado → Entregado, con nota, usuario e historial', async () => {
    const id = await newSale();

    const shipped = await ctx.api
      .patch(`/sales/${id}/status`, { status: 'SHIPPED', note: '  Guía 123 de DHL  ' })
      .expect(200);
    expect(shipped.body.status).toBe('SHIPPED');
    expect(shipped.body.allowedTransitions).toEqual(['DELIVERED', 'CANCELLED']);

    const delivered = await ctx.api
      .patch(`/sales/${id}/status`, { status: 'DELIVERED', note: '' })
      .expect(200);
    expect(delivered.body.status).toBe('DELIVERED');
    expect(delivered.body.allowedTransitions).toEqual([]);
    expect(delivered.body.history).toEqual([
      expect.objectContaining({
        fromStatus: 'PREPARING',
        toStatus: 'SHIPPED',
        note: 'Guía 123 de DHL', // recortada
        user: expect.objectContaining({ name: 'E2E Admin' }),
      }),
      expect.objectContaining({ fromStatus: 'SHIPPED', toStatus: 'DELIVERED', note: null }),
    ]);
    expect(Date.parse(delivered.body.history[0].createdAt)).not.toBeNaN();

    // El listado refleja el estado nuevo.
    const list = await ctx.api.get('/sales?search=orden').expect(200);
    expect(list.body.data.find((sale: { id: string }) => sale.id === id).status).toBe('DELIVERED');
  });

  it('cancelar desde En Preparación o Enviado; los estados finales no cambian (409)', async () => {
    const fromPreparing = await newSale();
    await ctx.api.patch(`/sales/${fromPreparing}/status`, { status: 'CANCELLED' }).expect(200);
    const blocked = await ctx.api
      .patch(`/sales/${fromPreparing}/status`, { status: 'SHIPPED' })
      .expect(409);
    expect(blocked.body.message).toBe('No se puede pasar una venta de "Cancelado" a "Enviado"');

    const fromShipped = await newSale();
    await ctx.api.patch(`/sales/${fromShipped}/status`, { status: 'SHIPPED' }).expect(200);
    await ctx.api.patch(`/sales/${fromShipped}/status`, { status: 'CANCELLED' }).expect(200);

    const delivered = await newSale();
    await ctx.api.patch(`/sales/${delivered}/status`, { status: 'SHIPPED' }).expect(200);
    await ctx.api.patch(`/sales/${delivered}/status`, { status: 'DELIVERED' }).expect(200);
    await ctx.api.patch(`/sales/${delivered}/status`, { status: 'CANCELLED' }).expect(409);
  });

  it('rechaza saltos, el mismo estado, volver atrás y estados inválidos', async () => {
    const id = await newSale();
    // Saltar Enviado.
    await ctx.api.patch(`/sales/${id}/status`, { status: 'DELIVERED' }).expect(409);
    const same = await ctx.api.patch(`/sales/${id}/status`, { status: 'PREPARING' }).expect(409);
    expect(same.body.message).toBe('La venta ya está en "En Preparación"');

    await ctx.api.patch(`/sales/${id}/status`, { status: 'SHIPPED' }).expect(200);
    await ctx.api.patch(`/sales/${id}/status`, { status: 'PREPARING' }).expect(409);

    await ctx.api.patch(`/sales/${id}/status`, { status: 'PERDIDO' }).expect(400);
    await ctx.api
      .patch(`/sales/${id}/status`, { status: 'DELIVERED', note: 'x'.repeat(501) })
      .expect(400);

    // Los rechazos no dejan rastro en el historial.
    const detail = await ctx.api.get(`/sales/${id}`).expect(200);
    expect(detail.body.history).toHaveLength(1);
  });

  it('cambios simultáneos: solo uno gana y el otro recibe 409 (no se pisa)', async () => {
    const id = await newSale();
    const results = await Promise.all([
      ctx.api.patch(`/sales/${id}/status`, { status: 'SHIPPED' }),
      ctx.api.patch(`/sales/${id}/status`, { status: 'CANCELLED' }),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    const detail = await ctx.api.get(`/sales/${id}`).expect(200);
    expect(detail.body.history).toHaveLength(1);
    expect(detail.body.history[0].toStatus).toBe(detail.body.status);
  });

  it('404 si la venta no existe y 401 sin sesión', async () => {
    await ctx.api
      .patch('/sales/00000000-0000-4000-8000-000000000000/status', { status: 'SHIPPED' })
      .expect(404);
    const id = await newSale();
    await request(ctx.app.getHttpServer())
      .patch(`/api/sales/${id}/status`)
      .send({ status: 'SHIPPED' })
      .expect(401);
  });

  it('una venta cancelada deja de contar en las métricas', async () => {
    const before = await ctx.api.get('/dashboard/summary').expect(200);
    const id = await newSale();
    const after = await ctx.api.get('/dashboard/summary').expect(200);
    expect(after.body.period.salesCount).toBe(before.body.period.salesCount + 1);
    await ctx.api.patch(`/sales/${id}/status`, { status: 'CANCELLED' }).expect(200);
    const cancelled = await ctx.api.get('/dashboard/summary').expect(200);
    expect(cancelled.body.period).toEqual(before.body.period);
  });
});
