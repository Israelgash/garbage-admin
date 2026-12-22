import crypto from "node:crypto";
import type { MessageStatus, MessageType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import {
  currentMonthKey,
  formatDateOnly,
  formatMonthLabel,
  parseBillingMonth,
} from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { formatMoney, roundMoney } from "@/lib/money";
import { normalizeWhatsappNumber } from "@/lib/phone";
import { STRINGS } from "@/lib/strings";
import * as areaRepository from "@/repositories/areaRepository";
import * as billRepository from "@/repositories/billRepository";
import * as messageRepository from "@/repositories/messageRepository";
import { listBillsDueSoon } from "@/services/dueService";
import { processMessageQueue } from "@/services/messageQueueService";

export type RecipientMode = "customer" | "area" | "unpaid" | "all";

const VALID_MODES: RecipientMode[] = ["customer", "area", "unpaid", "all"];
const VALID_TYPES: MessageType[] = [
  "BILLS_READY",
  "DUE_REMINDER",
  "COLLECTION_COMING",
  "COLLECTION_MISSED",
];
const VALID_STATUSES: MessageStatus[] = ["QUEUED", "SENT", "DELIVERED", "READ", "FAILED"];

type TargetRecipient = {
  customerId: string;
  name: string;
  whatsappNumber: string;
  areaId: string;
  areaName: string;
  optedOut: boolean;
  billId?: string;
  billMonth?: string;
  billBalance?: number;
  billDueDate?: string;
};

async function resolveTargetRecipients(
  companyId: string,
  scope: { mode: string; customerId?: string; areaId?: string; month?: string },
): Promise<TargetRecipient[]> {
  const mode: RecipientMode = VALID_MODES.includes(scope.mode as RecipientMode)
    ? (scope.mode as RecipientMode)
    : "area";

  if (mode === "customer") {
    if (!scope.customerId) return [];
    const customer = await db.customer.findFirst({
      where: { id: scope.customerId, companyId, isActive: true },
      include: {
        area: { select: { name: true } },
        bills: {
          where: { status: { in: ["UNPAID", "PART_PAID"] } },
          orderBy: { billingMonth: "desc" },
          take: 1,
          include: { payments: { select: { amount: true } } },
        },
      },
    });
    if (!customer) return [];
    const latestBill = customer.bills[0];
    const billBalance = latestBill
      ? roundMoney(
          Math.max(
            0,
            Number(latestBill.amount) -
              latestBill.payments.reduce((s, p) => s + Number(p.amount), 0),
          ),
        )
      : undefined;

    return [
      {
        customerId: customer.id,
        name: customer.name,
        whatsappNumber: customer.whatsappNumber,
        areaId: customer.areaId,
        areaName: customer.area.name,
        optedOut: customer.optedOut,
        billId: latestBill?.id,
        billMonth: latestBill ? latestBill.billingMonth.toISOString().slice(0, 7) : undefined,
        billBalance,
        billDueDate: latestBill ? formatDateOnly(latestBill.dueDate) : undefined,
      },
    ];
  }

  if (mode === "unpaid") {
    const parsedMonth = scope.month ? parseBillingMonth(scope.month) : null;
    const bills = await billRepository.listUnpaidWithCustomer(companyId, {
      billingMonth: parsedMonth ?? undefined,
      areaId: scope.areaId || undefined,
    });
    const byCustomer = new Map<string, TargetRecipient>();
    for (const bill of bills) {
      if (byCustomer.has(bill.customer.id)) continue;
      const paid = bill.payments.reduce((s, p) => s + Number(p.amount), 0);
      const balance = roundMoney(Math.max(0, Number(bill.amount) - paid));
      byCustomer.set(bill.customer.id, {
        customerId: bill.customer.id,
        name: bill.customer.name,
        whatsappNumber: bill.customer.whatsappNumber,
        areaId: bill.customer.areaId,
        areaName: bill.customer.area.name,
        optedOut: bill.customer.optedOut,
        billId: bill.id,
        billMonth: bill.billingMonth.toISOString().slice(0, 7),
        billBalance: balance,
        billDueDate: formatDateOnly(bill.dueDate),
      });
    }
    return Array.from(byCustomer.values());
  }

  if (mode === "area" && !scope.areaId) {
    return [];
  }

  const customers = await db.customer.findMany({
    where: {
      companyId,
      isActive: true,
      ...(mode === "area" && scope.areaId ? { areaId: scope.areaId } : {}),
    },
    include: { area: { select: { name: true } } },
    orderBy: { name: "asc" },
  });

  return customers.map((c) => ({
    customerId: c.id,
    name: c.name,
    whatsappNumber: c.whatsappNumber,
    areaId: c.areaId,
    areaName: c.area.name,
    optedOut: c.optedOut,
  }));
}

export async function previewRecipients(
  companyId: string,
  scope: { mode: string; customerId?: string; areaId?: string; month?: string },
) {
  const all = await resolveTargetRecipients(companyId, scope);
  const eligible = all.filter((r) => !r.optedOut);
  return {
    totalMatching: all.length,
    optedOutExcluded: all.length - eligible.length,
    eligibleCount: eligible.length,
    sampleNames: eligible.slice(0, 5).map((r) => r.name),
  };
}

function templateKeyForType(type: MessageType): string {
  switch (type) {
    case "BILLS_READY":
      return "bills_ready";
    case "DUE_REMINDER":
      return "due_in_5_days";
    case "COLLECTION_COMING":
      return "collection_coming";
    case "COLLECTION_MISSED":
      return "missed_pickup";
  }
}

export async function queueAndSendNotice(
  companyId: string,
  createdById: string,
  input: unknown,
) {
  const data = (input ?? {}) as Record<string, unknown>;
  const errors = STRINGS.messages.errors;

  const type = data.type;
  if (typeof type !== "string" || !VALID_TYPES.includes(type as MessageType)) {
    throw new AppError(errors.invalidTemplate, 400);
  }
  const messageType = type as MessageType;

  const mode = typeof data.mode === "string" ? data.mode : "area";
  const areaId = typeof data.areaId === "string" ? data.areaId.trim() : "";
  const customerId = typeof data.customerId === "string" ? data.customerId.trim() : "";
  const month = typeof data.month === "string" ? data.month.trim() : "";
  const dateLabel = typeof data.dateLabel === "string" ? data.dateLabel.trim() : "";

  if (mode === "area" && !areaId) throw new AppError(errors.areaRequired, 400);
  if (mode === "customer" && !customerId) throw new AppError(errors.customerRequired, 400);
  if (
    (messageType === "COLLECTION_COMING" || messageType === "COLLECTION_MISSED") &&
    !dateLabel
  ) {
    throw new AppError(errors.dateLabelRequired, 400);
  }

  let scheduledFor: Date | null = null;
  if (
    messageType === "COLLECTION_COMING" &&
    typeof data.scheduledFor === "string" &&
    data.scheduledFor.trim()
  ) {
    const parsed = new Date(data.scheduledFor.trim());
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError(errors.scheduleInvalid, 400);
    }
    scheduledFor = parsed;
  }

  const allTargets = await resolveTargetRecipients(companyId, {
    mode,
    customerId,
    areaId,
    month,
  });
  const eligible = allTargets.filter((r) => !r.optedOut);
  if (eligible.length === 0) {
    throw new AppError(STRINGS.messages.noEligibleRecipients, 400);
  }

  const batchId = crypto.randomUUID();
  const templateName = templateKeyForType(messageType);
  const fallbackMonthLabel = formatMonthLabel(month || currentMonthKey());

  const records: messageRepository.CreateQueuedMessageInput[] = eligible.map((target) => {
    let templateParams: string[];
    if (messageType === "COLLECTION_COMING" || messageType === "COLLECTION_MISSED") {
      templateParams = [target.name, target.areaName, dateLabel];
    } else if (messageType === "DUE_REMINDER") {
      templateParams = [
        target.name,
        formatMoney(target.billBalance ?? 0),
        target.billDueDate ?? formatDateOnly(new Date()),
      ];
    } else {
      templateParams = [
        target.name,
        formatMonthLabel(target.billMonth ?? (month || currentMonthKey())),
        formatMoney(target.billBalance ?? 0),
        target.billDueDate ?? fallbackMonthLabel,
      ];
    }

    return {
      companyId,
      customerId: target.customerId,
      areaId: areaId || target.areaId,
      billId: target.billId ?? null,
      batchId,
      type: messageType,
      templateName,
      templateParams,
      scheduledFor,
      createdById,
    };
  });

  await messageRepository.createBatchMessages(records);

  const isFutureSchedule = scheduledFor !== null && scheduledFor.getTime() > Date.now();
  const queueResult = isFutureSchedule
    ? { processed: 0, sent: 0, retried: 0, failed: 0 }
    : await processMessageQueue({ companyId, limit: Math.min(50, records.length) });

  return {
    batchId,
    queuedCount: records.length,
    optedOutExcluded: allTargets.length - eligible.length,
    scheduled: isFutureSchedule,
    ...queueResult,
  };
}

