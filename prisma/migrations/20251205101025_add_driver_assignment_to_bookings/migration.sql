-- AlterTable
ALTER TABLE "TrailerBooking" ADD COLUMN "assignedDriverId" TEXT;
ALTER TABLE "TrailerBooking" ADD COLUMN "customDriverCompany" TEXT;
ALTER TABLE "TrailerBooking" ADD COLUMN "customDriverName" TEXT;
ALTER TABLE "TrailerBooking" ADD COLUMN "customDriverRank" TEXT;

-- AlterTable
ALTER TABLE "VehicleBooking" ADD COLUMN "assignedDriverId" TEXT;
ALTER TABLE "VehicleBooking" ADD COLUMN "customDriverCompany" TEXT;
ALTER TABLE "VehicleBooking" ADD COLUMN "customDriverName" TEXT;
ALTER TABLE "VehicleBooking" ADD COLUMN "customDriverRank" TEXT;
