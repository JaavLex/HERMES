-- Enable Postgres Row-Level Security on platoon-scoped tables.
--
-- Two modes, selected via :strict psql variable (default = permissive):
--
--   Permissive (default, opt-in):
--     A row is visible/writable iff
--       current_setting('app.platoon_id', true) is empty OR matches
--       row.platoonId.
--     The empty-GUC branch lets routes that have not yet been wrapped in
--     `withPlatoonContext` keep working. New code paths that DO set the
--     GUC get the platoon-tenant guarantee at the database layer.
--
--   Strict (opt-out, default-deny):
--     A row is visible/writable iff the GUC is set AND matches. Any
--     handler that forgets `withPlatoonContext` will now fail closed.
--
--     Run this once every server route has been audited:
--       psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -v strict=1 \
--            -f prisma/sql/enable-rls.sql
--
--   admin / cross-tenant operations:
--     Use server/utils/platoonContext.ts:withoutPlatoonContext (it
--     explicitly sets app.platoon_id='' which the strict policy still
--     rejects — see below). For strict mode, that helper needs to be
--     run by a Postgres role marked BYPASSRLS, or you need to disable
--     RLS for the duration of the admin op.
--
-- Policies are FORCE-applied so the table owner cannot bypass them
-- (Prisma connects as a privileged user; without FORCE, RLS is skipped
-- for the owner).
--
-- Idempotent: re-running drops + recreates each policy.

\if :{?strict}
\else
\set strict 0
\endif

DO $$
DECLARE
  t TEXT;
  policy_using TEXT;
  policy_check TEXT;
  is_strict BOOLEAN := :strict::int = 1;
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
  IF is_strict THEN
    policy_using :=
      $u$"platoonId" = current_setting('app.platoon_id', true)$u$;
    policy_check := policy_using;
    RAISE NOTICE 'enable-rls: STRICT mode — handlers must set app.platoon_id';
  ELSE
    policy_using := $u$
      coalesce(current_setting('app.platoon_id', true), '') = ''
      OR "platoonId" = current_setting('app.platoon_id', true)
    $u$;
    policy_check := policy_using;
    RAISE NOTICE 'enable-rls: permissive mode — empty GUC bypasses policy';
  END IF;

  FOREACH t IN ARRAY scoped_tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = t
    ) THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);

      EXECUTE format('DROP POLICY IF EXISTS hermes_tenant_isolation ON %I', t);
      EXECUTE format(
        'CREATE POLICY hermes_tenant_isolation ON %I USING (%s) WITH CHECK (%s)',
        t, policy_using, policy_check
      );
    END IF;
  END LOOP;
END $$;
