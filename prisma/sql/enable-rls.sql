-- Enable Postgres Row-Level Security on platoon-scoped tables.
--
-- Strategy:
--   - Each scoped table has a policy: a row is visible/writable iff
--     current_setting('app.platoon_id', true) is empty OR matches
--     row.platoonId.
--   - The "empty" branch makes RLS opt-in: routes that have not yet been
--     migrated to set the GUC continue to work. Routes that DO set it
--     get the platoon-tenant guarantee — even an SQL-injection that
--     bypassed the application's `where` clause cannot read another
--     platoon's data.
--   - Policies are FORCE-applied so the table owner cannot bypass them
--     (Prisma connects as a privileged user; without FORCE, RLS is
--     skipped for the owner).
--
-- Idempotent: re-running drops + recreates each policy.
--
-- Application wiring: each request handler that should be RLS-enforced
-- wraps its Prisma calls in a transaction with
--     SET LOCAL app.platoon_id = '<id>';
-- See server/utils/platoonContext.ts for the helper.

DO $$
DECLARE
  t TEXT;
  scoped_tables TEXT[] := ARRAY[
    'JournalEntry',
    'ReconReport',
    'ChatMessage',
    'Personnel',
    'LogisticalOrder',
    'Vehicle',
    'Trailer',
    'Supply',
    'CalendarEvent',
    'CommandSquad',
    'Squad',
    'SquadMember',
    'ActivityLog',
    'ConvoyItinerary',
    'PlatoonMembership',
    'PlatoonKeyShare',
    'MapPoint',
    'Route',
    'VehicleBooking',
    'TrailerBooking'
  ];
BEGIN
  FOREACH t IN ARRAY scoped_tables LOOP
    -- Some tables may not exist in older deployments; skip silently.
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = t
    ) THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);

      -- Drop and recreate the policy so updates to the rule take effect.
      EXECUTE format('DROP POLICY IF EXISTS hermes_tenant_isolation ON %I', t);
      EXECUTE format($p$
        CREATE POLICY hermes_tenant_isolation ON %I
        USING (
          coalesce(current_setting('app.platoon_id', true), '') = ''
          OR "platoonId" = current_setting('app.platoon_id', true)
        )
        WITH CHECK (
          coalesce(current_setting('app.platoon_id', true), '') = ''
          OR "platoonId" = current_setting('app.platoon_id', true)
        )
      $p$, t);
    END IF;
  END LOOP;
END $$;
