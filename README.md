<div align="center">
  <img src="src/assets/logo.svg" alt="HERMES Logo" width="120" height="120">
  
  # HERMES
  
  ### Military Logistics Management System
  
  **_Readiness isn't paperwork_**
  
  ![Version](https://img.shields.io/badge/version-ALPHA--1.2-green)
  ![Release Date](https://img.shields.io/badge/release-26.04.26-blue)
  ![Security](https://img.shields.io/badge/E2EE-libsodium-purple)
  ![License](https://img.shields.io/badge/license-Apache--2.0-blue)
  ![Theme](https://img.shields.io/badge/theme-light%20%2F%20dark-lightgrey)
  ![i18n](https://img.shields.io/badge/i18n-EN%20FR%20DE%20IT-orange)
  
  Created by **Lt Alexandre Javet**
  
</div>

---

## 🛡 Security First

HERMES is **not** a generic CRUD app with auth bolted on. Security is the architectural baseline — every feature is built on top of seven layered defenses, each assuming the one above it has failed. The threat model targets a high-stakes operational environment: hostile networks, hostile peers, lost devices, coerced operators.

| Layer | Defenses (default-on) |
|---|---|
| **Credentials** | Argon2id (`m=64 MiB, t=3, p=4`) · transparent bcrypt → argon2id rehash · per-email + per-IP 5-fail lockout · strict invite-code limiter · **HIBP k-anonymity breach check on every password set** · public registration disabled |
| **Sessions** | HttpOnly access JWT (`HS256`, 1 h) · separate refresh JWT scoped to `/api/auth/refresh` with **server-side `jtiHash` revocation registry** + replay detection · **CSRF double-submit token** auto-injected on all state-changing requests · `SameSite=strict` cookies · sudo step-up gate for sensitive ops · **TOTP (RFC 6238) 2FA** with 10 single-use Argon2id-hashed recovery codes · per-user passkey/WebAuthn with attested clone-detection counters |
| **Transport** | Helmet baseline · per-request CSP nonce · **Trusted Types `require-trusted-types-for 'script'`** in production · HSTS (preload, 2 yr) · COOP/CORP same-origin · explicit Permissions-Policy denylist · 1 MB global body cap |
| **Tenant isolation** | **Postgres Row-Level Security with `FORCE`** on every multi-tenant table · `withPlatoonContext` GUC bound per-request · cross-platoon reads physically impossible at the DB layer (not just the app layer) |
| **End-to-end encryption** | libsodium · **X25519 keypair per user** with private key wrapped client-side via Argon2id-derived KEK · platoon master key generated client-side, **wrapped per-member with `crypto_box_seal`** · payloads sealed with **XChaCha20-Poly1305** AEAD · the server stores ciphertext only and cannot decrypt chat / orders / journal / recon data |
| **Recovery** | **Shamir T-of-N escrow** (secrets.js-grempe) — shards distributed to custodians out-of-band, never uploaded · **sealed-box proof-of-possession challenge** before rekey · atomic `vault rekey + password reset` so a recovered user can sign in immediately · HIBP enforced after PoP so endpoint isn't an enumeration side-channel |
| **Forensic** | Tamper-evident **SHA-256 hash-chain ActivityLog** with `FOR UPDATE` row-locking · **Ed25519-signed printed PDFs** (every print artefact has a verifiable signature trailer) · Morgan structured access logs |

**Pipeline & supply chain:**

- 🔄 **Dependabot** — weekly bumps for npm + GitHub Actions + Docker, grouped minor/patch.
- 🔍 **CodeQL** — static analysis on every push, PR, and weekly cron.
- 🧪 **`npm audit --audit-level=high`** in CI, fails the build on any high/critical advisory.
- 🚨 **Gitleaks** — runs in CI **and** as a pre-commit hook; custom rules catch placeholder JWT secrets and PEM private keys.
- 🔏 **GPG-encrypted `pg_dump` backups** — streamed, never lands on disk in plaintext.

**One-page guided setup:** every operator gets a `/security` page with an ordered checklist (passkey → TOTP → vault unlock → platoon E2EE → recovery escrow), inline unlock form, and on-page E2EE bootstrap. No hunting.

For exact algorithms, parameters, file paths, and threat-by-threat justification, jump to [Authentication & Security](#authentication--security).

For the field-deployment hardening roadmap (TPM/HSM key custody, FIDO2-mandatory, duress flow, mTLS, off-box audit sink, self-hosted tiles), see [`docs/superpowers/plans/2026-04-27-security-phase-3.md`](docs/superpowers/plans/2026-04-27-security-phase-3.md).

---

## 📋 Table of Contents

- [Security First](#-security-first)
- [Overview](#overview)
- [Core Features](#core-features)
- [Technology Stack](#technology-stack)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Module Documentation](#module-documentation)
- [API Reference](#api-reference)
- [Authentication & Security](#authentication--security)
- [Internationalization](#internationalization)
- [Development](#development)
- [Deployment](#deployment)
- [License](#license)

---

## 🎯 Overview

**HERMES** is a comprehensive web application designed for military supply platoon leaders managing logistics operations, personnel, and daily reporting. The system digitizes manual paperwork and logistics processes for managing ~20 soldiers and 3-4 NCOs during annual logistics missions.

### Key Objectives

- **Security-first architecture**: end-to-end encryption, Postgres row-level security, Argon2id + TOTP + WebAuthn, tamper-evident audit, signed prints, GPG-encrypted backups (see [Security First](#-security-first))
- **Operational Security**: role-based access control + DB-enforced tenant isolation
- **Digitize Operations**: replace paper-based logistics tracking
- **Multi-Platoon System**: cryptographically isolated environments per unit
- **Real-Time Collaboration**: invite-code joining + per-platoon E2EE chat
- **Professional Documentation**: military-standard reporting and Ed25519-signed printing
- **Mobile-Responsive**: field-ready interface for tablets and mobile devices

---

## 🚀 Core Features

### 📍 1. Logistics Overview Map

Interactive Switzerland map with operational point management and route generation.

**Capabilities:**

- Place and manage operational points:
  - **EARL** (Main Operating Base)
  - **LOG_POINT** (Logistics Distribution Point)
  - **ILT** (Temporary Logistics Installation)
- Automatic route generation:
  - **Primary Routes**: LOG Point → ILT (resupply missions)
  - **Waiting Loops**: Circular hold patterns around LOG Points
  - **Decoy Routes**: False routes for operational security
- Route export: GeoJSON, GPX for military GPS devices
- Print-optimized route documentation with waypoints
- NATO symbology for military standard visualization

### 👥 2. Personnel Management

Complete soldier roster with detailed tracking and quick status updates.

**Features:**

- Personnel database with:
  - Military ranks (Soldier to Lieutenant)
  - Functions (Logistics Handler, Heavy Vehicle Driver, etc.)
  - Licenses (Car, Duro, Truck - multi-select)
  - Medical/weapon restrictions
  - Readiness status tracking
- Quick presence toggles for daily roll call
- Advanced filtering and search
- Squad/team organization integration

### 📊 3. Company Report Journal (PILC)

Structured daily reporting using military PILC methodology.

**PILC Categories:**

- **P**ersonnel: Staff performance, morale, attendance
- **I**nstruction: Training effectiveness, briefings
- **L**ogistics: Supply status, equipment condition
- **C**onduct: Discipline, compliance, incidents

**Features:**

- Retrospective (what happened) and Perspective (next actions)
- Historical entry management
- Professional print formatting
- Date-based filtering and search

### 🚛 4. Transport Central

Comprehensive vehicle and booking management system.

**Capabilities:**

- Vehicle fleet management:
  - Availability tracking
  - Maintenance scheduling
  - Fuel tank assignments
  - Trailer coupling management
- Booking system:
  - Date-based vehicle reservations
  - Driver assignments
  - Purpose documentation
  - Conflict detection
- Trailer management with separate booking system
- Real-time availability dashboard

### 📦 5. Supplies Manager

Inventory tracking for all logistics supplies.

**Features:**

- NATO Supply Classification system (Classes I-X)
- Real-time quantity tracking
- Quick add/subtract inventory adjustments
- Supply source management
- Print-ready inventory reports with logo
- Low stock indicators

### 📋 6. Logistical Orders

Material delivery order creation and tracking system.

**Capabilities:**

- Create delivery orders with:
  - Order date and recipient information
  - Multiple line items from inventory
  - Fuel sources and tankers
  - Vehicle assignments
- Order status workflow:
  - PENDING → APPROVED → IN_TRANSIT → DELIVERED → COMPLETED
- Return tracking for borrowed materials
- Professional print format with HERMES logo
- Historical order management

### 📅 7. Calendar & Mission Planning

Visual calendar for operational planning and scheduling.

**Features:**

- Day/Week/Month views
- Event types:
  - Missions
  - Training
  - Meetings
  - Maintenance
  - Other
- Multi-personnel assignments
- Order integration (link orders to calendar events)
- Drag-and-drop interface
- Export capabilities

### 🏗️ 8. Organigram

Visual organization chart for platoon structure.

**Features:**

- Hierarchical squad organization:
  - Command Squad (Platoon Leader + Helpers)
  - Operational Squads (Squad Leaders + Members)
- Drag-and-drop personnel assignment
- Visual rank and function display
- Print-ready organization charts

### 💬 9. Platoon Chat

Real-time intra-platoon messaging panel embedded in the dashboard.

**Features:**

- Per-platoon scoped messages (data-isolated)
- 5-second polling refresh
- Author attribution + relative timestamps (just now / X min ago / yesterday HH:mm)
- Self-delete on own messages
- 500-character limit per message
- No auto-scroll on mount or polling — page never jumps under the user

### 🛰️ 9b. Recon Reports

Structured reconnaissance reports for routes, sites, and points of interest.

**Capabilities:**

- Multi-section reports (situation, terrain, threats, recommendations)
- Attach map points / routes
- Print-ready military format
- Per-platoon activity-log entries on create/update/delete

### 🚛 9c. Convoy Planner

Multi-step convoy planning with vehicle/trailer assignment, waypoint sequencing, and crew rosters.

**Features:**

- Stepper UI (route → vehicles → personnel → review)
- GeoJSON export for tactical GPS
- Print-ready convoy order sheet
- Booking integration: locks selected vehicles/trailers for the convoy window

### 🏷️ 10. Lookups (Admin)

Admin-managed catalogs for the 5 domain enums that units commonly customize:

- **Ranks** — soldier/corporal/sergeant/staff sergeant/lieutenant (and any custom rank)
- **Functions** — logistics handler / heavy vehicle driver / etc.
- **Licenses** — Car, Duro, Truck, etc.
- **Vehicle types** — Duro, Piranha, Mowag, Steyr, etc.
- **Trailer types** — fuel tanker, cargo, kitchen, generator, etc.

**Access:** `/admindash/lookups` (admin role only).

**Per row:** stable `key` (immutable), `label` + 3 translations (FR/DE/IT), `order` (sort), `archived` flag.

**Operations:**
- Add new entries on the fly (e.g. add a custom rank "Trooper" or a regional vehicle type)
- Rename labels per language without code changes
- Reorder via up/down arrows (controls dropdown ordering across the app)
- **Archive** to remove an entry from dropdowns while preserving historical references
- **Delete** for unused entries (blocked with a row count if anything still references the key — system suggests archiving)

Labels propagate to all consuming pages (Personnel, Vehicles, Trailers, Calendar, Transport, etc.) via a single `LookupsContext` fetch on app boot.

### 📊 11. Activity Log

Comprehensive audit trail of all system operations.

**Tracked Actions:**

- Personnel changes (create, update, delete)
- Asset modifications
- Order creation and status changes
- Booking operations
- Supply inventory changes

**Features:**

- Searchable and filterable
- Real-time updates
- User attribution
- Timestamp tracking

### 🌍 12. Multi-Language Support

Full internationalization with 4 languages:

- 🇬🇧 English
- 🇫🇷 Français (French)
- 🇩🇪 Deutsch (German)
- 🇮🇹 Italiano (Italian)

**Features:**

- Dynamic language switching
- Persistent language preference
- Date/time localization
- Military terminology translations

---

## 🛠️ Technology Stack

### Frontend

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite (fast HMR and optimized builds)
- **Styling**: Utilitarian military design system — token-based CSS vars, dual light/dark theme (default light, sun/moon toggle, persisted)
- **Typography**: Inter (body) + IBM Plex Mono (headers / labels / data)
- **Routing**: React Router DOM v6
- **Maps**: Leaflet + React-Leaflet
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **i18n**: react-i18next
- **State Management**: React Hooks + Context API
- **API Layer**: Thin per-resource wrappers in `src/api/` (vehicles, trailers, bookings, orders, supplies, personnel, events, points, routes, convoys, recon-reports, activity-log)
- **Type Layer**: Domain types in `src/types/` (transport, logistics, calendar, recon, supplies, route, convoy)

### Backend

- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database ORM**: Prisma 6 with Postgres Row-Level Security
- **Database**: PostgreSQL (multi-tenant via `platoonId` + RLS `FORCE`)
- **Authentication**: JWT (HS256) in HTTP-only cookies; WebAuthn passkeys
  via `@simplewebauthn/server`
- **Password Security**: argon2id (m=64 MiB, t=3, p=4) with legacy bcrypt
  verify-fallback and transparent rehash
- **Crypto**: libsodium-wrappers (XChaCha20-Poly1305 AEAD, X25519 sealed
  boxes, Argon2id KDF), `secrets.js-grempe` for Shamir T-of-N escrow,
  Ed25519 (Node `crypto`) for print signatures
- **Security middleware**: Helmet (HSTS, COOP, CORP, Referrer-Policy) +
  custom CSP with per-request nonce + Trusted Types in prod;
  express-rate-limit (general + auth + per-`(email, IP)` lockout +
  invite-code limiter + recovery limiter); CORS allowlist
- **Real-time**: Server-Sent Events for log streaming (compression
  bypassed for SSE routes)
- **Validation**: zod schemas at every boundary (`server/utils/validate.ts`)
- **Compression**: gzip on JSON responses
- **Logging**: Morgan (combined → file in prod, dev format in development)
  + per-platoon tamper-evident hash-chain ActivityLog

### Development Tools

- **TypeScript**: Strict type checking
- **ESLint**: Code quality and consistency
- **Concurrently**: Run frontend + backend simultaneously
- **TSX**: TypeScript execution for backend
- **Prisma Studio**: Visual database management

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18 or higher
- **npm** 9 or higher
- **Docker** + **Docker Compose** (runs the local PostgreSQL instance)
- **Git** for version control
- A modern browser (WebAuthn passkeys need Chrome/Edge ≥ 109, Firefox ≥
  122, or Safari ≥ 16). HERMES still works without a passkey-capable
  browser; only the optional second-factor step is unavailable.

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/JaavLex/MILLog-Managet.git
   cd MILLOGManager
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Defaults match the dev Docker Compose stack — no edits required for
   local development. **For any shared or remote environment**, set:

   - `JWT_SECRET` — generate with `openssl rand -base64 64`. The server
     refuses to start with a placeholder value or anything < 32 chars.
   - `WEBAUTHN_RP_ID` / `WEBAUTHN_ORIGIN` — required for passkeys to work
     on a real domain (e.g. `hermes.example.mil` /
     `https://hermes.example.mil`).
   - `ALLOWED_ORIGINS` — comma-separated origin allowlist for CORS.
   - `PRINT_SIGNING_KEY_PATH` — where the Ed25519 print-signing key lives
     (default `./data/print-signing.key`, mode `0600`). In prod, point to
     an HSM-backed path.

4. **Start the local database** (Docker container, port 5432)

   ```bash
   npm run dev:db:up
   ```

5. **Initialize the schema**

   ```bash
   npm run db:generate         # Prisma client
   npm run db:push             # apply schema to database
   npm run db:enable-rls       # apply Postgres row-level-security policies
   npm run db:seed             # (dev only) sample data
   ```

   `db:enable-rls` is **idempotent** — drops and recreates each policy.
   Re-run it after any schema change that adds a platoon-scoped table.

   > Shortcut: `npm run dev:db:reset` recreates the volume and runs push +
   > seed in one step. You still need to run `db:enable-rls` afterwards.

6. **Start the application**

   ```bash
   npm start
   ```

   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

### First Login — Dev

The dev seed creates two accounts inside platoon `Sec LOG BIM7 (Dev)`
(invite code `DEV2026`):

| Email | Password | Role |
|-------|----------|------|
| `admin@hermes.dev` | `admin1234` | Admin (access `/admindash`) |
| `user@hermes.dev` | `user1234` | Standard member |

**What happens on first login**

1. Server verifies the password (Argon2id; legacy bcrypt is transparently
   rehashed on success).
2. `MemberVaultContext.unlockWithPassword(password)` runs in the browser:
   - If you have no keypair yet, an X25519 keypair is generated. The
     private key is wrapped with an Argon2id-derived vault key and
     uploaded; the server stores opaque ciphertext.
   - If you already have a keypair, the encrypted private key blob is
     fetched and unwrapped client-side using your password. The server
     never sees the unwrapped key.
3. Your active platoon's master key share (if any) is decrypted with your
   private key and held in memory only. After 15 min of inactivity — or
   on tab close — the keys are wiped from memory.

You will not see any of this happen. The vault unlocks silently.

### First Login — Production

Public registration is disabled. Bootstrap the first admin:

```bash
ADMIN_EMAIL="you@example.com" \
ADMIN_PASSWORD="$(openssl rand -base64 24)" \
npm run admin:bootstrap
```

Save the generated password somewhere safe. Then log in and use
`/admindash/users` to invite further accounts.

### After First Login — Recommended Hardening

Visit `/security` from the sidebar (shield icon) to enable:

**1. WebAuthn passkey** (unphishable second factor / passwordless login)

Click **Register passkey** and follow your OS prompt (TouchID, Windows
Hello, YubiKey, Android keystore). Next time you sign in, the AuthPage
shows a **Sign in with passkey** button alongside the password form.
Passkeys are origin-bound — they cannot be phished onto a lookalike
domain.

**2. Shamir-escrow vault recovery**

If you forget your password, your encrypted vault is unrecoverable by
design. Escrow lets you split a recovery key into N shards, of which T
suffice to reconstruct it — give them to officers, keep them in sealed
envelopes, etc. Default: 3-of-5.

In `/security` → **Vault recovery escrow** → pick T and N → **Generate**.
Shards are shown **once**. Print, copy, and distribute physically — they
are never uploaded to HERMES. Reassembling T shards from any device
reaches `/recover-vault` and lets you set a new password.

### First Use — Platoon Owner Tasks

If you created (or were assigned ownership of) a new platoon, take these
one-time setup steps:

**1. Initialize end-to-end encryption**

The platoon chat panel will show **Initialize E2EE** when you are the
owner and the platoon has not yet been keyed. Click it. The owner's
browser:

1. Generates a 32-byte master key.
2. Wraps the master key once per current member using each member's
   public key (`crypto_box_seal`).
3. Uploads one wrapping per member as `PlatoonKeyShare` rows.

After this, chat, journal, recon, and order notes are end-to-end
encrypted for everyone in the platoon. The server never holds a
plaintext copy and never sees the master key.

**2. Wrap key for new joiners**

When a new member joins a keyed platoon, the chat panel shows **Wrap key
for N new member(s)**. Click it; the master key is wrapped for each
newcomer's public key and uploaded. No rotation, no disruption to old
ciphertext.

**3. Member revocation = key rotation**

To revoke a member, remove them from the platoon, then re-run
**Initialize E2EE**. A fresh master key is generated, wrapped for the
remaining members at `currentKeyVersion+1`, and used for new writes. Old
ciphertext stays decryptable for users who still have the old share; the
revoked member retains the old key but cannot decrypt anything written
after.

### Daily Workflow

1. Sign in (password or passkey).
2. Vault unlocks transparently — chat, journal, and recon decrypt
   automatically.
3. After 15 min idle (or tab close), the vault re-locks. Re-enter the
   password to unlock.
4. Sensitive operations (delete user, regenerate invite, clear logs)
   prompt for **sudo mode**: re-enter your password to elevate for 5 min.

### Available Scripts

| Script                | Description                                         |
| --------------------- | --------------------------------------------------- |
| `npm start`           | Run frontend and backend concurrently (recommended) |
| `npm run dev`         | Frontend development server only (port 5173)        |
| `npm run server`      | Backend API server only (port 3001)                 |
| `npm run build`       | Build production bundle                             |
| `npm run preview`     | Preview production build                            |
| `npm run lint`        | Run ESLint checks                                   |
| `npm run db:generate` | Generate Prisma client after schema changes         |
| `npm run db:push`     | Apply schema changes to database                    |
| `npm run db:studio`   | Open Prisma Studio (visual DB editor)               |
| `npm run db:seed`     | Populate database with sample data                  |
| `npm run dev:db:up`   | Start local PostgreSQL container (Docker Compose)   |
| `npm run dev:db:down` | Stop local PostgreSQL container                     |
| `npm run dev:db:reset`| Wipe volume, re-push schema, and reseed             |
| `npm run db:enable-rls` | Apply Postgres row-level-security policies (idempotent; run once after schema changes) |
| `npm run db:backfill-audit-chain` | Backfill `seq`/`prevHash`/`entryHash` on legacy ActivityLog rows (one-shot, safe to re-run) |
| `npm run admin:bootstrap` | Create the first admin user in production (`ADMIN_EMAIL`, `ADMIN_PASSWORD` env required) |

---

## 📁 Project Structure

```
HERMES/
├── src/                          # React frontend
│   ├── pages/                    # Top-level route pages (orchestrators only)
│   │   ├── Dashboard.tsx
│   │   ├── TransportCentral.tsx  # 8174 → ~444 LOC after split
│   │   ├── PersonnelManager.tsx
│   │   ├── SuppliesManager.tsx
│   │   ├── LogisticalOrders.tsx
│   │   ├── CalendarView.tsx
│   │   ├── JournalManager.tsx
│   │   ├── Organigram.tsx
│   │   ├── MapView.tsx
│   │   ├── ReconReports.tsx
│   │   └── …
│   ├── components/               # Feature-scoped subdirs
│   │   ├── transport/            # Vehicle/Trailer forms, tables, tabs, modals
│   │   ├── calendar/             # Header, view modes, modals, print helpers
│   │   ├── logistics/            # Order list, form, return, filter
│   │   ├── personnel/            # Tables, cards (mobile + desktop)
│   │   ├── supplies/             # Inventory components
│   │   ├── recon/                # Recon report split
│   │   ├── org/                  # Command squad cards, organigram pieces
│   │   ├── convoy/               # Convoy planner steps + viewer
│   │   ├── route/                # Route planner + viewer
│   │   ├── PlatoonChat.tsx       # Embedded dashboard chat
│   │   ├── PlatoonSwitcher.tsx
│   │   ├── PlatoonManagementModal.tsx
│   │   └── NATOSymbols.tsx
│   ├── api/                      # Thin per-resource HTTP wrappers
│   │   ├── vehicles.ts trailers.ts bookings.ts trailerBookings.ts
│   │   ├── orders.ts supplies.ts personnel.ts events.ts
│   │   ├── points.ts routes.ts convoys.ts
│   │   ├── reconReports.ts activityLog.ts squads.ts
│   ├── types/                    # Shared domain types
│   │   ├── transport.ts logistics.ts calendar.ts recon.ts
│   │   ├── supplies.ts route.ts convoy.ts
│   ├── hooks/                    # Feature-extracted hooks
│   ├── contexts/                 # AuthContext, LookupsContext, …
│   ├── i18n/                     # i18next config + locales (en, fr, de, it)
│   ├── utils/
│   │   └── print/                # convoyPrint, routePrint, personnelPrint, ordersPrint, orgPrint
│   ├── layouts/
│   │   └── Layout.tsx            # App shell — sidebar (desktop) / bottom bar (mobile) + more-menu popup
│   ├── assets/                   # Logo + static assets
│   ├── App.tsx
│   ├── App.css                   # Token-based design system + light/dark theme
│   ├── main.tsx
│   └── version.ts
├── server/                       # Express backend
│   ├── routes/
│   │   ├── auth.ts personnel.ts vehicles.ts trailers.ts
│   │   ├── bookings.ts trailerBookings.ts supplies.ts
│   │   ├── orders.ts calendar.ts journal.ts squads.ts
│   │   ├── map.ts routeGenerator.ts activityLog.ts
│   │   ├── convoys.ts chat.ts platoon.ts proxy.ts
│   │   ├── reconReports.ts lookups.ts logStream.ts
│   │   ├── assets.ts
│   │   └── admin/                # Admin-only endpoints (users, system)
│   ├── utils/
│   │   ├── auth.ts               # JWT + bcrypt + middleware
│   │   ├── activityLogger.ts     # Per-action audit trail
│   │   ├── prisma.ts             # Singleton client
│   │   ├── requireAdmin.ts       # Role gate
│   │   └── sseRoute.ts           # SSE filter helper (compression bypass)
│   ├── __tests__/
│   └── index.ts                  # App bootstrap + middleware chain
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── docs/                         # Architecture + planning docs
├── scripts/                      # backup / restore / security-check
├── public/
├── docker-compose.{dev,prod}.yml
├── Dockerfile
├── ecosystem.config.cjs          # PM2 config
├── nginx.conf
└── README.md
```

---

## 📚 Module Documentation

### Dashboard

**Purpose**: Central overview of all logistics operations

**Displays**:

- Personnel presence statistics
- Asset availability summary
- Recent journal entries
- Upcoming calendar events
- Quick action buttons to all modules

**Key Metrics**:

- Soldiers present/absent
- Vehicles operational/under maintenance
- Current fuel levels
- Active orders count

### Map View

**Purpose**: Operational point placement and route generation

**Operational Points**:

- **EARL** (Établissement d'Aide au Ravitaillement de Loin): Main operating base, green hexagon
- **LOG_POINT**: Forward logistics distribution point, blue square
- **ILT** (Installation Logistique Temporaire): Temporary resupply point, red triangle

**Route Types**:

1. **Primary Routes**: Direct logistics delivery (LOG Point → ILT)
2. **Waiting Loops**: Hold patterns for vehicles awaiting orders
3. **Decoy Routes**: False routes for security (confuse enemy reconnaissance)

**Export Formats**:

- **GeoJSON**: For mapping software and web applications
- **GPX**: For military GPS devices and navigation systems

### Personnel Manager

**Purpose**: Complete soldier roster and readiness tracking

**Data Fields**:

- Personal: First name, last name, rank
- Operational: Function, driver licenses
- Status: Present/absent, medical exemption, weapon restriction
- Readiness: Overall operational status

**Ranks Supported**:

- SOLDIER (Soldat)
- CORPORAL (Caporal)
- SERGEANT (Sergent)
- STAFF_SERGEANT (Sergent-chef)
- LIEUTENANT (Lieutenant)

**Functions**:

- Logistics Handler
- Heavy Vehicle Driver
- Vehicle Mechanic
- Supply Specialist
- Communications Operator

### Transport Central

**Purpose**: Vehicle fleet and booking management

**Vehicle Management**:

- Availability status (operational/maintenance)
- Fuel tank assignments (if fuel carrier)
- Trailer coupling capability
- Maintenance scheduling

**Booking System**:

- Date-based reservations
- Driver assignment from personnel
- Purpose/mission documentation
- Conflict detection (double-booking prevention)
- Print-ready booking schedules

**Trailer Management**:

- Separate trailer inventory
- Trailer-specific booking system
- Vehicle-trailer assignment tracking

### Supplies Manager

**Purpose**: Complete inventory management with NATO classification

**NATO Supply Classes**:

- **Class I**: Subsistence (food, water)
- **Class II**: Clothing, individual equipment
- **Class III**: POL (Petroleum, Oils, Lubricants)
- **Class IV**: Construction materials
- **Class V**: Ammunition
- **Class VI**: Personal demand items
- **Class VII**: Major end items (vehicles)
- **Class VIII**: Medical supplies
- **Class IX**: Repair parts
- **Class X**: Agricultural/non-military supplies

**Operations**:

- Add new supplies with NATO classification
- Quick quantity adjustments (+/-)
- Source tracking (where supplies come from)
- Low stock alerts
- Print inventory reports

### Logistical Orders

**Purpose**: Material delivery documentation and tracking

**Order Workflow**:

1. **PENDING**: Order created, awaiting approval
2. **APPROVED**: Authorized by command
3. **IN_TRANSIT**: Material in delivery
4. **DELIVERED**: Received by recipient
5. **COMPLETED**: Returned items logged, order closed

**Order Components**:

- Order date and recipient info (rank, name, unit)
- Line items (supplies, fuel, vehicles)
- Notes and special instructions
- Return tracking for borrowed materials

**Print Format**:

- Official military document layout
- HERMES logo header
- Recipient signature lines
- Professional formatting for documentation

### Calendar View

**Purpose**: Mission and event scheduling

**View Modes**:

- Day: Hourly timeline
- Week: 7-day overview
- Month: Full month grid

**Event Types**:

- 🎯 Mission (operational deployments)
- 📚 Training (exercises and instruction)
- 👥 Meeting (briefings and planning)
- 🔧 Maintenance (vehicle/equipment service)
- 📝 Other (miscellaneous events)

**Features**:

- Multi-personnel assignment
- Order integration (link material orders to missions)
- Drag-and-drop rescheduling
- Color-coded by event type

### Journal Manager (PILC)

**Purpose**: Structured daily situation reporting

**PILC Methodology**:

Each category has two sections:

- **Retrospective**: What happened today
- **Perspective**: Actions for tomorrow

**Personnel (P)**:

- Attendance and absences
- Performance observations
- Morale assessment
- Disciplinary issues

**Instruction (I)**:

- Training conducted
- Briefings delivered
- Skill development
- SOPs reviewed

**Logistics (L)**:

- Supply consumption
- Equipment status
- Maintenance performed
- Asset readiness

**Conduct (C)**:

- Discipline standards
- Regulatory compliance
- Behavioral observations
- Incidents/violations

**Report Features**:

- Date-based entry system
- Historical search
- Print-optimized formatting
- Confidential markings

### Organigram

**Purpose**: Visual platoon organization and structure

**Structure**:

- **Command Squad**: Platoon Leader + Support Staff
- **Operational Squads**: Squad Leader + 3-6 members

**Features**:

- Drag-and-drop personnel assignment
- Visual rank badges
- Function labels
- Print-ready organization charts
- Real-time personnel availability display

### Activity Log

**Purpose**: Complete audit trail for accountability

**Logged Actions**:

- User authentication events
- Personnel changes (CRUD operations)
- Asset modifications
- Order creation/updates
- Booking operations
- Supply inventory changes
- Calendar event modifications

**Log Data**:

- Timestamp
- User who performed action
- Action type and target
- Changes made (JSON diff)
- IP address (security)

---

## 🔌 API Reference

### Authentication Endpoints

```
POST   /api/auth/register              # 410 Gone — public registration disabled
POST   /api/auth/login                 # Password login (per-(email,IP) rate-limited)
POST   /api/auth/logout                # Clear session + sudo cookies
GET    /api/auth/me                    # Get current user
POST   /api/auth/sudo                  # Re-enter password to elevate (5 min)
POST   /api/auth/sudo/release          # Drop sudo elevation early
POST   /api/auth/platoon/create        # Create new platoon
POST   /api/auth/platoon/join          # Join platoon via invite code (rate-limited)
GET    /api/auth/platoons              # List user's platoons
POST   /api/auth/platoon/switch        # Switch active platoon
```

### Passkey (WebAuthn) Endpoints

```
POST   /api/auth/passkey/register/start   # Auth: registration options
POST   /api/auth/passkey/register/finish  # Auth: verify attestation
POST   /api/auth/passkey/login/start      # Public: authentication options
POST   /api/auth/passkey/login/finish     # Public: verify assertion → session
GET    /api/auth/passkey/credentials      # Auth: list registered passkeys
DELETE /api/auth/passkey/credentials/:id  # Auth: remove a passkey
```

### Vault & Recovery Endpoints

```
GET    /api/vault/me                                  # Auth: own keypair bundle
POST   /api/vault/me/bootstrap                        # Auth: register first keypair (idempotent)
POST   /api/vault/me/escrow                           # Auth: store recovery blob/nonce
DELETE /api/vault/me/escrow                           # Auth: disenroll escrow
GET    /api/vault/platoons/:id/members                # Auth: members + pubkeys
GET    /api/vault/platoons/:id/version                # Auth: current key version
GET    /api/vault/platoons/:id/share                  # Auth: caller's share at currentKeyVersion
GET    /api/vault/platoons/:id/share/:keyVersion      # Auth: share at older version
GET    /api/vault/platoons/:id/missing-shares         # Auth (owner): members lacking a share
POST   /api/vault/platoons/:id/initialize             # Auth (owner): upload one wrapping per member; bumps keyVersion
POST   /api/vault/platoons/:id/shares                 # Auth (owner): wrap key for newcomers (no rotation)

POST   /api/vault-recovery/lookup                     # Public: fetch recovery package + PoP challenge
POST   /api/vault-recovery/rekey                      # Public: submit new wrapped privkey + challenge answer + new password
```

### Print Signing Endpoints

```
POST   /api/print/sign                # Auth: Ed25519-sign canonical JSON of a printable
GET    /api/print/public-key          # Public: SPKI public key for offline verification
```

### Admin Endpoints

```
GET    /api/admin/users                                # Auth (admin): list users
POST   /api/admin/users                                # Auth (admin): invite user
DELETE /api/admin/users/:id                            # Auth (admin) + sudo: delete user
DELETE /api/admin/platoons/:id                         # Auth (admin) + sudo: delete platoon
POST   /api/admin/platoons/:id/regenerate-invite       # Auth (admin) + sudo: regenerate invite code
GET    /api/admin/activity/verify/:platoonId           # Auth (admin): verify ActivityLog hash chain
POST   /api/logs/clear                                 # Auth (admin) + sudo: wipe log buffer
```

### Personnel Endpoints

```
GET    /api/personnel              # List all personnel
POST   /api/personnel              # Create personnel record
GET    /api/personnel/:id          # Get single personnel
PUT    /api/personnel/:id          # Update personnel
DELETE /api/personnel/:id          # Remove personnel
PATCH  /api/personnel/:id/presence # Toggle presence status
```

### Vehicle & Booking Endpoints

```
GET    /api/vehicles               # List all vehicles
POST   /api/vehicles               # Add vehicle
PUT    /api/vehicles/:id           # Update vehicle
DELETE /api/vehicles/:id           # Remove vehicle
PATCH  /api/vehicles/:id/availability # Toggle status

GET    /api/bookings               # List bookings
POST   /api/bookings               # Create booking
PUT    /api/bookings/:id           # Update booking
DELETE /api/bookings/:id           # Cancel booking

GET    /api/trailers               # List trailers
GET    /api/trailer-bookings       # List trailer bookings
POST   /api/trailer-bookings       # Create trailer booking
```

### Supply & Order Endpoints

```
GET    /api/supplies               # List inventory
POST   /api/supplies               # Add supply item
PUT    /api/supplies/:id           # Update supply
DELETE /api/supplies/:id           # Remove supply
PATCH  /api/supplies/:id/quantity  # Adjust quantity

GET    /api/orders                 # List orders
POST   /api/orders                 # Create order
GET    /api/orders/:id             # Get order details
PUT    /api/orders/:id             # Update order
PATCH  /api/orders/:id/status      # Change order status
POST   /api/orders/:id/return      # Process return
```

### Calendar Endpoints

```
GET    /api/calendar/events        # List events (with date filters)
POST   /api/calendar/events        # Create event
PUT    /api/calendar/events/:id    # Update event
DELETE /api/calendar/events/:id    # Delete event
```

### Map & Route Endpoints

```
GET    /api/points                 # List map points
POST   /api/points                 # Create point
PUT    /api/points/:id             # Update point
DELETE /api/points/:id             # Remove point

POST   /api/routes/generate        # Generate route
GET    /api/routes                 # List routes
GET    /api/routes/:id/export?format=geojson|gpx # Export
DELETE /api/routes/:id             # Delete route
```

### Journal Endpoints

```
GET    /api/journal?date=YYYY-MM-DD # Get entries (optional filter)
POST   /api/journal                # Create entry
PUT    /api/journal/:id            # Update entry
DELETE /api/journal/:id            # Delete entry
```

### Organization Endpoints

```
GET    /api/squads                 # List squads
POST   /api/squads                 # Create squad
PUT    /api/squads/:id             # Update squad
DELETE /api/squads/:id             # Remove squad
```

### Chat / Recon / Convoy Endpoints

```
GET    /api/chat                   # Platoon chat (E2EE — encVersion=2 messages)
POST   /api/chat                   # Send (encrypted client-side)
DELETE /api/chat/:id               # Delete own message

GET    /api/recon-reports          # List recon reports (E2EE narrative fields)
POST   /api/recon-reports          # Create
PUT    /api/recon-reports/:id      # Update
DELETE /api/recon-reports/:id      # Delete

GET    /api/convoys                # List convoys
POST   /api/convoys                # Create (10 MB body limit for GeoJSON)
GET    /api/convoys/:id            # Get convoy
DELETE /api/convoys/:id            # Delete convoy
```

### Activity Log Endpoints

```
GET    /api/activity-log           # Get activity entries (per-platoon, hash-chained)
                                   # Query params: ?search=, ?limit=, ?offset=
```

---

## 🔐 Authentication & Security

HERMES is built for a high-stakes operational environment. Security is a
layered system: every defense assumes the layer above it failed. Defenses
fall into seven groups — credentials, sessions, transport, tenant isolation,
end-to-end encryption, recovery, and forensics. Each is documented below
with the exact algorithm, parameters, file path, and threat it addresses.

### 1. Credentials

**Argon2id password hashing** (`server/utils/auth.ts`)

- Algorithm: argon2id, memory-hard — defeats GPU/ASIC farms that crack
  bcrypt cheaply.
- Parameters: `m = 64 MiB`, `t = 3`, `p = 4` (≈200–400 ms per hash on a
  modern CPU). Tunable via `ARGON2_MEMORY_KIB`, `ARGON2_TIME_COST`,
  `ARGON2_PARALLELISM`.
- Verification accepts both argon2 and legacy bcrypt hashes
  (`$2a$/$2b$/$2y$`). On every successful login `needsRehash()` is checked
  and outdated hashes are transparently rewritten with current parameters.
  Bcrypt deployments migrate to argon2id without admin intervention.

**Public registration disabled**

- `POST /api/auth/register` returns `410 Gone`. Accounts are bootstrapped
  by an administrator: `ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run admin:bootstrap`,
  then further accounts are invited from `/admindash/users`.

**Per-email + per-IP login lockout** (`server/routes/auth.ts`)

- 5 failed attempts per `(email, ip)` per 15 min. Successful logins reset
  the counter. Defeats credential stuffing and single-account brute force
  regardless of IP rotation.

**Strict invite-code limiter**

- `/api/platoon/join` capped at 10 attempts per IP per 15 min. The
  6-character invite code (~10⁹ combinations) would otherwise be
  brute-forceable.

**Sudo mode** (`server/utils/sudoMode.ts`)

- High-impact admin actions require fresh re-auth within the last 5 min.
- Implementation: separate `sudo` httpOnly cookie carrying a JWT with
  `aud=hermes-sudo` and a 5 min TTL, distinct from the session token.
- Gated routes: `DELETE /api/admin/users/:id`, `DELETE /api/admin/platoons/:id`,
  `POST /api/admin/platoons/:id/regenerate-invite`, `POST /api/logs/clear`.
- Pattern mirrors GitHub's sudo mode: limits the blast radius of a stolen
  session cookie for destructive operations.

**WebAuthn / FIDO2 passkeys** (`server/routes/passkey.ts`, `@simplewebauthn`)

- Registration and login flow with hardware authenticators (TouchID,
  Windows Hello, YubiKey, Android keystore).
- Challenge stored in a short-lived (5 min) signed cookie keyed by
  `intent` (`register` vs `login`) so a CSRF or interleaved request can't
  swap one for the other.
- Counter clone-detection: any backwards or stale counter on a
  non-zero-counter authenticator rejects the assertion and is logged.
- `POST /login/start` always returns options regardless of whether the
  email exists, so request timing does not leak user existence.
- `attestationType: 'none'` — privacy: HERMES does not request
  authenticator-identifying attestation.
- Passkey list and per-credential delete via
  `GET/DELETE /api/auth/passkey/credentials`. Manage from `/security`.
- RP configuration via `WEBAUTHN_RP_ID`, `WEBAUTHN_RP_NAME`,
  `WEBAUTHN_ORIGIN`.

### 2. Sessions

**Cookie-based JWT session**

- Token in `token` httpOnly cookie. `Secure` in production, `SameSite=strict`,
  24 h lifetime (down from a 7-day default; tunable via `JWT_EXPIRES_IN`).
- `JWT_SECRET` is mandatory: the server refuses to start if it is missing,
  shorter than 32 characters, or matches a placeholder pattern (`changeme`,
  `change-in-production`, `secret`, `placeholder`).
- HS256 only — algorithm is pinned both when signing and when verifying so a
  compromised public-key endpoint can't downgrade to `none`.

**Idle locks (client side)**

- Vault auto-locks after 15 min of inactivity (`VITE_VAULT_IDLE_MS` to
  override) and immediately on `pagehide` (tab close or OS suspend).
- The session cookie itself is not invalidated by the idle lock — only the
  in-memory cryptographic keys are wiped.

### 3. Transport & Browser Hardening

**Custom CSP with per-request nonce** (`server/index.ts`)

- Helmet's CSP is disabled and replaced by a middleware that mints a fresh
  16-byte nonce per request, exposed as `res.locals.cspNonce`.
- Production directives drop `'unsafe-inline'` for scripts entirely, add
  `upgrade-insecure-requests`, and emit `require-trusted-types-for 'script'`.
- `connect-src` is an explicit allowlist (Nominatim, Open-Meteo, OSM tiles,
  OSRM, Overpass) — no wildcards.
- `frame-ancestors 'none'` — clickjacking protection.
- Dev keeps `'unsafe-inline'` so Vite HMR works.

**Trusted Types policy** (`src/main.tsx`)

- A `default` policy is registered so React's prod runtime can mint
  `TrustedHTML`/`TrustedScript` without being blocked by the CSP — every
  DOM sink (`innerHTML`, `eval`) goes through the policy or is rejected by
  the browser.

**HSTS, COOP, CORP, Referrer-Policy**

- `strictTransportSecurity` in prod: `max-age=63072000; includeSubDomains; preload`.
- `Cross-Origin-Opener-Policy: same-origin`,
  `Cross-Origin-Resource-Policy: same-origin`,
  `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy` denies camera, microphone, accelerometer, USB,
  payment, FLoC, etc.

**Self-hosted fonts** — no Google Fonts CDN

- `@fontsource/ibm-plex-{sans,mono}` bundled. Page load contacts no
  third-party origin.

**CORS allowlist with credentials**

- Origins from `ALLOWED_ORIGINS` env (comma-separated) in production. Dev
  defaults: `http://localhost:5173..5175`. `credentials: true` so cookies
  can flow.

**Rate limits** (overview)

| Scope | Default | Env | Notes |
|-------|---------|-----|-------|
| `/api/*` | 1000 / 15 min / IP | `RATE_LIMIT_*` | General |
| `/api/auth/*` | 20 / 15 min / IP | `AUTH_RATE_LIMIT_*` | `skipSuccessfulRequests` |
| `/api/auth/login` | 5 / 15 min / `(email, IP)` | — | Per-email lockout |
| `/api/platoon/join` | 10 / 15 min / IP | — | Invite-code brute-force defense |
| `/api/vault-recovery/*` | 10 / 15 min / IP | — | Recovery flow |

**Body size caps**

- Global `express.json` limit: 1 MB.
- Per-route 10 MB on `/api/convoys` and `/api/routes` for GeoJSON payloads.

### 4. Tenant Isolation

HERMES is multi-tenant: every platoon's data is hidden from every other.
Three layers enforce this — application filters, the `withPlatoonContext`
helper, and Postgres Row-Level Security.

**Application-level filtering**

- `getPlatoonId(req)` extracts the platoon from the verified JWT. Every
  query includes `where: { platoonId }`. SQL injection is prevented by
  Prisma's parameterization.

**Postgres Row-Level Security** (`prisma/sql/enable-rls.sql`)

- Enabled and `FORCE`d on every platoon-scoped table:
  `JournalEntry`, `ReconReport`, `ChatMessage`, `Personnel`,
  `LogisticalOrder`, `Vehicle`, `Trailer`, `Supply`, `CalendarEvent`,
  `CommandSquad`, `Squad`, `SquadMember`, `ActivityLog`,
  `ConvoyItinerary`, `PlatoonMembership`, `PlatoonKeyShare`,
  `MapPoint`, `Route`, `VehicleBooking`, `TrailerBooking`.
- Policy: a row is visible **iff**
  `current_setting('app.platoon_id', true)` is empty **OR** matches
  `row.platoonId`. The "empty" branch keeps un-migrated routes working
  during incremental rollout.
- `FORCE ROW LEVEL SECURITY` applies the policy even to the table owner —
  Prisma connects as a privileged user, so without `FORCE` the policy is
  skipped.
- One-time apply: `npm run db:enable-rls` (idempotent — drops and
  recreates each policy).
- Even an SQL-injection that bypassed the application's `where` clause
  cannot read another platoon's data.

**`withPlatoonContext` helper** (`server/utils/platoonContext.ts`)

- Wraps a Prisma call in a transaction with `SET LOCAL app.platoon_id = '<id>'`
  so the RLS policy enforces tenant isolation at the database layer, not
  just in application code.
- Cuid shape (`/^[a-zA-Z0-9_-]{8,128}$/`) is validated before
  interpolation since `SET LOCAL` requires a literal.
- `withoutPlatoonContext` for legitimate cross-tenant ops (admin tools);
  explicitly clears the GUC.

**Routes currently RLS-enforced**

- Reads: journal, recon, chat, personnel, supplies, vehicles, trailers,
  calendar, map points, convoys, vehicle bookings, trailer bookings,
  orders.
- Mutations: chat, journal, recon, personnel, supplies, calendar.
- Vehicle/trailer mutations remain on app-level filters because they
  share a `syncFuelTanker*` transaction; full RLS migration is mechanical
  and queued.

### 5. End-to-End Encryption (Vault v2)

Sensitive fields in chat, journal, recon, and order notes are encrypted
client-side with keys the server never sees. A breach of the database
yields opaque ciphertext.

**Per-user identity keypair** (`src/utils/memberVault.ts`)

- Each user has an X25519 keypair generated client-side at first login.
- Public key is uploaded; the private key is wrapped with a vault key
  derived from the user's password via Argon2id INTERACTIVE
  (`crypto_pwhash` with `OPSLIMIT_INTERACTIVE`/`MEMLIMIT_INTERACTIVE`,
  ~500 ms on a typical laptop).
- The server stores `publicKey`, `encryptedPrivateKey`,
  `encPrivateKeyNonce`, `vaultSalt` — all opaque without the password.
- The vault key is wiped from memory immediately after wrapping.

**Per-platoon master key** (`PlatoonKeyShare` table)

- Owner generates a fresh 32-byte master key client-side at platoon
  initialization.
- For each member with a registered public key, the master key is wrapped
  with `crypto_box_seal` (anonymous public-key encryption) and uploaded
  as a `PlatoonKeyShare` row at `currentKeyVersion`.
- New joiner: owner clicks "Wrap key for N new member(s)" in the chat
  panel, which fetches `GET /api/vault/platoons/:id/missing-shares` and
  posts new wraps via `POST /api/vault/platoons/:id/shares` — no rotation.
- Member revocation: owner re-runs `/initialize` with the remaining
  members. Server bumps `currentKeyVersion`. Existing rows are still
  decryptable by users with the old share; new rows use the new key. The
  revoked member retains the old key but cannot decrypt anything written
  after.

**Content encryption**

- Symmetric AEAD: `crypto_aead_xchacha20poly1305_ietf` with a fresh
  24-byte nonce per ciphertext. Authenticated, no padding oracle.
- Encrypted fields per resource:
  - **Chat** (`ChatMessage.message` + `encNonce`, `encVersion`,
    `keyVersion`).
  - **Journal** — `notes`, all `retrospective*` and `perspective*` fields
    packed into a JSON blob, plaintext columns nulled on write
    (`src/utils/journalCrypto.ts`).
  - **Recon** — narrative fields (`variantName`, `bprDescription`,
    `remarks`, `missionReceived`, `autre`, `liaisons`, `capacityDuration`,
    `approcheFuite`, `camouflageSurete`, `logistique`, `forces`,
    `faiblesses`, `divers`, `ownerContact`) into one blob; structured
    fields (booleans, coordinates, image refs) stay plaintext for
    server-side filtering (`src/utils/reconCrypto.ts`).
  - **Order notes** only — status/items/PIC stay plaintext for aggregation
    (`src/utils/orderCrypto.ts`).
- Server validation refuses writes where `encVersion >= 1` arrives without
  both `encPayload` and `encNonce`. Server stores opaque bytes and never
  decrypts.

**Key versioning**

- Each ciphertext row carries a `keyVersion`. After rotation, old rows are
  decryptable via `GET /api/vault/platoons/:id/share/:keyVersion`.
- `encVersion` semantics: `0`=plaintext, `1`=legacy passphrase-vault (no
  longer decryptable in this client), `2`=per-member-wrapped.

**Memory hygiene** (`src/contexts/MemberVaultContext.tsx`)

- Master key and private key held only in `useRef` — never `localStorage`,
  `sessionStorage`, or IndexedDB.
- Wiped (zeroed) on lock, logout, platoon switch, `pagehide`, and 15 min
  idle.
- Form-level vault gate: order create refuses to submit a non-empty `notes`
  field when the active vault is locked, preventing an accidental
  plaintext regression.

### 6. Recovery (Shamir T-of-N Escrow)

Forgetting a password would otherwise destroy the user's vault. Escrow
lets a user pre-distribute T-of-N shards of a recovery key to trusted
custodians. Reassembling T shards reconstructs a separate copy of the
private key.

**Construction** (`src/utils/escrow.ts`)

1. Client generates a 32-byte recovery key `R` at enrollment (defaults
   `T=3, N=5`; allowed `T=2..8, N=T..16`).
2. The user's X25519 private key is wrapped with `R` via
   XChaCha20-Poly1305 → `recoveryBlob` + `recoveryNonce`.
3. `R` is split with Shamir over GF(2⁸) using `secrets.js-grempe` into N
   hex shards. Information-theoretic security: T-1 shards leak nothing
   about `R`.
4. Server stores only `recoveryBlob`, `recoveryNonce`, `recoveryThreshold`,
   `recoveryShardCount`. Shards are returned to the user **once** —
   they are never uploaded.

**Recovery flow** (`server/routes/vaultRecovery.ts`,
`src/pages/RecoverVault.tsx`)

- Mounted at `/api/vault-recovery` (separate from `/api/vault`, which
  requires auth) — by design: the user has lost their password.
- `POST /lookup` — returns the recovery package for a given email.
  - **404 with identical body** for "no such user" and "user not enrolled"
    so the endpoint cannot enumerate emails.
  - Issues a **proof-of-possession challenge**: a 32-byte secret encrypted
    to the user's public key with `crypto_box_seal`. The expected value is
    signed into a 5 min httpOnly cookie keyed by `aud=hermes-recovery`.
- `POST /rekey` — caller submits:
  - new wrapped private key + nonce + salt,
  - the decrypted challenge bytes (constant-time `sodium.memcmp` against
    the cookie-signed expected value),
  - a new login password (zod min 12, max 256).
- Server hashes the new password with Argon2id and atomically updates
  `passwordHash`, `encryptedPrivateKey`, `encPrivateKeyNonce`,
  `vaultSalt`, `encPrivateKeyVersion`. The recovery proof
  (pubkey match + challenge answer) is what authorizes both the rekey
  and the login-password reset — the user can sign in immediately.
- Tightly rate-limited: 10 lookups + 10 rekeys per 15 min per IP.

### 7. Forensic & Audit

**Tamper-evident activity-log hash chain**
(`server/utils/activityLogger.ts`)

- Every entry stores: `seq` (per-platoon BigInt counter), `prevHash`,
  `entryHash = SHA-256(prevHash || canonical_json(payload))`.
- Hashing input is the canonical JSON (sorted keys, deterministic) of the
  full payload + `seq` + `prevHash` + ISO timestamp.
- Computed inside a serializable transaction with `SELECT … FOR UPDATE`
  on the previous row — concurrent writers serialize correctly.
- Verification: `GET /api/admin/activity/verify/:platoonId` walks the
  chain and returns the `seq` where it breaks (or `ok: true`). Any
  mutation to a historical row breaks the chain at and after that row.
- Backfill for pre-chain rows: `npm run db:backfill-audit-chain`
  (idempotent; safe to re-run).
- In production, revoke `UPDATE`/`DELETE` on `ActivityLog` at the DB role
  level so tampering requires database superuser access.

**Ed25519-signed printables** (`server/utils/printSigning.ts`)

- Goal: when a leaked PDF surfaces, the footer proves authenticity (came
  from this HERMES instance) and the embedded `serial + signedAt + actorEmail`
  identifies the source.
- Server-side keypair stored on disk at `PRINT_SIGNING_KEY_PATH` (default
  `./data/print-signing.key`, mode `0600`). In production, host on an HSM
  or secrets manager.
- `POST /api/print/sign` (auth required) returns a bundle:
  `{ serial, signedAt, actorEmail, contentHash, signature, publicKey }`.
- The printable's content is hashed as canonical JSON (not rendered HTML)
  so cosmetic CSS edits do not invalidate signatures.
- `GET /api/print/public-key` is public for offline verification.
- Wired into journal print today; recon and convoy print are queued.

**Diagonal anti-exfiltration watermark** (`src/components/Watermark.tsx`)

- A low-opacity diagonal grid renders behind every authenticated screen
  with `email · platoon name · UTC timestamp`. The label is updated every
  60 seconds.
- A leaked screenshot identifies its source. Watermarking is a deterrent;
  the print signature is the cryptographic proof.

**Activity log coverage**

- Every data-mutating operation across personnel, transport, supplies,
  orders, calendar, journal, recon, map, convoys, organigram. Includes
  IP, user, action type, entity name + id, JSON diff.

### Threat model summary

| Threat | Defense |
|--------|---------|
| Stolen DB dump | Argon2id hashes; per-row E2EE for chat/journal/recon/order notes; `recoveryBlob` opaque without shards |
| Stolen session cookie | 24 h TTL, sudo gate on destructive actions, `SameSite=strict`, idle vault lock + `pagehide` lock |
| SQL injection past Prisma | Postgres RLS `FORCE`d on every platoon-scoped table |
| Cross-tenant leak via app-bug | `withPlatoonContext` GUC; RLS rejects mismatched `platoonId` |
| XSS / inline script injection | CSP nonce + Trusted Types in production; React escaping |
| Clickjacking | `frame-ancestors 'none'`, COOP same-origin |
| Credential stuffing | Argon2id; per-`(email, IP)` lockout |
| Invite-code brute force | Strict per-IP limiter on `/api/platoon/join` |
| Email enumeration | Identical 404 body on `/vault-recovery/lookup`; passkey login start always returns options |
| Phishing | WebAuthn passkeys (origin-bound, unphishable) |
| Cloned authenticator | Counter clone-detection on every WebAuthn assertion |
| Forgotten password → vault loss | Shamir T-of-N escrow with PoP challenge |
| Tampering with audit log | SHA-256 chain with `prevHash` linkage; verify endpoint |
| Document leak | Ed25519 print signature + per-screen identity watermark |
| Stale browser cache after logout | `pagehide` wipes in-memory keys; httpOnly cookies cleared on logout |

### Roadmap

- WebAuthn-gated bootstrap of `/api/vault/me` (require passkey before the
  server hands out the encrypted privkey blob).
- Auto-rotate platoon master key on member removal (today the owner
  re-runs `/initialize` manually).
- CSRF double-submit token (cookies + `SameSite=strict` is strong but a
  defense-in-depth token is cheap).
- HIBP password breach check at login + change.
- File upload magic-byte check + size cap + randomized filenames.
- Backup encryption at rest (GPG-encrypted SQL dumps).
- Dependency scanning in CI (`npm audit`, Dependabot, `gitleaks`
  pre-commit).

### Pre-deployment audit

```bash
bash scripts/security-check.sh
```

---

## 🌍 Internationalization

### Supported Languages

| Language | Code | Coverage | Region |
| -------- | ---- | -------- | ------ |
| English  | `en` | 100%     | en-GB  |
| Français | `fr` | 100%     | fr-CH  |
| Deutsch  | `de` | 100%     | de-CH  |
| Italiano | `it` | 100%     | it-CH  |

### Language Files

Located in `src/i18n/locales/`:

- `en.json` - English translations
- `fr.json` - French translations
- `de.json` - German translations
- `it.json` - Italian translations

### Translation Coverage

**Fully Translated Modules**:

- ✅ Authentication UI
- ✅ Navigation and menus
- ✅ Personnel management
- ✅ Vehicle/booking system
- ✅ Supplies and orders
- ✅ Calendar events
- ✅ Journal (PILC)
- ✅ Map and routes
- ✅ Settings and preferences
- ✅ Error messages
- ✅ Print documents

### Date/Time Localization

- Swiss locale formatting (DD.MM.YYYY)
- Military time format (24-hour)
- Localized month/day names
- Time zone aware timestamps

### Adding Translations

1. Edit locale files in `src/i18n/locales/`
2. Follow nested structure for organization
3. Use interpolation for dynamic values: `{{value}}`
4. Test all languages before committing

---

## 💻 Development

### Code Style

**TypeScript Standards**:

- Strict mode enabled
- Explicit type annotations for public APIs
- Interfaces over type aliases for objects
- Functional components with hooks

**React Patterns**:

- Functional components only (no class components)
- Custom hooks for shared logic
- Context API for global state
- Prop drilling avoided

**CSS Organization**:

- Military color scheme consistency
- Responsive breakpoints (768px, 1024px, 1440px)
- Print media queries for documents
- BEM-like naming for clarity

### Development Workflow

1. **Feature Branch**: Create from `main`
2. **Implementation**: Build feature with tests
3. **Type Safety**: Ensure no TypeScript errors
4. **Linting**: Run `npm run lint`
5. **Testing**: Manual testing in all supported languages
6. **PR Review**: Submit for review
7. **Merge**: Squash and merge to `main`

### Database Migrations

When changing the schema:

```bash
# 1. Edit prisma/schema.prisma
# 2. Create migration
npx prisma migrate dev --name descriptive_migration_name

# 3. Generate Prisma client
npm run db:generate

# 4. Test changes
npm start
```

### Debugging

**Frontend**:

- React DevTools extension
- Browser console for errors
- Network tab for API calls
- `console.log` strategically

**Backend**:

- Server logs in terminal
- Prisma Studio for database inspection
- Postman/Insomnia for API testing

**Database**:

```bash
# Open Prisma Studio
npm run db:studio
```

---

## 🚢 Deployment

### Production Build

```bash
# Build optimized frontend
npm run build

# Output: dist/ folder with static files
```

### Environment Configuration

Create `.env.production` file:

```env
# Database (PostgreSQL for production)
DATABASE_URL="postgresql://user:pass@localhost:5432/hermes"

# JWT Secret (REQUIRED - 64+ characters)
# Generate with: openssl rand -base64 64
JWT_SECRET="your-secure-random-secret-here-minimum-64-characters"

# Server
PORT=3001
NODE_ENV=production

# CORS Configuration
FRONTEND_URL="https://your-domain.com"
ALLOWED_ORIGINS="https://your-domain.com,https://www.your-domain.com"

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
AUTH_RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX_REQUESTS=5

# Logging
LOG_LEVEL=info
LOG_FILE=/var/log/hermes/app.log
```

### Deployment Options

#### Option 1: Docker (Recommended)

Complete production setup with PostgreSQL, Nginx, Prometheus, Grafana:

```bash
# One-command deployment
npm run docker:up

# Or step by step:
docker-compose -f docker-compose.prod.yml build
docker-compose -f docker-compose.prod.yml up -d

# View logs
npm run docker:logs
```

**Included Services:**

- API server with health checks
- PostgreSQL database
- Nginx reverse proxy with SSL
- Prometheus metrics
- Grafana dashboards
- Automatic backups

---

#### Option 2: PM2 (Traditional VPS/Server)

```bash
# Install dependencies
npm ci --production

# Setup database
npm run db:migrate
npm run db:seed  # Optional: demo data

# Start with PM2
npm run start:prod

# Or manually:
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 startup
```

**Production Setup:**

- Nginx reverse proxy
- SSL/TLS certificates (Let's Encrypt)
- Automated backups via cron
- Log rotation
- Monitoring with PM2

---

### Production Database

**PostgreSQL Configuration** (already set up):

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

**Benefits:**

- High performance and scalability
- Concurrent connections support
- Advanced indexing and queries
- ACID compliance
- Built-in backup tools

---

### Security Features (Implemented)

See **[Authentication & Security](#-authentication--security)** for the full
deep dive. Production-ready summary:

- **Argon2id** password hashing (m=64 MiB, t=3, p=4) with transparent
  bcrypt → argon2 migration on login.
- **WebAuthn passkeys** with origin-bound, unphishable login + counter
  clone-detection.
- **Sudo mode** — separate 5 min cookie required for destructive admin
  actions.
- **CSP per-request nonce + Trusted Types** in production; explicit
  `connect-src` allowlist; `frame-ancestors 'none'`.
- **HSTS** (2 yr, `includeSubDomains`, preload), COOP, CORP,
  Permissions-Policy.
- **Rate limits**: 1000/15 min general, 20/15 min `/api/auth`, 5/15 min
  per-`(email, IP)` login lockout, 10/15 min on invite-code join and on
  vault-recovery.
- **CORS** allowlist (`ALLOWED_ORIGINS`) with credentials.
- **Cookies**: httpOnly, `Secure` (prod), `SameSite=strict`, 24 h JWT.
  HS256 algorithm pinned at sign + verify; placeholder `JWT_SECRET`
  rejected on boot.
- **Postgres Row-Level Security** `FORCE`d on every platoon-scoped table;
  `withPlatoonContext` helper sets `app.platoon_id` per request.
- **End-to-end encryption** for chat, journal, recon, and order notes
  with per-member X25519 key wrapping (XChaCha20-Poly1305 AEAD,
  libsodium).
- **Shamir T-of-N escrow** for vault recovery with sealed
  proof-of-possession challenge on rekey.
- **Tamper-evident audit log** — SHA-256 chain, `FOR UPDATE`-serialized
  writes, verifiable via `/api/admin/activity/verify/:platoonId`.
- **Ed25519-signed printables** + per-screen identity watermark for
  document-leak forensics.
- **Self-hosted fonts** (no Google Fonts CDN); 1 MB body cap;
  morgan + sanitized error responses; graceful shutdown.

**Pre-deployment audit:** `bash scripts/security-check.sh`

---

### Backup Strategy

**Automated Backups** (implemented):

```bash
# Manual backup
npm run backup

# Restore from backup
npm run restore
```

**Backup Configuration:**

- Daily automated backups (2:00 AM)
- 30-day retention policy
- Compressed SQL dumps
- S3 upload support (optional)

**Scripts:**

- `scripts/backup.sh` - Database backup
- `scripts/restore.sh` - Database restoration

---

### Monitoring & Logging

**Production Monitoring:**

- **Prometheus**: Metrics collection (`monitoring/prometheus.yml`)
- **Grafana**: Dashboards and visualization
- **PM2**: Process monitoring and auto-restart
- **Alert Rules**: CPU, memory, disk, response time

**Health Check Endpoint:**

```bash
curl https://your-app.com/api/health
```

**Monitoring Documentation:**

- 📊 [monitoring/alerts.yml](monitoring/alerts.yml) - Alert rules
- 📈 Grafana dashboards in `monitoring/grafana/`

---

### 📋 Production Checklist

Before deploying to production:

- [ ] ✅ JWT_SECRET generated (64+ characters)
- [ ] ✅ PostgreSQL database configured
- [ ] ✅ CORS origins set correctly
- [ ] ✅ HTTPS/SSL enabled
- [ ] ✅ Rate limiting active
- [ ] ✅ Security headers configured
- [ ] ✅ Automated backups scheduled
- [ ] ✅ Monitoring and alerts setup
- [ ] ✅ Error tracking configured
- [ ] ✅ Logs being collected

---

### 🆘 Quick Commands

```bash
# Docker deployment
npm run docker:up                     # Start all services
npm run docker:logs                   # View logs
npm run docker:down                   # Stop services

# PM2 deployment
npm run start:prod                    # Start with PM2
pm2 logs hermes-api                   # View logs
pm2 restart hermes-api                # Restart

# Database
npm run db:migrate                    # Run migrations
npm run db:seed                       # Seed demo data
npm run backup                        # Backup database
npm run restore                       # Restore database

# Security
bash scripts/security-check.sh        # Run security audit
```

---

## 🎨 Design System & Theming

Token-based military design system with dual-theme support.

**Tokens** (CSS variables — `App.css`):
- Surface stack: `--bg`, `--surface`, `--surface-2`, `--surface-hover`
- Hairlines: `--hairline`, `--hairline-strong` (subtle 1px borders, no heavy shadows)
- Text: `--text`, `--text-2`, `--muted`
- Hi-vis signal: `--olive` (#A8D60E dark / #4D7C0F light), `--olive-soft`
- Status: `--amber`, `--red`, `--blue` + soft variants

**Theme**:
- Default: light
- Toggle: sun/moon button in sidebar footer
- Persisted to `localStorage` under `hermes-theme`
- Applied via `data-theme` on `<html>`

**Mobile Layout**:
- Sidebar collapses to a fixed bottom command bar at ≤768px
- Active item indicated by a 24×2px olive top-tick "signal lamp" + olive icon + soft tint (no loud gold gradients)
- "More" menu opens a sharp-cornered popup styled with surface tokens, monospace uppercase labels, full dark-mode parity
- Safe-area inset padding respected (`env(safe-area-inset-bottom)`)

---

## 📜 Changelog

### ALPHA-1.2 (26.04.26) — Security release

**Credentials**
- Argon2id password hashing (m=64 MiB, t=3, p=4) with bcrypt verify-fallback and transparent rehash on login
- Per-`(email, IP)` login lockout: 5 attempts / 15 min
- Strict per-IP limiter on `/api/platoon/join`: 10 attempts / 15 min
- Sudo mode: 5 min separate `sudo` cookie; gates user delete, platoon delete, regenerate-invite, log clear
- WebAuthn / FIDO2 passkeys (`@simplewebauthn`): register, login, list, delete; counter clone-detection; intent-keyed challenge cookie; timing-stable `login/start` to prevent email enumeration

**Sessions**
- JWT lifetime cut from 7 days → 24 h (tunable via `JWT_EXPIRES_IN`)
- HS256 algorithm pinned at sign + verify; placeholder `JWT_SECRET` rejected on boot
- `SameSite=strict` on session, sudo, recovery, and webauthn-challenge cookies

**Transport / browser hardening**
- Custom CSP with per-request nonce; production drops `'unsafe-inline'` for scripts and emits `require-trusted-types-for 'script'`; explicit `connect-src` allowlist (no wildcards)
- Trusted Types `default` policy registered for React's prod runtime
- HSTS (2 yr, `includeSubDomains`, preload), COOP same-origin, CORP same-origin, Permissions-Policy denying camera/mic/USB/payment/FLoC
- Self-hosted IBM Plex via `@fontsource` — no Google Fonts CDN
- Body cap 1 MB global, 10 MB per-route on `/api/convoys` and `/api/routes`

**Tenant isolation**
- Postgres Row-Level Security (`prisma/sql/enable-rls.sql`) `FORCE`d on every platoon-scoped table; idempotent `npm run db:enable-rls`
- `withPlatoonContext` helper wraps Prisma calls in a transaction with `SET LOCAL app.platoon_id`; cuid shape validated before interpolation
- Routes RLS-enforced: chat, journal, recon (read+mutate), personnel, supplies, calendar (read+mutate), vehicles, trailers, map, convoys, bookings, trailer-bookings, orders (read)

**End-to-end encryption (vault v2)**
- Per-user X25519 keypair; private key wrapped with Argon2id INTERACTIVE-derived vault key, stored opaque on server
- Per-platoon master key wrapped per member with `crypto_box_seal` (`PlatoonKeyShare` table); `currentKeyVersion` rotation on member revocation
- New `vaultKeys` routes: `/me`, `/me/bootstrap`, `/me/escrow`, `/platoons/:id/{members,version,share,share/:kv,missing-shares,initialize,shares}`
- Content encryption: XChaCha20-Poly1305 AEAD with fresh 24-byte nonces. Encrypted: chat messages, journal narrative fields, recon narrative fields, order notes
- Memory hygiene: `useRef`-only key storage, wipe on lock / logout / `pagehide` / 15 min idle; idle timer `VITE_VAULT_IDLE_MS`
- Order form vault gate: refuses plaintext `notes` when vault locked

**Recovery**
- Shamir T-of-N escrow via `secrets.js-grempe`. Recovery key wraps the X25519 private key (XChaCha20-Poly1305); shards are returned once and never uploaded
- `POST /api/vault-recovery/lookup` issues a sealed-box proof-of-possession challenge in a 5 min signed cookie (aud `hermes-recovery`); response identical 404 for "no user" and "not enrolled" to prevent email enumeration; rate-limited 10 / 15 min
- `POST /api/vault-recovery/rekey` requires constant-time match on the decrypted challenge, then atomically replaces wrapped privkey + Argon2id-hashed login password
- `/recover-vault` UI flow (3-step wizard: email → shards → new password); `AuthPage` "Forgot password? Recover with shards" link

**Forensic & audit**
- Tamper-evident ActivityLog: per-platoon `seq`, `prevHash`, `entryHash = SHA-256(prevHash || canonical_json(payload))`. Writes are serializable transactions with `SELECT … FOR UPDATE` on the previous row
- `GET /api/admin/activity/verify/:platoonId` walks the chain and returns the broken seq
- Backfill for legacy rows: `npm run db:backfill-audit-chain`
- Ed25519 print signing: `POST /api/print/sign`, `GET /api/print/public-key`. Server-side keypair at `PRINT_SIGNING_KEY_PATH` (mode `0600`). Wired into journal print
- Diagonal anti-exfiltration watermark (email + platoon + UTC stamp) overlaid on every authenticated screen

**UI**
- New `/security` page (sidebar link) — passkey list / register / delete + escrow setup / clear
- `PlatoonE2EEInit` widget — owner initializes E2EE, wraps key for new joiners
- `VaultEscrowPanel` — generate, display, copy T-of-N shards (one-time)
- `VaultUnlockPrompt` — passphrase modal triggered on demand by chat (legacy v1 path)

**Admin / scripts**
- `npm run db:enable-rls` — apply RLS policies (idempotent)
- `npm run db:backfill-audit-chain` — backfill `seq`/hashes
- `npm run admin:bootstrap` — seed first admin in production

### ALPHA-1.1 (25.04.26)

**Architecture / Refactor**:
- TransportCentral split: 8174 LOC → ~444 LOC orchestrator + extracted hooks, tabs, modals, forms, tables
- All major pages split into hooks + components: Calendar, Orders, Map, Convoy, Route (planner + viewer), Organigram, Recon, Personnel, Supplies
- New `src/api/*` layer — thin per-resource HTTP wrappers replacing scattered `fetch` calls
- New `src/types/*` layer — extracted shared domain types (transport, logistics, calendar, recon, supplies, route, convoy)
- Print system split: `convoyPrint` + `routePrint` extracted from monolithic `printUtils`

**Design**:
- Utilitarian military design system applied across all pages (Dashboard, Map, Transport, Logistics, Calendar, Personnel, Supplies, Recon)
- Default light theme + sun/moon toggle (`feat(design): default to light theme`)
- Sidebar logo: `logo.svg` instead of letter "H"
- Mobile bottom navbar redesigned to design-system tokens: surface BG, hairline borders, olive signal-lamp active state (replaced legacy `#2c3e2d`/gold-gradient look)
- Mobile more-menu popup rebuilt with surface tokens, sharp 4px corners, monospace uppercase labels, full dark-mode parity
- Dashboard sections row stacks to 2-col @1024px, 1-col @768px (was forced 3-col on mobile)
- Transport tabs scrollable + smaller targets on mobile
- Calendar nav controls usable on mobile (dropped 280px min-width forcing overflow)
- Command Squad card readable in light theme (was white-on-white due to legacy `--olive-dark` mapping to `--surface`)

**Features**:
- Platoon Chat: live (was "planned"). Per-platoon, 5s polling, no auto-scroll
- Recon Reports module
- Convoy Planner (multi-step) + viewer
- Activity log expanded coverage
- Lookups admin (per-platoon enum management)
- Log streaming (SSE) with compression bypass

**Fixes**:
- PlatoonChat no longer scrolls the whole page on mount/poll (`scrollIntoView` removed; container-scoped only — disabled per UX request)

### ALPHA-1.0 (11.12.25)
- Initial release

---

## 📄 License

Licensed under the **Apache License, Version 2.0** — see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).

```
Copyright 2025-2026 Alexandre Javet

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
```

**Why Apache-2.0:** explicit patent grant (matters for the cryptographic code paths — defends users against patent assertions over WebAuthn, X25519, AEAD constructions, etc.), permissive enough for enterprise / government / NATO procurement, and broadly compatible with downstream OSS. Contributions are accepted under the same licence; by submitting a PR you agree your contribution is licensed under Apache-2.0 (Section 5 of the licence).

If your deployment context requires a different licence (e.g., classified-network distribution under restricted-rights government terms), open an issue or contact the maintainer to discuss a separate agreement.

---

## 🤝 Contributing

Contributions are welcome. The project's design goals (security-first, military-grade workflow ergonomics, offline / air-gap-friendly) should be preserved — see [Security First](#-security-first) for the threat model the code is shaped around.

**Contribution Guidelines**:

1. Fork the repository
2. Create a feature branch
3. Follow existing code style; run `npm run build:check` and `npm test` before submitting
4. Add tests where applicable
5. Update documentation when behaviour changes
6. Submit a pull request — by submitting you agree your contribution is licensed under Apache-2.0 (see [LICENSE](LICENSE), Section 5)

**Priority Areas**:

- 🔒 Security enhancements
- 🌍 Translation improvements
- 📱 Mobile responsiveness
- ⚡ Performance optimizations
- 🧪 Test coverage

---

## 📞 Support & Contact

**Creator**: Lt Alexandre Javet  
**Version**: ALPHA-1.0  
**Release Date**: 11 December 2025

For questions, bug reports, or feature requests, please open an issue on the GitHub repository.

---

<div align="center">

**HERMES** - _Readiness isn't paperwork_

🛡️ Streamlining military logistics operations through digital innovation 🛡️

</div>
