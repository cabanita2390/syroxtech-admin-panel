/**
 * Seed de desarrollo y demo. Es idempotente: borra los datos de negocio y los vuelve a crear.
 * El usuario admin se crea o actualiza (upsert) con las variables SEED_ADMIN_*.
 * Con SEED_ONLY_IF_EMPTY=true (lo usa el contenedor al arrancar) solo carga los datos de
 * ejemplo si la base no tiene datos de negocio: reiniciar no borra lo que se haya creado.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import {
  PaymentMethod,
  PaymentStatus,
  Prisma,
  PrismaClient,
  ProductGender,
  ProductStatus,
  SaleStatus,
} from '../src/generated/prisma/client.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL es obligatoria para el seed');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

const admin = {
  email: (process.env.SEED_ADMIN_EMAIL ?? 'admin@admin.com').toLowerCase(),
  password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!',
  name: process.env.SEED_ADMIN_NAME ?? 'Administrador',
};

const image = (seed: string) => `https://picsum.photos/seed/${seed}/120`;

/** Fecha de hace `days` días a la hora dada; nunca en el futuro (si hoy aún no es esa hora). */
const daysAgo = (days: number, hour = 12) => {
  const now = new Date();
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date > now ? new Date(now.getTime() - (24 - hour) * 60_000) : date;
};

async function seedAdmin() {
  const passwordHash = await bcrypt.hash(admin.password, 10);
  await prisma.user.upsert({
    where: { email: admin.email },
    update: { name: admin.name, passwordHash },
    create: { email: admin.email, name: admin.name, passwordHash },
  });
}

async function clearBusinessData() {
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  // Primero las hijas: la relación padre-hija es Restrict.
  await prisma.category.deleteMany({ where: { parentId: { not: null } } });
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();
}

async function seedCatalog() {
  const [adidas, nike, puma] = await Promise.all(
    ['Adidas', 'Nike', 'Puma'].map((name) => prisma.brand.create({ data: { name } })),
  );

  const men = await prisma.category.create({ data: { name: 'Hombre', position: 1 } });
  const women = await prisma.category.create({ data: { name: 'Mujer', position: 2 } });
  const kids = await prisma.category.create({ data: { name: 'Niño', position: 3 } });
  const running = await prisma.category.create({
    data: { name: 'Running', position: 1, parentId: men.id },
  });
  const casual = await prisma.category.create({
    data: { name: 'Casual', position: 1, parentId: women.id },
  });
  const school = await prisma.category.create({
    data: { name: 'Escolar', position: 1, parentId: kids.id },
  });

  const products: Prisma.ProductCreateManyInput[] = [
    {
      name: 'Tenis Runner Pro',
      description: 'Tenis livianos para correr largas distancias.',
      gender: ProductGender.MEN,
      price: 1299,
      brandId: nike.id,
      categoryId: running.id,
    },
    {
      name: 'Tenis Trail Grip',
      description: 'Suela con tracción para terreno irregular.',
      gender: ProductGender.MEN,
      price: 1499,
      brandId: adidas.id,
      categoryId: running.id,
    },
    {
      name: 'Zapatillas Urban Street',
      description: 'Estilo urbano para uso diario.',
      gender: ProductGender.MEN,
      price: 899,
      brandId: puma.id,
      categoryId: men.id,
    },
    {
      name: 'Botas Explorer',
      description: 'Botas de cuero resistentes al agua.',
      gender: ProductGender.MEN,
      price: 1899,
      brandId: adidas.id,
      categoryId: men.id,
    },
    {
      name: 'Tenis Court Classic',
      description: 'Diseño clásico de cancha en piel.',
      gender: ProductGender.UNISEX,
      price: 1099,
      brandId: adidas.id,
      categoryId: null,
    },
    {
      name: 'Zapatillas Flow',
      description: 'Amortiguación suave para caminar.',
      gender: ProductGender.WOMEN,
      price: 999,
      brandId: nike.id,
      categoryId: casual.id,
    },
    {
      name: 'Tenis Pastel Low',
      description: 'Perfil bajo en tonos pastel.',
      gender: ProductGender.WOMEN,
      price: 849,
      brandId: puma.id,
      categoryId: casual.id,
    },
    {
      name: 'Zapatillas Studio Fit',
      description: 'Para entrenamiento en interiores.',
      gender: ProductGender.WOMEN,
      price: 1199,
      brandId: nike.id,
      categoryId: women.id,
    },
    {
      name: 'Botines City',
      description: 'Botín de media caña para ciudad.',
      gender: ProductGender.WOMEN,
      price: 1599,
      brandId: adidas.id,
      categoryId: women.id,
    },
    {
      name: 'Bota Escolar Clásica',
      description: 'Bota negra de piel con agujeta.',
      gender: ProductGender.KIDS,
      price: 699,
      brandId: puma.id,
      categoryId: school.id,
    },
    {
      name: 'Zapato Escolar Velcro',
      description: 'Cierre de velcro para los más pequeños.',
      gender: ProductGender.KIDS,
      price: 649,
      brandId: adidas.id,
      categoryId: school.id,
    },
    {
      name: 'Tenis Kids Light',
      description: 'Suela con luces LED.',
      gender: ProductGender.KIDS,
      price: 799,
      brandId: nike.id,
      categoryId: kids.id,
    },
    {
      name: 'Tenis Kids Sport',
      description: 'Tenis deportivo resistente.',
      gender: ProductGender.KIDS,
      price: 749,
      brandId: puma.id,
      categoryId: kids.id,
    },
    {
      name: 'Sandalias Slide',
      description: 'Sandalias de uso casual.',
      gender: ProductGender.UNISEX,
      price: 399,
      brandId: adidas.id,
      categoryId: null,
    },
    {
      name: 'Tenis Retro 90',
      description: 'Edición retro descontinuada.',
      gender: ProductGender.UNISEX,
      price: 1399,
      brandId: nike.id,
      categoryId: men.id,
      status: ProductStatus.INACTIVE,
    },
  ].map((product, index) => ({ ...product, imageUrl: image(`product-${index + 1}`) }));

  await prisma.product.createMany({ data: products });
}

