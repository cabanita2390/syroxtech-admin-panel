# syntax=docker/dockerfile:1
# API (NestJS + Prisma). Se construye desde la raíz del monorepo:
#   docker build -f apps/api/Dockerfile .                    → imagen del API (runtime)
#   docker build -f apps/api/Dockerfile --target migrator .  → migraciones y seed
ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS base
WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false

# Dependencias completas (para compilar). Solo los manifiestos: la capa se cachea
# mientras no cambien las dependencias.
FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
RUN npm ci --workspace @admin/api --include-workspace-root=false

FROM deps AS build
COPY tsconfig.base.json ./
COPY apps/api apps/api
# prisma.config.ts exige DATABASE_URL incluso para `prisma generate` (no se conecta).
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run build -w @admin/api

# Tarea de un solo uso: `prisma migrate deploy` y seed opcional. Usa el CLI de Prisma
# (dependencia de desarrollo, ~200 MB), que así no viaja en la imagen del API.
FROM build AS migrator
ENV PRISMA_HIDE_UPDATE_MESSAGE=1
WORKDIR /app/apps/api
USER node
ENTRYPOINT ["sh", "./docker-migrate.sh"]

# Solo dependencias de producción. --omit=optional deja afuera el CLI de Prisma: figura
# como "devOptional" (peer opcional de @prisma/client) y --omit=dev no lo quita.
FROM base AS prod-deps
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
RUN npm ci --workspace @admin/api --include-workspace-root=false --omit=dev --omit=optional \
  && npm cache clean --force

FROM base AS runtime
ENV NODE_ENV=production PORT=3001
COPY --from=prod-deps /app ./
WORKDIR /app/apps/api
COPY --from=build /app/apps/api/dist ./dist
# Usuario sin privilegios que trae la imagen oficial de Node.
USER node
EXPOSE 3001
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/main.js"]
