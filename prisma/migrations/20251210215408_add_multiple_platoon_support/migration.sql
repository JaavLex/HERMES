/*
  Warnings:

  - You are about to drop the column `isOwner` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `platoonId` on the `User` table. All the data in the column will be lost.

*/
-- CreateTable
CREATE TABLE "PlatoonMembership" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "platoonId" TEXT NOT NULL,
    "isOwner" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PlatoonMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PlatoonMembership_platoonId_fkey" FOREIGN KEY ("platoonId") REFERENCES "Platoon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Migrate existing user-platoon relationships to PlatoonMembership table
INSERT INTO "PlatoonMembership" ("id", "userId", "platoonId", "isOwner", "createdAt", "updatedAt")
SELECT 
    lower(hex(randomblob(16))),
    "id",
    "platoonId",
    "isOwner",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "User"
WHERE "platoonId" IS NOT NULL;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("createdAt", "email", "firstName", "id", "lastName", "passwordHash", "updatedAt") SELECT "createdAt", "email", "firstName", "id", "lastName", "passwordHash", "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_email_idx" ON "User"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "PlatoonMembership_userId_idx" ON "PlatoonMembership"("userId");

-- CreateIndex
CREATE INDEX "PlatoonMembership_platoonId_idx" ON "PlatoonMembership"("platoonId");

-- CreateIndex
CREATE UNIQUE INDEX "PlatoonMembership_userId_platoonId_key" ON "PlatoonMembership"("userId", "platoonId");
