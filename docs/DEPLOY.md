# Despliegue de la demo: Vercel + Render + Neon (planes gratuitos)

```
Navegador ──HTTPS──▶ Vercel (Next.js: páginas + BFF) ──HTTPS──▶ Render (API NestJS) ──TLS──▶ Neon (PostgreSQL)
```

- El navegador **solo habla con Vercel**. El BFF de Next llama al API desde el servidor con el JWT de la cookie httpOnly, así que **no hace falta CORS**.
- Orden: **1) Neon → 2) Render → 3) Vercel**, porque cada paso necesita la URL del anterior.
- Tiempo estimado: unos 30 minutos.

## Límites del plan gratuito (verificados en la documentación oficial el 25/11/2026)

| Servicio | Límite | Qué significa para la demo |
| --- | --- | --- |
| **Render** (API) | Se apaga tras **15 min sin tráfico** y tarda **≈1 minuto** en despertar. 750 h/mes por workspace. Sin shell ni disco persistente. **Sin `preDeployCommand`** (es solo de planes pagos). | El primer acceso después de un rato tarda. La web muestra "Despertando el servidor…" y reintenta sola; el login despierta el API en cuanto se abre. Las migraciones corren en el build (ver `render.yaml`). **Abre la demo 1–2 minutos antes de mostrarla.** |
| **Neon** (PostgreSQL) | 100 CU-hora/mes por proyecto, 1 GB de almacenamiento, se suspende tras 5 min sin uso (despierta en menos de un segundo). | Sobra para una demo. |
| **Vercel** (web) | Plan Hobby gratuito. Monorepo con npm workspaces: se configura el **Root Directory** en `apps/web`. | — |

Fuentes: [Render: servicios gratuitos](https://render.com/docs/free), [Render: deploys y pre-deploy](https://render.com/docs/deploys), [Render: Blueprint spec](https://render.com/docs/blueprint-spec), [Neon: límites del plan Free](https://neon.com/faqs/free-plan-limits-and-quotas), [Neon + Prisma](https://neon.com/docs/guides/prisma), [Vercel: monorepos](https://vercel.com/docs/monorepos), [Vercel: plan Hobby](https://vercel.com/docs/plans/hobby).

> Los términos de uso de Vercel (Hobby) y los límites pueden cambiar. Si la demo se usa con un cliente real o con fines comerciales, revisa los términos vigentes o pasa a un plan pago. Otra opción es el VPS con Coolify: el `docker-compose.yml` ya sirve de base.

## 1. Neon (base de datos)

1. Crea un proyecto en https://console.neon.tech. Región: **AWS US East (N. Virginia)**, la misma zona que Render y Vercel. Postgres 17 o superior.
2. En **Connect**, copia dos cadenas de conexión de la base `neondb`:
   - **Pooled** (el host lleva `-pooler`): será `DATABASE_URL`, la que usa la app.
   - **Direct** (desactiva "Connection pooling"): será `DATABASE_URL_UNPOOLED`, la que usan las migraciones. Prisma necesita una conexión directa porque el pooler trabaja en modo transacción.
3. Deja en las dos solo `?sslmode=require` al final y quita `&channel_binding=require` si aparece: el driver `pg` del API no lo necesita.

## 2. Render (API)

1. En https://dashboard.render.com → **New → Blueprint** → conecta el repo `cabanita2390/syroxtech-admin-panel` (rama `main`). Render lee `render.yaml`. Si la opción Blueprint no aparece en el menú, entra directo a https://dashboard.render.com/select-repo?type=blueprint.
2. Te va a pedir los valores marcados como secretos:
   - `DATABASE_URL`: la URL **pooled** de Neon.
   - `DATABASE_URL_UNPOOLED`: la URL **directa** de Neon.
   - `SEED_ADMIN_PASSWORD`: la contraseña del admin de la demo (por ejemplo `Admin123!`, la que figura en el README).
   - `OPENAI_API_KEY`: la clave de OpenAI para el asistente de IA. Es opcional: sin ella el asistente muestra "no disponible" y el resto funciona igual. Se pega solo aquí, nunca en el repo.
   - `JWT_SECRET` se genera solo.
   - `STORE_NAME` viene con `Tennis Star`: es el nombre de la tienda que usa el asistente. **Debe coincidir con `NEXT_PUBLIC_APP_NAME` de Vercel** (paso 3); si cambias uno, cambia el otro.
   - `BUSINESS_TIMEZONE` viene con `America/Mexico_City` (coherente con `es-MX`/`MXN`). Es la zona horaria del negocio: define qué es "hoy", los días del gráfico de Inicio y los períodos del dashboard y del asistente. Para otra tienda se cambia en Environment, por ejemplo `America/Bogota` o `America/Lima`. Si no está definida, el API usa ese mismo valor por defecto.
3. **Apply**. El build hace `npm ci`, compila el API, aplica las migraciones en Neon y, como la base está vacía, carga los datos de ejemplo (`SEED_ON_DEPLOY=true`). Los siguientes deploys no borran nada: el seed solo siembra una base vacía.
4. Cuando quede **Live**, prueba `https://<tu-servicio>.onrender.com/api/health`: debe responder `{"status":"ok","database":"up"}`. Swagger queda en `/docs`.
5. Anota la URL base del API: `https://<tu-servicio>.onrender.com/api`.

Si el repo es privado, Render pide autorizar su GitHub App con acceso a ese repo.

## 3. Vercel (web)

1. En https://vercel.com/new → importa el mismo repo.
2. **Root Directory: `apps/web`**. Framework: Next.js (se detecta solo). Deja activada la opción "Include files outside the root directory" (viene activada por defecto): el lockfile del monorepo está en la raíz.
3. **Environment Variables** (Production):

   | Variable | Valor |
   | --- | --- |
   | `API_URL` | `https://<tu-servicio>.onrender.com/api` |
   | `NEXT_PUBLIC_APP_NAME` | `Tennis Star` (igual a `STORE_NAME` en Render) |
   | `NEXT_PUBLIC_LOCALE` | `es-MX` |
   | `NEXT_PUBLIC_CURRENCY` | `MXN` |

   `COOKIE_SECURE` no hace falta: en producción la cookie ya va solo por HTTPS.
4. **Deploy**. Abre la URL de Vercel e inicia sesión con `admin@admin.com` y la contraseña del paso 2.
5. Si la instalación falla por el monorepo, en **Settings → Build and Deployment** pon como Install Command `cd ../.. && npm ci` y vuelve a desplegar.

Las `NEXT_PUBLIC_*` se incrustan al compilar: si las cambias, vuelve a desplegar.

## 4. Checklist antes de una demo

- [ ] Abre `https://<tu-servicio>.onrender.com/api/health` unos 2 minutos antes, para despertar el API.
- [ ] Entra a la web, genera una venta y revisa que aparezca en Ventas y en el Inicio.
- [x] Link de la demo en la sección "Demo" del README (web: https://syroxtech-admin-panel.vercel.app).

## Problemas frecuentes

| Síntoma | Causa y solución |
| --- | --- |
| La web muestra "Despertando el servidor…" | El API de Render estaba dormido. Espera hasta un minuto: la página se recarga sola. |
| El build de Render falla en `prisma migrate deploy` | Revisa `DATABASE_URL_UNPOOLED`: debe ser la URL **directa** (sin `-pooler`). |
| Login responde "No se pudo conectar con el servidor" | `API_URL` en Vercel está mal (debe terminar en `/api`) o el API no está Live. |
| La sesión no persiste | La web debe abrirse por HTTPS (la URL de Vercel ya lo es). |
