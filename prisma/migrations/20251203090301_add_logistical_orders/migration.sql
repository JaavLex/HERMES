-- CreateTable
CREATE TABLE "LogisticalOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderDate" DATETIME NOT NULL,
    "platoon" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "personInChargeRank" TEXT NOT NULL,
    "personInChargeName" TEXT NOT NULL,
    "notes" TEXT,
    "orderItems" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
