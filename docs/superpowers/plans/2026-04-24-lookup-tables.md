# Plan: Lookup tables for domain enums (option C, global scope)

**Date:** 2026-04-24
**Branch:** `feat/admin-panel` (continue) or new `feat/lookups`
**Decision recap:** Hybrid (5 domain enums → DB models, workflow enums stay), global scope (one HERMES = one battalion), translations stored as `label` + `labelFr`/`labelDe`/`labelIt` on each row (admin-editable in any of 4 languages).

---

## Goals
- Admin can CRUD ranks, functions, licenses, vehicle types, trailer types from `/admindash`.
- Removing hardcoded `RANKS`/`FUNCTIONS`/`LICENSES` dicts from page code.
- Frontend pulls labels from API, falls back to `label` if active locale missing.
- No regressions: existing Personnel/Vehicle/Trailer rows keep their values.

## Non-goals
- Per-platoon scoping (one global config).
- Migrating workflow enums (`OrderStatus`, `BookingStatus`, `EventType`, `AssignmentMode`, `PointType`, `RouteType`, `Readiness`, `Role`, `LogModule`, `LogAction`, `NATOSupplyClass`).
- Production migration scripts (no prod yet).

---

## Schema changes (`prisma/schema.prisma`)

Replace 5 enums with models:

