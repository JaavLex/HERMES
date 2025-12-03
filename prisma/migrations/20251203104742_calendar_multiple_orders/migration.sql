/*
  Warnings:

  - You are about to drop the column `linkedOrderId` on the `CalendarEvent` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CalendarEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT,
    "isPriorityMission" BOOLEAN NOT NULL DEFAULT false,
    "linkedPersonnelId" TEXT,
    "linkedOrderIds" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_CalendarEvent" ("createdAt", "date", "endTime", "id", "isPriorityMission", "linkedPersonnelId", "notes", "startTime", "title", "updatedAt") SELECT "createdAt", "date", "endTime", "id", "isPriorityMission", "linkedPersonnelId", "notes", "startTime", "title", "updatedAt" FROM "CalendarEvent";
DROP TABLE "CalendarEvent";
ALTER TABLE "new_CalendarEvent" RENAME TO "CalendarEvent";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
