#!/bin/sh
# Migrations, puis données de démo si SEED_IF_EMPTY=true et base vide, puis l'API.
set -e
npx prisma migrate deploy
if node scripts/seed-if-empty.mjs; then
  echo "Base vide : chargement des données de démo"
  npx prisma db seed
fi
exec node dist/server.js