```prisma
model RankDef {
  id        String  @id @default(cuid())
  key       String  @unique     // stable identifier (SOLDIER, CORPORAL, ...)
  label     String              // canonical English label
  labelFr   String?
  labelDe   String?
  labelIt   String?
  order     Int                 // sort order (replaces RANK_ORDER dict)
  archived  Boolean @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model FunctionDef {
  id        String  @id @default(cuid())
  key       String  @unique
  label     String
  labelFr   String?
  labelDe   String?
  labelIt   String?
  order     Int
  archived  Boolean @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model LicenseDef {
  id        String  @id @default(cuid())
  key       String  @unique
  label     String
  labelFr   String?
  labelDe   String?
  labelIt   String?
  order     Int
  archived  Boolean @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model VehicleTypeDef {
  id        String  @id @default(cuid())
  key       String  @unique
  label     String
  labelFr   String?
  labelDe   String?
  labelIt   String?
  order     Int
  archived  Boolean @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model TrailerTypeDef {
  id        String  @id @default(cuid())
  key       String  @unique
  label     String
  labelFr   String?
  labelDe   String?
  labelIt   String?
  order     Int
  archived  Boolean @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

Field type changes:
- `Personnel.rank: Rank` → `Personnel.rank: String` (stores `RankDef.key`)
- `Personnel.function: Function` → `Personnel.function: String`
- `Personnel.licenses: String` (JSON array) — unchanged storage, values are `LicenseDef.key`
- `Trailer.trailerType: TrailerType` → `Trailer.trailerType: String`
- `Vehicle.vehicleType: String` — already free text, no change

Drop enums: `Rank`, `Function`, `License`, `TrailerType`. Keep `VehicleType` enum block deletion (was unused).

**Referential integrity:** No FK constraint at DB level (Prisma can't FK to non-id unique on String). Application-layer validation: API rejects writes with unknown key. Trade-off accepted (avoids cascade complexity, matches existing free-text `vehicleType`).

## Seed (`prisma/seed-dev.ts`)

Seed defaults matching previous enum values:
- Rank: SOLDIER (1) → STAFF_SERGEANT (4) → LIEUTENANT (5), with FR/DE/IT from current i18n JSON
- Function: LOGISTICS_HANDLER (1), HEAVY_VEHICLE_DRIVER (2)
- License: CAR (1), DURO (2), TRUCK (3)
- VehicleType: 9 enum values + 2 extras (UNIMOG, PINZGAUER) seen in dev fixtures = 11 total
- TrailerType: 5 current values

Translations sourced from `src/i18n/locales/{en,fr,de,it}.json` keys (e.g. `personnel.ranks.soldier`).

## API

`server/routes/admin/lookups.ts` — admin-only:
- `GET /api/admin/lookups/:type` — list all (active + archived), ordered
- `POST /api/admin/lookups/:type` — body: `{key, label, labelFr?, labelDe?, labelIt?, order?}`. Auto-assigns `order = max+1` if omitted. 409 on duplicate `key`.
- `PATCH /api/admin/lookups/:type/:id` — partial update of label/labelFr/labelDe/labelIt/order/archived. `key` immutable.
- `DELETE /api/admin/lookups/:type/:id` — hard delete only if no rows reference the `key`. Else 409 with `{usedBy: count}`. Recommend archiving.

`:type` ∈ `rank | function | license | vehicle-type | trailer-type` (URL kebab → maps to model).

`server/routes/lookups.ts` — authenticated (any user):
- `GET /api/lookups` — returns `{rank: [...], function: [...], license: [...], vehicleType: [...], trailerType: [...]}`. Active only, ordered. Cached on client.

Mount in `server/index.ts`: lookups under `/api/lookups` (auth), admin/lookups under `/api/admin/lookups` (auth + requireAdmin).

## Frontend

### Hook + context
- `src/contexts/LookupsContext.tsx` — fetches `/api/lookups` once after auth, exposes `useLookups()` returning all 5 dicts plus a `getLabel(type, key)` helper that picks `labelFr|De|It` based on `i18n.language`, falls back to `label`, then `key`.
- Provider mounted in `src/main.tsx` after `AuthProvider`.

### Replace hardcoded dicts
For each file, remove inline `RANKS`/`FUNCTIONS`/`LICENSES` const dicts and replace with `useLookups()` reads:
- `src/pages/PersonnelManager.tsx`
- `src/pages/Organigram.tsx`
- `src/pages/TransportCentral.tsx`
- `src/pages/CalendarView.tsx`
- `src/pages/LogisticalOrders.tsx`
- `src/pages/admin/PersonnelAdmin.tsx`
- `src/pages/admin/VehiclesAdmin.tsx`
- `src/pages/admin/TrailersAdmin.tsx`

### Sorting
`RANK_ORDER` dict in PersonnelManager → derived from `lookups.rank` `order` field.

### Admin page
`src/pages/admin/LookupsAdmin.tsx`:
- Tabs: Ranks · Functions · Licenses · Vehicle types · Trailer types
- Table per tab: key (immutable, monospace), label, labelFr, labelDe, labelIt, order, archived
- Inline edit for label fields + order
- "Add" button → modal with key/label/translations
- Archive toggle (soft remove from dropdowns)
- Delete button → confirms; if 409 returns usage count, shows "Cannot delete: used by N rows. Archive instead?"
- Drag-to-reorder (or up/down arrows) — updates `order`

### Nav
`src/layouts/AdminLayout.tsx`: add `Lookups` NavLink (icon: `Tags` from lucide).

### Remove i18n keys
Delete `personnel.ranks.*`, `personnel.functions.*`, `personnel.licenses.*` keys from `src/i18n/locales/{en,fr,de,it}.json`. Labels now come from DB.

## Tests
`server/__tests__/admin-lookups.test.ts`:
- POST creates lookup
- POST duplicate key → 409
- PATCH updates label
- DELETE unused → 200
- DELETE in-use → 409 with usage count
- Non-admin → 403
- Public GET /api/lookups returns active only

## Tasks (subagent-driven)

1. **Schema**: replace 5 enums with models, change column types to String, db push
2. **Seed**: add lookup seeding with EN/FR/DE/IT from current i18n
3. **API admin/lookups**: full CRUD + usage check
4. **API public lookups**: GET endpoint
5. **Mount + AuthPayload unchanged**: register routes in server/index.ts
6. **LookupsContext**: hook + provider, mount in main.tsx
7. **Replace dicts** in PersonnelManager + Organigram (highest usage)
8. **Replace dicts** in TransportCentral + CalendarView + LogisticalOrders
9. **Replace dicts** in admin pages (PersonnelAdmin, VehiclesAdmin, TrailersAdmin)
10. **LookupsAdmin page**: 5 tabs, CRUD UI
11. **AdminLayout nav** entry
12. **Strip i18n keys** rank/function/license from 4 locale files
13. **Tests** for admin-lookups
14. **README**: short section on managing lookups

## Risks / mitigations
- **Existing rows with enum values** — seed uses identical `key` values, so existing string columns continue to resolve. No backfill needed.
- **Unknown keys breaking UI** — `getLabel` falls back to raw key, never throws.
- **Race: admin deletes rank in use** — usage check inside same transaction; UI message guides toward archive.
- **i18n removal breaks pages still reading old keys** — do removal in step 12 after all replacements done.
- **Seed clobbers admin label edits** — dev seed unconditionally refreshes label/labelFr/labelDe/labelIt/order on every run. Admin renaming "Soldier" → "Trooper" in dev will be overwritten on next `db:seed`. Acceptable for dev (throwaway data); prod bootstrap should NOT run this seed (use `admin:bootstrap` only).

## Success criteria
- All 5 admin tabs functional: create/rename/translate/reorder/archive/delete.
- All 8 affected frontend pages render labels from DB.
- `npm test` green; `npx tsc -b --noEmit` no new errors.
- `npm run dev:db:reset` produces working app with all default values pre-seeded.
