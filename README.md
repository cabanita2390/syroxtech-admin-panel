# Admin panel genérico para e-commerce

Panel de administración **reutilizable para cualquier e-commerce**: categorías, marcas, productos y ventas, con login, dashboard de inicio y marca blanca configurable. Monorepo con una API REST (NestJS + Prisma + PostgreSQL) y un panel web (Next.js + Tailwind + shadcn/ui).

La idea central: **agregar un CRUD nuevo es declarar configuración, no copiar pantallas**. Tablas, formularios y modales son componentes genéricos que cada recurso configura (Marcas es el ejemplo: su CRUD completo es una sola declaración).

## Demo

- **Panel web:** https://syroxtech-admin-panel.vercel.app
- **Credenciales de demo:** `admin@admin.com` / `Admin123!`
- **API (Swagger):** https://syroxtech-admin-api.onrender.com/docs

> El API corre en el plan gratuito de Render, que lo apaga tras 15 minutos sin uso. El primer acceso puede tardar hasta ~1 minuto: la web lo indica con "Despertando el servidor…" y se recarga sola cuando responde. Despliegue: Vercel + Render + Neon, ver [docs/DEPLOY.md](docs/DEPLOY.md).

![Inicio](docs/screenshots/inicio.png)

| Ventas                                 | Detalle de venta                                        | Generar venta                                        |
| -------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------- |
| ![Ventas](docs/screenshots/ventas.png) | ![Detalle de venta](docs/screenshots/venta-detalle.png) | ![Generar venta](docs/screenshots/generar-venta.png) |

| Categorías                                     | Productos                                    | Crear producto                                        |
| ---------------------------------------------- | -------------------------------------------- | ----------------------------------------------------- |
| ![Categorías](docs/screenshots/categorias.png) | ![Productos](docs/screenshots/productos.png) | ![Crear producto](docs/screenshots/producto-form.png) |

| Modo oscuro                                          | Categorías (oscuro)                                          | Login                                |
| ---------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------ |
| ![Inicio oscuro](docs/screenshots/inicio-oscuro.png) | ![Categorías oscuro](docs/screenshots/categorias-oscuro.png) | ![Login](docs/screenshots/login.png) |

## Qué incluye

