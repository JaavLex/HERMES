-- CreateTable
CREATE TABLE "ConvoyItinerary" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "pen" TEXT NOT NULL,
    "pec" TEXT NOT NULL,
    "paths" TEXT NOT NULL,
    "phaseLines" TEXT,
    "rallyPoints" TEXT,
    "totalDistance" REAL NOT NULL,
    "avoidAreas" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
