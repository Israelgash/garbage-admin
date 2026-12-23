import { db } from "@/lib/db";
import { formatMonthLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { STRINGS } from "@/lib/strings";

export type AuditModuleType = "BILLING" | "WHATSAPP" | "ROUTES";

export type AuditEventDto = {
  id: string;
  module: AuditModuleType;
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
  const [bills, payments, messages, trucks, requests, users] = await Promise.all([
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
        area: { select: { name: true, zoneCode: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
    db.truck.findMany({
      where: { companyId },
      select: {
        id: true,
        code: true,
        driverName: true,
        status: true,
        optimized: true,
        distanceKm: true,
        fuelSavedZmw: true,
        updatedAt: true,
        area: { select: { name: true, zoneCode: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
    db.serviceRequest.findMany({
      where: { companyId },
      select: {
        id: true,
        type: true,
        address: true,
        preferredDate: true,
        status: true,
        createdAt: true,
        area: { select: { name: true, zoneCode: true } },
        customer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    db.user.findMany({
      where: { companyId },
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const events: AuditEventDto[] = [];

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
        actorName: bill.createdBy?.name ?? "Billing Scheduler",
        actorRole: bill.createdBy?.role ?? "SYSTEM",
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
      module: "BILLING",
      occurredAt: group.occurredAt.toISOString(),
      actorId: group.actorId,
      actorName: group.actorName,
      actorRole: group.actorRole,
      summary:
        group.count === 1
          ? `Issued ${group.monthLabel} invoice for ${group.singleCustomer} (${formatMoney(group.totalAmount)})`
          : `Monthly bill run (${group.monthLabel}): issued ${group.count} invoices totaling ${formatMoney(group.totalAmount)}`,
    });
  }

  for (const payment of payments) {
    const monthLabel = formatMonthLabel(payment.bill.billingMonth.toISOString().slice(0, 7));
    const methodLabel = STRINGS.payments.methods[payment.method] ?? payment.method;
    const isMm = payment.method === "MOBILE_MONEY";
    events.push({
      id: `payment-${payment.id}`,
      module: "BILLING",
      occurredAt: payment.createdAt.toISOString(),
      actorId: payment.recordedBy.id,
      actorName: isMm
        ? `${payment.recordedBy.name} · Mobile Money`
        : payment.recordedBy.name,
      actorRole: payment.recordedBy.role,
      summary: `Recorded ${methodLabel} payment of ${formatMoney(Number(payment.amount))} for ${payment.bill.customer.name} (${monthLabel})${payment.reference ? ` · Ref ${payment.reference}` : ""}`,
    });
  }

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
        actorName: msg.createdBy?.name
          ? `${msg.createdBy.name} · Meta API`
          : "Meta API Dispatch",
        actorRole: msg.createdBy?.role ?? "META_API",
        typeLabel: STRINGS.messages.noticeTypes[msg.type] ?? msg.type,
        areaName: msg.area?.zoneCode ?? msg.area?.name ?? null,
        count: 1,
        singleCustomer: msg.customer.name,
      });
    }
  }

  for (const group of messageGroups.values()) {
    events.push({
      id: group.id,
      module: "WHATSAPP",
      occurredAt: group.occurredAt.toISOString(),
      actorId: group.actorId,
      actorName: group.actorName,
      actorRole: group.actorRole,
      summary:
        group.count === 1
          ? `Dispatched ${group.typeLabel} to ${group.singleCustomer}`
          : `Dispatched ${group.typeLabel} to ${group.count} recipients${group.areaName ? ` (${group.areaName})` : ""}`,
    });
  }

  for (const truck of trucks) {
    events.push({
      id: `truck-${truck.id}`,
      module: "ROUTES",
      occurredAt: truck.updatedAt.toISOString(),
      actorId: null,
      actorName: `${truck.driverName} (${truck.code})`,
      actorRole: "DRIVER",
      summary: `${truck.area.zoneCode ?? truck.area.name}: ${truck.optimized ? "Route optimized" : "Route active"} (${Number(truck.distanceKm).toFixed(1)} km · saved ${formatMoney(Number(truck.fuelSavedZmw))}) · Status: ${truck.status}`,
    });
  }

  for (const req of requests) {
    events.push({
      id: `req-${req.id}`,
      module: "ROUTES",
      occurredAt: req.createdAt.toISOString(),
      actorId: null,
      actorName: req.customer?.name ?? "Resident Portal",
      actorRole: "RESIDENT",
      summary: `Submitted ${req.type.replace(/_/g, " ").toLowerCase()} request at ${req.address} (${req.area.zoneCode ?? req.area.name}) for ${req.preferredDate}`,
    });
  }

  const normalizedType = filters.type.toUpperCase();
  const filtered = events
    .filter((event) => {
      if (normalizedType && normalizedType !== "ALL" && event.module !== normalizedType) {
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