- **Login** con JWT en cookie httpOnly y rutas protegidas.
- **Inicio**: ventas, ingresos y ticket promedio de los últimos 30 días y totales, **gráfico de ingresos por día**, ventas recientes (con enlace a su detalle) y productos más vendidos.
- **Categorías** (jerárquicas, con padre y posición), **Marcas** y **Productos**: CRUD completo. Eliminar algo en uso se bloquea con un mensaje claro (409).
- **Ventas**: listado real y **"Generar Venta"** con varios ítems. El total lo calcula el servidor y el precio queda congelado en cada ítem. El detalle incluye **Gestionar Orden**: cambio de estado con transiciones validadas, nota opcional e historial (quién y cuándo).
- **Asistente de IA** para el dueño de la tienda: responde con los datos reales (ventas, productos, clientes) y **propone** productos o ventas que el usuario revisa y confirma. Ver [Asistente de IA](#asistente-de-ia).
- En todas las tablas: búsqueda, orden y paginación **del lado del servidor**, con el estado en la URL.
- **Exportar a CSV** desde Ventas y Productos, con la búsqueda, los filtros y el orden actuales (abre bien en Excel).
- Marca blanca (nombre, locale y moneda por variables de entorno), modo oscuro, sidebar que se expande al pasar el mouse y aviso de cookies con página `/privacidad`.
- Docker Compose completo, Swagger, tests e2e del API (Vitest + Supertest) y del panel (Playwright), y CI en GitHub Actions.

## Stack

| Capa    | Tecnología                                                                                                                                          |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime | Node.js 24 LTS · TypeScript 6.0 · npm workspaces                                                                                                    |
| API     | NestJS 12.6 · Prisma 7.10 (driver adapter `pg`) · PostgreSQL 18 · class-validator · Swagger · JWT + bcrypt                                          |
| Web     | Next.js 16.4 (App Router) · React 19.3 · Tailwind CSS 4.3 · shadcn/ui (Radix) · TanStack Query 5 · react-hook-form 7 + Zod 4 · next-themes · sonner |
| Tests   | Vitest 5 + Supertest (API) · Playwright 1.65 (panel)                                                                                                |
| Infra   | Docker (multi-stage) · Docker Compose · GitHub Actions · Vercel + Render + Neon (demo)                                                              |

## Cómo ejecutarlo

### Con Docker Compose (un comando)

Requisito: Docker con Docker Compose.

```bash
docker compose up --build
```

- Panel: http://localhost:3000 · API: http://localhost:3001/api · Swagger: http://localhost:3001/docs
- Usuario: `admin@admin.com` / `Admin123!`
- Levanta cuatro servicios, y cada uno espera al anterior con healthchecks:
  - `db`: PostgreSQL 18;
  - `migrate`: tarea de un solo uso que aplica las migraciones y, si la base está vacía, carga los datos de ejemplo;
  - `api`: arranca cuando `migrate` termina bien;
  - `web`: arranca cuando `api` está sano.
- No hace falta ningún `.env`: todo tiene valor por defecto. Para cambiar puertos, credenciales o la marca blanca, copia `.env.example` a `.env`. Las `NEXT_PUBLIC_*` se aplican al construir, con `--build`.
- Volver a levantar no borra datos: `SEED_ON_START` solo siembra una base vacía. Para empezar de cero: `docker compose down -v`.
- Las imágenes son multi-stage y corren con un usuario sin privilegios (`node`):
  - web: 330 MB (salida standalone de Next);
  - API: 452 MB (sin el CLI de Prisma, que vive solo en la imagen de `migrate`).
- La cookie de sesión va con `COOKIE_SECURE=false` porque en local se sirve por HTTP. En producción el valor por defecto es `true`.

### En local con npm (desarrollo)

Requisitos: Node.js 22.12 o superior (recomendado 24, ver `.nvmrc`) y Docker para PostgreSQL.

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

- Swagger: http://localhost:3001/docs. Usa `POST /api/auth/login` y pega el token en **Authorize**.
- Si el puerto 5432 está ocupado, cambia `POSTGRES_PORT` en `.env` y el puerto de `DATABASE_URL` en `apps/api/.env`.

### Variables de entorno

Cada `.env.example` documenta todas las variables que el código lee realmente.

| Archivo                  | Variables principales                                                                                                                                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.env.example` (Compose) | `POSTGRES_*`, puertos, `JWT_SECRET`, `SEED_*`, `BUSINESS_TIMEZONE`, `OPENAI_API_KEY`, `NEXT_PUBLIC_*` (`NEXT_PUBLIC_APP_NAME` también da `STORE_NAME`), `COOKIE_SECURE`                                                          |
| `apps/api/.env.example`  | `DATABASE_URL` (y `DATABASE_URL_UNPOOLED` con un pooler como Neon), `PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `SEED_ADMIN_*`, `STORE_NAME` (igual a `NEXT_PUBLIC_APP_NAME`), `BUSINESS_TIMEZONE`, `OPENAI_API_KEY` y `ASSISTANT_*` |
| `apps/web/.env.example`  | `API_URL` (solo servidor), `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_LOCALE`, `NEXT_PUBLIC_CURRENCY`, `COOKIE_SECURE`                                                                                                                 |

Las del panel se leen en un solo lugar: `src/config/app.ts` (públicas) y `src/config/server.ts` (solo servidor).

## Tests

| Comando                                                                         | Qué prueba                                 |
| ------------------------------------------------------------------------------- | ------------------------------------------ |
| `npm test`                                                                      | **API e2e** (36 tests, Vitest + Supertest) |
| `npm run test:e2e`                                                              | **Panel e2e** (13 tests, Playwright)       |
| `npm run lint` · `npm run typecheck` · `npm run format:check` · `npm run build` | Calidad, también en el CI                  |

### API

Los tests levantan **la misma app** que `main.ts` (prefijo, pipes y filtro de errores) y le pegan por HTTP.

**Cómo correrlos**

```bash
npm run db:up && npm test
```

**Base de datos**

- Corren contra una base aislada: `TEST_DATABASE_URL` o, si no existe, `DATABASE_URL` con el sufijo `_test`.
- El nombre **debe terminar en `_test`**, porque cada suite la vacía.

**Cobertura**

- Auth: 401, login correcto e incorrecto, validación.
- Categorías: reglas de jerarquía (un ciclo → 400; eliminar una categoría con hijas o productos → 409) y orden en árbol.
- Marcas: duplicadas sin distinguir mayúsculas → 409, también a nivel de base de datos.
- Paginación, orden y búsqueda.
- Generar venta:
  - total calculado en el servidor y precio congelado;
  - ítems repetidos unidos;
  - upsert del cliente por email;
  - producto inactivo → 400, sin efectos parciales.
- Dashboard: las ventas canceladas no cuentan y los ingresos solo suman ventas pagadas.

### Panel (Playwright)

Prueban los flujos como un usuario real contra el stack de verdad: build de producción, API y PostgreSQL.

**Cómo correrlos**

```bash
npm run db:up
npm run build
npx playwright install chromium     # una vez (o usa tu Chrome: PLAYWRIGHT_CHANNEL=chrome)
npm run test:e2e
```

**Qué levanta Playwright**

- el API en `:3301`, sobre una base propia `*_e2e` que se migra y se siembra de cero en cada corrida;
- la web en `:3300`;
- una segunda web en `:3302` que apunta a un API apagado.

**Cobertura**

- Login, credenciales inválidas y redirecciones (`?next=`).
- CRUD de categorías, con validación y el 409.
- Generar una venta y verificar el detalle.
- Inicio.
- **Salir y volver con "Atrás"** (regresión).
- **API caído** en el login y en el panel (regresión).
- Aviso de cookies.

### CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) corre tres jobs en paralelo en cada push a `main` y en cada pull request:

1. formato, lint, tipos y build;
2. tests e2e del API, con un servicio de PostgreSQL;
3. Playwright, que sube el reporte HTML como artefacto.

## Estructura del monorepo

```
.
├── apps/
│   ├── api/                      NestJS + Prisma
│   │   ├── prisma/               schema, migraciones y seed
│   │   ├── src/
│   │   │   ├── common/           filtro de errores, guard JWT, paginación (paginate + ListSpec), DTOs comunes
│   │   │   ├── config/           validación de variables de entorno
│   │   │   └── modules/          auth · categories · brands · products · sales · dashboard · health
│   │   ├── test/                 e2e (Vitest + Supertest)
│   │   └── Dockerfile            runtime + target "migrator"
│   └── web/                      Next.js (App Router)
│       ├── src/
│       │   ├── app/              rutas: login, privacidad, (panel)/…, api/auth, api/proxy (BFF), api/health
│       │   ├── components/       data-table · form · dialogs · data-display · resource · feedback · layout · ui
│       │   ├── config/           marca blanca, menú (navigation.ts), sesión, privacidad, config de servidor
│       │   ├── features/<recurso>/  api.ts (tipos + hooks), schema.ts (Zod), columns.tsx, formularios
│       │   ├── hooks/            estado en la URL, mutaciones con toasts, debounce
│       │   └── lib/              cliente del API, errores, createResource, formato (Intl)
│       ├── e2e/                  Playwright
│       └── Dockerfile
├── docs/                         inventario del Figma, despliegue y capturas
├── docker-compose.yml            db · migrate · api · web
└── render.yaml                   Blueprint del API para Render
```

## Arquitectura

```mermaid
flowchart LR
  B["Navegador<br/>(React + TanStack Query)"] -- "cookie httpOnly" --> N["Next.js<br/>páginas + BFF (/api/proxy)"]
  N -- "Authorization: Bearer" --> A["API NestJS<br/>/api · Swagger /docs"]
  A -- "Prisma (adapter pg)" --> D[("PostgreSQL")]
```

- El navegador **nunca habla directo con el API** ni ve el token. Llama a `/api/proxy/*` y el BFF de Next agrega `Authorization: Bearer` desde la cookie httpOnly. Por eso no hace falta CORS.
- `src/proxy.ts` (el middleware de Next 16) redirige a `/login` si no hay cookie. El layout del panel valida la sesión de verdad con `GET /auth/me`, y ante un 401 borra la cookie y vuelve al login.
- El API es un módulo por recurso, con DTOs validados (`ValidationPipe` global), un filtro de excepciones con formato uniforme (`statusCode`, `message`, `details[]`) y listados con la misma respuesta: `{ data, meta: { total, page, pageSize } }`.

## Componentes reutilizables

| Componente                             | Qué resuelve                                                                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTable`                            | Columnas configurables y búsqueda con debounce. Orden y paginación del servidor ("Mostrando X de Y"). Estados de carga, vacío y error.                                                                        |
| `useTableState`                        | Página, tamaño, búsqueda y orden guardados en la URL: se pueden compartir, sobreviven a recargas y funcionan con atrás/adelante.                                                                              |
| `RowActions`, `StatusBadge`, celdas    | Acciones por fila (ver, editar, eliminar) e insignias por enum (`StatusMap`). Celdas de avatar, miniatura, monto y código.                                                                                    |
| `Form` + campos                        | Text, Textarea, Number, Money, Select, Combobox (búsqueda remota) y Checkbox. `FieldArray` para ítems dinámicos. Todo con react-hook-form y Zod, y los errores del API (`details[]`) se muestran en su campo. |
| `FormDialog`                           | Un mismo diálogo para crear y editar: solo cambian el título, los valores iniciales y `onSubmit`.                                                                                                             |
| `ExportButton`                         | "Exportar CSV" para cualquier listado: recibe el endpoint y el estado de la tabla, y descarga el archivo con el nombre que propone el API.                                                                    |
| `ConfirmDialog`                        | Confirmación que muestra el error del API (por ejemplo el 409) sin cerrarse.                                                                                                                                  |
| `DetailDialog`, `InfoCard`, `StatCard` | Detalle de solo lectura con estados de carga y error, bloques etiqueta/valor y tarjetas de métricas.                                                                                                          |
| `createResource`                       | Por recurso: endpoints tipados, claves de caché y hooks (`useList`, `useOne`, `useCreate`, `useUpdate`, `useRemove`) con toasts e invalidación de caché.                                                      |
| `ResourceCrudPage`                     | Tabla, modal de crear/editar y confirmación de borrado, armados a partir de una configuración.                                                                                                                |

### Agregar un CRUD nuevo (ejemplo: Marcas)

**API** (`apps/api/src/modules/brands/`)

1. Modelo en `prisma/schema.prisma` y migración: `npm run prisma:migrate -w @admin/api`.
2. Módulo con DTOs (class-validator + Swagger), un servicio que lista con `paginate(query, LIST_SPEC, …)` (columnas ordenables y búsqueda) y el controller. Se registra en `app.module.ts`.

**Web**

3. `features/brands/api.ts`: tipos y una línea, `createResource<Brand, BrandInput>({ key: 'brands', path: '/brands', label: 'Marca', feminine: true })`.
4. `features/brands/brands-page.tsx`: esquema Zod, columnas y campos, pasados a `<ResourceCrudPage … />`. Es todo el CRUD: tabla con búsqueda, orden y paginación, modal de crear y editar, confirmación de borrado y toasts.
5. `app/(panel)/marcas/page.tsx`, que renderiza la página.
6. Una entrada en `src/config/navigation.ts`: aparece en el menú y en los breadcrumbs.

## Asistente de IA

Botón **"Asistente"** en la barra superior: abre un panel lateral donde el dueño pregunta en lenguaje natural ("¿Cómo voy este mes comparado con el anterior?", "¿Qué producto debería promocionar?", "¿Quiénes son mis mejores clientes?") o pide acciones ("Crea un producto…", "Registra una venta para…").

```
Panel (Sheet) ──▶ BFF Next ──▶ POST /api/assistant/chat ──▶ AssistantService ──▶ LlmProvider (OpenAI)
                                                                 │                    │ function calling
                                                                 ▼                    ▼
                                                     AssistantToolsService ◀── el modelo elige herramientas
                                                                 │
                                       DashboardService · ProductsService · BrandsService · CategoriesService
                                                                 │
                                                             PostgreSQL
```

- **Herramientas de lectura** (`resumen_ventas`, `productos_mas_vendidos`, `productos_con_pocas_ventas`, `comparar_periodos`, `mejores_clientes`, `resumen_clientes`, `resumen_catalogo`, `ventas_por_marca_y_categoria`, `ultimas_ventas`, `buscar_productos`, `listar_marcas_y_categorias`). Reutilizan los servicios del API, con las mismas reglas que el dashboard: las canceladas no cuentan y los ingresos solo suman ventas pagadas. Cubren las preguntas típicas de un dueño: ventas, catálogo, clientes, marcas, categorías y pedidos por estado. Si una pregunta es ambigua ("¿cuántos productos vendo?"), el asistente responde todas las interpretaciones con datos en lugar de decir que no puede.
- **Herramientas de acción** (`proponer_producto`, `proponer_venta`). Validan con los mismos DTOs de `POST /products` y `POST /sales` y devuelven una **propuesta**: no escriben en la base. El panel la muestra en una tarjeta con "Revisar y confirmar", que abre **el formulario de siempre prellenado**. La creación real ocurre solo cuando el usuario confirma, por los endpoints existentes y con todas sus validaciones.
- **Proveedor intercambiable**: la interfaz `LlmProvider` aísla a OpenAI. Hoy usa la Responses API con **`gpt-6-luna`**, el modelo más económico con function calling (US$0.10 / US$0.50 por millón de tokens de entrada y de salida), con `store: false` y razonamiento `low`. Cambiar de proveedor es implementar esa interfaz. Los tests usan un proveedor simulado.
- **Límites** (la demo es pública): 20 mensajes por usuario y por día y 5 por minuto (configurables), tope de tokens de salida, historial recortado a 10 turnos, hasta 5 vueltas de herramientas y timeout. Un fallo del proveedor no consume el cupo.
- **Costo medido**: unos 2.500 a 4.500 tokens de entrada y ~150 de salida por mensaje, es decir unos **US$0.0004**: unos 2.500 mensajes por dólar.
- **Marca blanca**: el asistente conoce el nombre de la tienda por `STORE_NAME`, que debe coincidir con `NEXT_PUBLIC_APP_NAME` de la web (en Docker Compose salen de la misma variable). Así nunca dice un nombre distinto del que muestra el panel.
- **Sin clave** (`OPENAI_API_KEY` vacía, como en el CI): el asistente responde "no disponible" y el resto del panel funciona igual.
- "Hoy", "este mes" y los demás períodos se interpretan en la zona horaria del negocio (`BUSINESS_TIMEZONE`), igual que el dashboard. El cupo diario de mensajes se reinicia a medianoche UTC.

**Por qué function calling y no texto a SQL**:

- El modelo no escribe consultas: elige entre herramientas que nosotros definimos y probamos.
- Los números salen de la base, no del modelo, así que no inventa cifras. El modelo solo redacta.
- No hay riesgo de que una consulta generada lea o modifique de más (inyección, `DELETE`), y cada herramienta tiene tests.

**Por qué las acciones necesitan aprobación humana** (_human-in-the-loop_):

- La IA puede equivocarse con un precio o con un producto. Crear una venta o un producto tiene consecuencias reales.
- El usuario ve el formulario prellenado, corrige lo que haga falta y decide. Así quedan la seguridad, el control y la trazabilidad, y se reutilizan las mismas validaciones de siempre.

**Mejoras futuras del asistente**: respuestas en streaming, conversaciones guardadas, límites en Redis o en la base (hoy en memoria, suficiente para una instancia) y más herramientas (por ejemplo, cambiar el estado de una orden, también con aprobación).

## Decisiones técnicas

Cada decisión con su porqué.

**Formato `es-MX` + `MXN` por defecto (configurable).**

- La interfaz está en español y el Figma muestra fechas en español ("18 ago 25") y montos como "$1,299.00". México es un mercado objetivo y sirve de valor por defecto.
- Es configurable: cada cliente (AR, PE, CL, CO) pone su locale y su moneda sin tocar código (`NEXT_PUBLIC_LOCALE`, `NEXT_PUBLIC_CURRENCY`).
- Todos los montos y fechas pasan por un único módulo de formato con `Intl`.

**Categorías en orden jerárquico por defecto.**

- Así lo muestra el Figma: cada padre seguido de sus hijas, lo que facilita leer el árbol.
- Lo resuelve el servidor con una CTE recursiva, compatible con la paginación y la búsqueda.
- El orden por columnas sigue disponible.

**Aviso informativo de cookies, sin banner de consentimiento.**

- El panel usa una única cookie _estrictamente necesaria_: la sesión, httpOnly. Para este tipo de cookie, las normas más estrictas (UE) piden informar, no pedir consentimiento.
- Pedir "Aceptar" algo que no se puede rechazar sería engañoso.
- Las leyes de datos de la región se basan en la transparencia. Por eso hay una página pública `/privacidad` que explica qué se guarda, cuánto dura y cómo se borra. Su texto es configurable (`config/privacy.ts`) para el texto legal de cada cliente.
- Si en el futuro se suma analítica o seguimiento, ahí se agrega un consentimiento real.
- Es una decisión técnica razonada, no asesoría legal.

**Sidebar que se expande al pasar el mouse.**

- Deja más espacio para las tablas sin perder la navegación.
- Se abre encima del contenido, para que la tabla no salte, con una pequeña demora que evita aperturas accidentales.
- Funciona con teclado (accesibilidad) y se puede fijar. En móvil sigue usando el botón, porque ahí no existe el hover.

**Docker Compose completo (db, migrate, api y web).**

- Todo el sistema se levanta con un comando, sin instalar Node ni PostgreSQL.
- Es reproducible y es la base del despliegue en cualquier plataforma de contenedores (por ejemplo, un VPS con Coolify).
- Las migraciones van en una tarea `migrate` separada, así la imagen del API no carga el CLI de Prisma (unos 200 MB menos).
- El seed solo siembra una base vacía, así que reiniciar nunca borra datos.

**CI en GitHub Actions.**

- Cada push pasa por formato, lint, tipos, build y las dos suites e2e.
- Nada que rompa el build o los tests llega a `main`.
- Ya dio resultado: detectó un error del seed (ventas "de hoy" con fecha futura cuando corre de madrugada) que en local no aparecía.

**Tests e2e del panel con Playwright.**

- El API ya tenía tests, pero los dos errores encontrados en las pruebas manuales eran del frontend: volver atrás después del logout, y la caída con el API apagado.
- Playwright prueba los flujos como un usuario real contra el build de producción y evita que esos errores vuelvan.

**Modo oscuro.**

- El Figma tiene el botón en la topbar.
- Es barato con shadcn y next-themes (claro, oscuro o sistema, sin parpadeo al cargar) y suma experiencia de usuario.

**Dashboard de Inicio (sin stock).**

- El Figma lo muestra como primera vista.
- Da valor de negocio inmediato: ventas e ingresos del período, ventas recientes y productos más vendidos.
- Se omite el bloque de inventario porque el enunciado excluye el stock.
- Las ventas canceladas no cuentan y los ingresos solo suman ventas pagadas: una venta pendiente todavía no es dinero recibido.
- Con el dashboard, `/` es el Inicio.

**Detalle de venta y Gestionar Orden.**

- El Figma nunca muestra qué productos tiene una venta. El detalle permite verificar lo que se registró con "Generar Venta": ítems, precio congelado y total calculado en el servidor.
- **Gestionar Orden** (está en el Figma): En Preparación → Enviado → Entregado, y Cancelado desde En Preparación o Enviado. Entregado y Cancelado son finales.
  - Las transiciones se validan **en el API** (409 con un mensaje claro si no es válida). El flujo se define en un solo lugar (`sale-status.ts`) y el detalle devuelve `allowedTransitions`, así el panel no repite las reglas.
  - Cada cambio queda en un **historial** (`sale_status_changes`): estado anterior y nuevo, nota opcional, usuario y fecha. Si el usuario se borra, el historial se conserva.
  - El cambio y su registro van en la misma transacción, y el update es condicional al estado leído: si dos personas cambian la misma venta a la vez, una recibe 409 en lugar de pisar el cambio de la otra.
  - Una venta cancelada deja de contar en las métricas de Inicio.
  - Se dejó fuera el resto del modal del Figma (pagos, reembolsos, envío con transportista): depende de una pasarela y de logística, que están fuera del alcance.
- Se abre con `?venta=<id>`, así que se puede enlazar (desde Inicio) y sobrevive a la recarga.

**Demo desplegada.**

- Permite probar el panel sin instalar nada, desde cualquier equipo.
- Valida que el proyecto funciona fuera del entorno local, con una base y servicios gestionados.

**Hosting de la demo: Vercel (web) + Render (API) + Neon (PostgreSQL), con plan gratuito.**

- Costo cero y despliegue rápido sin administrar servidores. Vercel es el entorno natural de Next.js.
- Riesgo conocido: Render apaga el API tras 15 minutos sin uso y tarda cerca de un minuto en despertar. Se mitiga así:
  - el login lo despierta apenas se abre;
  - el panel muestra "Despertando el servidor…" y se recarga solo cuando responde;
  - para un uso puntual, conviene abrirlo un par de minutos antes.
- El plan gratuito de Render no permite pre-deploy, así que las migraciones corren en el build.
- Con los Dockerfiles y el Compose, migrar a un VPS (por ejemplo, con Coolify) es directo.

**Otras decisiones de base**

- **El token nunca llega al JavaScript del navegador**: vive en una cookie httpOnly y lo agrega el BFF. Así se reduce el impacto de un XSS.
- **El total de la venta lo calcula el servidor**, en una transacción, con el precio vigente, que queda congelado en `SaleItem.unitPrice`. El total que muestra el formulario es solo informativo.
- **Búsqueda, orden y paginación en el servidor**, con un formato de respuesta común: escala con miles de registros y el `DataTable` es el mismo para todos los recursos.
- **Eliminar algo en uso se bloquea con un 409 y un mensaje claro**, sin borrados en cascada.
- **El CSV se genera en el servidor** (`GET /sales/export`, `GET /products/export`), no en el navegador. El navegador solo tiene la página visible; el servidor exporta _todas_ las filas que coinciden, reutilizando el mismo filtro y la misma lista blanca de orden que el listado (una sola fuente de verdad). Tiene un tope de 10.000 filas. El archivo va en UTF-8 con BOM para que Excel muestre bien los acentos, y los textos que empiezan con `=`, `+`, `-` o `@` se neutralizan para evitar la inyección de fórmulas. Se descartó generar `.xlsx`: suma una dependencia pesada y el CSV ya abre en Excel.
- **Los días se cuentan en la zona horaria del negocio** (`BUSINESS_TIMEZONE`, por defecto `America/Mexico_City`, coherente con `es-MX`/`MXN`). Las fechas se guardan en UTC, pero una venta a las 11:30 p. m. en Bogotá es de ese día aunque en UTC ya sea el siguiente. "Hoy", los "últimos 30 días" (30 días de calendario, hoy incluido), los días del gráfico y los períodos del asistente ("este mes", "ayer") salen de un único helper (`BusinessCalendar`), así no hay dos lógicas que se contradigan. Cada cliente (MX, CO, PE, CL, AR) pone su zona sin tocar código.
- **El gráfico de Inicio usa los mismos filtros que las tarjetas** (sin canceladas e ingresos solo de ventas pagadas), así que la suma de las barras coincide exactamente con "Ingresos". Los días sin ventas van en 0. Son barras y no una curva porque una curva suavizada inventa valores entre días con pocas ventas. Usa el componente de gráficos de shadcn (Recharts) y toma los colores de variables CSS, así que respeta el modo oscuro.
- **Unicidad de las marcas sin distinguir mayúsculas**, validada en el servicio y garantizada por un índice único sobre `lower(name)`, que cubre las escrituras simultáneas.

## Mejoras futuras

- **Stock e inventario**: existencias por producto y variante, y el bloque de inventario del dashboard.
- **Opciones y variantes** (talla, color), SKU y **subida de imágenes** (hoy es una URL).
- **Gestionar Orden** ampliado: pagos y reembolsos, datos de envío y notificar al cliente por email al cambiar el estado.
- **Roles y permisos**, varios usuarios y recuperación de contraseña.
- **i18n** de la interfaz (los textos ya están centralizados por módulo) y CRUD de clientes.
- Filtros avanzados, importación por CSV y reportes programados.
