-- CreateTable
CREATE TABLE "MapPoint" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Route" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "fromPointId" TEXT,
    "toPointId" TEXT,
    "geometry" TEXT NOT NULL,
    "avoidAreas" TEXT,
    "mustGoPoints" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Route_fromPointId_fkey" FOREIGN KEY ("fromPointId") REFERENCES "MapPoint" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Route_toPointId_fkey" FOREIGN KEY ("toPointId") REFERENCES "MapPoint" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Personnel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "rank" TEXT NOT NULL,
    "function" TEXT NOT NULL,
    "licenses" TEXT NOT NULL,
    "weaponRestriction" BOOLEAN NOT NULL DEFAULT false,
    "presence" BOOLEAN NOT NULL DEFAULT true,
    "medicalExemption" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Asset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subtype" TEXT,
    "availability" TEXT NOT NULL DEFAULT 'OPERATIONAL',
    "capacity" REAL,
    "currentLevel" REAL,
    "ammoType" TEXT,
    "ammoQty" REAL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "notes" TEXT,
    "retrospectivePersonnel" TEXT,
    "retrospectiveInstruction" TEXT,
    "retrospectiveLogistics" TEXT,
    "retrospectiveConduct" TEXT,
    "perspectivePersonnel" TEXT,
    "perspectiveInstruction" TEXT,
    "perspectiveLogistics" TEXT,
    "perspectiveConduct" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_date_key" ON "JournalEntry"("date");
