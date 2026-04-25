# Pages Refactor + SSE Console Fix

**Date:** 2026-04-24
**Branch context:** `feat/admin-panel` (current). Refactor work branches as `feat/refactor-phase-N` each.
**Owner:** Boris (Lt. Alexandre Javet)

## Problem

Several page/component files have grown to 1000–8000+ LOC, mixing types, fetch calls, state, forms, modals, tables and presentation in a single file. Largest: `src/pages/TransportCentral.tsx` at 8286 lines. Difficult to read, navigate, review, and safely modify.

Separately, the SSE log console in `RouteGenerationModal` (triggered from `MapView` → "Generate Routes") shows nothing on screen, even though the server broadcasts logs.

## Goals

1. Each page file < ~250 LOC; each component < ~400 LOC; each hook < ~300 LOC.
2. Clear separation between **types**, **api calls**, **state/side-effects (hooks)**, **presentation (components)**, and **page orchestration**.
3. No behavior change. All existing UX preserved.
4. Fix SSE streaming so the route-generation console displays live logs.

## Non-goals

- No new features.
- No new test infrastructure (vitest + supertest stay as-is).
- No i18n key changes.
- No database / schema changes.
- No design system / styling changes.

## Scope — Files in this refactor (13)

All source files > 1000 LOC:

| File | LOC | Target |
|---|---|---|
| `src/pages/TransportCentral.tsx` | 8286 | ~200 |
| `src/pages/CalendarView.tsx` | 4253 | ~180 |
| `src/pages/LogisticalOrders.tsx` | 3475 | ~180 |
| `src/components/ConvoyPlannerModal.tsx` | 2240 | ~200 |
| `src/pages/Organigram.tsx` | 1768 | ~150 |
| `src/pages/ReconReports.tsx` | 1705 | ~150 |
| `src/pages/MapView.tsx` | 1705 | ~200 |
| `src/components/RouteViewerModal.tsx` | 1661 | ~250 |
| `src/components/RoutePlannerModal.tsx` | 1659 | ~250 |
| `src/pages/PersonnelManager.tsx` | 1559 | ~180 |
| `src/pages/SuppliesManager.tsx` | 1434 | ~180 |
| `src/components/ConvoyViewerModal.tsx` | 1191 | ~200 |
| `src/utils/printUtils.ts` | 1116 | ~100 (index) |

Plus one bug-fix commit to `server/index.ts` (SSE compression filter).

## Architecture

Flat 5-layer split. Dependencies flow one direction only.

```
src/
├── types/        domain types            (zero deps)
├── api/          fetch wrappers          (uses: types)
├── hooks/        state + side-effects    (uses: types, api, contexts)
├── components/   pure presentation       (uses: types, hooks via props OR own hook)
└── pages/        orchestration           (uses: hooks + components)
```

**Rules**

- `src/api/*` — plain async functions, return `Promise<T>`, throw on `!res.ok`. No React imports.
- `src/hooks/*` — the only place with `useState`/`useEffect` for server data. Return shape `{ data, loading, error, actions }`.
- `src/components/*` — presentational. Props in, events out. No direct `fetch`. No `useEffect` for data loading. May use `useState` for local UI state (open/closed, hover, input focus).
- `src/pages/*` — composes hooks + components. Wires tab state, routing params, layout.

**Context usage**

- `useAuth()` and `useLookups()` stay in components where needed — no prop drilling.
- New hooks may call `useAuth` / `useLookups` directly.

## Folder structure (flat, option C)

Following existing convention (no `features/*`). Co-locate by kind:

