# syntax=docker/dockerfile:1
# Web (Next.js, salida standalone). Se construye desde la raíz del monorepo:
#   docker build -f apps/web/Dockerfile .
ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS base
WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
RUN npm ci --workspace @admin/web --include-workspace-root=false

FROM deps AS build
# Marca blanca y formato: las NEXT_PUBLIC_* se incrustan en el bundle al compilar.
ARG NEXT_PUBLIC_APP_NAME="Tennis Star"
ARG NEXT_PUBLIC_LOCALE=es-MX
ARG NEXT_PUBLIC_CURRENCY=MXN
ENV NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME \
  NEXT_PUBLIC_LOCALE=$NEXT_PUBLIC_LOCALE \
  NEXT_PUBLIC_CURRENCY=$NEXT_PUBLIC_CURRENCY
COPY tsconfig.base.json ./
COPY apps/web apps/web
RUN npm run build -w @admin/web

# Solo el servidor standalone (sin node_modules completos): imagen chica.
FROM base AS runtime
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/login').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "apps/web/server.js"]
