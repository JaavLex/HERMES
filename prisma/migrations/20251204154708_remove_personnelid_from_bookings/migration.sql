/*
  Warnings:

  - You are about to drop the column `personnelId` on the `VehicleBooking` table. All the data in the column will be lost.
  - Made the column `customName` on table `VehicleBooking` required. This step will fail if there are existing NULL values in that column.

*/
-- First, update any NULL customName values to a default value
UPDATE "VehicleBooking" SET "customName" = 'External Unit' WHERE "customName" IS NULL;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_VehicleBooking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT NOT NULL,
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
    CONSTRAINT "VehicleBooking_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_VehicleBooking" ("createdAt", "customName", "customUnit", "endDate", "endTime", "eventId", "id", "notes", "purpose", "startDate", "startTime", "status", "updatedAt", "vehicleId") SELECT "createdAt", "customName", "customUnit", "endDate", "endTime", "eventId", "id", "notes", "purpose", "startDate", "startTime", "status", "updatedAt", "vehicleId" FROM "VehicleBooking";
DROP TABLE "VehicleBooking";
ALTER TABLE "new_VehicleBooking" RENAME TO "VehicleBooking";
CREATE INDEX "VehicleBooking_vehicleId_idx" ON "VehicleBooking"("vehicleId");
CREATE INDEX "VehicleBooking_startDate_endDate_idx" ON "VehicleBooking"("startDate", "endDate");
CREATE INDEX "VehicleBooking_status_idx" ON "VehicleBooking"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
