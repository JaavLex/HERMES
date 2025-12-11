#!/bin/bash
# Heroku Scheduler Task - Database Backup
# Run this via Heroku Scheduler addon: https://dashboard.heroku.com

set -e

echo "[$(date)] Starting Heroku database backup..."

# Heroku automatically creates backups for Heroku Postgres
# This script captures additional backup to external storage if needed

# Get database URL from Heroku
DB_URL="${DATABASE_URL}"

if [ -z "$DB_URL" ]; then
    echo "ERROR: DATABASE_URL not set"
    exit 1
fi

# Option 1: Use Heroku's built-in backup (recommended)
if command -v heroku &> /dev/null; then
    APP_NAME="${HEROKU_APP_NAME:-hermes-logistics}"
    heroku pg:backups:capture --app "$APP_NAME"
    echo "✓ Heroku Postgres backup created"
    
    # List recent backups
    heroku pg:backups --app "$APP_NAME" | head -5
else
    echo "⚠ Heroku CLI not available, using pg_dump fallback"
    
    # Option 2: Manual pg_dump (if needed for external storage)
    BACKUP_DIR="${BACKUP_DIR:-/tmp/backups}"
    mkdir -p "$BACKUP_DIR"
    
    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    BACKUP_FILE="$BACKUP_DIR/hermes_backup_$TIMESTAMP.sql.gz"
    
    # Extract connection details from DATABASE_URL
    pg_dump "$DB_URL" | gzip > "$BACKUP_FILE"
    
    echo "✓ Manual backup created: $BACKUP_FILE"
    
    # Upload to S3 if configured
    if [ -n "$AWS_ACCESS_KEY_ID" ] && [ -n "$AWS_S3_BACKUP_BUCKET" ]; then
        if command -v aws &> /dev/null; then
            aws s3 cp "$BACKUP_FILE" "s3://$AWS_S3_BACKUP_BUCKET/hermes/"
            echo "✓ Backup uploaded to S3"
            
            # Clean up local file
            rm "$BACKUP_FILE"
        fi
    fi
fi

echo "[$(date)] Backup completed successfully"