```
src/types/
  transport.ts, logistics.ts, calendar.ts, recon.ts, personnel.ts, supplies.ts, route.ts, convoy.ts
src/api/
  vehicles.ts, trailers.ts, bookings.ts, trailerBookings.ts, driverAssignments.ts,
  orders.ts, events.ts, reconReports.ts, personnel.ts, supplies.ts,
  routes.ts, convoys.ts, activityLog.ts
src/hooks/
  transport/ useVehicles.ts, useTrailers.ts, useVehicleBookings.ts,
             useTrailerBookings.ts, useDriverAssignment.ts,
             useAvailabilityCheck.ts, useActivityHistory.ts
  logistics/ useOrders.ts, useOrderForm.ts, useOrderFilters.ts
  calendar/  useCalendarEvents.ts, useEventForm.ts, useEventFilters.ts
  recon/     useReconReports.ts, useReportForm.ts, useReportFilters.ts
  personnel/ usePersonnel.ts, usePersonnelForm.ts, usePersonnelFilters.ts
  supplies/  useSupplies.ts, useSupplyForm.ts, useStockAdjust.ts
  map/       useMapData.ts, usePointManagement.ts, useRouteLayers.ts,
             useRouteGeneration.ts, useMapFilters.ts
  convoy/    useConvoyPlanner.ts, useConvoyViewer.ts, useRouteSelection.ts,
             useConvoyValidation.ts
  org/       useOrgTree.ts, useOrgDragDrop.ts
  route/     useRouteViewer.ts, useRoutePlanner.ts, useRouteSegments.ts
src/components/
  transport/ OverviewTab.tsx, VehiclesTab.tsx, TrailersTab.tsx, BookingsTab.tsx, ActivityTab.tsx,
             VehicleForm.tsx, TrailerForm.tsx, VehicleTable.tsx, TrailerTable.tsx,
             BookingModal.tsx, TrailerBookingModal.tsx, DayBookingsModal.tsx,
             AssignDriverModal.tsx, HistoryModal.tsx, AvailabilityCheckModal.tsx,
             BookingCalendar.tsx, TrailerBookingCalendar.tsx
  calendar/  MonthView.tsx, WeekView.tsx, DayView.tsx, AgendaView.tsx, EventModal.tsx,
             EventCard.tsx, CalendarFilterBar.tsx
  logistics/ OrderList.tsx, OrderForm.tsx, OrderItemEditor.tsx, OrderDetailModal.tsx,
             StatusBadge.tsx, OrderFilterPanel.tsx
  recon/     ReportList.tsx, ReportForm.tsx, ReportViewer.tsx, AttachmentUploader.tsx,
             ReportFilterBar.tsx
  personnel/ PersonnelTable.tsx, PersonnelForm.tsx, PersonnelDetailModal.tsx,
             PersonnelFilterBar.tsx, PersonnelImportExport.tsx
  supplies/  SuppliesTable.tsx, SupplyForm.tsx, StockAdjustModal.tsx, CategoryFilter.tsx
  map/       MapToolbar.tsx, PointEditor.tsx, PointsPanel.tsx, RoutesPanel.tsx,
             GenerateRoutesButton.tsx, MapLegend.tsx
  convoy/    ConvoyStepPoints.tsx, ConvoyStepVehicles.tsx, ConvoyStepRoutes.tsx,
             ConvoyStepReview.tsx, ConvoyViewerHeader.tsx, ConvoyViewerRoutes.tsx,
             ConvoyViewerStats.tsx, ConvoyViewerTimeline.tsx, convoyHelpers.ts
  org/       OrgNode.tsx, OrgTreeCanvas.tsx, SquadEditor.tsx, PersonnelPicker.tsx,
             OrgExportControls.tsx
  route/     RouteSegmentList.tsx, RouteMap.tsx, RouteEditPanel.tsx, RouteExport.tsx,
             RouteSegmentRow.tsx
  ConvoyPlannerModal.tsx, ConvoyViewerModal.tsx,
  RoutePlannerModal.tsx, RouteViewerModal.tsx
src/utils/print/
  index.ts, orderPrint.ts, convoyPrint.ts, bookingPrint.ts, reportPrint.ts, htmlTemplates.ts
```

Naming: `PascalCase` for React components, `camelCase` for hooks/api/utils, directories `camelCase`.

