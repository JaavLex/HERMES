-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_LogisticalOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderDate" DATETIME NOT NULL,
    "platoon" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "personInChargeRank" TEXT NOT NULL,
    "personInChargeName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "orderItems" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_LogisticalOrder" ("company", "createdAt", "id", "notes", "orderDate", "orderItems", "personInChargeName", "personInChargeRank", "platoon", "updatedAt") SELECT "company", "createdAt", "id", "notes", "orderDate", "orderItems", "personInChargeName", "personInChargeRank", "platoon", "updatedAt" FROM "LogisticalOrder";
DROP TABLE "LogisticalOrder";
ALTER TABLE "new_LogisticalOrder" RENAME TO "LogisticalOrder";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
