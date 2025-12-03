-- AlterTable
ALTER TABLE "Trailer" ADD COLUMN "currentFuel" REAL;
ALTER TABLE "Trailer" ADD COLUMN "fuelCapacity" REAL;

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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Supply_linkedTrailerId_fkey" FOREIGN KEY ("linkedTrailerId") REFERENCES "Trailer" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Supply" ("createdAt", "description", "id", "minLevel", "name", "natoClass", "quantity", "unit", "updatedAt") SELECT "createdAt", "description", "id", "minLevel", "name", "natoClass", "quantity", "unit", "updatedAt" FROM "Supply";
DROP TABLE "Supply";
ALTER TABLE "new_Supply" RENAME TO "Supply";
CREATE UNIQUE INDEX "Supply_linkedTrailerId_key" ON "Supply"("linkedTrailerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
