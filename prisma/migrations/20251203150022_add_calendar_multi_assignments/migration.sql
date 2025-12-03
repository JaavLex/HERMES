-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CalendarEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT,
    "eventType" TEXT NOT NULL DEFAULT 'INSTRUCTION',
    "isPriorityMission" BOOLEAN NOT NULL DEFAULT false,
    "linkedPersonnelId" TEXT,
    "linkedOrderIds" TEXT,
    "notes" TEXT,
    "assignmentMode" TEXT NOT NULL DEFAULT 'PERSONNEL',
    "linkedPersonnelIds" TEXT,
    "linkedSquadIds" TEXT,
    "linkedRouteIds" TEXT,
    "linkedConvoyIds" TEXT,
    "linkedVehicleIds" TEXT,
    "linkedTrailerIds" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_CalendarEvent" ("createdAt", "date", "endTime", "eventType", "id", "isPriorityMission", "linkedOrderIds", "linkedPersonnelId", "notes", "startTime", "title", "updatedAt") SELECT "createdAt", "date", "endTime", "eventType", "id", "isPriorityMission", "linkedOrderIds", "linkedPersonnelId", "notes", "startTime", "title", "updatedAt" FROM "CalendarEvent";
DROP TABLE "CalendarEvent";
ALTER TABLE "new_CalendarEvent" RENAME TO "CalendarEvent";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
