/*
  Warnings:

  - Added the required column `updatedAt` to the `messages` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "messages_companyId_status_idx";

-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "batchId" TEXT,
ADD COLUMN     "nextRetryAt" TIMESTAMP(3),
ADD COLUMN     "templateParams" JSONB,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE INDEX "messages_companyId_status_scheduledFor_nextRetryAt_idx" ON "messages"("companyId", "status", "scheduledFor", "nextRetryAt");

-- CreateIndex
CREATE INDEX "messages_companyId_batchId_idx" ON "messages"("companyId", "batchId");
