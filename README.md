# HERMES - Logistics Management System

**HERMES** - *Readiness isn't paperwork* - A comprehensive web application for military supply platoon leaders managing logistics operations, personnel, and daily reporting.

## Overview

This application digitizes manual paperwork and logistics processes for military supply platoon leaders managing ~20 soldiers and 3-4 NCOs during annual logistics missions. It provides a clean, military-style interface with role-based functionality for efficient operational management.

## Features

### 📍 Logistics Overview Map
- Interactive Switzerland map with operational point management
- Support for EARL (main operating base), LOG Points, and ILT (temporary logistics sites)
- Automatic route generation:
  - **Primary routes**: LOG Point → ILT (for external unit resupply)
  - **Waiting loops**: Circular hold patterns around LOG Points
  - **Decoy routes**: Fake routes for operational security
- Export capabilities: GeoJSON, GPX for navigation devices
- Print-friendly route documentation

### 👥 Personnel Management System
- Complete soldier roster with detailed tracking:
  - Ranks: Soldier, Corporal, Sergeant, Staff Sergeant, Lieutenant
  - Functions: Logistics Handler, Heavy Vehicle Driver
  - Licenses: Car, Duro, Truck (multiple selection)
  - Status tracking: Presence/Absence, Medical exemptions, Weapon restrictions
- Quick status updates and filtering capabilities
- Personnel search and management tools

### 📊 Company Report Journal
- Structured daily reporting using military PILC methodology:
  - **Personnel**: Staff performance, attendance, morale
  - **Instruction**: Training effectiveness, briefings, procedures
  - **Logistics**: Supply status, equipment condition, maintenance
  - **Conduct**: Discipline, behavior, regulatory compliance
- Retrospective and perspective analysis for each PILC category
- Professional print formatting for official reports
- Historical entry management and search

### 🚛 Logistics Assets Manager
- Comprehensive inventory tracking:
  - **Vehicles**: Availability status, maintenance tracking
  - **Fuel Tanks**: Capacity monitoring, current levels with visual indicators
  - **Ammunition**: Type and quantity management
  - **Equipment**: General asset tracking with notes
- Quick status updates (operational/repair)
- Real-time fuel level adjustments
- Asset maintenance scheduling support

## Technology Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript  
- **Database**: SQLite with Prisma ORM
- **Maps**: Leaflet for Switzerland geographic data
- **UI Framework**: Custom military-styled CSS
- **Icons**: Lucide React
- **Date Management**: date-fns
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
- `GET /api/points` - Fetch all operational points
- `POST /api/points` - Create new point
- `PUT /api/points/:id` - Update point
- `DELETE /api/points/:id` - Remove point

### Route Management  
- `POST /api/routes/generate` - Generate routes between points
- `GET /api/routes` - List all routes
- `GET /api/routes/:id/export?format=geojson|gpx` - Export route

### Personnel
- `GET /api/personnel` - Get roster
- `POST /api/personnel` - Add personnel
- `PUT /api/personnel/:id` - Update personnel
- `DELETE /api/personnel/:id` - Remove personnel

### Assets
- `GET /api/assets` - Get inventory
- `POST /api/assets` - Add asset
- `PATCH /api/assets/:id/fuel` - Quick fuel level update
- `PATCH /api/assets/:id/availability` - Toggle operational status

### Journal
- `GET /api/journal` - Get entries (with optional date filtering)
- `POST /api/journal` - Create daily entry
- `PUT /api/journal/:id` - Update entry

## Military UI Design

The application uses a professional military color scheme and typography:
- **Primary Colors**: Olive dark (#2d3a2d), Drab tones
- **Accent**: Gold (#d4af37) for highlights and active states
- **Typography**: Inter font family for high readability
- **Print Support**: Optimized layouts for official report printing
- **Status Indicators**: Color-coded system for operational states

## Operational Workflow

1. **Morning Setup**: Check personnel status, review asset availability
2. **Mission Planning**: Use map to place operational points and generate routes
3. **Daily Operations**: Track personnel presence, update asset status
4. **Evening Reporting**: Complete PILC journal entry for the day
5. **Documentation**: Print routes and daily reports for official records

## Development & Deployment

### Development Mode
The application includes comprehensive error handling and mock data for development when the backend is unavailable. This ensures frontend development can continue independently.

### Production Considerations
- Configure proper database backups
- Set up SSL certificates for secure communications
- Implement proper logging and monitoring
- Consider PostgreSQL for production database needs

## Contributing

This application is designed specifically for military logistics operations. Contributions should maintain the military operational focus and professional interface standards.

## License

Military/Government Use - Contact for licensing information.

---

**HERMES** - *Readiness isn't paperwork* - Streamlining military logistics operations through digital innovation.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
