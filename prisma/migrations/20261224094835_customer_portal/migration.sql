-- Customer portal foundation
CREATE TYPE "CustomerPortalStatus" AS ENUM ('PENDING_ACTIVATION', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED');
CREATE TYPE "SupportTicketCategory" AS ENUM ('MISSED_COLLECTION', 'SERVICE_COMPLAINT', 'BILLING_ENQUIRY', 'PAYMENT_ENQUIRY', 'GENERAL');
CREATE TYPE "SupportTicketStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

ALTER TABLE "customers"
  ADD COLUMN "customerCode" TEXT,
  ADD COLUMN "phoneNumber" TEXT,
  ADD COLUMN "email" TEXT,
  ADD COLUMN "portalStatus" "CustomerPortalStatus" NOT NULL DEFAULT 'PENDING_ACTIVATION';

-- Concurrency-safe sequence for customer IDs
CREATE SEQUENCE IF NOT EXISTS customer_code_seq START WITH 1 INCREMENT BY 1;

-- Backfill existing customers with unique IDs (ordered by creation time)
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY "createdAt", id) AS rn,
         EXTRACT(YEAR FROM "createdAt")::int AS yr
  FROM "customers"
  WHERE "customerCode" IS NULL
)
UPDATE "customers" c
SET "customerCode" = 'CC-' || ranked.yr::text || '-' || LPAD(ranked.rn::text, 6, '0')
FROM ranked
WHERE c.id = ranked.id;

-- Advance sequence past backfilled values
SELECT setval('customer_code_seq', GREATEST((SELECT COUNT(*) FROM "customers"), 1));

ALTER TABLE "customers" ALTER COLUMN "customerCode" SET NOT NULL;

CREATE UNIQUE INDEX "customers_customerCode_key" ON "customers"("customerCode");
CREATE INDEX "customers_companyId_customerCode_idx" ON "customers"("companyId", "customerCode");

CREATE TABLE "customer_portal_accounts" (
  "id" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "activatedAt" TIMESTAMP(3),
  "lastLoginAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "customer_portal_accounts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "customer_portal_invitations" (
  "id" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customer_portal_invitations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "support_tickets" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "category" "SupportTicketCategory" NOT NULL,
  "subject" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "status" "SupportTicketStatus" NOT NULL DEFAULT 'SUBMITTED',
  "adminNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "customer_notifications" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customer_notifications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "customer_portal_accounts_customerId_key" ON "customer_portal_accounts"("customerId");
CREATE UNIQUE INDEX "customer_portal_invitations_tokenHash_key" ON "customer_portal_invitations"("tokenHash");
CREATE INDEX "customer_portal_invitations_customerId_createdAt_idx" ON "customer_portal_invitations"("customerId", "createdAt");
CREATE INDEX "customer_portal_invitations_expiresAt_idx" ON "customer_portal_invitations"("expiresAt");
CREATE INDEX "support_tickets_companyId_status_createdAt_idx" ON "support_tickets"("companyId", "status", "createdAt");
CREATE INDEX "support_tickets_customerId_createdAt_idx" ON "support_tickets"("customerId", "createdAt");
CREATE INDEX "customer_notifications_customerId_createdAt_idx" ON "customer_notifications"("customerId", "createdAt");
CREATE INDEX "customer_notifications_companyId_createdAt_idx" ON "customer_notifications"("companyId", "createdAt");

ALTER TABLE "customer_portal_accounts" ADD CONSTRAINT "customer_portal_accounts_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "customer_portal_invitations" ADD CONSTRAINT "customer_portal_invitations_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "customer_portal_invitations" ADD CONSTRAINT "customer_portal_invitations_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "customer_notifications" ADD CONSTRAINT "customer_notifications_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