## SSE console fix

**Root cause.** `server/index.ts:77` registers `app.use(compression())` globally. The compression middleware buffers responses, breaking Server-Sent Events from `/api/logs/stream`. The `EventSource` in `RouteGenerationModal` opens successfully but never receives flushed messages, so the terminal stays blank.

**Fix.** Exclude the SSE route from compression:

```ts
// server/index.ts
app.use(compression({
  filter: (req, res) => {
    if (req.path === '/api/logs/stream') return false;
    return compression.filter(req, res);
  },
}));
```

Already correct on server side:
- `res.flushHeaders()` present (`server/routes/logStream.ts:47`)
- `X-Accel-Buffering: no` set (line 44)
- Keep-alive ping every 10s (line 62)

Vite dev proxy (`vite.config.ts`) passes SSE through by default — no change.

**Land as the first commit.** Unblocks manual verification of `/map → Generate Routes` throughout subsequent refactor phases.

**Verification.** Open `/map`, click "Generate Routes", confirm modal shows streaming "Connected to log stream" + per-step logs, and "Route generation complete" message enables the Confirm button.

## Phasing and PR strategy

One PR per phase (user preference). Branches from `main` after preceding phase merged.

**Phase 0 — Prep.** SSE compression filter fix. 1 commit. Trivial PR, lands first.

**Phase 1 — Shared foundation.** Types + API wrappers only. No component changes. Migrate existing `fetch(...)` call sites to `api/*` in-place (not full extraction yet).

**Phase 2 — Small CRUD pages.** Build the extraction pattern on simpler files.
- SuppliesManager (1434)
- PersonnelManager (1559)
- ReconReports (1705)
- Organigram (1768)

**Phase 3 — Modals.**
- ConvoyViewerModal (1191, read-only)
- RouteViewerModal (1661, read-only)
- RoutePlannerModal (1659)
- ConvoyPlannerModal (2240, stepper)

**Phase 4 — Map.** MapView (1705), depends on route hooks from phase 3.

**Phase 5 — Large list pages.**
- LogisticalOrders (3475)
- CalendarView (4253)

**Phase 6 — TransportCentral (8286).** All patterns from prior phases apply.

**Phase 7 — Cleanup.**
- `printUtils.ts` split into `utils/print/*`.
- Remove any dead code surfaced during the refactor.
- Final `npm run lint` + `npm run build:check` + manual walkthrough across every refactored page.

## Git strategy

- One PR per phase.
- Inside a phase: **one commit per page/component.** Each commit atomic — new split + old file deletion + import updates — no intermediate broken state.
- Commit message pattern: `refactor(<area>): split <OldFile> into types/api/hooks/components`.
- If a page regression is discovered post-merge, `git revert` that single commit.

## Per-page checklist

Runs for every page file. Each item is gate-level — all must pass before commit.

1. Extract domain types → `src/types/<area>.ts`.
2. Extract `fetch(...)` calls → `src/api/<resource>.ts`.
3. Move server data state + effects → `src/hooks/<area>/*`.
4. Extract each form / modal / tab / table / view → `src/components/<area>/*`.
5. Page file reads as a thin orchestrator; re-check LOC target.
6. No `useState` for server data in components — only in hooks.
7. No `fetch` outside `src/api/*`.
8. Delete the old monolithic code path in the same commit.
9. Fix any implicit `any` surfaced during extraction (user preference: fix inline).
10. Delete obviously dead code / unused imports surfaced during extraction (user preference).
11. `npm run lint` — clean on changed files.
12. `npm run build:check` — passes.
13. Manual smoke: golden path + 1 edge case for the page. Browser devtools console clean.
14. Commit.

## Smoke-test scripts (per page)

