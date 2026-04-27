#!/bin/bash
# HERMES Database Restore Script
#
# Accepts either:
#   *.sql.gz       (plaintext gzipped dump)
#   *.sql.gz.gpg   (GPG-encrypted gzipped dump — requires the matching
#                  private key in the runner's keyring)

set -euo pipefail

if [ -z "${1:-}" ]; then
    echo "Usage: $0 /path/to/backup.sql.gz[.gpg]"
    exit 1
fi

BACKUP_FILE="$1"
DB_NAME="${DB_NAME:-hermes_prod}"
DB_USER="${DB_USER:-postgres}"
LOG_FILE="${LOG_FILE:-/var/log/hermes/restore.log}"

mkdir -p "$(dirname "$LOG_FILE")"

log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

if [ ! -f "$BACKUP_FILE" ]; then
    log "ERROR: Backup file not found: $BACKUP_FILE"
    exit 1
fi

log "Starting database restore from: $BACKUP_FILE"

# Integrity check. backup.sh writes a sibling .sha256 manifest. Refuse to
# proceed if the manifest is missing (so the operator notices) OR if the
# hash does not match (corruption / tampering).
MANIFEST="$BACKUP_FILE.sha256"
if [ ! -f "$MANIFEST" ]; then
    log "ERROR: integrity manifest $MANIFEST not found. Refusing restore."
    log "       (Pass SKIP_INTEGRITY=1 to bypass — only for old backups predating the manifest.)"
    if [ "${SKIP_INTEGRITY:-0}" != "1" ]; then
        exit 1
    fi
    log "WARN: SKIP_INTEGRITY=1 — restoring without verification."
else
    EXPECTED=$(cat "$MANIFEST")
    ACTUAL=$(sha256sum "$BACKUP_FILE" | awk '{print $1}')
    if [ "$EXPECTED" != "$ACTUAL" ]; then
        log "ERROR: hash mismatch. expected=$EXPECTED actual=$ACTUAL"
        log "       backup is corrupt or has been modified. Refusing restore."
        exit 1
    fi
    log "Integrity check passed (sha256: $ACTUAL)"
fi

# Confirm restoration
read -p "This will overwrite the current database. Are you sure? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    log "Restore cancelled by user."
    exit 0
fi

# Drop existing connections
log "Terminating existing database connections..."
psql -U "$DB_USER" -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();"

# Restore database. If the file is GPG-encrypted, decrypt to stdout first.
log "Restoring database..."
case "$BACKUP_FILE" in
    *.gpg)
        if ! command -v gpg >/dev/null 2>&1; then
            log "ERROR: backup is GPG-encrypted but gpg not installed"
            exit 1
        fi
        gpg --batch --quiet --decrypt "$BACKUP_FILE" \
            | gunzip -c \
            | psql -U "$DB_USER" -d "$DB_NAME"
        ;;
    *)
        gunzip -c "$BACKUP_FILE" | psql -U "$DB_USER" -d "$DB_NAME"
        ;;
esac

if [ $? -eq 0 ]; then
    log "Database restored successfully."
else
    log "ERROR: Restore failed!"
    exit 1
fi

log "Restore process completed."
