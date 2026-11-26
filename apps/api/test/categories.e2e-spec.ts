import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestContext, type TestContext } from './utils.js';

interface Category {
  id: string;
  name: string;
  position: number;
  parentId: string | null;
  parent: { id: string; name: string } | null;
  subcategoriesCount: number;
}

describe('Categories (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestContext();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const create = async (body: object) => {
    const res = await ctx.api.post('/categories', body).expect(201);
    return res.body as Category;
  };

  describe('CRUD', () => {
    it('crea una categoría principal con posición por defecto 1', async () => {
      const category = await create({ name: '  Hombre  ' });
      expect(category).toMatchObject({
        name: 'Hombre',
        position: 1,
        parentId: null,
        parent: null,
        subcategoriesCount: 0,
      });
    });

    it('crea, lee, edita y elimina una subcategoría', async () => {
      const parent = await create({ name: 'Mujer', position: 2 });
      const child = await create({ name: 'Running', parentId: parent.id, position: 3 });
      expect(child.parent).toEqual({ id: parent.id, name: 'Mujer' });

      const parentRes = await ctx.api.get(`/categories/${parent.id}`).expect(200);
      expect(parentRes.body.subcategoriesCount).toBe(1);

      const updated = await ctx.api
        .patch(`/categories/${child.id}`, { name: 'Trail', parentId: null })
        .expect(200);
      expect(updated.body).toMatchObject({ name: 'Trail', parentId: null, parent: null });

      await ctx.api.delete(`/categories/${child.id}`).expect(204);
      await ctx.api.get(`/categories/${child.id}`).expect(404);
    });

    it('valida el body (nombre obligatorio, sin campos extra)', async () => {
      const res = await ctx.api.post('/categories', { name: '', foo: 1 }).expect(400);
      expect(res.body.message).toBe('Datos inválidos');
      expect(res.body.details).toEqual(
        expect.arrayContaining([
          { field: 'name', message: 'El nombre es obligatorio' },
          { field: 'foo', message: 'property foo should not exist' },
        ]),
      );
    });

    it('devuelve 404 para un id inexistente y 400 para un id que no es UUID', async () => {
      await ctx.api.get('/categories/00000000-0000-4000-8000-000000000000').expect(404);
      await ctx.api.get('/categories/not-a-uuid').expect(400);
    });
  });

  describe('Reglas de jerarquía', () => {
    it('rechaza un padre inexistente', async () => {
      const res = await ctx.api
        .post('/categories', { name: 'X', parentId: '00000000-0000-4000-8000-000000000000' })
        .expect(400);
      expect(res.body.message).toBe('La categoría padre no existe');
    });

    it('rechaza ciclos: ser su propio padre o colgar de una descendiente', async () => {
      const root = await create({ name: 'Raíz' });
      const child = await create({ name: 'Hija', parentId: root.id });
      const grandchild = await create({ name: 'Nieta', parentId: child.id });

      await ctx.api.patch(`/categories/${root.id}`, { parentId: root.id }).expect(400);
      const res = await ctx.api
        .patch(`/categories/${root.id}`, { parentId: grandchild.id })
        .expect(400);
      expect(res.body.message).toMatch(/subcategoría de la propia categoría/);
    });

    it('bloquea con 409 eliminar una categoría con subcategorías', async () => {
      const parent = await create({ name: 'Con hijas' });
      await create({ name: 'Hija 1', parentId: parent.id });

      const res = await ctx.api.delete(`/categories/${parent.id}`).expect(409);
      expect(res.body.message).toMatch(/tiene 1 subcategoría/);
    });

    it('bloquea con 409 eliminar una categoría con productos', async () => {
      const category = await create({ name: 'Con productos' });
      const brand = await ctx.prisma.brand.create({ data: { name: 'Marca categorías' } });
      await ctx.prisma.product.create({
        data: {
          name: 'P',
          gender: 'UNISEX',
          price: 10,
          brandId: brand.id,
          categoryId: category.id,
        },
      });

      const res = await ctx.api.delete(`/categories/${category.id}`).expect(409);
      expect(res.body.message).toMatch(/tiene 1 producto/);
    });
  });

  describe('Listado: búsqueda, orden y paginación', () => {
    beforeAll(async () => {
      await ctx.prisma.product.deleteMany();
      await ctx.prisma.category.deleteMany({ where: { parentId: { not: null } } });
      await ctx.prisma.category.deleteMany();
      for (const [index, name] of ['Delta', 'alpha', 'Charlie', 'Bravo', 'Echo'].entries()) {
        await ctx.prisma.category.create({ data: { name, position: 5 - index } });
      }
    });

    it('pagina con meta correcto', async () => {
      const res = await ctx.api.get('/categories?page=2&pageSize=2&sortBy=name').expect(200);
      expect(res.body.meta).toEqual({ total: 5, page: 2, pageSize: 2, totalPages: 3 });
      expect(res.body.data.map((c: Category) => c.name)).toEqual(['Charlie', 'Delta']);
    });

    it('ordena por posición y en orden descendente', async () => {
      const asc = await ctx.api.get('/categories?sortBy=position').expect(200);
      expect(asc.body.data.map((c: Category) => c.position)).toEqual([1, 2, 3, 4, 5]);

      const desc = await ctx.api.get('/categories?sortBy=name&sortOrder=desc').expect(200);
      expect(desc.body.data[0].name).toBe('Echo');
    });

    it('por defecto ordena en árbol: cada padre seguido de sus hijas, por posición', async () => {
      const bravo = await ctx.prisma.category.findFirstOrThrow({ where: { name: 'Bravo' } });
      const delta = await ctx.prisma.category.findFirstOrThrow({ where: { name: 'Delta' } });
      await ctx.prisma.category.createMany({
        data: [
          { name: 'Bravo hija 2', position: 2, parentId: bravo.id },
          { name: 'Bravo hija 1', position: 1, parentId: bravo.id },
          { name: 'Delta hija', position: 1, parentId: delta.id },
        ],
      });
      const nieta = await ctx.prisma.category.findFirstOrThrow({ where: { name: 'Bravo hija 1' } });
      await ctx.prisma.category.create({
        data: { name: 'Bravo nieta', position: 1, parentId: nieta.id },
      });

      const res = await ctx.api.get('/categories').expect(200);
      expect(res.body.data.map((c: Category) => c.name)).toEqual([
        'Echo', // posición 1
        'Bravo', // posición 2
        'Bravo hija 1',
        'Bravo nieta',
        'Bravo hija 2',
        'Charlie', // posición 3
        'alpha', // posición 4
        'Delta', // posición 5
        'Delta hija',
      ]);

      // La paginación respeta el orden del árbol.
      const page2 = await ctx.api.get('/categories?page=2&pageSize=3').expect(200);
      expect(page2.body.data.map((c: Category) => c.name)).toEqual([
        'Bravo nieta',
        'Bravo hija 2',
        'Charlie',
      ]);
      expect(page2.body.meta.total).toBe(9);

      // La búsqueda filtra y conserva el orden; los comodines de LIKE se buscan literalmente.
      const search = await ctx.api.get('/categories?search=hija').expect(200);
      expect(search.body.data.map((c: Category) => c.name)).toEqual([
        'Bravo hija 1',
        'Bravo hija 2',
        'Delta hija',
      ]);
      const literal = await ctx.api.get('/categories?search=%25').expect(200);
      expect(literal.body.meta.total).toBe(0);

      await ctx.prisma.category.deleteMany({ where: { name: 'Bravo nieta' } });
      await ctx.prisma.category.deleteMany({ where: { parentId: { not: null } } });
    });

    it('busca sin distinguir mayúsculas', async () => {
      const res = await ctx.api.get('/categories?search=ALPHA').expect(200);
      expect(res.body.meta.total).toBe(1);
      expect(res.body.data[0].name).toBe('alpha');
    });

    it('rechaza sortBy fuera de la lista blanca y pageSize mayor a 100', async () => {
      const res = await ctx.api.get('/categories?sortBy=password').expect(400);
      expect(res.body.message).toMatch(/^sortBy debe ser uno de: position, name/);
      await ctx.api.get('/categories?pageSize=101').expect(400);
    });
  });
});
