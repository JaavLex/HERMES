#!/bin/bash
# Bootstrap the prisma/migrations directory for an existing deployment.
#
# Today, prisma/migrations only contains migration_lock.toml and the
# production schema is applied via `prisma db push`. This is a footgun:
#   - no migration history → no rollback
#   - silent schema drift between environments
#   - new fields can't be introduced safely without `db push --force-reset`,
#     which deletes data.
#
# Run this script ONCE on each environment to:
#   1. Generate a baseline migration (representing the schema as it is now).
#   2. Mark that baseline as already-applied via `prisma migrate resolve`.
#   3. From then on, use `prisma migrate dev` / `prisma migrate deploy`
#      for every subsequent change.
#
# Pre-requisite: a working DATABASE_URL pointing at the env's DB. The
# script does not modify schema; it only updates the _prisma_migrations
# table to record the baseline as applied.
#
# Reference:
#   https://www.prisma.io/docs/guides/migrate/developing-with-prisma-migrate/baselining

set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
    echo "ERROR: DATABASE_URL must be set."
    exit 1
fi

MIGRATION_NAME="${MIGRATION_NAME:-0_init}"
MIGRATION_DIR="prisma/migrations/$MIGRATION_NAME"

if [ -d "$MIGRATION_DIR" ]; then
    echo "Baseline migration $MIGRATION_DIR already exists. Refusing to overwrite."
    echo "If you intend to recreate it, rm -rf the directory first (data is safe)."
    exit 1
fi

mkdir -p "$MIGRATION_DIR"

echo "Generating baseline migration SQL from prisma/schema.prisma..."
npx prisma migrate diff \
    --from-empty \
    --to-schema-datamodel prisma/schema.prisma \
    --script \
    > "$MIGRATION_DIR/migration.sql"

echo "Marking baseline as already applied (no-op against current DB)..."
npx prisma migrate resolve --applied "$MIGRATION_NAME"

echo
echo "Done. From now on:"
echo "  - new schema changes:   npx prisma migrate dev --name <description>"
echo "  - production deploys:   npx prisma migrate deploy"
echo
echo "Verify with: npx prisma migrate status"
