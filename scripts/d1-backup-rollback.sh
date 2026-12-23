#!/usr/bin/env bash
set -euo pipefail

# Cloudflare D1 Backup & Rollback Helper for bepthucduong.org
# Usage:
#   ./scripts/d1-backup-rollback.sh backup [remote|local]
#   ./scripts/d1-backup-rollback.sh time-travel-info
#   ./scripts/d1-backup-rollback.sh restore-bookmark <BOOKMARK_ID>
#   ./scripts/d1-backup-rollback.sh restore-sql <BACKUP_SQL_FILE> [remote|local]

DB_NAME="${D1_DATABASE_NAME:-bepthucduong-db}"
BACKUP_DIR="backups"
CMD="${1:-help}"

mkdir -p "$BACKUP_DIR"

case "$CMD" in
  backup)
    TARGET="${2:-remote}"
    STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
    OUT_FILE="${BACKUP_DIR}/${DB_NAME}-${TARGET}-${STAMP}.sql"
    if [ "$TARGET" = "local" ]; then
      npx wrangler d1 export "$DB_NAME" --local --output="$OUT_FILE"
    else
      npx wrangler d1 export "$DB_NAME" --remote --output="$OUT_FILE"
    fi
    echo "Backup saved to: $OUT_FILE"
    ;;

  time-travel-info)
    npx wrangler d1 time-travel info "$DB_NAME"
    ;;

  restore-bookmark)
    BOOKMARK="${2:?Missing Cloudflare D1 bookmark ID}"
    npx wrangler d1 time-travel restore "$DB_NAME" --bookmark="$BOOKMARK"
    echo "D1 database restored to bookmark: $BOOKMARK"
    ;;

  restore-sql)
    SQL_FILE="${2:?Missing path to SQL backup file}"
    TARGET="${3:-local}"
    if [ ! -f "$SQL_FILE" ]; then
      echo "File not found: $SQL_FILE" >&2
      exit 1
    fi
    if [ "$TARGET" = "remote" ]; then
      npx wrangler d1 execute "$DB_NAME" --remote --file="$SQL_FILE"
    else
      npx wrangler d1 execute "$DB_NAME" --local --file="$SQL_FILE"
    fi
    echo "Restored SQL backup from $SQL_FILE to $TARGET"
    ;;

  *)
    cat <<EOF
bepthucduong.org — D1 Backup & Rollback Tool

Commands:
  backup [remote|local]             Export full D1 database SQL dump to ./backups/
  time-travel-info                  Print current Cloudflare D1 Time Travel bookmark
  restore-bookmark <BOOKMARK_ID>    Roll back remote D1 database to a Time Travel bookmark
  restore-sql <FILE> [remote|local] Execute a previously exported SQL backup file
EOF
    ;;
esac
