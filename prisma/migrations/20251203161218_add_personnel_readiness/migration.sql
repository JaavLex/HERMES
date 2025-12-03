-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Personnel" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Personnel" ("createdAt", "firstName", "function", "id", "lastName", "licenses", "medicalExemption", "notes", "presence", "rank", "updatedAt", "weaponRestriction") SELECT "createdAt", "firstName", "function", "id", "lastName", "licenses", "medicalExemption", "notes", "presence", "rank", "updatedAt", "weaponRestriction" FROM "Personnel";
DROP TABLE "Personnel";
ALTER TABLE "new_Personnel" RENAME TO "Personnel";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
