#!/bin/bash
# HERMES Database Backup Script
#
# Default behaviour:
#   pg_dump | gzip > <backup>.sql.gz
#
# Encrypted-at-rest mode (recommended for prod):
#   Set BACKUP_GPG_RECIPIENT to a GPG key id or email already imported into
#   the runner's keyring. Output becomes <backup>.sql.gz.gpg and the
#   plaintext gzip is never written to disk.
#
# Add to crontab:
#   0 2 * * * BACKUP_GPG_RECIPIENT=ops@example.mil /path/to/backup.sh
set -euo pipefail

# Configuration
BACKUP_DIR="${BACKUP_DIR:-/var/backups/hermes}"
DB_NAME="${DB_NAME:-hermes_prod}"
DB_USER="${DB_USER:-postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
GPG_RECIPIENT="${BACKUP_GPG_RECIPIENT:-}"
DATE=$(date +%Y%m%d_%H%M%S)
LOG_FILE="${LOG_FILE:-/var/log/hermes/backup.log}"

mkdir -p "$BACKUP_DIR"
mkdir -p "$(dirname "$LOG_FILE")"

log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

if [ -n "$GPG_RECIPIENT" ]; then
    if ! command -v gpg >/dev/null 2>&1; then
        log "ERROR: BACKUP_GPG_RECIPIENT set but gpg not installed"
        exit 1
    fi
    if ! gpg --list-keys "$GPG_RECIPIENT" >/dev/null 2>&1; then
        log "ERROR: GPG public key for '$GPG_RECIPIENT' not in keyring"
        exit 1
    fi
    BACKUP_FILE="$BACKUP_DIR/hermes_backup_$DATE.sql.gz.gpg"
    log "Starting encrypted backup → $BACKUP_FILE (recipient: $GPG_RECIPIENT)"
    # Stream the dump straight into gpg so the plaintext gzip never lands
    # on disk. --trust-model always lets the script proceed without
    # interactive trust prompts; the operator is responsible for vetting
    # the imported key out-of-band.
    pg_dump -U "$DB_USER" -F p "$DB_NAME" \
        | gzip \
        | gpg --batch --yes --trust-model always \
              --encrypt --recipient "$GPG_RECIPIENT" \
              --output "$BACKUP_FILE"
    PATTERN="hermes_backup_*.sql.gz.gpg"
else
    BACKUP_FILE="$BACKUP_DIR/hermes_backup_$DATE.sql.gz"
    log "WARNING: BACKUP_GPG_RECIPIENT not set — backup is unencrypted"
    log "Starting plaintext backup → $BACKUP_FILE"
    pg_dump -U "$DB_USER" -F p "$DB_NAME" | gzip > "$BACKUP_FILE"
    PATTERN="hermes_backup_*.sql.gz"
fi

# Restrict to owner; defends against an accidentally permissive umask.
chmod 600 "$BACKUP_FILE"

SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
log "Backup completed: $BACKUP_FILE ($SIZE)"

# Integrity manifest. Restore.sh recomputes the hash and refuses to load a
# backup whose checksum does not match — defends against silent disk
# corruption AND against an attacker who tampers with the backup file
# between dump and restore.
MANIFEST="$BACKUP_FILE.sha256"
sha256sum "$BACKUP_FILE" | awk '{print $1}' > "$MANIFEST"
chmod 600 "$MANIFEST"
log "Wrote integrity manifest: $MANIFEST"

log "Removing backups older than $RETENTION_DAYS days..."
find "$BACKUP_DIR" -name "$PATTERN" -mtime +"$RETENTION_DAYS" -delete
# Drop orphaned manifests too.
find "$BACKUP_DIR" -name "$PATTERN.sha256" -mtime +"$RETENTION_DAYS" -delete

COUNT=$(find "$BACKUP_DIR" -name "$PATTERN" | wc -l)
log "Total backups retained: $COUNT"

log "Backup process completed."
