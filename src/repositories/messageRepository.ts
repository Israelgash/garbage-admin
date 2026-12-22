import type { MessageStatus, MessageType } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export type CreateQueuedMessageInput = {
  companyId: string;
  customerId: string;
  areaId?: string | null;
  billId?: string | null;
  batchId?: string | null;
  type: MessageType;
  templateName: string;
  templateParams: string[];
  scheduledFor?: Date | null;
  createdById?: string | null;
};

export function createBatchMessages(records: CreateQueuedMessageInput[]) {
  if (records.length === 0) return Promise.resolve({ count: 0 });
  return db.message.createMany({
    data: records.map((record) => ({
      companyId: record.companyId,
      customerId: record.customerId,
      areaId: record.areaId ?? null,
      billId: record.billId ?? null,
      batchId: record.batchId ?? null,
      type: record.type,
      templateName: record.templateName,
      templateParams: record.templateParams as Prisma.InputJsonValue,
      status: "QUEUED",
      scheduledFor: record.scheduledFor ?? null,
      createdById: record.createdById ?? null,
    })),
  });
}

export function findDueQueuedMessages(limit: number, now: Date, companyId?: string) {
  return db.message.findMany({
    where: {
      ...(companyId ? { companyId } : {}),
      status: "QUEUED",
      AND: [
        { OR: [{ scheduledFor: null }, { scheduledFor: { lte: now } }] },
        { OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }] },
      ],
    },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          whatsappNumber: true,
          isActive: true,
          optedOut: true,
        },
      },
    },
    orderBy: [{ createdAt: "asc" }],
    take: limit,
  });
}

export function markSent(
  id: string,
  providerMessageId: string,
  attempts: number,
  sentAt: Date,
) {
  return db.message.update({
    where: { id },
    data: {
      status: "SENT",
      providerMessageId: providerMessageId || null,
      attempts,
      sentAt,
      errorMessage: null,
      nextRetryAt: null,
    },
  });
}

export function markRetry(
  id: string,
  attempts: number,
  nextRetryAt: Date,
  errorMessage: string,
) {
  return db.message.update({
    where: { id },
    data: {
      status: "QUEUED",
      attempts,
      nextRetryAt,
      errorMessage,
    },
  });
}

export function markFailed(id: string, attempts: number, errorMessage: string) {
  return db.message.update({
    where: { id },
    data: {
      status: "FAILED",
      attempts,
      nextRetryAt: null,
      errorMessage,
    },
  });
}

const STATUS_RANK: Record<MessageStatus, number> = {
  QUEUED: 0,
  SENT: 1,
  DELIVERED: 2,
  READ: 3,
  FAILED: 4,
};

export async function updateStatusByProviderId(
  providerMessageId: string,
  nextStatus: MessageStatus,
  errorMessage?: string | null,
) {
  const existing = await db.message.findFirst({
    where: { providerMessageId },
    select: { id: true, status: true },
  });
  if (!existing) return null;

  // Never downgrade READ -> DELIVERED or DELIVERED -> SENT on out-of-order webhooks.
  if (
    existing.status !== "QUEUED" &&
    nextStatus !== "FAILED" &&
    STATUS_RANK[nextStatus] <= STATUS_RANK[existing.status]
  ) {
    return existing;
  }
  if (
    nextStatus === "FAILED" &&
    (existing.status === "DELIVERED" || existing.status === "READ")
  ) {
    return existing;
  }

  return db.message.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      ...(errorMessage !== undefined ? { errorMessage } : {}),
    },
  });
}

export function findById(companyId: string, id: string) {
  return db.message.findFirst({
    where: { id, companyId },
    include: {
      customer: { select: { optedOut: true, isActive: true } },
    },
  });
}

export function requeueMessage(id: string) {
  return db.message.update({
    where: { id },
    data: {
      status: "QUEUED",
      attempts: 0,
      nextRetryAt: null,
      scheduledFor: null,
      errorMessage: null,
    },
  });
}

export function findAlreadyNotifiedBillIds(
  companyId: string,
  billIds: string[],
  type: MessageType,
) {
  if (billIds.length === 0) return Promise.resolve([] as { billId: string | null }[]);
  return db.message.findMany({
    where: {
      companyId,
      type,
      billId: { in: billIds },
      status: { in: ["QUEUED", "SENT", "DELIVERED", "READ"] },
    },
    select: { billId: true },
  });
}

export function listMessages(
  companyId: string,
  filters: {
    customerId?: string;
    batchId?: string;
    status?: MessageStatus;
    type?: MessageType;
  },
) {
  return db.message.findMany({
    where: {
      companyId,
      ...(filters.customerId ? { customerId: filters.customerId } : {}),
      ...(filters.batchId ? { batchId: filters.batchId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.type ? { type: filters.type } : {}),
    },
    include: {
      customer: { select: { id: true, name: true, whatsappNumber: true, optedOut: true } },
      area: { select: { id: true, name: true } },
      createdBy: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }],
    take: 500,
  });
}

export function listRecentForBatches(companyId: string) {
  return db.message.findMany({
    where: { companyId },
    select: {
      id: true,
      batchId: true,
      type: true,
      status: true,
      scheduledFor: true,
      createdAt: true,
      area: { select: { name: true } },
      createdBy: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }],
    take: 1000,
  });
}

export async function setOptOutByWhatsappNumber(whatsappNumber: string, optedOut: boolean) {
  const digitsOnly = whatsappNumber.replace(/^\+/, "");
  return db.customer.updateMany({
    where: {
      OR: [{ whatsappNumber }, { whatsappNumber: `+${digitsOnly}` }],
    },
    data: { optedOut },
  });
}
