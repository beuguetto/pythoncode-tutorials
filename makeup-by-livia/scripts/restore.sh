#!/usr/bin/env bash
# Restaura um backup gerado por backup.sh. ATENÇÃO: substitui os dados atuais do banco.
# Uso: DATABASE_URL=... ./scripts/restore.sh backups/livia-db-AAAAMMDD-HHMMSS.dump [backups/livia-media-....tar.gz]
set -euo pipefail
: "${DATABASE_URL:?Defina DATABASE_URL}"
DUMP="${1:?Informe o arquivo .dump}"
MEDIA="${2:-}"
read -r -p "Isto vai SUBSTITUIR os dados atuais do banco. Digite RESTAURAR para continuar: " CONFIRM
[ "$CONFIRM" = "RESTAURAR" ] || { echo "Cancelado."; exit 1; }
DB_URL="${DATABASE_URL%%\?*}"
pg_restore --clean --if-exists --no-owner --no-privileges --single-transaction --dbname="$DB_URL" "$DUMP"
if [ -n "$MEDIA" ]; then
  mkdir -p storage
  tar -xzf "$MEDIA" -C storage
fi
echo "Restauração concluída."
