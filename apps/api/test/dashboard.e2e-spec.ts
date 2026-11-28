import request from 'supertest';
import { BusinessCalendar } from '../src/common/time/business-calendar.js';
import { DEFAULT_BUSINESS_TIMEZONE } from '../src/config/env.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestContext, type TestContext } from './utils.js';

describe('Dashboard (e2e)', () => {
  let ctx: TestContext;
  let runner: { id: string };
  let socks: { id: string };

  const sell = async (items: { productId: string; quantity: number }[]) => {
    const res = await ctx.api
      .post('/sales', {
        customer: { name: 'Cliente Dashboard', email: 'dashboard@example.com' },
        paymentMethod: 'CARD',
        items,
      })
      .expect(201);
    return res.body as { id: string };
  };

  beforeAll(async () => {
    ctx = await createTestContext();
    const brand = await ctx.prisma.brand.create({ data: { name: 'Marca dashboard' } });
    const product = (name: string, price: number) =>
      ctx.prisma.product.create({ data: { name, price, gender: 'UNISEX', brandId: brand.id } });
    runner = await product('Runner', 100);
    socks = await product('Calcetas', 50);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('requiere sesión y valida el rango de días', async () => {
    await request(ctx.app.getHttpServer()).get('/api/dashboard/summary').expect(401);
    await ctx.api.get('/dashboard/summary?days=0').expect(400);
    await ctx.api.get('/dashboard/summary?days=366').expect(400);
  });

  it('sin ventas devuelve ceros y listas vacías', async () => {
    const res = await ctx.api.get('/dashboard/summary').expect(200);
    expect(res.body).toMatchObject({
      periodDays: 30,
      period: { salesCount: 0, revenue: 0, averageTicket: 0 },
      allTime: { salesCount: 0, revenue: 0, averageTicket: 0 },
      recentSales: [],
      topProducts: [],
    });
  });

  it('calcula métricas, ventas recientes y más vendidos', async () => {
    await sell([
      { productId: runner.id, quantity: 2 },
      { productId: socks.id, quantity: 1 },
    ]); // 250, pagada
    await sell([{ productId: socks.id, quantity: 3 }]); // 150, pagada
    const cancelled = await sell([{ productId: runner.id, quantity: 10 }]); // no cuenta
    const old = await sell([{ productId: socks.id, quantity: 1 }]); // 50, hace 60 días
    const pending = await sell([{ productId: runner.id, quantity: 1 }]); // 100, sin pagar

    await ctx.prisma.sale.update({ where: { id: cancelled.id }, data: { status: 'CANCELLED' } });
    await ctx.prisma.sale.update({
      where: { id: old.id },
      data: { createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) },
    });
    await ctx.prisma.sale.update({
      where: { id: pending.id },
      data: { paymentStatus: 'PENDING' },
    });

    const res = await ctx.api.get('/dashboard/summary').expect(200);
    // Ventas: no canceladas. Ingresos: solo pagadas. Ticket = ingresos / ventas pagadas.
    expect(res.body.period).toEqual({ salesCount: 3, revenue: 400, averageTicket: 200 });
    expect(res.body.allTime).toEqual({ salesCount: 4, revenue: 450, averageTicket: 150 });

    expect(res.body.recentSales).toHaveLength(5);
    expect(res.body.recentSales[0].id).toBe(pending.id);
    expect(res.body.recentSales[0]).toHaveProperty('orderNumber');

    // Por unidades, sin la venta cancelada: Calcetas 5 u. ($250) y Runner 3 u. ($300).
    expect(res.body.topProducts).toEqual([
      expect.objectContaining({
        productId: socks.id,
        name: 'Calcetas',
        unitsSold: 5,
        revenue: 250,
      }),
      expect.objectContaining({ productId: runner.id, name: 'Runner', unitsSold: 3, revenue: 300 }),
    ]);

    // Con un período de 90 días entra la venta antigua.
    const quarter = await ctx.api.get('/dashboard/summary?days=90').expect(200);
    expect(quarter.body.period).toEqual(res.body.allTime);

    // Serie diaria: un punto por día (UTC) hasta hoy, días sin ventas en 0, y suma
    // exactamente lo mismo que las tarjetas del período.
    type Day = { date: string; salesCount: number; revenue: number };
    const daily = res.body.daily as Day[];
    const today = new BusinessCalendar(DEFAULT_BUSINESS_TIMEZONE).today();
    expect(daily).toHaveLength(30); // 30 días de calendario, hoy incluido
    expect(daily.at(-1)).toEqual({ date: today, salesCount: 3, revenue: 400 });
    expect(daily.slice(0, -1).every((day) => day.salesCount === 0 && day.revenue === 0)).toBe(true);
    const sum = (days: Day[], key: 'salesCount' | 'revenue') =>
      days.reduce((total, day) => total + day[key], 0);
    expect(sum(daily, 'revenue')).toBe(res.body.period.revenue);
    expect(sum(daily, 'salesCount')).toBe(res.body.period.salesCount);
    const quarterDaily = quarter.body.daily as Day[];
    expect(sum(quarterDaily, 'revenue')).toBe(450);
    expect(new Set(quarterDaily.map((day) => day.date)).size).toBe(quarterDaily.length);
  });
});
