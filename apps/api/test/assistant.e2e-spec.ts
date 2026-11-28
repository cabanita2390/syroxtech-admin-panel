import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AssistantRateLimiter } from '../src/modules/assistant/assistant-rate-limiter.js';
import { AssistantToolsService, parsePeriod } from '../src/modules/assistant/assistant-tools.js';
import {
  LLM_PROVIDER,
  type LlmProvider,
  type LlmRunInput,
} from '../src/modules/assistant/llm/llm-provider.js';
import { BusinessCalendar } from '../src/common/time/business-calendar.js';
import { DEFAULT_BUSINESS_TIMEZONE, validateEnv } from '../src/config/env.js';
import { createTestContext, type TestContext } from './utils.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Mismo calendario que el API (zona por defecto): "hoy" es el día de la tienda, no el UTC. */
const calendar = new BusinessCalendar(DEFAULT_BUSINESS_TIMEZONE);
const today = calendar.today();
const daysAgo = (days: number) => calendar.addDays(today, -days);

/**
 * Proveedor simulado: el mensaje del usuario es un "guion" JSON con las herramientas a
 * llamar; responde con el resultado de cada una. Así se prueba el flujo completo
 * (endpoint → herramientas → servicios → BD) sin llamar a OpenAI.
 */
class ScriptedProvider implements LlmProvider {
  readonly model = 'simulado';
  fail = false;
  lastInput?: LlmRunInput;

  async run(input: LlmRunInput) {
    this.lastInput = input;
    if (this.fail) throw new Error('proveedor caído');
    const script = JSON.parse(input.messages.at(-1)!.content) as {
      calls?: { name: string; arguments: object }[];
    };
    const outputs: unknown[] = [];
    for (const call of script.calls ?? []) {
      outputs.push(
        JSON.parse(
          await input.executeTool({ name: call.name, arguments: JSON.stringify(call.arguments) }),
        ),
      );
    }
    return { text: JSON.stringify(outputs), usage: { inputTokens: 10, outputTokens: 5 } };
  }
}

/** Datos: 2 productos activos y 1 inactivo; ventas pagadas, pendiente, cancelada y antigua. */
async function seed(ctx: TestContext) {
  const brand = await ctx.prisma.brand.create({ data: { name: 'Marca IA' } });
  const category = await ctx.prisma.category.create({ data: { name: 'Categoría IA' } });
  const product = (name: string, price: number, status: 'ACTIVE' | 'INACTIVE' = 'ACTIVE') =>
    ctx.prisma.product.create({
      data: { name, price, gender: 'UNISEX', status, brandId: brand.id, categoryId: category.id },
    });
  const runner = await product('Runner IA', 100);
  const sandal = await product('Sandalia IA', 40);
  await product('Retro IA', 80, 'INACTIVE');

  const sell = async (
    email: string,
    items: { productId: string; quantity: number }[],
    paymentMethod = 'CARD',
  ) => {
    const res = await ctx.api
      .post('/sales', { customer: { name: email.split('@')[0], email }, paymentMethod, items })
      .expect(201);
    return (res.body as { id: string }).id;
  };
  await sell('ana@example.com', [{ productId: runner.id, quantity: 2 }]); // 200
  await sell('ana@example.com', [{ productId: sandal.id, quantity: 1 }], 'CASH'); // 40
  await sell('beto@example.com', [{ productId: runner.id, quantity: 1 }]); // 100
  const cancelled = await sell('beto@example.com', [{ productId: runner.id, quantity: 9 }]);
  const pending = await sell('caro@example.com', [{ productId: sandal.id, quantity: 5 }]);
  const old = await sell('caro@example.com', [{ productId: runner.id, quantity: 3 }]); // 300

  await ctx.prisma.sale.update({ where: { id: cancelled }, data: { status: 'CANCELLED' } });
  await ctx.prisma.sale.update({ where: { id: pending }, data: { paymentStatus: 'PENDING' } });
  await ctx.prisma.sale.update({
    where: { id: old },
    data: { createdAt: new Date(Date.now() - 60 * DAY_MS) },
  });
  return { brand, category, runner, sandal };
}

