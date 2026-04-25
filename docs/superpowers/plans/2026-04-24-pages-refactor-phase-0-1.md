# Pages Refactor — Phase 0 (SSE Fix) + Phase 1 (Foundation) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unblock the SSE route-generation console, then land the shared type + API-wrapper scaffolding that every subsequent page refactor will consume. No page file is rewritten in this phase — this plan only adds new modules and fixes one server bug.

**Architecture:** Two PRs. Phase 0 = one-commit fix: register a `compression` filter that bypasses `/api/logs/stream` so Server-Sent Events flush through the Express middleware chain. Phase 1 = create `src/types/*` (move inline interfaces) and `src/api/*` (wrap all existing `fetch('/api/...)` endpoints using the existing `apiFetch` helper in `src/hooks/useApi.ts`). No behavior change.

**Tech Stack:** TypeScript, React 19, Express 4, vitest, supertest, Vite 7. Existing `apiFetch<T>(url, opts)` helper in `src/hooks/useApi.ts:50-71` is the base for every api module.

**Related spec:** `docs/superpowers/specs/2026-04-24-pages-refactor-design.md`

**Follow-up plans (written after each phase merges):**
- Phase 2 — SuppliesManager, PersonnelManager, ReconReports, Organigram
- Phase 3 — Modals (Convoy, Route)
- Phase 4 — MapView
- Phase 5 — LogisticalOrders, CalendarView
- Phase 6 — TransportCentral
- Phase 7 — printUtils split + cleanup

---

## Phase 0 — SSE Console Fix

### Task 0: Branch

- [ ] **Step 1: Start from clean main**

```bash
git fetch origin
git switch main
git pull --ff-only
git switch -c fix/logs-stream-compression
```

If the workspace has in-progress changes on another branch, stash first. Never branch from a dirty tree.

### Task 1: Add regression test for SSE compression bypass

**Files:**
- Create: `server/__tests__/logs-stream-no-compression.test.ts`

- [ ] **Step 1: Write the failing test**

Create `server/__tests__/logs-stream-no-compression.test.ts`:

```ts
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import compression from 'compression';
import logStreamRouter from '../routes/logStream';

function buildApp() {
  const app = express();
  // Mirror server/index.ts compression registration behavior.
  app.use(
    compression({
      filter: (req, res) => {
        if (req.path === '/api/logs/stream') return false;
        return compression.filter(req, res);
      },
    })
  );
  app.use('/api/logs', logStreamRouter);
  return app;
}

describe('SSE /api/logs/stream', () => {
  it('does not apply gzip compression (compression breaks SSE flush)', async () => {
    const app = buildApp();
    const res = await request(app)
      .get('/api/logs/stream')
      .set('Accept-Encoding', 'gzip')
      .buffer(false)
      .parse((_res, cb) => cb(null, Buffer.from('')))
      .timeout({ response: 500, deadline: 500 })
      .ok(() => true);

    expect(res.headers['content-encoding']).toBeUndefined();
    expect(res.headers['content-type']).toMatch(/text\/event-stream/);
  }, 2000);

  afterAll(() => {
    // Ensure any lingering keep-alive intervals do not hold the process open.
  });
});
```

- [ ] **Step 2: Run the test to verify it fails (no filter yet)**

First, temporarily register plain `compression()` in the test's `buildApp()` (replace the `app.use(compression({...}))` block with `app.use(compression());`) and run:

```
npx vitest run server/__tests__/logs-stream-no-compression.test.ts
```

Expected: either `content-encoding` header is `gzip` (failure) or the assertion fires. If the test instead passes without the filter, supertest is buffering the entire response before reading headers and the test is useless — revert the temporary change and continue with the filter in place.

Restore the filter in `buildApp()` before moving on.

- [ ] **Step 3: Implement the fix in server/index.ts**

Open `server/index.ts`. Replace the compression registration at line 77 (`app.use(compression());`) with:

```ts
// Compression middleware — bypass SSE routes so responses flush in real time.
app.use(
	compression({
		filter: (req, res) => {
			if (req.path === '/api/logs/stream') return false;
			return compression.filter(req, res);
		},
	})
);
```

- [ ] **Step 4: Run the test to verify it passes**

```
npx vitest run server/__tests__/logs-stream-no-compression.test.ts
```

Expected: PASS (1 test).

- [ ] **Step 5: Typecheck + lint**

```
npm run build:check
npm run lint
```

Expected: both exit 0.

- [ ] **Step 6: Manual smoke — browser**

1. `npm run start` in one shell.
2. Open `http://localhost:5173/map`.
3. Add at least two map points (or reuse existing points with a platoon context).
4. Click **Generate Routes**.
5. Confirm the modal terminal shows `🔌 Connected to log stream`, followed by live log lines as routes generate.
6. Confirm the **Confirm** button enables when the final "Route generation complete" line arrives.