export async function sendBillsReadyNotices(
  companyId: string,
  createdById: string,
  billingMonthRaw: string,
) {
  const billingMonth = parseBillingMonth(billingMonthRaw);
  if (!billingMonth) {
    throw new AppError(STRINGS.bills.errors.monthInvalid, 400);
  }

  const bills = await billRepository.listByMonthForNotices(companyId, billingMonth);
  const existing = await messageRepository.findAlreadyNotifiedBillIds(
    companyId,
    bills.map((b) => b.id),
    "BILLS_READY",
  );
  const alreadyNotified = new Set(existing.map((e) => e.billId).filter(Boolean));

  let skippedOptOut = 0;
  let alreadySentCount = 0;
  const batchId = crypto.randomUUID();
  const monthLabel = formatMonthLabel(billingMonthRaw);
  const records: messageRepository.CreateQueuedMessageInput[] = [];

  for (const bill of bills) {
    if (!bill.customer.isActive) continue;
    if (bill.customer.optedOut) {
      skippedOptOut += 1;
      continue;
    }
    if (alreadyNotified.has(bill.id)) {
      alreadySentCount += 1;
      continue;
    }
    records.push({
      companyId,
      customerId: bill.customer.id,
      areaId: bill.customer.areaId,
      billId: bill.id,
      batchId,
      type: "BILLS_READY",
      templateName: "bills_ready",
      templateParams: [
        bill.customer.name,
        monthLabel,
        formatMoney(Number(bill.amount)),
        formatDateOnly(bill.dueDate),
      ],
      createdById,
    });
  }

  await messageRepository.createBatchMessages(records);
  const queueResult =
    records.length > 0
      ? await processMessageQueue({ companyId, limit: Math.min(50, records.length) })
      : { processed: 0, sent: 0, retried: 0, failed: 0 };

  return {
    batchId,
    queuedCount: records.length,
    skippedOptOut,
    alreadySentCount,
    ...queueResult,
  };
}

