/*
  Warnings:

  - You are about to drop the column `platoon` on the `LogisticalOrder` table. All the data in the column will be lost.
  - Added the required column `platoonId` to the `ActivityLog` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `CalendarEvent` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `CommandSquad` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `ConvoyItinerary` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `JournalEntry` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `LogisticalOrder` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonName` to the `LogisticalOrder` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `MapPoint` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `Personnel` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `Route` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `Squad` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `SquadMember` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `Supply` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `Trailer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `TrailerBooking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `Vehicle` table without a default value. This is not possible if the table is not empty.
  - Added the required column `platoonId` to the `VehicleBooking` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "platoonId" TEXT NOT NULL,
    "isOwner" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Platoon" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "inviteCode" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ActivityLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "entityName" TEXT,
    "description" TEXT NOT NULL,
    "details" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ActivityLog_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ActivityLog" ("action", "description", "details", "entityId", "entityName", "entityType", "id", "module", "timestamp") SELECT "action", "description", "details", "entityId", "entityName", "entityType", "id", "module", "timestamp" FROM "ActivityLog";
DROP TABLE "ActivityLog";
ALTER TABLE "new_ActivityLog" RENAME TO "ActivityLog";
CREATE INDEX "ActivityLog_platoonId_idx" ON "ActivityLog"("platoonId");
CREATE TABLE "new_CalendarEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT,
    "eventType" TEXT NOT NULL DEFAULT 'INSTRUCTION',
    "isPriorityMission" BOOLEAN NOT NULL DEFAULT false,
    "linkedPersonnelId" TEXT,
    "linkedOrderIds" TEXT,
    "notes" TEXT,
    "assignmentMode" TEXT NOT NULL DEFAULT 'PERSONNEL',
    "linkedPersonnelIds" TEXT,
    "linkedSquadIds" TEXT,
    "linkedRouteIds" TEXT,
    "linkedConvoyIds" TEXT,
    "linkedVehicleIds" TEXT,
    "linkedTrailerIds" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CalendarEvent_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_CalendarEvent" ("assignmentMode", "createdAt", "date", "endTime", "eventType", "id", "isPriorityMission", "linkedConvoyIds", "linkedOrderIds", "linkedPersonnelId", "linkedPersonnelIds", "linkedRouteIds", "linkedSquadIds", "linkedTrailerIds", "linkedVehicleIds", "notes", "startTime", "title", "updatedAt") SELECT "assignmentMode", "createdAt", "date", "endTime", "eventType", "id", "isPriorityMission", "linkedConvoyIds", "linkedOrderIds", "linkedPersonnelId", "linkedPersonnelIds", "linkedRouteIds", "linkedSquadIds", "linkedTrailerIds", "linkedVehicleIds", "notes", "startTime", "title", "updatedAt" FROM "CalendarEvent";
DROP TABLE "CalendarEvent";
ALTER TABLE "new_CalendarEvent" RENAME TO "CalendarEvent";
CREATE INDEX "CalendarEvent_platoonId_idx" ON "CalendarEvent"("platoonId");
CREATE TABLE "new_CommandSquad" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Command Squad',
    "platoonLeaderId" TEXT,
    "helperIds" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CommandSquad_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_CommandSquad" ("createdAt", "helperIds", "id", "name", "platoonLeaderId", "updatedAt") SELECT "createdAt", "helperIds", "id", "name", "platoonLeaderId", "updatedAt" FROM "CommandSquad";
DROP TABLE "CommandSquad";
ALTER TABLE "new_CommandSquad" RENAME TO "CommandSquad";
CREATE INDEX "CommandSquad_platoonId_idx" ON "CommandSquad"("platoonId");
CREATE TABLE "new_ConvoyItinerary" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "pen" TEXT NOT NULL,
    "pec" TEXT NOT NULL,
    "paths" TEXT NOT NULL,
    "phaseLines" TEXT,
    "rallyPoints" TEXT,
    "totalDistance" REAL NOT NULL,
    "avoidAreas" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ConvoyItinerary_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ConvoyItinerary" ("avoidAreas", "createdAt", "id", "name", "paths", "pec", "pen", "phaseLines", "rallyPoints", "totalDistance", "updatedAt") SELECT "avoidAreas", "createdAt", "id", "name", "paths", "pec", "pen", "phaseLines", "rallyPoints", "totalDistance", "updatedAt" FROM "ConvoyItinerary";
DROP TABLE "ConvoyItinerary";
ALTER TABLE "new_ConvoyItinerary" RENAME TO "ConvoyItinerary";
CREATE INDEX "ConvoyItinerary_platoonId_idx" ON "ConvoyItinerary"("platoonId");
CREATE TABLE "new_JournalEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "notes" TEXT,
    "retrospectivePersonnel" TEXT,
    "retrospectiveInstruction" TEXT,
    "retrospectiveLogistics" TEXT,
    "retrospectiveConduct" TEXT,
    "perspectivePersonnel" TEXT,
    "perspectiveInstruction" TEXT,
    "perspectiveLogistics" TEXT,
    "perspectiveConduct" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "JournalEntry_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_JournalEntry" ("createdAt", "date", "id", "notes", "perspectiveConduct", "perspectiveInstruction", "perspectiveLogistics", "perspectivePersonnel", "retrospectiveConduct", "retrospectiveInstruction", "retrospectiveLogistics", "retrospectivePersonnel", "updatedAt") SELECT "createdAt", "date", "id", "notes", "perspectiveConduct", "perspectiveInstruction", "perspectiveLogistics", "perspectivePersonnel", "retrospectiveConduct", "retrospectiveInstruction", "retrospectiveLogistics", "retrospectivePersonnel", "updatedAt" FROM "JournalEntry";
DROP TABLE "JournalEntry";
ALTER TABLE "new_JournalEntry" RENAME TO "JournalEntry";
CREATE INDEX "JournalEntry_platoonId_idx" ON "JournalEntry"("platoonId");
CREATE UNIQUE INDEX "JournalEntry_platoonId_date_key" ON "JournalEntry"("platoonId", "date");
CREATE TABLE "new_LogisticalOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "orderDate" DATETIME NOT NULL,
    "platoonName" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "personInChargeRank" TEXT NOT NULL,
    "personInChargeName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "orderItems" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LogisticalOrder_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_LogisticalOrder" ("company", "createdAt", "id", "notes", "orderDate", "orderItems", "personInChargeName", "personInChargeRank", "status", "updatedAt") SELECT "company", "createdAt", "id", "notes", "orderDate", "orderItems", "personInChargeName", "personInChargeRank", "status", "updatedAt" FROM "LogisticalOrder";
DROP TABLE "LogisticalOrder";
ALTER TABLE "new_LogisticalOrder" RENAME TO "LogisticalOrder";
CREATE INDEX "LogisticalOrder_platoonId_idx" ON "LogisticalOrder"("platoonId");
CREATE TABLE "new_MapPoint" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MapPoint_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_MapPoint" ("createdAt", "id", "lat", "lng", "metadata", "name", "type", "updatedAt") SELECT "createdAt", "id", "lat", "lng", "metadata", "name", "type", "updatedAt" FROM "MapPoint";
DROP TABLE "MapPoint";
ALTER TABLE "new_MapPoint" RENAME TO "MapPoint";
CREATE INDEX "MapPoint_platoonId_idx" ON "MapPoint"("platoonId");
CREATE TABLE "new_Personnel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "rank" TEXT NOT NULL,
    "function" TEXT NOT NULL,
    "licenses" TEXT NOT NULL,
    "weaponRestriction" BOOLEAN NOT NULL DEFAULT false,
    "presence" BOOLEAN NOT NULL DEFAULT true,
    "medicalExemption" BOOLEAN NOT NULL DEFAULT false,
    "readiness" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Personnel_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Personnel" ("createdAt", "firstName", "function", "id", "lastName", "licenses", "medicalExemption", "notes", "presence", "rank", "readiness", "updatedAt", "weaponRestriction") SELECT "createdAt", "firstName", "function", "id", "lastName", "licenses", "medicalExemption", "notes", "presence", "rank", "readiness", "updatedAt", "weaponRestriction" FROM "Personnel";
DROP TABLE "Personnel";
ALTER TABLE "new_Personnel" RENAME TO "Personnel";
CREATE INDEX "Personnel_platoonId_idx" ON "Personnel"("platoonId");
CREATE TABLE "new_Route" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "fromPointId" TEXT,
    "toPointId" TEXT,
    "geometry" TEXT NOT NULL,
    "avoidAreas" TEXT,
    "mustGoPoints" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Route_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Route_fromPointId_fkey" FOREIGN KEY ("fromPointId") REFERENCES "MapPoint" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Route_toPointId_fkey" FOREIGN KEY ("toPointId") REFERENCES "MapPoint" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Route" ("avoidAreas", "createdAt", "fromPointId", "geometry", "id", "mustGoPoints", "name", "toPointId", "type") SELECT "avoidAreas", "createdAt", "fromPointId", "geometry", "id", "mustGoPoints", "name", "toPointId", "type" FROM "Route";
DROP TABLE "Route";
ALTER TABLE "new_Route" RENAME TO "Route";
CREATE INDEX "Route_platoonId_idx" ON "Route"("platoonId");
CREATE TABLE "new_Squad" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "squadLeaderId" TEXT,
    "squadLeaderActing" BOOLEAN NOT NULL DEFAULT false,
    "commandSquadId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Squad_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Squad_commandSquadId_fkey" FOREIGN KEY ("commandSquadId") REFERENCES "CommandSquad" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Squad" ("commandSquadId", "createdAt", "id", "name", "order", "squadLeaderActing", "squadLeaderId", "updatedAt") SELECT "commandSquadId", "createdAt", "id", "name", "order", "squadLeaderActing", "squadLeaderId", "updatedAt" FROM "Squad";
DROP TABLE "Squad";
ALTER TABLE "new_Squad" RENAME TO "Squad";
CREATE INDEX "Squad_platoonId_idx" ON "Squad"("platoonId");
CREATE TABLE "new_SquadMember" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "personnelId" TEXT NOT NULL,
    "squadId" TEXT NOT NULL,
    "isActingSquadLeader" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SquadMember_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SquadMember_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SquadMember" ("createdAt", "id", "isActingSquadLeader", "personnelId", "squadId", "updatedAt") SELECT "createdAt", "id", "isActingSquadLeader", "personnelId", "squadId", "updatedAt" FROM "SquadMember";
DROP TABLE "SquadMember";
ALTER TABLE "new_SquadMember" RENAME TO "SquadMember";
CREATE INDEX "SquadMember_platoonId_idx" ON "SquadMember"("platoonId");
CREATE UNIQUE INDEX "SquadMember_personnelId_key" ON "SquadMember"("personnelId");
CREATE TABLE "new_Supply" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "natoClass" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "unit" TEXT NOT NULL,
    "description" TEXT,
    "minLevel" REAL,
    "linkedTrailerId" TEXT,
    "linkedVehicleId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Supply_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Supply_linkedTrailerId_fkey" FOREIGN KEY ("linkedTrailerId") REFERENCES "Trailer" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Supply_linkedVehicleId_fkey" FOREIGN KEY ("linkedVehicleId") REFERENCES "Vehicle" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Supply" ("createdAt", "description", "id", "linkedTrailerId", "linkedVehicleId", "minLevel", "name", "natoClass", "quantity", "unit", "updatedAt") SELECT "createdAt", "description", "id", "linkedTrailerId", "linkedVehicleId", "minLevel", "name", "natoClass", "quantity", "unit", "updatedAt" FROM "Supply";
DROP TABLE "Supply";
ALTER TABLE "new_Supply" RENAME TO "Supply";
CREATE UNIQUE INDEX "Supply_linkedTrailerId_key" ON "Supply"("linkedTrailerId");
CREATE UNIQUE INDEX "Supply_linkedVehicleId_key" ON "Supply"("linkedVehicleId");
CREATE INDEX "Supply_platoonId_idx" ON "Supply"("platoonId");
CREATE TABLE "new_Trailer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "licensePlate" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "trailerType" TEXT NOT NULL,
    "customTrailerType" TEXT,
    "isFunctional" BOOLEAN NOT NULL DEFAULT true,
    "fuelCapacity" REAL,
    "currentFuel" REAL,
    "notes" TEXT,
    "isLogisticPlatoon" BOOLEAN NOT NULL DEFAULT false,
    "assignedToId" TEXT,
    "customDriverRank" TEXT,
    "customDriverName" TEXT,
    "customDriverCompany" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Trailer_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Trailer" ("assignedToId", "createdAt", "currentFuel", "customDriverCompany", "customDriverName", "customDriverRank", "customTrailerType", "fuelCapacity", "id", "isFunctional", "isLogisticPlatoon", "licensePlate", "name", "notes", "trailerType", "updatedAt") SELECT "assignedToId", "createdAt", "currentFuel", "customDriverCompany", "customDriverName", "customDriverRank", "customTrailerType", "fuelCapacity", "id", "isFunctional", "isLogisticPlatoon", "licensePlate", "name", "notes", "trailerType", "updatedAt" FROM "Trailer";
DROP TABLE "Trailer";
ALTER TABLE "new_Trailer" RENAME TO "Trailer";
CREATE INDEX "Trailer_platoonId_idx" ON "Trailer"("platoonId");
CREATE UNIQUE INDEX "Trailer_platoonId_licensePlate_key" ON "Trailer"("platoonId", "licensePlate");
CREATE TABLE "new_TrailerBooking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "trailerId" TEXT NOT NULL,
    "customName" TEXT NOT NULL,
    "customUnit" TEXT,
    "assignedDriverId" TEXT,
    "customDriverName" TEXT,
    "customDriverRank" TEXT,
    "customDriverCompany" TEXT,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "purpose" TEXT,
    "eventId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TrailerBooking_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TrailerBooking_trailerId_fkey" FOREIGN KEY ("trailerId") REFERENCES "Trailer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_TrailerBooking" ("assignedDriverId", "createdAt", "customDriverCompany", "customDriverName", "customDriverRank", "customName", "customUnit", "endDate", "endTime", "eventId", "id", "notes", "purpose", "startDate", "startTime", "status", "trailerId", "updatedAt") SELECT "assignedDriverId", "createdAt", "customDriverCompany", "customDriverName", "customDriverRank", "customName", "customUnit", "endDate", "endTime", "eventId", "id", "notes", "purpose", "startDate", "startTime", "status", "trailerId", "updatedAt" FROM "TrailerBooking";
DROP TABLE "TrailerBooking";
ALTER TABLE "new_TrailerBooking" RENAME TO "TrailerBooking";
CREATE INDEX "TrailerBooking_trailerId_idx" ON "TrailerBooking"("trailerId");
CREATE INDEX "TrailerBooking_startDate_endDate_idx" ON "TrailerBooking"("startDate", "endDate");
CREATE INDEX "TrailerBooking_status_idx" ON "TrailerBooking"("status");
CREATE INDEX "TrailerBooking_platoonId_idx" ON "TrailerBooking"("platoonId");
CREATE TABLE "new_Vehicle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "licensePlate" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vehicleType" TEXT NOT NULL,
    "isFunctional" BOOLEAN NOT NULL DEFAULT true,
    "fuelCapacity" REAL NOT NULL,
    "currentFuel" REAL NOT NULL DEFAULT 0,
    "isFuelTanker" BOOLEAN NOT NULL DEFAULT false,
    "fuelSupplyCapacity" REAL,
    "currentFuelSupply" REAL,
    "linkedSupplyId" TEXT,
    "notes" TEXT,
    "ownerUnit" TEXT,
    "isLogisticPlatoon" BOOLEAN NOT NULL DEFAULT false,
    "assignedToId" TEXT,
    "customDriverRank" TEXT,
    "customDriverName" TEXT,
    "customDriverCompany" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Vehicle_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Vehicle" ("assignedToId", "createdAt", "currentFuel", "currentFuelSupply", "customDriverCompany", "customDriverName", "customDriverRank", "fuelCapacity", "fuelSupplyCapacity", "id", "isFuelTanker", "isFunctional", "isLogisticPlatoon", "licensePlate", "linkedSupplyId", "name", "notes", "ownerUnit", "updatedAt", "vehicleType") SELECT "assignedToId", "createdAt", "currentFuel", "currentFuelSupply", "customDriverCompany", "customDriverName", "customDriverRank", "fuelCapacity", "fuelSupplyCapacity", "id", "isFuelTanker", "isFunctional", "isLogisticPlatoon", "licensePlate", "linkedSupplyId", "name", "notes", "ownerUnit", "updatedAt", "vehicleType" FROM "Vehicle";
DROP TABLE "Vehicle";
ALTER TABLE "new_Vehicle" RENAME TO "Vehicle";
CREATE INDEX "Vehicle_platoonId_idx" ON "Vehicle"("platoonId");
CREATE UNIQUE INDEX "Vehicle_platoonId_licensePlate_key" ON "Vehicle"("platoonId", "licensePlate");
CREATE TABLE "new_VehicleBooking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platoonId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "customName" TEXT NOT NULL,
    "customUnit" TEXT,
    "assignedDriverId" TEXT,
    "customDriverName" TEXT,
    "customDriverRank" TEXT,
    "customDriverCompany" TEXT,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "purpose" TEXT,
    "eventId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "VehicleBooking_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VehicleBooking_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_VehicleBooking" ("assignedDriverId", "createdAt", "customDriverCompany", "customDriverName", "customDriverRank", "customName", "customUnit", "endDate", "endTime", "eventId", "id", "notes", "purpose", "startDate", "startTime", "status", "updatedAt", "vehicleId") SELECT "assignedDriverId", "createdAt", "customDriverCompany", "customDriverName", "customDriverRank", "customName", "customUnit", "endDate", "endTime", "eventId", "id", "notes", "purpose", "startDate", "startTime", "status", "updatedAt", "vehicleId" FROM "VehicleBooking";
DROP TABLE "VehicleBooking";
ALTER TABLE "new_VehicleBooking" RENAME TO "VehicleBooking";
CREATE INDEX "VehicleBooking_vehicleId_idx" ON "VehicleBooking"("vehicleId");
CREATE INDEX "VehicleBooking_startDate_endDate_idx" ON "VehicleBooking"("startDate", "endDate");
CREATE INDEX "VehicleBooking_status_idx" ON "VehicleBooking"("status");
CREATE INDEX "VehicleBooking_platoonId_idx" ON "VehicleBooking"("platoonId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_platoonId_idx" ON "User"("platoonId");

-- CreateIndex
CREATE UNIQUE INDEX "Platoon_inviteCode_key" ON "Platoon"("inviteCode");
