#!/bin/sh
# Tarea "migrate" del Compose: aplica las migraciones y, si se pide, el seed.
# El API arranca recién cuando esta tarea termina bien.
set -e

echo "Aplicando migraciones…"
npx prisma migrate deploy

# SEED_ON_START=true carga los datos de ejemplo solo si la base está vacía
# (el usuario admin se crea o actualiza siempre). Volver a levantar no borra datos.
if [ "$SEED_ON_START" = "true" ]; then
  echo "Seed (solo si la base está vacía)…"
  SEED_ONLY_IF_EMPTY=true npx prisma db seed
fi
