# Admin panel genérico para e-commerce

Monorepo con una API REST (NestJS + Prisma + PostgreSQL) y un panel web (Next.js + Tailwind + shadcn/ui) para administrar categorías, marcas, productos y ventas.

> Documento en construcción: las decisiones técnicas completas se agregan al cierre.

## Requisitos

- Node.js 22.12 o superior (recomendado 24 LTS, ver `.nvmrc`)
- Docker con Docker Compose

## Puesta en marcha

### Con Docker Compose (un comando)

```bash
docker compose up --build
```

- Panel: http://localhost:3000 · API: http://localhost:3001/api · Swagger: http://localhost:3001/docs
- Usuario: `admin@admin.com` / `Admin123!`
- Levanta `db` (PostgreSQL 18), `migrate` (tarea de un solo uso: aplica las migraciones y, si la base está vacía, carga los datos de ejemplo), `api` y `web`. Cada servicio espera al anterior con healthchecks: `api` arranca cuando `migrate` termina bien y `web` cuando `api` está sano.
- No hace falta ningún `.env`: todo tiene valor por defecto. Para cambiar puertos, credenciales o la marca blanca, copia `.env.example` a `.env` (las `NEXT_PUBLIC_*` se aplican al construir: `--build`).
- Volver a levantar no borra datos (`SEED_ON_START` solo siembra una base vacía). Para empezar de cero: `docker compose down -v`.
- Imágenes multi-stage y con usuario sin privilegios (`node`). La del API no incluye el CLI de Prisma: ese vive solo en la imagen de `migrate`.
- La cookie de sesión va con `COOKIE_SECURE=false` porque en local se sirve por HTTP. En un despliegue con HTTPS se deja en `true` (es el valor por defecto en producción).

### En local con npm (desarrollo)

```bash
npm install
cp .env.example .env
cp apps/api/.env.example apps/api/.env      # cambia JWT_SECRET
cp apps/web/.env.example apps/web/.env.local

npm run db:up                               # PostgreSQL en Docker
npm run prisma:deploy -w @admin/api         # aplica las migraciones
npm run prisma:seed -w @admin/api           # usuario admin + datos de demo
npm run dev:api                             # http://localhost:3001/api
npm run dev:web                             # http://localhost:3000 (en otra terminal)
```

- Swagger: http://localhost:3001/docs (usa `POST /api/auth/login` y pega el token en **Authorize**).
- Usuario del seed: `admin@admin.com` / `Admin123!` (configurable con `SEED_ADMIN_*`).
- Panel: http://localhost:3000 (redirige a `/login` y, tras entrar, al Inicio).
- Si el puerto 5432 está ocupado, cambia `POSTGRES_PORT` en `.env` y el puerto de `DATABASE_URL` en `apps/api/.env`.

## Panel web (`apps/web`)

![Ventas](docs/screenshots/ventas.png)

| Login                                | Generar venta                                        | Crear producto                                        |
| ------------------------------------ | ---------------------------------------------------- | ----------------------------------------------------- |
| ![Login](docs/screenshots/login.png) | ![Generar venta](docs/screenshots/generar-venta.png) | ![Crear producto](docs/screenshots/producto-form.png) |

### Variables de entorno (`apps/web/.env.example`)

| Variable               | Uso                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `API_URL`              | URL del API. Solo la usa el servidor de Next (BFF); el navegador nunca habla directo con el API |
| `NEXT_PUBLIC_APP_NAME` | Nombre de la tienda (marca blanca): login, menú y título                                        |
| `NEXT_PUBLIC_LOCALE`   | Locale para fechas y montos (`es-MX` por defecto)                                               |
| `NEXT_PUBLIC_CURRENCY` | Moneda ISO 4217 para `Intl.NumberFormat` (`MXN` por defecto)                                    |

Se leen en un solo lugar: `src/config/app.ts` (públicas) y `src/config/server.ts` (solo servidor).

### Autenticación