export async function runDueDateReminders(options?: {
  companyId?: string;
  userId?: string;
  days?: number;
}) {
  const companies = options?.companyId
    ? [{ id: options.companyId }]
    : await db.company.findMany({ select: { id: true } });

  let totalQueued = 0;
  let totalSkippedOptOut = 0;
  let totalAlreadySent = 0;

  for (const company of companies) {
    const dueData = await listBillsDueSoon(company.id, options?.days ?? 5);
    const existing = await messageRepository.findAlreadyNotifiedBillIds(
      company.id,
      dueData.bills.map((b) => b.id),
      "DUE_REMINDER",
    );
    const alreadyReminded = new Set(existing.map((e) => e.billId).filter(Boolean));
    const batchId = crypto.randomUUID();
    const records: messageRepository.CreateQueuedMessageInput[] = [];

    for (const bill of dueData.bills) {
      if (bill.optedOut) {
        totalSkippedOptOut += 1;
        continue;
      }
      if (!bill.isActive) continue;
      if (alreadyReminded.has(bill.id)) {
        totalAlreadySent += 1;
        continue;
      }
      records.push({
        companyId: company.id,
        customerId: bill.customerId,
        areaId: bill.areaId,
        billId: bill.id,
        batchId,
        type: "DUE_REMINDER",
        templateName: "due_in_5_days",
        templateParams: [bill.customerName, formatMoney(bill.balance), bill.dueDate],
        createdById: options?.userId ?? null,
      });
    }

    if (records.length > 0) {
      await messageRepository.createBatchMessages(records);
      totalQueued += records.length;
    }
  }

  const queueResult = await processMessageQueue({
    companyId: options?.companyId,
    limit: 50,
  });

  return {
    queuedCount: totalQueued,
    skippedOptOut: totalSkippedOptOut,
    alreadySentCount: totalAlreadySent,
    ...queueResult,
  };
}

export async function retryMessage(companyId: string, id: string) {
  const existing = await messageRepository.findById(companyId, id);
  if (!existing) throw new AppError(STRINGS.messages.errors.messageNotFound, 404);
  if (existing.status !== "FAILED") {
    throw new AppError(STRINGS.messages.errors.onlyFailedCanRetry, 400);
  }
  if (existing.customer.optedOut) {
    throw new AppError(STRINGS.messages.errors.optedOut, 400);
  }

  await messageRepository.requeueMessage(id);
  return processMessageQueue({ companyId, limit: 10 });
}

