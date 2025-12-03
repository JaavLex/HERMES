-- AlterTable
ALTER TABLE "Trailer" ADD COLUMN "assignedToId" TEXT;
ALTER TABLE "Trailer" ADD COLUMN "customDriverCompany" TEXT;
ALTER TABLE "Trailer" ADD COLUMN "customDriverName" TEXT;
ALTER TABLE "Trailer" ADD COLUMN "customDriverRank" TEXT;

-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN "assignedToId" TEXT;
ALTER TABLE "Vehicle" ADD COLUMN "customDriverCompany" TEXT;
ALTER TABLE "Vehicle" ADD COLUMN "customDriverName" TEXT;
ALTER TABLE "Vehicle" ADD COLUMN "customDriverRank" TEXT;
