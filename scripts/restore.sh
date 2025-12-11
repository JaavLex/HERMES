#!/bin/bash
# HERMES Database Restore Script
# Usage: ./restore.sh /path/to/backup.sql.gz

set -e

if [ -z "$1" ]; then
    echo "Usage: $0 /path/to/backup.sql.gz"
    exit 1
fi

BACKUP_FILE="$1"
DB_NAME="hermes_prod"
DB_USER="postgres"
LOG_FILE="/var/log/hermes/restore.log"

# Log function
log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

if [ ! -f "$BACKUP_FILE" ]; then
    log "ERROR: Backup file not found: $BACKUP_FILE"
    exit 1
fi

log "Starting database restore from: $BACKUP_FILE"

# Confirm restoration
read -p "This will overwrite the current database. Are you sure? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    log "Restore cancelled by user."
    exit 0
fi

# Drop existing connections
log "Terminating existing database connections..."
psql -U "$DB_USER" -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();"

# Restore database
log "Restoring database..."
gunzip -c "$BACKUP_FILE" | psql -U "$DB_USER" -d "$DB_NAME"

if [ $? -eq 0 ]; then
    log "Database restored successfully."
else
    log "ERROR: Restore failed!"
    exit 1
fi

log "Restore process completed."
