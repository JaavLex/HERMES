-- Migration: User audit / lockout fields + Personnel PII lifecycle.
--
-- Apply via:
--   npx prisma migrate deploy            (after init-migrations.sh has baselined)
-- or directly:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f prisma/migrations/20260426_add_audit_and_pii_lifecycle/migration.sql
--
-- All ALTER TABLE statements add nullable columns or columns with DEFAULT,
-- so the migration is non-blocking on Postgres 11+.

BEGIN;

-- User: lockout + login telemetry + forced-2FA-enrollment flag.
ALTER TABLE "User"
    ADD COLUMN IF NOT EXISTS "lastLoginAt"           TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "lastFailedLoginAt"     TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "failedLoginCount"      INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "lockedUntil"           TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "passwordChangedAt"     TIMESTAMP(3) NOT NULL DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS "totpEnrollmentRequired" BOOLEAN NOT NULL DEFAULT false;

-- Personnel: PII lifecycle (consent, retention, soft-delete tombstone).
ALTER TABLE "Personnel"
    ADD COLUMN IF NOT EXISTS "consentAt"      TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "retentionUntil" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "deletedAt"      TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Personnel_deletedAt_idx"      ON "Personnel" ("deletedAt");
CREATE INDEX IF NOT EXISTS "Personnel_retentionUntil_idx" ON "Personnel" ("retentionUntil");

COMMIT;
