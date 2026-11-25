# Admin panel genérico para e-commerce

Monorepo con una API REST (NestJS + Prisma + PostgreSQL) y un panel web (Next.js + Tailwind + shadcn/ui) para administrar categorías, marcas, productos y ventas.

> Documento en construcción: las decisiones técnicas completas se agregan al cierre.

## Requisitos

- Node.js 22.12 o superior (recomendado 24 LTS, ver `.nvmrc`)
- Docker con Docker Compose

## Puesta en marcha

```bash
npm install
cp .env.example .env
cp apps/api/.env.example apps/api/.env      # cambia JWT_SECRET

npm run db:up                               # PostgreSQL en Docker
npm run prisma:deploy -w @admin/api         # aplica las migraciones
npm run prisma:seed -w @admin/api           # usuario admin + datos de demo
npm run dev:api                             # http://localhost:3001/api
```

- Swagger: http://localhost:3001/docs (usa `POST /api/auth/login` y pega el token en **Authorize**).
- Usuario del seed: `admin@admin.com` / `Admin123!` (configurable con `SEED_ADMIN_*`).
- Si el puerto 5432 está ocupado, cambia `POSTGRES_PORT` en `.env` y el puerto de `DATABASE_URL` en `apps/api/.env`.

## Scripts (desde la raíz)

| Script                 | Qué hace                               |
| ---------------------- | -------------------------------------- |
| `npm run lint`         | ESLint en todos los workspaces         |
| `npm run typecheck`    | `tsc --noEmit` en todos los workspaces |
| `npm run format:check` | Prettier en modo verificación          |
| `npm test`             | Tests de todos los workspaces          |
| `npm run build`        | Build de producción                    |

## Tests e2e de la API

Los tests levantan la **misma app** que `main.ts` (`configureApp`: prefijo, pipes, filtro de errores) y le pegan por HTTP con Supertest. Usan Vitest con SWC para la metadata de decoradores.

```bash
npm run db:up      # el contenedor de PostgreSQL debe estar corriendo
npm test           # o: npm test -w @admin/api
```

- Corren contra una **base aislada**: `TEST_DATABASE_URL` o, si no existe, la base de `DATABASE_URL` con el sufijo `_test` (por ejemplo `admin_panel_test`). Se crea sola si no existe y se le aplican las migraciones.
- Por seguridad, el nombre de la base de pruebas **debe terminar en `_test`**: cada suite la vacía (`TRUNCATE`) y crea su propio usuario. La base de desarrollo nunca se toca.
- Cobertura: auth (401, login correcto e incorrecto, validación), CRUD de categorías con las reglas de jerarquía (ciclos → 400, eliminar con hijas o productos → 409), marcas duplicadas → 409, paginación, orden y búsqueda (`meta`, `sortBy` inválido → 400) y generar venta (total calculado en el servidor, ítems repetidos unidos, precio congelado, upsert del cliente por email, producto inactivo → 400 sin efectos parciales).
