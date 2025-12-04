-- AlterTable
ALTER TABLE "Trailer" ADD COLUMN "customTrailerType" TEXT;

-- CreateTable
CREATE TABLE "VehicleBooking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT NOT NULL,
    "personnelId" TEXT,
    "customName" TEXT,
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
    CONSTRAINT "VehicleBooking_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Vehicle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "licensePlate" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vehicleType" TEXT NOT NULL,
    "isFunctional" BOOLEAN NOT NULL DEFAULT true,
    "fuelCapacity" REAL NOT NULL,
    "currentFuel" REAL NOT NULL DEFAULT 0,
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
INSERT INTO "new_Vehicle" ("assignedToId", "createdAt", "currentFuel", "customDriverCompany", "customDriverName", "customDriverRank", "fuelCapacity", "id", "isFunctional", "licensePlate", "name", "notes", "updatedAt", "vehicleType") SELECT "assignedToId", "createdAt", "currentFuel", "customDriverCompany", "customDriverName", "customDriverRank", "fuelCapacity", "id", "isFunctional", "licensePlate", "name", "notes", "updatedAt", "vehicleType" FROM "Vehicle";
DROP TABLE "Vehicle";
ALTER TABLE "new_Vehicle" RENAME TO "Vehicle";
CREATE UNIQUE INDEX "Vehicle_licensePlate_key" ON "Vehicle"("licensePlate");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "VehicleBooking_vehicleId_idx" ON "VehicleBooking"("vehicleId");

-- CreateIndex
CREATE INDEX "VehicleBooking_startDate_endDate_idx" ON "VehicleBooking"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "VehicleBooking_status_idx" ON "VehicleBooking"("status");
