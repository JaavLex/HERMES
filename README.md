<div align="center">
  <img src="src/assets/logo.svg" alt="HERMES Logo" width="120" height="120">
  
  # HERMES
  
  ### Military Logistics Management System
  
  **_Readiness isn't paperwork_**
  
  ![Version](https://img.shields.io/badge/version-ALPHA--1.0-green)
  ![Release Date](https://img.shields.io/badge/release-11.12.25-blue)
  ![License](https://img.shields.io/badge/license-Military%2FGovernment-red)
  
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

### 💬 9. Platoon Chat (Planned)

Real-time team communication system.

### 📊 10. Activity Log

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

### 🌍 11. Multi-Language Support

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
- **Styling**: Custom military-themed CSS
- **Routing**: React Router DOM v6
- **Maps**: Leaflet + React-Leaflet
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **i18n**: react-i18next
- **State Management**: React Hooks + Context API

### Backend

- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database ORM**: Prisma
- **Database**: SQLite (dev), PostgreSQL-ready (production)
- **Authentication**: JWT with HTTP-only cookies
- **Password Security**: bcryptjs
- **CORS**: Configured for secure cross-origin requests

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

3. **Initialize the database**:

   ```bash
   # Generate Prisma client
   npm run db:generate

   # Push schema to database
   npm run db:push

   # (Optional) Seed with sample data
   npm run db:seed
   ```

4. **Start the application**:

   ```bash
   npm start
   ```

   This runs both servers:

   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

### First Login

1. Navigate to http://localhost:5173
2. Register a new account
3. Create or join a platoon using an invite code
4. Start managing your logistics operations!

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

---

## 📁 Project Structure

```
MILLOGManager/
├── src/                          # React frontend application
│   ├── components/               # React components
│   │   ├── Dashboard.tsx         # Main dashboard with statistics
│   │   ├── MapView.tsx          # Switzerland map with route planning
│   │   ├── PersonnelManager.tsx # Soldier roster management
│   │   ├── TransportCentral.tsx # Vehicle & booking management
│   │   ├── SuppliesManager.tsx  # Inventory tracking
│   │   ├── LogisticalOrders.tsx # Order creation & tracking
│   │   ├── CalendarView.tsx     # Mission planning calendar
│   │   ├── JournalManager.tsx   # PILC daily reporting
│   │   ├── Organigram.tsx       # Organization chart
│   │   ├── ActivityLogViewer.tsx # Audit trail viewer
│   │   ├── Layout.tsx           # App shell with navigation
│   │   ├── AuthPage.tsx         # Login/registration
│   │   ├── PlatoonSwitcher.tsx  # Multi-platoon navigation
│   │   ├── LanguageSelector.tsx # i18n language picker
│   │   └── ...modals & utilities
│   ├── contexts/                # React Context providers
│   │   └── AuthContext.tsx      # Authentication state
│   ├── i18n/                    # Internationalization
│   │   ├── index.ts            # i18next configuration
│   │   └── locales/            # Translation files (en, fr, de, it)
│   ├── utils/                   # Utility functions
│   │   ├── printUtils.ts       # Print formatting helpers
│   │   └── natoSymbolsHTML.ts  # NATO military symbols
│   ├── assets/                  # Static assets
│   │   └── logo.svg            # HERMES logo (Swiss cross design)
│   ├── App.tsx                 # Root component with routing
│   ├── App.css                 # Military-themed global styles
│   ├── main.tsx                # React entry point
│   └── version.ts              # App version constants
├── server/                      # Express.js backend
│   ├── routes/                 # API route handlers
│   │   ├── auth.ts            # Authentication endpoints
│   │   ├── personnel.ts       # Personnel CRUD
│   │   ├── vehicles.ts        # Vehicle management
│   │   ├── bookings.ts        # Booking system
│   │   ├── supplies.ts        # Inventory management
│   │   ├── orders.ts          # Order management
│   │   ├── calendar.ts        # Calendar events
│   │   ├── journal.ts         # PILC journal entries
│   │   ├── squads.ts          # Organigram squads
│   │   ├── map.ts             # Map points
│   │   ├── routeGenerator.ts  # Route generation logic
│   │   ├── activityLog.ts     # Audit trail
│   │   └── ...
│   ├── utils/                  # Backend utilities
│   │   ├── auth.ts            # JWT middleware
│   │   └── activityLogger.ts  # Activity logging
│   └── index.ts               # Express server setup
├── prisma/                     # Database layer
│   ├── schema.prisma          # Database schema definition
│   ├── seed.ts                # Sample data seeder
│   └── migrations/            # Database migration history
├── public/                     # Static files served by Vite
├── package.json               # Dependencies and scripts
├── tsconfig.json              # TypeScript configuration
├── vite.config.ts             # Vite bundler config
├── eslint.config.js           # ESLint rules
└── README.md                  # This file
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

- JSON Web Tokens with HTTP-only cookies
- Secure cookie settings (HttpOnly, SameSite, Secure in production)
- 24-hour token expiration
- Refresh token mechanism

**Password Security**:

- bcryptjs hashing with salt rounds
- Minimum password requirements enforced
- No plaintext password storage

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
- CORS configuration
- Input validation
- Error message sanitization

**Recommended for Production**:

- HTTPS/TLS enforcement
- Rate limiting on authentication endpoints
- IP whitelisting for sensitive operations
- Audit log monitoring
- Regular security updates
- Database encryption at rest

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

### 🎯 Quick Deploy to Heroku (Recommended)

[![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy)

**One-command setup:**

```bash
bash scripts/heroku-setup.sh
```

See **[HEROKU_DEPLOYMENT.md](HEROKU_DEPLOYMENT.md)** for complete Heroku deployment guide.

---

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

#### ⭐ Option 1: Heroku (Cloud Platform) - **RECOMMENDED**

**Fastest deployment with full production features:**

```bash
# Quick setup script
bash scripts/heroku-setup.sh

# Or manual setup:
heroku create your-app-name
heroku addons:create heroku-postgresql:essential-0
heroku config:set JWT_SECRET="$(openssl rand -base64 64)"
git push heroku main
```

**Features:**

- ✅ Automatic SSL/TLS
- ✅ PostgreSQL database included
- ✅ Automated backups via Scheduler
- ✅ Zero-downtime deployments
- ✅ Built-in monitoring
- ✅ GitHub integration

**Documentation:**

- 📖 [HEROKU_DEPLOYMENT.md](HEROKU_DEPLOYMENT.md) - Complete guide
- 📋 [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) - Pre-deployment checklist

---

#### Option 2: Docker (Full Production Stack)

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

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for complete Docker guide.

---

#### Option 3: PM2 (Traditional VPS/Server)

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

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for PM2 configuration.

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
- Heroku Postgres integration

---

### Security Features (Implemented)

✅ **Production-Ready Security:**

- **Helmet.js**: Security headers (CSP, XSS, HSTS)
- **Rate Limiting**: 100 req/15min (API), 5 req/15min (auth)
- **CORS**: Environment-aware origins
- **JWT Authentication**: HTTP-only secure cookies
- **Password Hashing**: bcryptjs with salt rounds
- **Request Compression**: gzip for responses
- **HTTP Logging**: Morgan (console dev, file production)
- **Error Handling**: Hidden details in production
- **Graceful Shutdown**: SIGTERM/SIGINT handling

**Security Documentation:**

- 🔐 [SECURITY.md](SECURITY.md) - Complete security guide
- ✅ [scripts/security-check.sh](scripts/security-check.sh) - Pre-deployment audit

---

### Backup Strategy

**Automated Backups** (implemented):

```bash
# Manual backup
npm run backup

# Restore from backup
npm run restore

# Heroku backup
heroku pg:backups:capture
```

**Backup Configuration:**

- Daily automated backups (2:00 AM)
- 30-day retention policy
- Compressed SQL dumps
- Heroku Scheduler integration
- S3 upload support (optional)

**Scripts:**

- `scripts/backup.sh` - Traditional server backups
- `scripts/heroku-backup.sh` - Heroku-specific backups
- `scripts/restore.sh` - Database restoration

---

### Monitoring & Logging

**Production Monitoring:**

- **Prometheus**: Metrics collection (`monitoring/prometheus.yml`)
- **Grafana**: Dashboards and visualization
- **PM2**: Process monitoring and auto-restart
- **Papertrail**: Centralized logging (Heroku)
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

See **[DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)** for complete checklist.

---

### 📚 Deployment Documentation

| Document                                                 | Purpose                                        |
| -------------------------------------------------------- | ---------------------------------------------- |
| [HEROKU_DEPLOYMENT.md](HEROKU_DEPLOYMENT.md)             | Complete Heroku deployment guide (recommended) |
| [DEPLOYMENT.md](DEPLOYMENT.md)                           | Docker & PM2 deployment guide                  |
| [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)       | Pre-deployment verification                    |
| [SECURITY.md](SECURITY.md)                               | Security hardening guide                       |
| [QUICKSTART.md](QUICKSTART.md)                           | 5-minute quick start                           |
| [IMPLEMENTATION_SECURITY.md](IMPLEMENTATION_SECURITY.md) | Implementation summary                         |

---

### 🆘 Quick Commands

```bash
# Heroku deployment
bash scripts/heroku-setup.sh          # Interactive setup
git push heroku main                  # Deploy
heroku logs --tail                    # Monitor logs
heroku open                           # Open application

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
- **Routing**: React Router DOM

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

1. **Clone and setup**:

   ```bash
   git clone <repository-url>
   cd MILLOGManager
   npm install
   ```

2. **Initialize database**:

   ```bash
   npm run db:generate
   npm run db:push
   ```

3. **Start development servers**:
   ```bash
   npm start
   ```
   This runs both frontend (http://localhost:5173) and backend (http://localhost:3001) simultaneously.

### Available Scripts

- `npm start` - Run both frontend and backend concurrently
- `npm run dev` - Frontend development server only
- `npm run server` - Backend development server only
- `npm run build` - Build for production
- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema changes to database
- `npm run db:studio` - Open Prisma Studio for database management

## Project Structure

```
MILLOGManager/
├── src/                    # React frontend
│   ├── components/         # Core application components
│   │   ├── Dashboard.tsx   # Overview and statistics
│   │   ├── MapView.tsx     # Switzerland map and route management
│   │   ├── PersonnelManager.tsx  # Soldier roster management
│   │   ├── AssetsManager.tsx     # Equipment and vehicle tracking
│   │   ├── JournalManager.tsx    # PILC daily reporting
│   │   └── Layout.tsx      # Navigation and app structure
│   ├── App.tsx            # Main application component
│   └── App.css           # Military-styled CSS framework
├── server/                # Express backend
│   ├── routes/           # API endpoints
│   └── index.ts         # Server configuration
├── prisma/              # Database schema and migrations
└── public/             # Static assets
```

## API Endpoints

### Map Points
