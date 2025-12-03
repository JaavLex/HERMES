-- CreateTable
CREATE TABLE "CalendarEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT,
    "isPriorityMission" BOOLEAN NOT NULL DEFAULT false,
    "linkedPersonnelId" TEXT,
    "linkedOrderId" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CalendarEvent_linkedOrderId_fkey" FOREIGN KEY ("linkedOrderId") REFERENCES "LogisticalOrder" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
