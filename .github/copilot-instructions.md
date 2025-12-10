<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# HERMES - Logistics Web Application - Copilot Instructions

## Project Overview

This is a military logistics management system (HERMES - "Readiness isn't paperwork") for a supply platoon managing ~20 soldiers and 3-4 NCOs during annual logistics missions. The application digitizes paper-based processes with a clean, military-style interface.

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript
- **Database**: SQLite with Prisma ORM
- **UI**: Custom CSS with military styling (olive/drab colors)
- **Maps**: Leaflet for Switzerland map operations
- **Routing**: React Router DOM
- **Icons**: Lucide React
- **Date Handling**: date-fns

## Core Modules

1. **Logistics Overview Map**: Switzerland map with operational points (EARL, LOG_POINT, ILT) and route generation
2. **Personnel Management**: Soldier roster with ranks, functions, licenses, and status tracking
3. **Company Report Journal**: Daily PILC (Personnel, Instruction, Logistics, Conduct) structured reporting
4. **Assets Manager**: Vehicle, fuel, ammunition, and equipment inventory tracking

## Code Style Guidelines

- Use TypeScript with strict typing
- Follow React functional components with hooks
- Use async/await for API calls with proper error handling
- Implement proper loading states and user feedback
- Use semantic HTML and accessible design
- Follow military naming conventions (EARL, ILT, LOG_POINT, etc.)

## Database Schema

- MapPoint: id, name, type, lat, lng, metadata, timestamps
- Route: id, name, type, fromPointId, toPointId, geometry (GeoJSON)
- Personnel: id, firstName, lastName, rank, function, licenses (JSON array), booleans for restrictions/status
- Asset: id, name, category, availability, capacity/levels for fuel/ammo
- JournalEntry: id, date, notes, PILC retrospective/perspective fields

## API Conventions

- RESTful endpoints under `/api/`
- Standard HTTP methods (GET, POST, PUT, DELETE, PATCH)
- JSON request/response bodies
- Consistent error handling with meaningful messages
- Use PATCH for quick updates (fuel levels, availability toggles)

## UI/UX Principles

- Military-style color palette (olive, drab, muted tones)
- Clean, functional design with high readability
- Print-friendly styling for reports and routes
- Mobile-responsive layout
- Clear status indicators and quick action buttons
- Contextual help and confirmation dialogs

## Development Notes

- Backend runs on port 3001, frontend on 5173 (Vite default)
- Use concurrent script to run both simultaneously
- Mock data is provided when API endpoints are unavailable
- Prisma generates types automatically - regenerate after schema changes
- Route generation uses simple geometric algorithms (can be enhanced with OSRM later)

## Special Features

- Route export in GeoJSON and GPX formats for navigation devices
- Print functionality for daily reports with professional formatting
- Real-time fuel level tracking with visual indicators
- PILC methodology implementation for structured military reporting
- Quick presence toggles and status updates for operational efficiency