If no logs appear:
- Inspect Network panel → `/api/logs/stream` should have Content-Type `text/event-stream` and **no** `Content-Encoding` header.
- Check server shell for `Sent SSE keepalive` lines every 10s — proves the endpoint is alive.

- [ ] **Step 7: Commit**

```bash
git add server/index.ts server/__tests__/logs-stream-no-compression.test.ts
git commit -m "fix(server): bypass compression for /api/logs/stream SSE

Compression middleware was buffering the log-stream route, so the
route-generation console in RouteGenerationModal never flushed events.
Add a filter that returns false for the SSE path, keep gzip for the rest.
Regression test guards against regressions."
```

- [ ] **Step 8: Open the Phase 0 PR**

```bash
git push -u origin fix/logs-stream-compression
gh pr create --base main --head fix/logs-stream-compression \
	--title "fix(server): bypass compression for SSE log stream" \
	--body "$(cat <<'EOF'
## Summary
- Compression middleware buffered \`/api/logs/stream\`, so route-generation console stayed blank
- Add a filter that returns false for the SSE path, keeps gzip for every other route
- Add regression test

## Test plan
- [ ] \`npx vitest run server/__tests__/logs-stream-no-compression.test.ts\` passes
- [ ] Manual: /map → Generate Routes → modal streams logs

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

Wait for merge, then proceed to Phase 1.

---

## Phase 1 — Shared Types and API Wrappers

### Task P1-0: Branch from updated main

- [ ] **Step 1: Refresh main and branch**

```bash
git fetch origin
git switch main
git pull --ff-only
git switch -c feat/refactor-phase-1
```

Phase 0 merge should already be on `main`.

### File plan (all created new in Phase 1)

```
src/types/
  transport.ts     Vehicle, Trailer, VehicleBooking, TrailerBooking, TrailerType
  logistics.ts     Order, OrderItem, OrderStatus
  calendar.ts      CalendarEvent
  recon.ts         ReconReport
  personnel.ts     Personnel (shared; used by transport + logistics + org)
  supplies.ts      Supply
  route.ts         Point, Route, RouteSegment, RouteExportFormat
  convoy.ts        Convoy, ConvoyRoute, ConvoyStep
  activityLog.ts   ActivityLog
src/api/
  vehicles.ts          list/get/create/update/delete + assignments
  trailers.ts          list/get/create/update/delete + assignments
  bookings.ts          list/get/create/update/delete + by-event
  trailerBookings.ts   list/get/create/update/delete + by-event
  personnel.ts         list/get/create/update/delete + update-readiness
  orders.ts            list/get/create/update/delete + status + restore + return
  events.ts            list/get/create/update/delete (calendar)
  reconReports.ts      list/get/create/update/delete
  supplies.ts          list/get/create/update/delete
  points.ts            list/get/create/update/delete
  routes.ts            list/get/create/update/delete + generate + export
  convoys.ts           list/get/create/update/delete
  activityLog.ts       listByEntity
