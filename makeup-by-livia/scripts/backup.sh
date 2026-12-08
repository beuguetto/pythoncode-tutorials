#!/usr/bin/env bash
# Backup do banco (pg_dump formato custom) e das mídias enviadas.
# Uso: DATABASE_URL=... ./scripts/backup.sh [pasta_destino]
set -euo pipefail
: "${DATABASE_URL:?Defina DATABASE_URL}"
DEST="${1:-./backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$DEST"
umask 077
DB_URL="${DATABASE_URL%%\?*}"   # remove parâmetros do Prisma (?schema=public)
pg_dump --format=custom --no-owner --no-privileges --dbname="$DB_URL" --file="$DEST/livia-db-$STAMP.dump"
if [ -d storage/uploads ]; then
  tar -czf "$DEST/livia-media-$STAMP.tar.gz" -C storage uploads
fi
# Mantém os 30 backups mais recentes de cada tipo
ls -1t "$DEST"/livia-db-*.dump 2>/dev/null | tail -n +31 | xargs -r rm -f
ls -1t "$DEST"/livia-media-*.tar.gz 2>/dev/null | tail -n +31 | xargs -r rm -f
echo "Backup concluído em $DEST ($STAMP)"
