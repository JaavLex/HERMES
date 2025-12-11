-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Platoon" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "inviteCode" TEXT NOT NULL,
    "invitesEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Platoon" ("createdAt", "id", "inviteCode", "name", "updatedAt") SELECT "createdAt", "id", "inviteCode", "name", "updatedAt" FROM "Platoon";
DROP TABLE "Platoon";
ALTER TABLE "new_Platoon" RENAME TO "Platoon";
CREATE UNIQUE INDEX "Platoon_inviteCode_key" ON "Platoon"("inviteCode");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