describe('Asistente de IA (e2e)', () => {
  describe('sin clave configurada', () => {
    let ctx: TestContext;
    beforeAll(async () => {
      ctx = await createTestContext();
    });
    afterAll(async () => {
      await ctx.app.close();
    });

    it('requiere sesión', async () => {
      await request(ctx.app.getHttpServer()).get('/api/assistant/status').expect(401);
      await request(ctx.app.getHttpServer()).post('/api/assistant/chat').expect(401);
    });

    it('informa que está deshabilitado y responde 503 con un mensaje claro', async () => {
      const status = await ctx.api.get('/assistant/status').expect(200);
      expect(status.body).toMatchObject({ enabled: false, usage: { dailyLimit: 20 } });

      const res = await ctx.api
        .post('/assistant/chat', { messages: [{ role: 'user', content: 'Hola' }] })
        .expect(503);
      expect((res.body as { message: string }).message).toMatch(/no está disponible/);
    });
  });

  describe('herramientas de lectura (datos reales de la BD)', () => {
    let ctx: TestContext;
    let tools: AssistantToolsService;
    let data: Awaited<ReturnType<typeof seed>>;
    const run = async (name: string, args: object) =>
      JSON.parse(await tools.execute(name, JSON.stringify(args), { proposals: [] })) as Record<
        string,
        unknown
      >;

    beforeAll(async () => {
      ctx = await createTestContext();
      tools = ctx.app.get(AssistantToolsService);
      data = await seed(ctx);
    });
    afterAll(async () => {
      await ctx.app.close();
    });

    it('resumen_ventas: mismas reglas que el dashboard (sin canceladas; ingresos solo pagados)', async () => {
      const last30 = await run('resumen_ventas', { desde: null, hasta: null });
      expect(last30).toMatchObject({
        periodo: { desde: daysAgo(29), hasta: today },
        ventas: 4, // 3 pagadas + 1 pendiente
        ingresos: 340,
        ticketPromedio: 113.33,
        ventasCanceladas: 1,
        ventasSinPagar: 1,
      });
      const allTime = await run('resumen_ventas', { desde: daysAgo(90), hasta: today });
      expect(allTime).toMatchObject({ ventas: 5, ingresos: 640 });
    });

    it('productos_mas_vendidos y productos_con_pocas_ventas (solo activos)', async () => {
      const top = await run('productos_mas_vendidos', { desde: null, hasta: null, limite: 5 });
      expect(top.productos).toEqual([
        expect.objectContaining({ nombre: 'Sandalia IA', unidades: 6 }),
        expect.objectContaining({ nombre: 'Runner IA', unidades: 3, ingresos: 300 }),
      ]);
      const slow = await run('productos_con_pocas_ventas', {
        desde: today,
        hasta: today,
        limite: null,
      });
      const names = (slow.productos as { nombre: string }[]).map((p) => p.nombre);
      expect(names).not.toContain('Retro IA'); // inactivo
      expect(names).toEqual(['Runner IA', 'Sandalia IA']);
    });

    it('comparar_periodos y mejores_clientes', async () => {
      const cmp = await run('comparar_periodos', {
        a_desde: daysAgo(29),
        a_hasta: today,
        b_desde: daysAgo(89),
        b_hasta: daysAgo(30),
      });
      expect(cmp).toMatchObject({
        a: { revenue: 340 },
        b: { revenue: 300, salesCount: 1 },
        variacionPorcentual: { ingresos: 13.3 },
      });
      const clients = await run('mejores_clientes', { desde: daysAgo(90), hasta: null, limite: 2 });
      expect(clients.clientes).toEqual([
        expect.objectContaining({ email: 'caro@example.com', gastado: 300, compras: 1 }),
        expect.objectContaining({ email: 'ana@example.com', gastado: 240, compras: 2 }),
      ]);
    });

    it('buscar_productos y listar_marcas_y_categorias devuelven ids válidos', async () => {
      const found = await run('buscar_productos', { texto: 'runner' });
      expect(found).toMatchObject({
        total: 1,
        productos: [{ id: data.runner.id, marca: 'Marca IA' }],
      });
      const catalog = await run('listar_marcas_y_categorias', {});
      expect(catalog).toMatchObject({
        marcas: [{ id: data.brand.id, nombre: 'Marca IA' }],
        categorias: [{ id: data.category.id, padre: null }],
      });
    });

    it('resumen_catalogo: totales, activos e inactivos, agrupaciones y precios de los activos', async () => {
      expect(await run('resumen_catalogo', {})).toEqual({
        productos: { total: 3, activos: 2, inactivos: 1 },
        porCategoria: [{ categoria: 'Categoría IA', total: 3, activos: 2 }],
        porMarca: [{ marca: 'Marca IA', total: 3, activos: 2 }],
        porGenero: [{ genero: 'UNISEX', total: 3 }],
        preciosDeActivos: {
          minimo: 40,
          maximo: 100,
          promedio: 70,
          masBarato: { nombre: 'Sandalia IA', precio: 40 },
          masCaro: { nombre: 'Runner IA', precio: 100 }, // Retro IA ($80) está inactivo
        },
      });
    });

    it('resumen_clientes: compradores, nuevos y recurrentes del período (sin canceladas)', async () => {
      expect(await run('resumen_clientes', { desde: null, hasta: null })).toEqual({
        periodo: { desde: daysAgo(29), hasta: today },
        clientesRegistrados: 3,
        compraronEnElPeriodo: 3,
        nuevos: 2, // caro ya había comprado hace 60 días
        repitieronCompra: 1, // ana
      });
    });

    it('ultimas_ventas: recientes, filtro por estado y conteo por estado', async () => {
      const latest = await run('ultimas_ventas', { estado: null, limite: 2 });
      expect(latest.conteoPorEstado).toEqual({
        PREPARING: 5,
        SHIPPED: 0,
        DELIVERED: 0,
        CANCELLED: 1,
      });
      expect(latest.ventas).toHaveLength(2);
      expect((latest.ventas as { orden: string }[])[0].orden).toMatch(/^[0-9A-F]{8}$/);

      const cancelled = await run('ultimas_ventas', { estado: 'CANCELLED', limite: null });
      expect(cancelled.ventas).toEqual([
        expect.objectContaining({ email: 'beto@example.com', estado: 'CANCELLED', total: 900 }),
      ]);
      expect(await run('ultimas_ventas', { estado: 'PERDIDA', limite: null })).toEqual({
        error: 'estado debe ser uno de: PREPARING, SHIPPED, DELIVERED, CANCELLED',
      });
    });

    it('ventas_por_marca_y_categoria: unidades sin canceladas e ingresos solo pagados', async () => {
      expect(await run('ventas_por_marca_y_categoria', { desde: null, hasta: null })).toEqual({
        periodo: { desde: daysAgo(29), hasta: today },
        porMarca: [{ marca: 'Marca IA', unidades: 9, ingresos: 340 }],
        porCategoria: [{ categoria: 'Categoría IA', unidades: 9, ingresos: 340 }],
      });
    });

    it('argumentos inválidos vuelven al modelo como error, sin romper', async () => {
      expect(await run('resumen_ventas', { desde: '27-11-2026', hasta: null })).toEqual({
        error: 'desde debe tener el formato YYYY-MM-DD',
      });
      expect(await run('no_existe', {})).toEqual({ error: 'Herramienta desconocida: no_existe' });
      expect(() => parsePeriod(today, daysAgo(1), calendar)).toThrow(/posterior/);
    });
  });

  describe('chat con proveedor simulado', () => {
    let ctx: TestContext;
    let provider: ScriptedProvider;
    let data: Awaited<ReturnType<typeof seed>>;
    const chat = (calls: { name: string; arguments: object }[]) =>
      ctx.api.post('/assistant/chat', {
        messages: [
          { role: 'user', content: 'pregunta anterior' },
          { role: 'assistant', content: 'respuesta anterior' },
          { role: 'user', content: JSON.stringify({ calls }) },
        ],
      });

    beforeAll(async () => {
      provider = new ScriptedProvider();
      ctx = await createTestContext((builder) =>
        builder.overrideProvider(LLM_PROVIDER).useValue(provider),
      );
      data = await seed(ctx);
    });
    afterAll(async () => {
      await ctx.app.close();
    });

    it('responde con datos de las herramientas y envía instrucciones y herramientas al modelo', async () => {
      const res = await chat([{ name: 'resumen_ventas', arguments: { desde: null, hasta: null } }]);
      expect(res.status).toBe(200);
      const body = res.body as { reply: string; proposals: unknown[]; usage: object };
      expect(JSON.parse(body.reply)).toEqual([expect.objectContaining({ ingresos: 340 })]);
      expect(body.proposals).toEqual([]);
      expect(body.usage).toEqual({ remainingToday: 19, dailyLimit: 20 });
      expect(provider.lastInput?.system).toContain(`Hoy es ${today}`);
      // El nombre de la marca blanca (STORE_NAME) llega al prompt como nombre de la tienda.
      expect(provider.lastInput?.system).toContain(
        'Eres el asistente del panel de administración de "Tienda E2E"',
      );
      expect(provider.lastInput?.tools.map((t) => t.name)).toContain('proponer_venta');
      expect(provider.lastInput?.messages).toHaveLength(3);
    });

    it('proponer_producto devuelve una propuesta validada y NO escribe en la BD', async () => {
      const before = await ctx.prisma.product.count();
      const res = await chat([
        {
          name: 'proponer_producto',
          arguments: {
            nombre: '  Tenis IA  ',
            descripcion: null,
            genero: 'WOMEN',
            precio: 999.5,
            marca_id: data.brand.id,
            categoria_id: data.category.id,
            estado: null,
          },
        },
      ]).expect(200);
      expect(await ctx.prisma.product.count()).toBe(before);
      expect(res.body).toMatchObject({
        proposals: [
          {
            type: 'product',
            payload: {
              name: 'Tenis IA',
              gender: 'WOMEN',
              price: 999.5,
              status: 'ACTIVE',
              brandId: data.brand.id,
              categoryId: data.category.id,
            },
            summary: expect.stringContaining('Marca IA') as string,
            display: {
              brand: { id: data.brand.id, name: 'Marca IA' },
              category: { id: data.category.id, name: 'Categoría IA' },
            },
          },
        ],
      });
    });

    it('proponer_venta calcula el total estimado, normaliza el cliente y NO registra la venta', async () => {
      const before = await ctx.prisma.sale.count();
      const res = await chat([
        {
          name: 'proponer_venta',
          arguments: {
            cliente_nombre: ' Dana ',
            cliente_email: 'DANA@Example.com',
            items: [
              { producto_id: data.runner.id, cantidad: 2 },
              { producto_id: data.sandal.id, cantidad: 1 },
            ],
            metodo_pago: 'TRANSFER',
          },
        },
      ]).expect(200);
      expect(await ctx.prisma.sale.count()).toBe(before);
      expect(res.body).toMatchObject({
        proposals: [
          {
            type: 'sale',
            estimatedTotal: 240,
            payload: {
              customer: { name: 'Dana', email: 'dana@example.com' },
              items: [
                { productId: data.runner.id, quantity: 2 },
                { productId: data.sandal.id, quantity: 1 },
              ],
              paymentMethod: 'TRANSFER',
            },
            display: {
              products: expect.arrayContaining([
                { id: data.runner.id, name: 'Runner IA', price: 100 },
              ]) as unknown,
            },
          },
        ],
      });
    });

    it('rechaza propuestas con datos inválidos (sin propuesta)', async () => {
      const res = await chat([
        {
          name: 'proponer_producto',
          arguments: {
            nombre: 'X',
            descripcion: null,
            genero: 'UNISEX',
            precio: 10,
            marca_id: '00000000-0000-4000-8000-000000000000',
            categoria_id: null,
            estado: null,
          },
        },
        {
          name: 'proponer_venta',
          arguments: {
            cliente_nombre: 'Eva',
            cliente_email: 'no-es-email',
            items: [{ producto_id: data.runner.id, cantidad: 1 }],
            metodo_pago: 'CARD',
          },
        },
      ]).expect(200);
      const body = res.body as { reply: string; proposals: unknown[] };
      expect(body.proposals).toEqual([]);
      const [product, sale] = JSON.parse(body.reply) as { error: string }[];
      expect(product.error).toMatch(/marca no existe/);
      expect(sale.error).toBe('Datos inválidos');
    });

    it('valida el historial: el último mensaje debe ser del usuario', async () => {
      await ctx.api
        .post('/assistant/chat', { messages: [{ role: 'assistant', content: 'hola' }] })
        .expect(400);
      await ctx.api.post('/assistant/chat', { messages: [] }).expect(400);
    });

    it('si el proveedor falla responde 503 y no consume el cupo', async () => {
      const before = await ctx.api.get('/assistant/status').expect(200);
      provider.fail = true;
      const res = await chat([]).expect(503);
      provider.fail = false;
      expect((res.body as { message: string }).message).toMatch(/no pudo responder/);
      const after = await ctx.api.get('/assistant/status').expect(200);
      expect(after.body).toEqual(before.body);
    });

    it('limita los mensajes por minuto (429)', async () => {
      // Ya se usaron 4 mensajes en este minuto (el que falló no cuenta); el límite es 5.
      await chat([]).expect(200);
      const res = await chat([]).expect(429);
      expect((res.body as { message: string }).message).toMatch(/Espera un minuto/);
    });
  });

  it('STORE_NAME: valor por defecto marcado y largo máximo validado al arrancar', () => {
    const base = { DATABASE_URL: 'postgresql://x', JWT_SECRET: 'x'.repeat(32) };
    expect(validateEnv(base)).toMatchObject({
      STORE_NAME: 'Mi tienda',
      STORE_NAME_IS_DEFAULT: true,
    });
    expect(validateEnv({ ...base, STORE_NAME: ' Tennis Star ' })).toMatchObject({
      STORE_NAME: 'Tennis Star',
      STORE_NAME_IS_DEFAULT: false,
    });
    expect(() => validateEnv({ ...base, STORE_NAME: 'x'.repeat(61) })).toThrow(/STORE_NAME/);
  });

  it('límite diario por usuario (se reinicia al cambiar el día UTC)', () => {
    const config = { get: (key: string) => (key === 'ASSISTANT_DAILY_LIMIT' ? 2 : 100) };
    const limiter = new AssistantRateLimiter(config as unknown as ConfigService<never, true>);
    const day1 = Date.UTC(2026, 10, 27, 10);
    limiter.consume('u1', day1);
    limiter.consume('u1', day1 + 120_000);
    expect(() => limiter.consume('u1', day1 + 240_000)).toThrow(/2 mensajes por día/);
    expect(limiter.remaining('u2', day1)).toBe(2); // cada usuario tiene su cupo
    expect(limiter.remaining('u1', day1 + DAY_MS)).toBe(2);
  });
});