export async function getMessagingOverview(
  companyId: string,
  filters: { customerId: string; batchId: string; status: string; type: string },
) {
  const status = VALID_STATUSES.includes(filters.status as MessageStatus)
    ? (filters.status as MessageStatus)
    : undefined;
  const type = VALID_TYPES.includes(filters.type as MessageType)
    ? (filters.type as MessageType)
    : undefined;

  const [messages, batchRows, areas, customers] = await Promise.all([
    messageRepository.listMessages(companyId, {
      customerId: filters.customerId || undefined,
      batchId: filters.batchId || undefined,
      status,
      type,
    }),
    messageRepository.listRecentForBatches(companyId),
    areaRepository.listByCompany(companyId),
    db.customer.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true, whatsappNumber: true },
      orderBy: { name: "asc" },
      take: 500,
    }),
  ]);

  const batchMap = new Map<
    string,
    {
      batchId: string;
      type: MessageType;
      areaName: string;
      createdByName: string;
      createdAt: string;
      scheduledFor: string | null;
      total: number;
      queued: number;
      sent: number;
      delivered: number;
      read: number;
      failed: number;
    }
  >();

  for (const row of batchRows) {
    const key = row.batchId ?? row.id;
    const entry = batchMap.get(key) ?? {
      batchId: key,
      type: row.type,
      areaName: row.area?.name ?? "—",
      createdByName: row.createdBy?.name ?? "System",
      createdAt: row.createdAt.toISOString(),
      scheduledFor: row.scheduledFor ? row.scheduledFor.toISOString() : null,
      total: 0,
      queued: 0,
      sent: 0,
      delivered: 0,
      read: 0,
      failed: 0,
    };
    entry.total += 1;
    if (row.status === "QUEUED") entry.queued += 1;
    if (row.status === "SENT") entry.sent += 1;
    if (row.status === "DELIVERED") entry.delivered += 1;
    if (row.status === "READ") entry.read += 1;
    if (row.status === "FAILED") entry.failed += 1;
    batchMap.set(key, entry);
  }

  return {
    batches: Array.from(batchMap.values()).slice(0, 50),
    messages: messages.map((m) => ({
      id: m.id,
      batchId: m.batchId,
      customerId: m.customer.id,
      customerName: m.customer.name,
      whatsappNumber: m.customer.whatsappNumber,
      optedOut: m.customer.optedOut,
      areaName: m.area?.name ?? "—",
      type: m.type,
      templateName: m.templateName,
      status: m.status,
      attempts: m.attempts,
      errorMessage: m.errorMessage ?? "",
      scheduledFor: m.scheduledFor ? m.scheduledFor.toISOString() : null,
      sentAt: m.sentAt ? m.sentAt.toISOString() : null,
      createdAt: m.createdAt.toISOString(),
      createdByName: m.createdBy?.name ?? "System",
    })),
    areas: areas.map((a) => ({ id: a.id, name: a.name })),
    customers,
  };
}

const OPT_OUT_KEYWORDS = new Set(["STOP", "UNSUBSCRIBE", "OPTOUT", "OPT OUT", "CANCEL"]);
const OPT_IN_KEYWORDS = new Set(["START", "SUBSCRIBE", "RESUME"]);

function mapMetaStatus(statusRaw: unknown): MessageStatus | null {
  if (statusRaw === "sent") return "SENT";
  if (statusRaw === "delivered") return "DELIVERED";
  if (statusRaw === "read") return "READ";
  if (statusRaw === "failed") return "FAILED";
  return null;
}

export async function processWhatsappWebhook(payload: unknown) {
  const root = (payload ?? {}) as {
    entry?: {
      changes?: {
        value?: {
          statuses?: {
            id?: string;
            status?: string;
            errors?: { title?: string; message?: string }[];
          }[];
          messages?: {
            from?: string;
            type?: string;
            text?: { body?: string };
          }[];
        };
      }[];
    }[];
  };

  let statusUpdates = 0;
  let optOuts = 0;
  let optIns = 0;

  for (const entry of root.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value) continue;

      for (const statusItem of value.statuses ?? []) {
        const providerId = typeof statusItem.id === "string" ? statusItem.id : "";
        const nextStatus = mapMetaStatus(statusItem.status);
        if (!providerId || !nextStatus) continue;
        const errTitle =
          statusItem.errors?.[0]?.message ?? statusItem.errors?.[0]?.title ?? undefined;
        await messageRepository.updateStatusByProviderId(
          providerId,
          nextStatus,
          nextStatus === "FAILED" ? errTitle ?? "Delivery failed" : undefined,
        );
        statusUpdates += 1;
      }

      for (const incoming of value.messages ?? []) {
        const fromRaw = typeof incoming.from === "string" ? incoming.from : "";
        const bodyRaw = typeof incoming.text?.body === "string" ? incoming.text.body : "";
        const normalizedPhone = normalizeWhatsappNumber(
          fromRaw.startsWith("+") ? fromRaw : `+${fromRaw}`,
        );
        if (!normalizedPhone || !bodyRaw) continue;

        const keyword = bodyRaw.trim().toUpperCase();
        if (OPT_OUT_KEYWORDS.has(keyword)) {
          await messageRepository.setOptOutByWhatsappNumber(normalizedPhone, true);
          optOuts += 1;
        } else if (OPT_IN_KEYWORDS.has(keyword)) {
          await messageRepository.setOptOutByWhatsappNumber(normalizedPhone, false);
          optIns += 1;
        }
      }
    }
  }

  return { statusUpdates, optOuts, optIns };
}
