#!/bin/bash
set -e

BACKUP_DIR="/var/backups/globsuite"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="$BACKUP_DIR/globsuite_db_$TIMESTAMP.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "Starting GlobSuite MySQL backup at $(date)..."
mysqldump -h "${DB_HOST:-127.0.0.1}" -P "${DB_PORT:-3306}" -u "${DB_USER:-root}" -p"${DB_PASSWORD:-root}" \
    --single-transaction --quick --routines --triggers --default-character-set=utf8mb4 globsuite | gzip > "$FILENAME"

echo "Backup completed successfully: $FILENAME"

# Retain backups for 30 days
find "$BACKUP_DIR" -type f -name "globsuite_db_*.sql.gz" -mtime +30 -delete