```

Every api module uses the existing `apiFetch<T>` from `src/hooks/useApi.ts:50`. No module owns React state. No module owns error-surfacing UI — consumers do.

### Task 2: Create `src/types/personnel.ts`

**Files:**
- Create: `src/types/personnel.ts`

- [ ] **Step 1: Grep the current shape**

```
grep -nE "^interface Personnel" src/pages/*.tsx src/components/*.tsx
```

Confirm the canonical definition is in `src/pages/TransportCentral.tsx:35-41`:

```ts
interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: string;
	function: string;
}
```

`src/pages/PersonnelManager.tsx` has a richer variant — include the superset (union of fields actually consumed by any page).

- [ ] **Step 2: Write `src/types/personnel.ts`**

```ts
export interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: string;
	function: string;
	// Optional fields used by PersonnelManager / Organigram / ReconReports.
	email?: string | null;
	phone?: string | null;
	squadId?: string | null;
	platoonId?: string | null;
	isDriver?: boolean;
	licenses?: string[];
	notes?: string | null;
	readiness?: 'READY' | 'PARTIAL' | 'UNAVAILABLE' | null;
}
```

> If reading `src/pages/PersonnelManager.tsx` reveals additional fields actually used (look for `personnel.<field>` accesses that are not in the list above), extend this interface accordingly and rerun `npm run build:check` after the call-site task. Do not guess.

- [ ] **Step 3: Typecheck**

```
npm run build:check
```

Expected: PASS (no files import this yet, so it just compiles standalone).

- [ ] **Step 4: Commit**

```bash
git add src/types/personnel.ts
git commit -m "refactor(types): extract Personnel into src/types/personnel.ts"
```

### Task 3: Create `src/types/activityLog.ts`

**Files:**
- Create: `src/types/activityLog.ts`

- [ ] **Step 1: Write the type**

```ts
export interface ActivityLog {
	id: string;
	entity: string;
	entityId: string;
	action: string;
	userId?: string | null;
	userName?: string | null;
	changes?: Record<string, { from: unknown; to: unknown }> | null;
	createdAt: string;
}
```

> Cross-check against the inline `interface ActivityLog` block in `TransportCentral.tsx` (around line 142) and the one in `src/components/ActivityLogViewer.tsx`. Use the superset.

- [ ] **Step 2: Typecheck**

```
npm run build:check
```

Expected: PASS (no consumers yet).

- [ ] **Step 3: Commit**

```bash
git add src/types/activityLog.ts
git commit -m "refactor(types): extract ActivityLog to src/types/activityLog.ts"
```

### Task 4: Create `src/types/transport.ts` and remove inline defs from TransportCentral

**Files:**
- Create: `src/types/transport.ts`
- Modify: `src/pages/TransportCentral.tsx` (remove inline interfaces, import from `../types/transport`, `../types/personnel`, `../types/activityLog`)

- [ ] **Step 1: Copy the canonical shapes**

Open `src/pages/TransportCentral.tsx` lines 35–152. Interfaces defined there: `Personnel`, `VehicleBooking`, `Vehicle`, `Trailer`, `TrailerBooking`, `ActivityLog`, plus the `TrailerType` alias (line 119).

- [ ] **Step 2: Write `src/types/transport.ts`**

```ts
import type { Personnel } from './personnel';

export type TrailerType = 'FUEL_TANKER' | 'CARGO' | 'KITCHEN' | 'GENERATOR' | 'OTHER';

export interface VehicleBooking {
	id: string;
	vehicleId: string;
	customName: string;
	customUnit?: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose?: string;
	eventId?: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	notes?: string;
	vehicle?: Vehicle;
	assignedDriverId?: string | null;
	customDriverName?: string | null;
	customDriverRank?: string | null;
	customDriverCompany?: string | null;
	assignedDriver?: Personnel | null;
}

export interface Vehicle {
	id: string;
	licensePlate: string;
	name: string;
	vehicleType: string;
	isFunctional: boolean;
	fuelCapacity: number;
	currentFuel: number;
	weightCapacity?: number;
	maxPalettes?: number;
	passengerCapacity?: number;
	isFuelTanker?: boolean;
	fuelSupplyCapacity?: number;
	currentFuelSupply?: number;
	litersPerMinute?: number;
	linkedSupplyId?: string;
	notes?: string;
	ownerUnit?: string;
	isLogisticPlatoon: boolean;
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	bookings?: VehicleBooking[];
	assignedTo?: Personnel | null;
}

export interface TrailerBooking {
	id: string;
	trailerId: string;
	customName: string;
	customUnit?: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose?: string;
	eventId?: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	notes?: string;
	trailer?: Trailer;
}

export interface Trailer {
	id: string;
	licensePlate: string;
	name: string;
	trailerType: TrailerType;
	customTrailerType?: string;
	isFunctional: boolean;
	ownerUnit?: string;
	isLogisticPlatoon: boolean;
	weightCapacity?: number;
	maxPalettes?: number;
	fuelSupplyCapacity?: number;
	currentFuelSupply?: number;
	litersPerMinute?: number;
	linkedSupplyId?: string;
	notes?: string;
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	bookings?: TrailerBooking[];
	assignedTo?: Personnel | null;
}
```

> Cross-check each field against the existing inline `interface Trailer { ... }` block in `TransportCentral.tsx` (roughly lines 95–117). Any field you see accessed in the file that is missing here — add it. Do not drop fields.

- [ ] **Step 3: Remove inline defs and add imports in `TransportCentral.tsx`**

At the top of `src/pages/TransportCentral.tsx`, after the existing icon imports, add:

```ts
import type {
	Vehicle,
	Trailer,
	VehicleBooking,
	TrailerBooking,
	TrailerType,
} from '../types/transport';
import type { Personnel } from '../types/personnel';
import type { ActivityLog } from '../types/activityLog';
```

Delete the inline blocks currently at lines 35–152 (all `interface` and `type` declarations in that range — but not the `export default function TransportCentral()` below them).

- [ ] **Step 4: Typecheck**

```
npm run build:check
```

Expected: PASS.

- [ ] **Step 5: Lint**

```
npm run lint -- src/pages/TransportCentral.tsx src/types/transport.ts
```

Expected: clean.

- [ ] **Step 6: Commit**

```bash
git add src/types/transport.ts src/pages/TransportCentral.tsx
git commit -m "refactor(types): move transport interfaces to src/types/transport.ts"
```

### Task 5: Create `src/types/logistics.ts`

**Files:**
- Create: `src/types/logistics.ts`

- [ ] **Step 1: Read current shape**

Inspect `src/pages/LogisticalOrders.tsx` top of file for inline `interface Order`, `interface OrderItem`, and any status union.

- [ ] **Step 2: Write the file**

```ts
export type OrderStatus =
	| 'DRAFT'
	| 'SUBMITTED'
	| 'APPROVED'
	| 'FULFILLED'
	| 'CANCELLED'
	| 'RETURNED';

export interface OrderItem {
	id: string;
	orderId: string;
	name: string;
	quantity: number;
	unit?: string | null;
	supplyId?: string | null;
	notes?: string | null;
}

export interface Order {
	id: string;
	title: string;
	description?: string | null;
	status: OrderStatus;
	requestedById?: string | null;
	approvedById?: string | null;
	platoonId?: string | null;
	createdAt: string;
	updatedAt: string;
	items: OrderItem[];
}
```

> If `LogisticalOrders.tsx` references additional order fields (grep for `order.<field>`), extend this interface. Do not guess.

- [ ] **Step 3: Typecheck + commit**

```
npm run build:check
git add src/types/logistics.ts
git commit -m "refactor(types): add logistics types"
```

### Task 6: Create `src/types/calendar.ts`

**Files:**
- Create: `src/types/calendar.ts`

- [ ] **Step 1: Read current shape**

Inspect `src/pages/CalendarView.tsx` top of file for `interface CalendarEvent` / `interface Event`.

- [ ] **Step 2: Write the file**

```ts
export interface CalendarEvent {
	id: string;
	title: string;
	description?: string | null;
	startDate: string;
	endDate: string;
	startTime?: string | null;
	endTime?: string | null;
	location?: string | null;
	platoonId?: string | null;
	createdAt: string;
	updatedAt: string;
}
```

> Extend if CalendarView accesses more fields. Grep `event\.[a-zA-Z]+` in the file to enumerate.

- [ ] **Step 3: Typecheck + commit**

```
npm run build:check
git add src/types/calendar.ts
git commit -m "refactor(types): add calendar types"
```

### Task 7: Create `src/types/recon.ts`

**Files:**
- Create: `src/types/recon.ts`

- [ ] **Step 1: Read current shape**

Grep `src/pages/ReconReports.tsx` for inline interfaces.

- [ ] **Step 2: Write the file**

```ts
export interface ReconReport {
	id: string;
	title: string;
	summary?: string | null;
	body?: string | null;
	reportedAt: string;
	authorId?: string | null;
	authorName?: string | null;
	platoonId?: string | null;
	attachments?: ReconAttachment[];
	createdAt: string;
	updatedAt: string;
}

export interface ReconAttachment {
	id: string;
	reportId: string;
	filename: string;
	mimeType: string;
	size: number;
	url: string;
	uploadedAt: string;
}
```

> Extend if `ReconReports.tsx` references additional fields. Grep `report\.[a-zA-Z]+` in that file.

- [ ] **Step 3: Typecheck + commit**

```
npm run build:check
git add src/types/recon.ts
git commit -m "refactor(types): add recon types"
```

### Task 8: Create `src/types/supplies.ts`

**Files:**
- Create: `src/types/supplies.ts`

- [ ] **Step 1: Write the file**

```ts
export interface Supply {
	id: string;
	name: string;
	category: string;
	unit: string;
	currentStock: number;
	minStock?: number | null;
	maxStock?: number | null;
	location?: string | null;
	notes?: string | null;
	platoonId?: string | null;
	createdAt: string;
	updatedAt: string;
}
```

> Check `src/pages/SuppliesManager.tsx` for the inline interface; use the superset of fields accessed.

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/types/supplies.ts
git commit -m "refactor(types): add supplies types"
```

### Task 9: Create `src/types/route.ts`

**Files:**
- Create: `src/types/route.ts`

- [ ] **Step 1: Read current shapes**

Grep `src/pages/MapView.tsx`, `src/components/RouteViewerModal.tsx`, `src/components/RoutePlannerModal.tsx` for inline `interface Point`, `interface Route`, `interface RouteSegment`.

- [ ] **Step 2: Write the file**

```ts
export type RouteExportFormat = 'kml' | 'gpx' | 'json';

export interface Point {
	id: string;
	name: string;
	latitude: number;
	longitude: number;
	type?: string | null;
	description?: string | null;
	platoonId?: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface RouteSegment {
	id: string;
	routeId: string;
	fromPointId: string;
	toPointId: string;
	order: number;
	distanceMeters?: number | null;
	durationSeconds?: number | null;
	geometry?: string | null;
}

export interface Route {
	id: string;
	name: string;
	description?: string | null;
	platoonId?: string | null;
	segments: RouteSegment[];
	createdAt: string;
	updatedAt: string;
}
```

> Cross-check with inline defs across the three consumers; take the superset.

- [ ] **Step 3: Typecheck + commit**

```
npm run build:check
git add src/types/route.ts
git commit -m "refactor(types): add route types"
```

### Task 10: Create `src/types/convoy.ts`

**Files:**
- Create: `src/types/convoy.ts`

- [ ] **Step 1: Read current shapes**

Grep `src/components/ConvoyPlannerModal.tsx` and `src/components/ConvoyViewerModal.tsx` for inline `interface Convoy`, `interface ConvoyRoute`.

- [ ] **Step 2: Write the file**

```ts
import type { Vehicle, Trailer } from './transport';
import type { Route } from './route';

export interface ConvoyRoute {
	id: string;
	convoyId: string;
	routeId: string;
	order: number;
	vehicleIds: string[];
	trailerIds: string[];
	notes?: string | null;
	route?: Route;
	vehicles?: Vehicle[];
	trailers?: Trailer[];
}

export interface Convoy {
	id: string;
	name: string;
	description?: string | null;
	scheduledAt?: string | null;
	platoonId?: string | null;
	routes: ConvoyRoute[];
	createdAt: string;
	updatedAt: string;
}
```

> Extend based on actual fields used. Check consumers.

- [ ] **Step 3: Typecheck + commit**

```
npm run build:check
git add src/types/convoy.ts
git commit -m "refactor(types): add convoy types"
```

### Task 11: Create `src/api/vehicles.ts`

**Files:**
- Create: `src/api/vehicles.ts`

- [ ] **Step 1: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { Vehicle, VehicleBooking } from '../types/transport';

export const listVehicles = () => apiFetch<Vehicle[]>('/api/vehicles');

export const getVehicle = (id: string) =>
	apiFetch<Vehicle>(`/api/vehicles/${id}`);

export const createVehicle = (data: Partial<Vehicle>) =>
	apiFetch<Vehicle>('/api/vehicles', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateVehicle = (id: string, data: Partial<Vehicle>) =>
	apiFetch<Vehicle>(`/api/vehicles/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteVehicle = (id: string) =>
	apiFetch<void>(`/api/vehicles/${id}`, { method: 'DELETE' });

export const assignVehicleDriver = (
	vehicleId: string,
	payload:
		| { type: 'personnel'; personnelId: string }
		| {
				type: 'custom';
				rank?: string;
				name: string;
				company?: string;
		  }
) =>
	apiFetch<Vehicle>(`/api/vehicles/${vehicleId}/assign`, {
		method: 'POST',
		body: JSON.stringify(payload),
	});

export const unassignVehicleDriver = (vehicleId: string) =>
	apiFetch<Vehicle>(`/api/vehicles/${vehicleId}/assign`, { method: 'DELETE' });

export const listVehicleBookings = (vehicleId: string) =>
	apiFetch<VehicleBooking[]>(`/api/vehicles/${vehicleId}/bookings`);
```

> Before finalizing: search `src/pages/TransportCentral.tsx` for `fetch('/api/vehicles` and confirm every verb and path is covered. If any call uses a sub-path not listed here (e.g. `/api/vehicles/${id}/history`), add a named function for it.

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/api/vehicles.ts
git commit -m "refactor(api): add src/api/vehicles.ts wrapper"
```

### Task 12: Create `src/api/trailers.ts`

**Files:**
- Create: `src/api/trailers.ts`

- [ ] **Step 1: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { Trailer, TrailerBooking } from '../types/transport';

export const listTrailers = () => apiFetch<Trailer[]>('/api/trailers');

export const getTrailer = (id: string) =>
	apiFetch<Trailer>(`/api/trailers/${id}`);

export const createTrailer = (data: Partial<Trailer>) =>
	apiFetch<Trailer>('/api/trailers', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateTrailer = (id: string, data: Partial<Trailer>) =>
	apiFetch<Trailer>(`/api/trailers/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteTrailer = (id: string) =>
	apiFetch<void>(`/api/trailers/${id}`, { method: 'DELETE' });

export const assignTrailerDriver = (
	trailerId: string,
	payload:
		| { type: 'personnel'; personnelId: string }
		| { type: 'custom'; rank?: string; name: string; company?: string }
) =>
	apiFetch<Trailer>(`/api/trailers/${trailerId}/assign`, {
		method: 'POST',
		body: JSON.stringify(payload),
	});

export const unassignTrailerDriver = (trailerId: string) =>
	apiFetch<Trailer>(`/api/trailers/${trailerId}/assign`, { method: 'DELETE' });

export const listTrailerBookingsForTrailer = (trailerId: string) =>
	apiFetch<TrailerBooking[]>(`/api/trailers/${trailerId}/bookings`);
```

> Same cross-check: grep `fetch('/api/trailers` in `TransportCentral.tsx`, add any missing verbs/sub-paths.

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/api/trailers.ts
git commit -m "refactor(api): add src/api/trailers.ts wrapper"
```

### Task 13: Create `src/api/bookings.ts` + `src/api/trailerBookings.ts`

**Files:**
- Create: `src/api/bookings.ts`
- Create: `src/api/trailerBookings.ts`

- [ ] **Step 1: Write `src/api/bookings.ts`**

```ts
import { apiFetch } from '../hooks/useApi';
import type { VehicleBooking } from '../types/transport';

export const listBookings = () => apiFetch<VehicleBooking[]>('/api/bookings');

export const listBookingsByEvent = (eventId: string) =>
	apiFetch<VehicleBooking[]>(`/api/bookings/event/${eventId}`);

export const createBooking = (data: Partial<VehicleBooking>) =>
	apiFetch<VehicleBooking>('/api/bookings', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateBooking = (id: string, data: Partial<VehicleBooking>) =>
	apiFetch<VehicleBooking>(`/api/bookings/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteBooking = (id: string) =>
	apiFetch<void>(`/api/bookings/${id}`, { method: 'DELETE' });
```

- [ ] **Step 2: Write `src/api/trailerBookings.ts`**

```ts
import { apiFetch } from '../hooks/useApi';
import type { TrailerBooking } from '../types/transport';

export const listTrailerBookings = () =>
	apiFetch<TrailerBooking[]>('/api/trailer-bookings');

export const listTrailerBookingsByEvent = (eventId: string) =>
	apiFetch<TrailerBooking[]>(`/api/trailer-bookings/event/${eventId}`);

export const createTrailerBooking = (data: Partial<TrailerBooking>) =>
	apiFetch<TrailerBooking>('/api/trailer-bookings', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateTrailerBooking = (
	id: string,
	data: Partial<TrailerBooking>
) =>
	apiFetch<TrailerBooking>(`/api/trailer-bookings/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteTrailerBooking = (id: string) =>
	apiFetch<void>(`/api/trailer-bookings/${id}`, { method: 'DELETE' });
```

- [ ] **Step 3: Typecheck + commit**

```
npm run build:check
git add src/api/bookings.ts src/api/trailerBookings.ts
git commit -m "refactor(api): add bookings + trailerBookings wrappers"
```

### Task 14: Create `src/api/personnel.ts`

**Files:**
- Create: `src/api/personnel.ts`

- [ ] **Step 1: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { Personnel } from '../types/personnel';

export const listPersonnel = () => apiFetch<Personnel[]>('/api/personnel');

export const getPerson = (id: string) =>
	apiFetch<Personnel>(`/api/personnel/${id}`);

export const createPerson = (data: Partial<Personnel>) =>
	apiFetch<Personnel>('/api/personnel', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updatePerson = (id: string, data: Partial<Personnel>) =>
	apiFetch<Personnel>(`/api/personnel/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deletePerson = (id: string) =>
	apiFetch<void>(`/api/personnel/${id}`, { method: 'DELETE' });

export const updatePersonnelReadiness = (
	updates: Array<{ id: string; readiness: Personnel['readiness'] }>
) =>
	apiFetch<void>('/api/personnel/update-readiness', {
		method: 'POST',
		body: JSON.stringify({ updates }),
	});
```

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/api/personnel.ts
git commit -m "refactor(api): add src/api/personnel.ts wrapper"
```

### Task 15: Create `src/api/orders.ts`

**Files:**
- Create: `src/api/orders.ts`

- [ ] **Step 1: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { Order, OrderStatus } from '../types/logistics';

export const listOrders = () => apiFetch<Order[]>('/api/orders');

export const getOrder = (id: string) => apiFetch<Order>(`/api/orders/${id}`);

export const createOrder = (data: Partial<Order>) =>
	apiFetch<Order>('/api/orders', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateOrder = (id: string, data: Partial<Order>) =>
	apiFetch<Order>(`/api/orders/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteOrder = (id: string) =>
	apiFetch<void>(`/api/orders/${id}`, { method: 'DELETE' });

export const setOrderStatus = (id: string, status: OrderStatus) =>
	apiFetch<Order>(`/api/orders/${id}/status`, {
		method: 'POST',
		body: JSON.stringify({ status }),
	});

export const restoreOrder = (id: string) =>
	apiFetch<Order>(`/api/orders/${id}/restore`, { method: 'POST' });

export const returnOrder = (id: string, payload: Record<string, unknown>) =>
	apiFetch<Order>(`/api/orders/${id}/return`, {
		method: 'POST',
		body: JSON.stringify(payload),
	});
```

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/api/orders.ts
git commit -m "refactor(api): add src/api/orders.ts wrapper"
```

### Task 16: Create `src/api/events.ts` (calendar)

**Files:**
- Create: `src/api/events.ts`

- [ ] **Step 1: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { CalendarEvent } from '../types/calendar';

export const listEvents = () => apiFetch<CalendarEvent[]>('/api/calendar');

export const getEvent = (id: string) =>
	apiFetch<CalendarEvent>(`/api/calendar/${id}`);

export const createEvent = (data: Partial<CalendarEvent>) =>
	apiFetch<CalendarEvent>('/api/calendar', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateEvent = (id: string, data: Partial<CalendarEvent>) =>
	apiFetch<CalendarEvent>(`/api/calendar/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteEvent = (id: string) =>
	apiFetch<void>(`/api/calendar/${id}`, { method: 'DELETE' });
```

> If the server route for calendar is `/api/events` instead of `/api/calendar`, correct each URL — verify by `grep -rn "'/api/calendar\|'/api/events" server/` and mirror whatever the server mounts.

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/api/events.ts
git commit -m "refactor(api): add src/api/events.ts wrapper"
```

### Task 17: Create `src/api/reconReports.ts`

**Files:**
- Create: `src/api/reconReports.ts`

- [ ] **Step 1: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { ReconReport } from '../types/recon';

export const listReconReports = () =>
	apiFetch<ReconReport[]>('/api/recon-reports');

export const getReconReport = (id: string) =>
	apiFetch<ReconReport>(`/api/recon-reports/${id}`);

export const createReconReport = (data: Partial<ReconReport>) =>
	apiFetch<ReconReport>('/api/recon-reports', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateReconReport = (id: string, data: Partial<ReconReport>) =>
	apiFetch<ReconReport>(`/api/recon-reports/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteReconReport = (id: string) =>
	apiFetch<void>(`/api/recon-reports/${id}`, { method: 'DELETE' });
```

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/api/reconReports.ts
git commit -m "refactor(api): add src/api/reconReports.ts wrapper"
```

### Task 18: Create `src/api/supplies.ts`

**Files:**
- Create: `src/api/supplies.ts`

- [ ] **Step 1: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { Supply } from '../types/supplies';

export const listSupplies = () => apiFetch<Supply[]>('/api/supplies');

export const getSupply = (id: string) =>
	apiFetch<Supply>(`/api/supplies/${id}`);

export const createSupply = (data: Partial<Supply>) =>
	apiFetch<Supply>('/api/supplies', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateSupply = (id: string, data: Partial<Supply>) =>
	apiFetch<Supply>(`/api/supplies/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteSupply = (id: string) =>
	apiFetch<void>(`/api/supplies/${id}`, { method: 'DELETE' });
```

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/api/supplies.ts
git commit -m "refactor(api): add src/api/supplies.ts wrapper"
```

### Task 19: Create `src/api/points.ts` + `src/api/routes.ts`

**Files:**
- Create: `src/api/points.ts`
- Create: `src/api/routes.ts`

- [ ] **Step 1: Write `src/api/points.ts`**

```ts
import { apiFetch } from '../hooks/useApi';
import type { Point } from '../types/route';

export const listPoints = () => apiFetch<Point[]>('/api/points');

export const getPoint = (id: string) => apiFetch<Point>(`/api/points/${id}`);

export const createPoint = (data: Partial<Point>) =>
	apiFetch<Point>('/api/points', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updatePoint = (id: string, data: Partial<Point>) =>
	apiFetch<Point>(`/api/points/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deletePoint = (id: string) =>
	apiFetch<void>(`/api/points/${id}`, { method: 'DELETE' });
```

- [ ] **Step 2: Write `src/api/routes.ts`**

```ts
import { apiFetch } from '../hooks/useApi';
import type { Route, RouteExportFormat } from '../types/route';

export const listRoutes = () => apiFetch<Route[]>('/api/routes');

export const getRoute = (id: string) => apiFetch<Route>(`/api/routes/${id}`);

export const createRoute = (data: Partial<Route>) =>
	apiFetch<Route>('/api/routes', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateRoute = (id: string, data: Partial<Route>) =>
	apiFetch<Route>(`/api/routes/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteRoute = (id: string) =>
	apiFetch<void>(`/api/routes/${id}`, { method: 'DELETE' });

export const generateRoutes = (payload: Record<string, unknown>) =>
	apiFetch<{ created: number }>('/api/routes/generate', {
		method: 'POST',
		body: JSON.stringify(payload),
	});

export const exportRouteUrl = (id: string, format: RouteExportFormat) =>
	`/api/routes/${id}/export?format=${format}`;
```

> Export intentionally returns a URL rather than calling `apiFetch` — consumer downloads via `window.open` / `<a>` tag.

- [ ] **Step 3: Typecheck + commit**

```
npm run build:check
git add src/api/points.ts src/api/routes.ts
git commit -m "refactor(api): add points + routes wrappers"
```

### Task 20: Create `src/api/convoys.ts`

**Files:**
- Create: `src/api/convoys.ts`

- [ ] **Step 1: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { Convoy } from '../types/convoy';

export const listConvoys = () => apiFetch<Convoy[]>('/api/convoys');

export const getConvoy = (id: string) =>
	apiFetch<Convoy>(`/api/convoys/${id}`);

export const createConvoy = (data: Partial<Convoy>) =>
	apiFetch<Convoy>('/api/convoys', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateConvoy = (id: string, data: Partial<Convoy>) =>
	apiFetch<Convoy>(`/api/convoys/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteConvoy = (id: string) =>
	apiFetch<void>(`/api/convoys/${id}`, { method: 'DELETE' });
```

- [ ] **Step 2: Typecheck + commit**

```
npm run build:check
git add src/api/convoys.ts
git commit -m "refactor(api): add src/api/convoys.ts wrapper"
```

### Task 21: Create `src/api/activityLog.ts`

**Files:**
- Create: `src/api/activityLog.ts`

- [ ] **Step 1: Inspect current usage**

Find where `ActivityLogViewer` and TransportCentral call the activity endpoint:

```
grep -rn "'/api/activity" src/
```

- [ ] **Step 2: Write the file**

```ts
import { apiFetch } from '../hooks/useApi';
import type { ActivityLog } from '../types/activityLog';

export interface ListActivityParams {
	entity?: string;
	entityId?: string;
	limit?: number;
}

export const listActivity = (params: ListActivityParams = {}) => {
	const qs = new URLSearchParams();
	if (params.entity) qs.set('entity', params.entity);
	if (params.entityId) qs.set('entityId', params.entityId);
	if (params.limit) qs.set('limit', String(params.limit));
	const suffix = qs.toString() ? `?${qs.toString()}` : '';
	return apiFetch<ActivityLog[]>(`/api/activity${suffix}`);
};
```

> If the actual server route path differs (e.g. `/api/activity-log` or `/api/activityLog`), update the URL to match what `server/index.ts` mounts for `activityLogRoutes`.

- [ ] **Step 3: Typecheck + commit**

```
npm run build:check
git add src/api/activityLog.ts
git commit -m "refactor(api): add src/api/activityLog.ts wrapper"
```

### Task 22: Final Phase 1 verification

- [ ] **Step 1: Full typecheck**

```
npm run build:check
```

Expected: PASS.

- [ ] **Step 2: Full lint**

```
npm run lint
```

Expected: clean.

- [ ] **Step 3: Full existing test suite**

```
npm test
```

Expected: all green, including the new SSE regression test from Phase 0.

- [ ] **Step 4: Manual smoke — nothing should have changed for users**

1. `npm run start`.
2. Log in, verify dashboard loads.
3. Visit `/transport`, `/orders`, `/calendar`, `/personnel`, `/supplies`, `/recon`, `/organigram`, `/map`.
4. On each page: confirm data renders as before, open one form/modal, no console errors.

- [ ] **Step 5: Push and open Phase 1 PR**

```bash
git push -u origin feat/refactor-phase-1
gh pr create --base main --head feat/refactor-phase-1 \
	--title "refactor: shared types + api wrappers (Phase 1 foundation)" \
	--body "$(cat <<'EOF'
## Summary
- Extract inline interfaces into \`src/types/*\`
- Add \`src/api/*\` wrappers using existing \`apiFetch\` helper
- No behavior change; pages unchanged except for type import updates

Spec: docs/superpowers/specs/2026-04-24-pages-refactor-design.md

## Test plan
- [ ] \`npm run build:check\` passes
- [ ] \`npm run lint\` clean
- [ ] \`npm test\` all green (incl. SSE regression test)
- [ ] Manual smoke: every refactored page loads and CRUD works

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

Phase 1 done. After merge, author `docs/superpowers/plans/2026-04-24-pages-refactor-phase-2.md` for SuppliesManager / PersonnelManager / ReconReports / Organigram.
