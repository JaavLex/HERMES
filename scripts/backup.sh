#!/bin/bash
# HERMES Database Backup Script
# Add to crontab: 0 2 * * * /path/to/backup.sh

set -e

# Configuration
BACKUP_DIR="/var/backups/hermes"
DB_NAME="hermes_prod"
DB_USER="postgres"
RETENTION_DAYS=30
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/hermes_backup_$DATE.sql.gz"
LOG_FILE="/var/log/hermes/backup.log"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Log function
log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

log "Starting database backup..."

# Perform backup
pg_dump -U "$DB_USER" -F p "$DB_NAME" | gzip > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    log "Backup completed successfully: $BACKUP_FILE"
    
    # Get backup size
    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    log "Backup size: $SIZE"
    
    # Remove old backups
    log "Removing backups older than $RETENTION_DAYS days..."
    find "$BACKUP_DIR" -name "hermes_backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete
    
    # Count remaining backups
    COUNT=$(find "$BACKUP_DIR" -name "hermes_backup_*.sql.gz" | wc -l)
    log "Total backups retained: $COUNT"
else
    log "ERROR: Backup failed!"
    exit 1
fi

log "Backup process completed."
