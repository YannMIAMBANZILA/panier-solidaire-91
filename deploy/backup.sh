#!/bin/sh
# Sauvegarde quotidienne de la base (cron : 0 3 * * * /opt/panier-solidaire-91/deploy/backup.sh)
# Garde 14 jours de dumps compressés dans /var/backups/panier.
set -eu
cd "$(dirname "$0")/.."
mkdir -p /var/backups/panier
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "/var/backups/panier/$(date +%F).sql.gz"
find /var/backups/panier -name '*.sql.gz' -mtime +14 -delete