| Page | Golden path | Edge case |
|---|---|---|
| TransportCentral | Create vehicle → edit → delete. Create booking → conflict check. View activity log. | Assign driver with no personnel available. |
| CalendarView | Switch Month/Week/Day/Agenda. Create event. | Overlapping events same day. |
| LogisticalOrders | Create order + items → print → change status. | Empty order submit blocked. |
| ConvoyPlannerModal | Step through: points → vehicles → routes → review → save. | Cancel mid-stepper. |
| ConvoyViewerModal | Open existing convoy, scroll routes + timeline. | Convoy with zero routes. |
| RoutePlannerModal | Add segments → save. | Invalid geometry. |
| RouteViewerModal | Open route, view segments. | Route with missing point data. |
| MapView | Pan/zoom. Add point. Generate Routes (verifies SSE). | Delete point with dependents. |
| Organigram | Render tree. Drag-drop personnel. Export. | Empty platoon. |
| ReconReports | Create report + attachment → view. | Filter by date range. |
| PersonnelManager | Create → edit → delete. | Duplicate name. |
| SuppliesManager | Create → stock adjust. | Negative stock attempt. |

## Testing

No new automated test infrastructure. Refactor is behavior-preserving, verified by:
- `npm run build:check` (TypeScript) — gate per commit.
- `npm run lint` — gate per commit.
- `npm test` (existing `admin-lookups` API tests) — gate per phase PR.
- Manual smoke per table above — gate per commit.

**Opportunistic unit tests.** When extracting a pure, non-trivial hook (e.g. `useAvailabilityCheck`, `useRouteGeneration` state machine, `convoyHelpers.ts`), add a `*.test.ts` next to it. Not required, but encouraged where the logic is tricky.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Full logic/view split (approach B) = high blast radius per page. | One commit per page + `git revert` fallback. Manual smoke gate. |
| Shared state across TransportCentral tabs tightly coupled (vehicles ↔ bookings ↔ drivers). | Single hook returning full bundle: `const { vehicles, bookings, assignDriver } = useTransportData()`. Keep coupling explicit, not hidden. |
| Inline modal/form state (`showX`, `editingX`) scattered across 8k lines. May miss some. | Grep `useState.*[Ss]how\|[Ee]diting` before extracting each page; include in checklist. |
| `useTranslation()` / `useLookups()` usage inside inline JSX may break on copy/paste. | Keep context hook calls in the extracted component itself, not passed as props. |
| TypeScript strict mode surfaces implicit `any` after extraction. | `build:check` blocks merge. User accepts inline fix (may surface latent bugs). |
| Print utilities split may break print output formatting. | Re-export via `utils/print/index.ts`; smoke-test one print per resource. |
| Prior lint suppressions in Lookups feature (commit `d758a6c`) may apply to new files. | Re-add targeted suppressions only if warranted. No blanket disables. |
| Refactor may mask a real bug surfaced by reshuffling. | Per-PR review + manual smoke. Small PRs per phase keep review surface tight. |

## Open questions — resolved

1. **PR strategy:** one PR per phase. _(resolved)_
2. **Old file deletion:** atomic — same commit as new split. _(resolved)_
3. **Implicit `any`:** fix inline. _(resolved)_
4. **Dead code / unused imports:** delete. _(resolved)_

## Deliverables

- Phase 0 PR: SSE bug fix (1 commit).
- Phase 1 PR: `src/types/*`, `src/api/*` with call-site migration.
- Phases 2–6 PRs: one per phase, each with N commits (one per page/component).
- Phase 7 PR: `printUtils.ts` split + final cleanup sweep.
- Implementation plan (next step, via `writing-plans` skill) to break this spec into concrete per-phase task lists.

## Success criteria

- All 13 listed files ≤ their target LOC.
- No file in `src/pages/` over 300 LOC at end of refactor.
- No `fetch(` outside `src/api/`.
- No `useState<Vehicle[] | Trailer[] | Order[] | …>` in `src/components/`.
- `/map → Generate Routes` displays live streaming log.
- `npm run build:check` + `npm run lint` + `npm test` all pass on `main`.
- Manual smoke passes for every page in the smoke-test table.
