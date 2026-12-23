-- CreateEnum
CREATE TYPE "TruckStatus" AS ENUM ('ON_TRACK', 'DELAYED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "StopStatus" AS ENUM ('COLLECTED', 'NEXT_STOP', 'QUEUED');

-- CreateEnum
CREATE TYPE "ServiceRequestType" AS ENUM ('MISSED_PICKUP', 'BULK_WASTE', 'DAMAGED_BIN', 'EXTRA_PICKUP');

-- CreateEnum
CREATE TYPE "ServiceRequestStatus" AS ENUM ('OPEN', 'SCHEDULED', 'COMPLETED');

-- AlterTable
ALTER TABLE "areas" ADD COLUMN     "pickupWindow" TEXT,
ADD COLUMN     "zoneCode" TEXT;

-- CreateTable
CREATE TABLE "trucks" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "driverName" TEXT NOT NULL,
    "plateNumber" TEXT NOT NULL,
    "capacityPct" INTEGER NOT NULL DEFAULT 0,
    "status" "TruckStatus" NOT NULL DEFAULT 'ON_TRACK',
    "etaLabel" TEXT NOT NULL DEFAULT 'On schedule',
    "distanceKm" DECIMAL(8,2) NOT NULL DEFAULT 45.0,
    "fuelSavedZmw" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "optimized" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trucks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "route_stops" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "truckId" TEXT NOT NULL,
    "customerId" TEXT,
    "sequence" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "street" TEXT NOT NULL,
    "timeWindow" TEXT NOT NULL,
    "loadKg" INTEGER NOT NULL DEFAULT 45,
    "status" "StopStatus" NOT NULL DEFAULT 'QUEUED',

    CONSTRAINT "route_stops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_requests" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "customerId" TEXT,
    "areaId" TEXT NOT NULL,
    "type" "ServiceRequestType" NOT NULL,
    "address" TEXT NOT NULL,
    "preferredDate" TEXT NOT NULL,
    "driverNotes" TEXT,
    "status" "ServiceRequestStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "trucks_companyId_areaId_idx" ON "trucks"("companyId", "areaId");

-- CreateIndex
CREATE UNIQUE INDEX "trucks_companyId_code_key" ON "trucks"("companyId", "code");

-- CreateIndex
CREATE INDEX "route_stops_truckId_sequence_idx" ON "route_stops"("truckId", "sequence");

-- CreateIndex
CREATE INDEX "route_stops_companyId_idx" ON "route_stops"("companyId");

-- CreateIndex
CREATE INDEX "service_requests_companyId_areaId_idx" ON "service_requests"("companyId", "areaId");

-- CreateIndex
CREATE INDEX "service_requests_customerId_idx" ON "service_requests"("customerId");

-- AddForeignKey
ALTER TABLE "trucks" ADD CONSTRAINT "trucks_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trucks" ADD CONSTRAINT "trucks_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_truckId_fkey" FOREIGN KEY ("truckId") REFERENCES "trucks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
