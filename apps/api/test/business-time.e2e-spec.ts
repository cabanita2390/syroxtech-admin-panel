import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BusinessCalendar,
  BusinessCalendarService,
  isValidTimeZone,
  parseDay,
} from '../src/common/time/business-calendar.js';
import { validateEnv } from '../src/config/env.js';
import { createTestContext, type TestContext } from './utils.js';

const HOUR = 3_600_000;

describe('Zona horaria del negocio', () => {
  describe('BusinessCalendar', () => {
    const bogota = new BusinessCalendar('America/Bogota'); // UTC-5, sin horario de verano

    it('una venta a las 23:30 en Bogotá es de ese día, aunque en UTC ya sea el siguiente', () => {
      const sale = new Date('2026-11-28T04:30:00.000Z'); // 27-nov 23:30 en Bogotá
      expect(bogota.dayOf(sale)).toBe('2026-11-27');
      expect(new BusinessCalendar('UTC').dayOf(sale)).toBe('2026-11-28');
      expect(bogota.formatDateTime(sale)).toBe('2026-11-27 23:30');
    });

    it('inicio del día y rangos [from, to) en hora local', () => {
      expect(bogota.startOfDay('2026-11-27').toISOString()).toBe('2026-11-27T05:00:00.000Z');
      expect(
        new BusinessCalendar('America/Mexico_City').startOfDay('2026-11-27').toISOString(),
      ).toBe('2026-11-27T06:00:00.000Z');
      expect(bogota.range('2026-11-01', '2026-11-30')).toEqual({
        from: new Date('2026-11-01T05:00:00.000Z'),
        to: new Date('2026-12-01T05:00:00.000Z'),
        desde: '2026-11-01',
        hasta: '2026-11-30',
      });
    });

    it('"últimos 30 días" son 30 días de calendario locales, hoy incluido', () => {
      const now = new Date('2026-11-28T04:30:00.000Z'); // todavía 27-nov en Bogotá
      const range = bogota.lastDays(30, now);
      expect(range).toMatchObject({ desde: '2026-10-29', hasta: '2026-11-27' });
      expect(range.from.toISOString()).toBe('2026-10-29T05:00:00.000Z');
      expect(bogota.daysBetween(range.desde, range.hasta)).toHaveLength(30);
    });

    it('respeta el horario de verano y los cambios de mes y año', () => {
      const newYork = new BusinessCalendar('America/New_York');
      expect(newYork.startOfDay('2026-03-08').toISOString()).toBe('2026-03-08T05:00:00.000Z'); // EST
      expect(newYork.startOfDay('2026-03-09').toISOString()).toBe('2026-03-09T04:00:00.000Z'); // EDT
      expect(bogota.addDays('2026-12-31', 1)).toBe('2027-01-01');
      expect(bogota.addDays('2026-03-01', -1)).toBe('2026-02-28');
    });

    it('valida zonas y fechas', () => {
      expect(isValidTimeZone('America/Lima')).toBe(true);
      expect(isValidTimeZone('Marte/Olympus')).toBe(false);
      expect(() => new BusinessCalendar('Marte/Olympus')).toThrow(/Zona horaria inválida/);
      expect(() => parseDay('2026-02-30')).toThrow(/Fecha inválida/);
      expect(() =>
        validateEnv({
          DATABASE_URL: 'postgresql://x',
          JWT_SECRET: 'x'.repeat(32),
          BUSINESS_TIMEZONE: 'Marte/Olympus',
        }),
      ).toThrow(/BUSINESS_TIMEZONE/);
      expect(
        validateEnv({ DATABASE_URL: 'postgresql://x', JWT_SECRET: 'x'.repeat(32) })
          .BUSINESS_TIMEZONE,
      ).toBe('America/Mexico_City');
    });
  });

  describe('dashboard en hora de Bogotá (e2e)', () => {
    const bogota = new BusinessCalendar('America/Bogota');
    let ctx: TestContext;

    beforeAll(async () => {
      ctx = await createTestContext((builder) =>
        builder.overrideProvider(BusinessCalendarService).useValue(bogota),
      );
    });
    afterAll(async () => {
      await ctx.app.close();
    });

    it('cada venta cae en su día local y el período empieza a las 00:00 locales', async () => {
      const brand = await ctx.prisma.brand.create({ data: { name: 'Marca TZ' } });
      const product = await ctx.prisma.product.create({
        data: { name: 'Tenis TZ', price: 100, gender: 'UNISEX', brandId: brand.id },
      });
      const sellAt = async (createdAt: Date) => {
        const res = await ctx.api
          .post('/sales', {
            customer: { name: 'Cliente TZ', email: 'tz@example.com' },
            paymentMethod: 'CASH',
            items: [{ productId: product.id, quantity: 1 }],
          })
          .expect(201);
        await ctx.prisma.sale.update({ where: { id: res.body.id }, data: { createdAt } });
      };

      const today = bogota.today();
      const yesterday = bogota.addDays(today, -1);
      const firstDay = bogota.addDays(today, -29);
      // Ayer 23:30 y ayer 00:30 hora local: las dos son de ayer (en UTC, la primera es de hoy).
      await sellAt(new Date(bogota.startOfDay(yesterday).getTime() + 23.5 * HOUR));
      await sellAt(new Date(bogota.startOfDay(yesterday).getTime() + 0.5 * HOUR));
      // Primer día del período a las 00:10: cuenta. El día anterior a las 23:50: no cuenta.
      await sellAt(new Date(bogota.startOfDay(firstDay).getTime() + HOUR / 6));
      await sellAt(new Date(bogota.startOfDay(firstDay).getTime() - HOUR / 6));

      const res = await ctx.api.get('/dashboard/summary').expect(200);
      const daily = res.body.daily as { date: string; salesCount: number; revenue: number }[];
      expect(daily).toHaveLength(30);
      expect(daily[0]).toEqual({ date: firstDay, salesCount: 1, revenue: 100 });
      expect(daily.at(-2)).toEqual({ date: yesterday, salesCount: 2, revenue: 200 });
      expect(daily.at(-1)).toEqual({ date: today, salesCount: 0, revenue: 0 });
      expect(new Date(res.body.periodStart).toISOString()).toBe(
        bogota.startOfDay(firstDay).toISOString(),
      );
      expect(res.body.period).toEqual({ salesCount: 3, revenue: 300, averageTicket: 100 });
      expect(res.body.allTime.salesCount).toBe(4);
    });
  });
});
