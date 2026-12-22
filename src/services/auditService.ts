import { db } from "@/lib/db";
import { formatMonthLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { STRINGS } from "@/lib/strings";

export type AuditActivityType = "BILL" | "PAYMENT" | "MESSAGE";

export type AuditEventDto = {
  id: string;
  type: AuditActivityType;
  occurredAt: string;
  actorId: string | null;
  actorName: string;
  actorRole: string | null;
  summary: string;
};

export async function getAuditTrail(
  companyId: string,
  filters: { type: string; actorId: string },
) {
  const [bills, payments, messages, users] = await Promise.all([
    db.bill.findMany({
      where: { companyId },
      select: {
        id: true,
        billingMonth: true,
        amount: true,
        createdAt: true,
        createdById: true,
        createdBy: { select: { id: true, name: true, role: true } },
        customer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    db.payment.findMany({
      where: { companyId },
      select: {
        id: true,
        amount: true,
        method: true,
        reference: true,
        createdAt: true,
        recordedById: true,
        recordedBy: { select: { id: true, name: true, role: true } },
        bill: {
          select: {
            billingMonth: true,
            customer: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    db.message.findMany({
      where: { companyId },
      select: {
        id: true,
        batchId: true,
        type: true,
        status: true,
        createdAt: true,
        createdById: true,
        createdBy: { select: { id: true, name: true, role: true } },
        customer: { select: { name: true } },
        area: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
    db.user.findMany({
      where: { companyId },
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const events: AuditEventDto[] = [];

  // Group bills created in the same minute by the same actor & billingMonth so bill runs read cleanly.
  const billRunGroups = new Map<
    string,
    {
      id: string;
      occurredAt: Date;
      actorId: string | null;
      actorName: string;
      actorRole: string | null;
      monthLabel: string;
      count: number;
      totalAmount: number;
      singleCustomer: string;
    }
  >();

  for (const bill of bills) {
    const monthKey = bill.billingMonth.toISOString().slice(0, 7);
    const minuteBucket = bill.createdAt.toISOString().slice(0, 16);
    const groupKey = `${bill.createdById ?? "system"}|${monthKey}|${minuteBucket}`;
    const existing = billRunGroups.get(groupKey);
    if (existing) {
      existing.count += 1;
      existing.totalAmount += Number(bill.amount);
      if (bill.createdAt > existing.occurredAt) existing.occurredAt = bill.createdAt;
    } else {
      billRunGroups.set(groupKey, {
        id: `bill-${bill.id}`,
        occurredAt: bill.createdAt,
        actorId: bill.createdBy?.id ?? null,
        actorName: bill.createdBy?.name ?? STRINGS.audit.systemActor,
        actorRole: bill.createdBy?.role ?? null,
        monthLabel: formatMonthLabel(monthKey),
        count: 1,
        totalAmount: Number(bill.amount),
        singleCustomer: bill.customer.name,
      });
    }
  }

  for (const group of billRunGroups.values()) {
    events.push({
      id: group.id,
      type: "BILL",
      occurredAt: group.occurredAt.toISOString(),
      actorId: group.actorId,
      actorName: group.actorName,
      actorRole: group.actorRole,
      summary:
        group.count === 1
          ? `Created ${group.monthLabel} bill for ${group.singleCustomer} (${formatMoney(group.totalAmount)})`
          : `Bill run for ${group.monthLabel}: created ${group.count} bills totaling ${formatMoney(group.totalAmount)}`,
    });
  }

  for (const payment of payments) {
    const monthLabel = formatMonthLabel(payment.bill.billingMonth.toISOString().slice(0, 7));
    const methodLabel = STRINGS.payments.methods[payment.method] ?? payment.method;
    events.push({
      id: `payment-${payment.id}`,
      type: "PAYMENT",
      occurredAt: payment.createdAt.toISOString(),
      actorId: payment.recordedBy.id,
      actorName: payment.recordedBy.name,
      actorRole: payment.recordedBy.role,
      summary: `Recorded ${methodLabel} payment of ${formatMoney(Number(payment.amount))} for ${payment.bill.customer.name} (${monthLabel})${payment.reference ? ` — Ref: ${payment.reference}` : ""}`,
    });
  }

  // Group message sends by batchId so bulk notices appear as one clear audit row.
  const messageGroups = new Map<
    string,
    {
      id: string;
      occurredAt: Date;
      actorId: string | null;
      actorName: string;
      actorRole: string | null;
      typeLabel: string;
      areaName: string | null;
      count: number;
      singleCustomer: string;
    }
  >();

  for (const msg of messages) {
    const key = msg.batchId ?? msg.id;
    const existing = messageGroups.get(key);
    if (existing) {
      existing.count += 1;
      if (msg.createdAt > existing.occurredAt) existing.occurredAt = msg.createdAt;
    } else {
      messageGroups.set(key, {
        id: `msg-${key}`,
        occurredAt: msg.createdAt,
        actorId: msg.createdBy?.id ?? null,
        actorName: msg.createdBy?.name ?? STRINGS.audit.systemActor,
        actorRole: msg.createdBy?.role ?? null,
        typeLabel: STRINGS.messages.noticeTypes[msg.type] ?? msg.type,
        areaName: msg.area?.name ?? null,
        count: 1,
        singleCustomer: msg.customer.name,
      });
    }
  }

  for (const group of messageGroups.values()) {
    events.push({
      id: group.id,
      type: "MESSAGE",
      occurredAt: group.occurredAt.toISOString(),
      actorId: group.actorId,
      actorName: group.actorName,
      actorRole: group.actorRole,
      summary:
        group.count === 1
          ? `Queued ${group.typeLabel} to ${group.singleCustomer}`
          : `Queued ${group.typeLabel} to ${group.count} customers${group.areaName ? ` (${group.areaName})` : ""}`,
    });
  }

  const filtered = events
    .filter((event) => {
      if (filters.type && filters.type !== "all" && event.type !== filters.type) {
        return false;
      }
      if (filters.actorId === "system" && event.actorId !== null) return false;
      if (
        filters.actorId &&
        filters.actorId !== "system" &&
        event.actorId !== filters.actorId
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, 300);

  return {
    events: filtered,
    actors: users,
  };
}
