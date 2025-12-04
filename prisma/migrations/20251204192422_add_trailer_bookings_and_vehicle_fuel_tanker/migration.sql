-- CreateTable
CREATE TABLE "TrailerBooking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trailerId" TEXT NOT NULL,
    "customName" TEXT NOT NULL,
    "customUnit" TEXT,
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
    CONSTRAINT "TrailerBooking_trailerId_fkey" FOREIGN KEY ("trailerId") REFERENCES "Trailer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Supply" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    CONSTRAINT "Supply_linkedTrailerId_fkey" FOREIGN KEY ("linkedTrailerId") REFERENCES "Trailer" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Supply_linkedVehicleId_fkey" FOREIGN KEY ("linkedVehicleId") REFERENCES "Vehicle" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Supply" ("createdAt", "description", "id", "linkedTrailerId", "minLevel", "name", "natoClass", "quantity", "unit", "updatedAt") SELECT "createdAt", "description", "id", "linkedTrailerId", "minLevel", "name", "natoClass", "quantity", "unit", "updatedAt" FROM "Supply";
DROP TABLE "Supply";
ALTER TABLE "new_Supply" RENAME TO "Supply";
CREATE UNIQUE INDEX "Supply_linkedTrailerId_key" ON "Supply"("linkedTrailerId");
CREATE UNIQUE INDEX "Supply_linkedVehicleId_key" ON "Supply"("linkedVehicleId");
CREATE TABLE "new_Trailer" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Trailer" ("assignedToId", "createdAt", "currentFuel", "customDriverCompany", "customDriverName", "customDriverRank", "customTrailerType", "fuelCapacity", "id", "isFunctional", "licensePlate", "name", "notes", "trailerType", "updatedAt") SELECT "assignedToId", "createdAt", "currentFuel", "customDriverCompany", "customDriverName", "customDriverRank", "customTrailerType", "fuelCapacity", "id", "isFunctional", "licensePlate", "name", "notes", "trailerType", "updatedAt" FROM "Trailer";
DROP TABLE "Trailer";
ALTER TABLE "new_Trailer" RENAME TO "Trailer";
CREATE UNIQUE INDEX "Trailer_licensePlate_key" ON "Trailer"("licensePlate");
CREATE TABLE "new_Vehicle" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Vehicle" ("assignedToId", "createdAt", "currentFuel", "customDriverCompany", "customDriverName", "customDriverRank", "fuelCapacity", "id", "isFunctional", "isLogisticPlatoon", "licensePlate", "name", "notes", "ownerUnit", "updatedAt", "vehicleType") SELECT "assignedToId", "createdAt", "currentFuel", "customDriverCompany", "customDriverName", "customDriverRank", "fuelCapacity", "id", "isFunctional", "isLogisticPlatoon", "licensePlate", "name", "notes", "ownerUnit", "updatedAt", "vehicleType" FROM "Vehicle";
DROP TABLE "Vehicle";
ALTER TABLE "new_Vehicle" RENAME TO "Vehicle";
CREATE UNIQUE INDEX "Vehicle_licensePlate_key" ON "Vehicle"("licensePlate");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "TrailerBooking_trailerId_idx" ON "TrailerBooking"("trailerId");

-- CreateIndex
CREATE INDEX "TrailerBooking_startDate_endDate_idx" ON "TrailerBooking"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "TrailerBooking_status_idx" ON "TrailerBooking"("status");
