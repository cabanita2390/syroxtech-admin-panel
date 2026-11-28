import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { toCsv } from '../src/common/export/csv.js';
import { BusinessCalendar } from '../src/common/time/business-calendar.js';
import { DEFAULT_BUSINESS_TIMEZONE } from '../src/config/env.js';
import { createTestContext, type TestContext } from './utils.js';

const BOM = String.fromCharCode(0xfeff);
/** Filas del CSV sin BOM ni la línea vacía final. */
const lines = (text: string) => text.replace(BOM, '').trimEnd().split('\r\n');

describe('Exportar a CSV (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
    const brand = await ctx.prisma.brand.create({ data: { name: 'Marca CSV' } });
    const product = (name: string, price: number, status: 'ACTIVE' | 'INACTIVE' = 'ACTIVE') =>
      ctx.prisma.product.create({
        data: { name, price, status, gender: 'UNISEX', brandId: brand.id },
      });
    const zapato = await product('Zapato "Clásico", piel', 120.5);
    await product('Bota Ñandú', 300);
    await product('=HYPERLINK("http://x")', 10, 'INACTIVE');

    const sell = (name: string, email: string, quantity: number) =>
      ctx.api
        .post('/sales', {
          customer: { name, email },
          paymentMethod: 'CASH',
          items: [{ productId: zapato.id, quantity }],
        })
        .expect(201);
    await sell('Ana Núñez', 'ana@example.com', 1);
    await sell('Beto', 'beto@example.com', 2);
    await sell('Ana Núñez', 'ana@example.com', 3);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('requiere sesión', async () => {
    await request(ctx.app.getHttpServer()).get('/api/sales/export').expect(401);
    await request(ctx.app.getHttpServer()).get('/api/products/export').expect(401);
  });

  it('ventas: CSV UTF-8 con BOM, nombre de archivo y la búsqueda y el orden del listado', async () => {
    const res = await ctx.api
      .get('/sales/export?search=ana&sortBy=total&sortOrder=desc')
      .expect(200);
    expect(res.headers['content-type']).toBe('text/csv; charset=utf-8');
    // El nombre lleva el día de hoy de la tienda (no el día UTC).
    const today = new BusinessCalendar(DEFAULT_BUSINESS_TIMEZONE).today();
    expect(res.headers['content-disposition']).toBe(`attachment; filename="ventas-${today}.csv"`);
    expect(res.text.startsWith(BOM)).toBe(true);

    const [header, ...rows] = lines(res.text);
    expect(header).toBe(
      'N.º de orden,Fecha,Cliente,Email,Estado,Método de pago,Pago,Unidades,Total',
    );
    expect(rows).toHaveLength(2); // solo las de Ana
    expect(rows[0]).toMatch(/,Ana Núñez,ana@example.com,En Preparación,Efectivo,Pagado,3,361.5$/);
    expect(rows[1]).toMatch(/,120.5$/);
    // Fecha en hora de la tienda (las ventas se acaban de crear: son de hoy).
    const date = rows[0].split(',')[1];
    expect(date.slice(0, 10)).toBe(today);
    expect(date).toHaveLength(16); // AAAA-MM-DD HH:mm
  });

  it('productos: respeta filtros, escapa comillas y comas y neutraliza fórmulas', async () => {
    const all = lines((await ctx.api.get('/products/export?sortBy=price').expect(200)).text);
    expect(all).toHaveLength(4);
    // ' antepuesto: Excel no la ejecuta (y entre comillas porque contiene comillas).
    expect(all[1]).toMatch(/^"'=HYPERLINK\(""http:\/\/x""\)",/);
    expect(all[2]).toMatch(/^"Zapato ""Clásico"", piel",,Marca CSV,,Unisex,120.5,Activo,/);
    expect(all[3]).toMatch(/^Bota Ñandú,/);

    const active = lines((await ctx.api.get('/products/export?status=ACTIVE').expect(200)).text);
    expect(active.slice(1).map((row) => row.split(',')[0])).toEqual([
      'Bota Ñandú',
      '"Zapato ""Clásico""',
    ]);
  });

  it('valida los parámetros igual que el listado', async () => {
    await ctx.api.get('/sales/export?sortBy=password').expect(400);
    await ctx.api.get('/products/export?status=BORRADO').expect(400);
  });

  it('toCsv: vacíos, números negativos y saltos de línea', () => {
    const csv = toCsv(
      [
        { header: 'a', value: (row: { a: string | null; n: number }) => row.a },
        { header: 'n', value: (row) => row.n },
      ],
      [
        { a: null, n: -5 },
        { a: 'línea 1\nlínea 2', n: 0 },
      ],
    );
    expect(csv).toBe(`${BOM}a,n\r\n,-5\r\n"línea 1\nlínea 2",0\r\n`);
  });
});