- El login lo atiende un route handler de Next (`/api/auth/login`): llama al API y guarda el JWT en una **cookie httpOnly** (`SameSite=Lax`, `Secure` en producción). Con "Mantener sesión iniciada" la cookie dura lo que el token; si no, es de sesión.
- El navegador llama a `/api/proxy/*`, un BFF que agrega `Authorization: Bearer` desde la cookie. El token nunca es accesible desde JavaScript.
- `src/proxy.ts` (el middleware de Next 16) redirige a `/login` si no hay cookie; el layout del panel valida la sesión de verdad con `GET /auth/me`. Ante un 401 se borra la cookie y se vuelve al login.

### Estructura

```
src/
  app/                    rutas (App Router): login, (panel)/…, api/auth, api/proxy
  config/                 marca blanca, menú lateral (navigation.ts) y config de servidor
  lib/api/                cliente tipado, errores y createResource (hooks de TanStack Query)
  components/
    data-table/           DataTable, RowActions, StatusBadge y celdas
    form/                 Form + campos (Text, Textarea, Number, Money, Select, Combobox, Checkbox, FieldArray)
    dialogs/              FormDialog y ConfirmDialog
    resource/             ResourceCrudPage: tabla + modal + confirmación a partir de configuración
    layout/               AppShell, sidebar, breadcrumbs, menú de usuario, PageHeader
    ui/                   componentes de shadcn/ui
  features/<recurso>/     api.ts (tipos + hooks), schema.ts (Zod), columns.tsx y formularios
```

### Agregar un CRUD nuevo

1. `features/<recurso>/api.ts`: tipos y `createResource({ key, path, label })`.
2. `schema.ts` (Zod), `columns.tsx` y los campos del formulario.
3. Una página que renderice `ResourceCrudPage` con esa configuración (ver `features/brands/brands-page.tsx`).
4. Una entrada en `src/config/navigation.ts` para que aparezca en el menú.

## Scripts (desde la raíz)

| Script                 | Qué hace                               |
| ---------------------- | -------------------------------------- |
| `npm run dev:api`      | API en modo watch (puerto 3001)        |
| `npm run dev:web`      | Panel web en modo dev (puerto 3000)    |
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
- Cobertura: auth (401, login correcto e incorrecto, validación), CRUD de categorías con las reglas de jerarquía (ciclos → 400, eliminar con hijas o productos → 409), marcas duplicadas → 409 (sin distinguir mayúsculas), paginación, orden y búsqueda (`meta`, `sortBy` inválido → 400) y generar venta (total calculado en el servidor, ítems repetidos unidos, precio congelado, upsert del cliente por email, producto inactivo → 400 sin efectos parciales).
- Dashboard: métricas del período e históricas (las ventas canceladas no cuentan y los ingresos solo suman ventas pagadas), ventas recientes y top de productos.

## Tests e2e del panel (Playwright)

Prueban los flujos como un usuario real contra el stack de verdad: build de producción de Next, API y PostgreSQL.

```bash
npm run db:up
npm run build                                   # API y web
npx playwright install chromium                 # una vez (o usa tu Chrome: PLAYWRIGHT_CHANNEL=chrome)
npm run test:e2e
```

- Playwright levanta tres servidores: el API en `:3301`, la web en `:3300` y una segunda web en `:3302` que apunta a un API apagado.
- La base es propia: `E2E_DATABASE_URL` o, si no existe, la de `apps/api/.env` con el sufijo `_e2e`. Se migra y se siembra de cero en cada corrida. Por seguridad, su nombre **debe terminar en `_e2e`**.
- Cubren: login, credenciales inválidas y redirecciones (`?next=`); CRUD de categorías con validación y el 409 al eliminar una categoría con hijas; generar una venta y verificar en el detalle el precio congelado y el total del servidor; Inicio; **salir y volver con "Atrás"** (bug 1 de la prueba manual); **API caído** en el login y en el panel, con "Reintentar" (bug 2); y el aviso de cookies con la página `/privacidad`.