async function seedSales() {
  const customers = await Promise.all(
    [
      { name: 'Laura Martínez', email: 'laura.martinez@example.com' },
      { name: 'Carlos Ramírez', email: 'carlos.ramirez@example.com' },
      { name: 'Ana Torres', email: 'ana.torres@example.com' },
      { name: 'Diego Fernández', email: 'diego.fernandez@example.com' },
    ].map((data) => prisma.customer.create({ data })),
  );

  const products = await prisma.product.findMany({
    where: { status: ProductStatus.ACTIVE },
    orderBy: { name: 'asc' },
  });
  const pick = (index: number) => products[index % products.length];

  const sales: Array<{
    customer: number;
    items: Array<[product: number, quantity: number]>;
    status: SaleStatus;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    daysAgo: number;
  }> = [
    {
      customer: 0,
      items: [[0, 1]],
      status: SaleStatus.DELIVERED,
      paymentMethod: PaymentMethod.CARD,
      paymentStatus: PaymentStatus.PAID,
      daysAgo: 12,
    },
    {
      customer: 1,
      items: [
        [1, 2],
        [5, 1],
      ],
      status: SaleStatus.SHIPPED,
      paymentMethod: PaymentMethod.CARD,
      paymentStatus: PaymentStatus.PAID,
      daysAgo: 9,
    },
    {
      customer: 2,
      items: [[3, 1]],
      status: SaleStatus.CANCELLED,
      paymentMethod: PaymentMethod.TRANSFER,
      paymentStatus: PaymentStatus.FAILED,
      daysAgo: 8,
    },
    {
      customer: 3,
      items: [
        [7, 1],
        [8, 1],
        [9, 2],
      ],
      status: SaleStatus.SHIPPED,
      paymentMethod: PaymentMethod.CASH,
      paymentStatus: PaymentStatus.PAID,
      daysAgo: 6,
    },
    {
      customer: 0,
      items: [[10, 3]],
      status: SaleStatus.PREPARING,
      paymentMethod: PaymentMethod.CARD,
      paymentStatus: PaymentStatus.PAID,
      daysAgo: 4,
    },
    {
      customer: 1,
      items: [[12, 1]],
      status: SaleStatus.PREPARING,
      paymentMethod: PaymentMethod.TRANSFER,
      paymentStatus: PaymentStatus.PENDING,
      daysAgo: 3,
    },
    {
      customer: 2,
      items: [
        [2, 1],
        [4, 1],
      ],
      status: SaleStatus.PREPARING,
      paymentMethod: PaymentMethod.CARD,
      paymentStatus: PaymentStatus.PAID,
      daysAgo: 1,
    },
    {
      customer: 3,
      items: [[6, 2]],
      status: SaleStatus.CANCELLED,
      paymentMethod: PaymentMethod.CARD,
      paymentStatus: PaymentStatus.FAILED,
      daysAgo: 0,
    },
  ];

  for (const sale of sales) {
    const items = sale.items.map(([productIndex, quantity]) => {
      const product = pick(productIndex);
      return { productId: product.id, quantity, unitPrice: product.price };
    });
    const total = items.reduce(
      (sum, item) => sum.add(item.unitPrice.mul(item.quantity)),
      new Prisma.Decimal(0),
    );
    const createdAt = daysAgo(sale.daysAgo, 10 + sale.items.length);

    await prisma.sale.create({
      data: {
        customerId: customers[sale.customer].id,
        status: sale.status,
        paymentMethod: sale.paymentMethod,
        paymentStatus: sale.paymentStatus,
        total,
        createdAt,
        items: { create: items },
      },
    });
  }
}

async function hasBusinessData() {
  const [brands, categories, products, sales] = await Promise.all([
    prisma.brand.count(),
    prisma.category.count(),
    prisma.product.count(),
    prisma.sale.count(),
  ]);
  return brands + categories + products + sales > 0;
}

async function main() {
  await seedAdmin();
  if (process.env.SEED_ONLY_IF_EMPTY === 'true' && (await hasBusinessData())) {
    console.log('Seed: la base ya tiene datos; solo se actualizó el usuario admin.');
    return;
  }
  await clearBusinessData();
  await seedCatalog();
  await seedSales();

  const counts = {
    users: await prisma.user.count(),
    brands: await prisma.brand.count(),
    categories: await prisma.category.count(),
    products: await prisma.product.count(),
    customers: await prisma.customer.count(),
    sales: await prisma.sale.count(),
    saleItems: await prisma.saleItem.count(),
  };
  console.log('Seed completado:', counts);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
