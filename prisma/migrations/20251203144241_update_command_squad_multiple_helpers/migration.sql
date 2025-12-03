/*
  Warnings:

  - You are about to drop the column `helperActing` on the `CommandSquad` table. All the data in the column will be lost.
  - You are about to drop the column `helperId` on the `CommandSquad` table. All the data in the column will be lost.
  - You are about to drop the column `platoonLeaderActing` on the `CommandSquad` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CommandSquad" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL DEFAULT 'Command Squad',
    "platoonLeaderId" TEXT,
    "helperIds" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_CommandSquad" ("createdAt", "id", "name", "platoonLeaderId", "updatedAt") SELECT "createdAt", "id", "name", "platoonLeaderId", "updatedAt" FROM "CommandSquad";
DROP TABLE "CommandSquad";
ALTER TABLE "new_CommandSquad" RENAME TO "CommandSquad";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
