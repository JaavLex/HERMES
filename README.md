<div align="center">
  <img src="src/assets/logo.svg" alt="HERMES Logo" width="120" height="120">
  
  # HERMES
  
  ### Military Logistics Management System
  
  **_Readiness isn't paperwork_**
  
  ![Version](https://img.shields.io/badge/version-ALPHA--1.1-green)
  ![Release Date](https://img.shields.io/badge/release-25.04.26-blue)
  ![License](https://img.shields.io/badge/license-Military%2FGovernment-red)
  ![Theme](https://img.shields.io/badge/theme-light%20%2F%20dark-lightgrey)
  ![i18n](https://img.shields.io/badge/i18n-EN%20FR%20DE%20IT-orange)
  
  Created by **Lt Alexandre Javet**
  
</div>

---

## 📋 Table of Contents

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

- **Digitize Operations**: Replace paper-based logistics tracking
- **Multi-Platoon System**: Secure isolated environments for different units
- **Real-Time Collaboration**: Team-based access with invite code system
- **Professional Documentation**: Military-standard reporting and printing
- **Operational Security**: Role-based access control and data isolation
- **Mobile-Responsive**: Field-ready interface for tablets and mobile devices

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
- **Database ORM**: Prisma
- **Database**: PostgreSQL (production-ready, multi-tenant via `platoonId`)
- **Authentication**: JWT in HTTP-only cookies (`SameSite`, `Secure` in prod)
- **Password Security**: bcryptjs
- **Security Middleware**: Helmet (CSP, HSTS), express-rate-limit (general + auth), CORS allowlist
- **Real-time**: Server-Sent Events for log streaming (compression bypassed for SSE routes)
- **Compression**: gzip on JSON responses
- **Logging**: Morgan (combined → file in prod, dev format in development)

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

### Installation

1. **Clone the repository**:

   ```bash
   git clone https://github.com/JaavLex/MILLog-Managet.git
   cd MILLOGManager
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Configure environment variables**:

   ```bash
   cp .env.example .env
   ```

   Defaults match the dev Docker Compose stack — no edits required for local
   development. Generate a real `JWT_SECRET` for any shared or remote environment.

4. **Start the local database** (Docker container, port 5432):

   ```bash
   npm run dev:db:up
   ```

5. **Initialize the schema**:

   ```bash
   # Generate Prisma client
   npm run db:generate

   # Push schema to database
   npm run db:push

   # (Optional) Seed with sample data
   npm run db:seed
   ```

   > Shortcut: `npm run dev:db:reset` recreates the volume and runs push + seed
   > in one step.

6. **Start the application**:

   ```bash
   npm start
   ```

   This runs both servers:

   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

### First Login (dev)

The dev seed creates two accounts:

- **Admin** — `admin@hermes.dev` / `admin1234` (access `/admindash`)
- **User** — `user@hermes.dev` / `user1234`

Both belong to the seeded platoon `Sec LOG BIM7 (Dev)` (invite code `DEV2026`).

### First Login (prod)

Public registration is disabled. Bootstrap the first admin:

```bash
ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="$(openssl rand -base64 24)" npm run admin:bootstrap
```

Then log in and use `/admindash/users` to invite further accounts.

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
POST   /api/auth/register          # Create new user account
POST   /api/auth/login             # Authenticate user
POST   /api/auth/logout            # End session
GET    /api/auth/me                # Get current user
POST   /api/auth/platoon/create    # Create new platoon
POST   /api/auth/platoon/join      # Join platoon via invite code
GET    /api/auth/platoons          # List user's platoons
POST   /api/auth/platoon/switch    # Switch active platoon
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

### Activity Log Endpoints

```
GET    /api/activity-log           # Get activity entries
                                   # Query params: ?search=, ?limit=, ?offset=
```

---

## 🔐 Authentication & Security

### Authentication System

**JWT-Based Authentication**:

- JSON Web Tokens stored in HTTP-only cookies
- Secure cookie settings (HttpOnly, SameSite, Secure in production)
- 7-day token expiration (`JWT_EXPIRES_IN`)
- `JWT_SECRET` required as env var — server refuses to boot without it

**Password Security**:

- bcryptjs hashing (cost factor 10)
- No plaintext password storage

**Role Model**:

- `USER` — standard platoon member
- `ADMIN` — platform-wide admin (admin dashboard + lookup management)
- `PlatoonMembership.isOwner` — flags the platoon creator

### Multi-Platoon Architecture

**Data Isolation**:

- Each platoon has completely isolated data
- All queries filtered by `platoonId`
- No cross-platoon data access
- Invite-only system for team expansion

**Invite Code System**:

- Unique codes per platoon
- Regeneratable for security
- Can be disabled to prevent new joins
- Code copying for easy sharing

**Role-Based Access** (Future Enhancement):

- Platoon Leader (admin)
- Squad Leaders (management)
- Members (standard access)

### Security Best Practices

**Implemented**:

- SQL injection prevention (Prisma ORM)
- XSS protection (React's built-in escaping)
- Helmet security headers (CSP, HSTS, X-Content-Type, etc.)
- CORS allowlist — env-configured origins, credentials enabled
- Rate limiting — 1000 req/15min general, 20 req/15min on `/api/auth` (success-skipping)
- HTTP-only / Secure / SameSite cookies (prod)
- Per-platoon data isolation enforced at every route via `getPlatoonId(req)`
- Activity log on data-mutating actions
- Error message sanitization (no stack traces in prod responses)
- Graceful shutdown (SIGTERM/SIGINT)

**Roadmap (recommended hardening before public SaaS)**:

- Drop CSP `'unsafe-inline'` + `'unsafe-eval'` (use nonces)
- CSRF double-submit token (cookie-auth requires it)
- Account lockout after N failed logins (per-email, independent of IP)
- Strict per-IP limiter on `/api/platoon/join` (invite-code brute-force defense)
- JWT refresh-token rotation + `jti` revocation list
- Bump bcrypt cost to 12 or migrate to argon2id
- Optional TOTP 2FA (mandatory for ADMIN)
- Email verification on signup
- Lower `express.json` global limit to 1 MB; raise per-route only where needed (convoy GeoJSON)
- File upload magic-byte MIME check + size cap + randomized filenames
- Dependency scanning (Dependabot + `npm audit` in CI)
- Secrets scanning pre-commit (`gitleaks`)
- Backup encryption at rest (GPG-encrypted SQL dumps)
- HIBP password breach check on registration / change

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

✅ **Production-Ready Security:**

- **Helmet.js**: Security headers (CSP, HSTS, etc.)
- **Rate Limiting**: 1000 req/15min (general), 20 req/15min (auth, success-skipping) — both env-tunable
- **CORS**: Environment-aware origin allowlist with credentials
- **JWT Authentication**: HTTP-only secure cookies, 7-day expiration
- **Password Hashing**: bcryptjs (cost 10)
- **Request Compression**: gzip on JSON; SSE routes bypassed for real-time flush
- **HTTP Logging**: Morgan (console dev, file production via `LOG_FILE_PATH`)
- **Error Handling**: Hidden details in production
- **Graceful Shutdown**: SIGTERM/SIGINT handling
- **Audit Trail**: per-platoon ActivityLog on data-mutating operations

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

**Military/Government Use**

This application is designed for military logistics operations. Contact **Lt Alexandre Javet** for licensing information and usage permissions.

---

## 🤝 Contributing

Contributions should maintain the military operational focus and professional interface standards.

**Contribution Guidelines**:

1. Fork the repository
2. Create a feature branch
3. Follow existing code style
4. Add tests where applicable
5. Update documentation
6. Submit pull request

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
