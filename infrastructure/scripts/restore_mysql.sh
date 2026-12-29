#!/bin/bash
set -e

if [ -z "$1" ]; then
    echo "Usage: ./restore_mysql.sh <backup_file.sql.gz>"
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    echo "Error: File $BACKUP_FILE not found."
    exit 1
fi

echo "Restoring GlobSuite database from $BACKUP_FILE..."
gunzip < "$BACKUP_FILE" | mysql -h "${DB_HOST:-127.0.0.1}" -P "${DB_PORT:-3306}" -u "${DB_USER:-root}" -p"${DB_PASSWORD:-root}" globsuite

echo "Database restore completed successfully."

