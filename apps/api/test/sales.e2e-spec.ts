import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestContext, type TestContext } from './utils.js';

describe('Sales (e2e)', () => {
  let ctx: TestContext;
  let shoes: { id: string };
  let boots: { id: string };
  let retired: { id: string };

  beforeAll(async () => {
    ctx = await createTestContext();
    const brand = await ctx.prisma.brand.create({ data: { name: 'Marca ventas' } });
    const product = (name: string, price: number, status: 'ACTIVE' | 'INACTIVE' = 'ACTIVE') =>
      ctx.prisma.product.create({
        data: { name, price, status, gender: 'UNISEX', brandId: brand.id },
      });
    shoes = await product('Tenis', 699.5);
    boots = await product('Botas', 1899);
    retired = await product('Descontinuado', 10, 'INACTIVE');
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('genera una venta: une ítems repetidos y calcula el total en el servidor', async () => {
    const res = await ctx.api
      .post('/sales', {
        customer: { name: 'Laura Martínez', email: 'Laura@Example.com' },
        paymentMethod: 'CASH',
        items: [
          { productId: shoes.id, quantity: 2 },
          { productId: boots.id, quantity: 1 },
          { productId: shoes.id, quantity: 1 },
        ],
      })
      .expect(201);

    // 3 × 699.50 + 1 × 1899 = 3997.50
    expect(res.body).toMatchObject({
      total: 3997.5,
      itemsCount: 4,
      status: 'PREPARING',
      paymentStatus: 'PAID',
      paymentMethod: 'CASH',
      customer: { name: 'Laura Martínez', email: 'laura@example.com' },
    });
    expect(res.body.orderNumber).toBe(res.body.id.replace(/-/g, '').slice(0, 8).toUpperCase());
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          productId: shoes.id,
          quantity: 3,
          unitPrice: 699.5,
          subtotal: 2098.5,
        }),
        expect.objectContaining({ productId: boots.id, quantity: 1, subtotal: 1899 }),
      ]),
    );
  });

  it('rechaza un total enviado por el cliente (lo calcula el servidor)', async () => {
    await ctx.api
      .post('/sales', {
        customer: { name: 'A', email: 'a@example.com' },
        paymentMethod: 'CARD',
        items: [{ productId: boots.id, quantity: 1 }],
        total: 1,
      })
      .expect(400); // forbidNonWhitelisted: el total no forma parte del contrato
  });

  it('congela el precio: cambiar el producto después no altera la venta', async () => {
    const sale = await ctx.api
      .post('/sales', {
        customer: { name: 'Precio', email: 'precio@example.com' },
        paymentMethod: 'CARD',
        items: [{ productId: boots.id, quantity: 1 }],
      })
      .expect(201);

    await ctx.prisma.product.update({ where: { id: boots.id }, data: { price: 1 } });
    const detail = await ctx.api.get(`/sales/${sale.body.id}`).expect(200);
    expect(detail.body).toMatchObject({ total: 1899, items: [{ unitPrice: 1899 }] });
    await ctx.prisma.product.update({ where: { id: boots.id }, data: { price: 1899 } });
  });

  it('reutiliza el cliente por email y actualiza su nombre', async () => {
    const res = await ctx.api
      .post('/sales', {
        customer: { name: 'Laura M. Pérez', email: 'laura@example.com' },
        paymentMethod: 'TRANSFER',
        items: [{ productId: shoes.id, quantity: 1 }],
      })
      .expect(201);

    expect(res.body.customer.name).toBe('Laura M. Pérez');
    expect(await ctx.prisma.customer.count({ where: { email: 'laura@example.com' } })).toBe(1);
    expect(await ctx.prisma.sale.count({ where: { customerId: res.body.customer.id } })).toBe(2);
  });

  it('rechaza productos inactivos o inexistentes sin crear nada (transacción)', async () => {
    const before = await ctx.prisma.sale.count();
    const customers = await ctx.prisma.customer.count();

    const inactive = await ctx.api
      .post('/sales', {
        customer: { name: 'Nuevo', email: 'nuevo@example.com' },
        paymentMethod: 'CARD',
        items: [
          { productId: shoes.id, quantity: 1 },
          { productId: retired.id, quantity: 1 },
        ],
      })
      .expect(400);
    expect(inactive.body.message).toBe('No se pueden vender productos inactivos: Descontinuado');

    await ctx.api
      .post('/sales', {
        customer: { name: 'Nuevo', email: 'nuevo@example.com' },
        paymentMethod: 'CARD',
        items: [{ productId: '00000000-0000-4000-8000-000000000000', quantity: 1 }],
      })
      .expect(400);

    expect(await ctx.prisma.sale.count()).toBe(before);
    expect(await ctx.prisma.customer.count()).toBe(customers);
  });

  it('valida el body (ítems, cantidad, email y método de pago)', async () => {
    const res = await ctx.api
      .post('/sales', {
        customer: { name: 'X', email: 'no-email' },
        paymentMethod: 'BITCOIN',
        items: [],
      })
      .expect(400);
    expect(res.body.details).toEqual(
      expect.arrayContaining([
        { field: 'customer.email', message: 'El email del cliente no es válido' },
        { field: 'items', message: 'La venta debe tener al menos un producto' },
        { field: 'paymentMethod', message: 'Método de pago inválido' },
      ]),
    );
  });

  it('reporta errores de ítems anidados con su ruta', async () => {
    const res = await ctx.api
      .post('/sales', {
        customer: { name: 'X', email: 'x@example.com' },
        paymentMethod: 'CARD',
        items: [
          { productId: shoes.id, quantity: 1 },
          { productId: shoes.id, quantity: 0 },
        ],
      })
      .expect(400);
    expect(res.body.details).toEqual([
      { field: 'items.1.quantity', message: 'La cantidad mínima es 1' },
    ]);
  });

  it('lista las ventas más recientes primero y busca por cliente', async () => {
    const list = await ctx.api.get('/sales').expect(200);
    expect(list.body.meta.total).toBe(3);
    const dates = list.body.data.map((s: { createdAt: string }) => Date.parse(s.createdAt));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));

    const search = await ctx.api.get('/sales?search=PRECIO@').expect(200);
    expect(search.body.meta.total).toBe(1);
    expect(search.body.data[0].customer.email).toBe('precio@example.com');
  });
});
