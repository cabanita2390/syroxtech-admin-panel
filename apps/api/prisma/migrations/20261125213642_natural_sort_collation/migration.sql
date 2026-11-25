-- Orden alfabético natural (sin distinguir mayúsculas ni acentos en el primer nivel)
-- para las columnas que se ordenan en los listados. Con el proveedor libc de imágenes
-- Alpine (musl) el orden sería por bytes: "Zeta" < "alpha".
-- Prisma no modela collations, así que se definen aquí explícitamente.
ALTER TABLE "categories" ALTER COLUMN "name" TYPE TEXT COLLATE "und-x-icu";
ALTER TABLE "brands" ALTER COLUMN "name" TYPE TEXT COLLATE "und-x-icu";
ALTER TABLE "products" ALTER COLUMN "name" TYPE TEXT COLLATE "und-x-icu";
ALTER TABLE "customers" ALTER COLUMN "name" TYPE TEXT COLLATE "und-x-icu";
