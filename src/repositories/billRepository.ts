import type { BillStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

export type BillFilters = {
  billingMonth?: Date;
  status?: BillStatus;
  areaId?: string;
  q?: string;
};

const billInclude = {
  customer: {
    select: {
      id: true,
      name: true,
      whatsappNumber: true,
      area: { select: { id: true, name: true, zoneCode: true } },
      plan: { select: { id: true, name: true } },
    },
  },
  payments: {
    orderBy: { paidAt: "desc" as const },
    select: { amount: true, method: true, reference: true },
  },
} as const;

export function listByCompany(companyId: string, filters: BillFilters) {
  return db.bill.findMany({
    where: {
      companyId,
      ...(filters.billingMonth ? { billingMonth: filters.billingMonth } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.areaId || filters.q
        ? {
            customer: {
              ...(filters.areaId ? { areaId: filters.areaId } : {}),
              ...(filters.q
                ? {
                    OR: [
                      { name: { contains: filters.q, mode: "insensitive" as const } },
                      { whatsappNumber: { contains: filters.q } },
                    ],
                  }
                : {}),
            },
          }
        : {}),
    },
    include: billInclude,
    orderBy: [{ billingMonth: "desc" }, { customer: { name: "asc" } }],
    take: 500,
  });
}

export function findById(companyId: string, id: string) {
  return db.bill.findFirst({
    where: { id, companyId },
    include: billInclude,
  });
}

export function listActiveCustomersWithPlan(companyId: string) {
  return db.customer.findMany({
    where: { companyId, isActive: true },
    select: {
      id: true,
      plan: { select: { monthlyRate: true } },
    },
  });
}

export function listBilledCustomerIdsForMonth(companyId: string, billingMonth: Date) {
  return db.bill.findMany({
    where: { companyId, billingMonth },
    select: { customerId: true },
  });
}

export function createBatch(
  bills: {
    companyId: string;
    customerId: string;
    billingMonth: Date;
    amount: number;
    dueDate: Date;
    status: BillStatus;
    createdById: string;
  }[],
) {
  return db.bill.createMany({
    data: bills,
    skipDuplicates: true,
  });
}

export function listDueInWindow(companyId: string, startDate: Date, endDate: Date) {
  return db.bill.findMany({
    where: {
      companyId,
      status: { in: ["UNPAID", "PART_PAID"] },
      dueDate: { gte: startDate, lte: endDate },
    },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          whatsappNumber: true,
          isActive: true,
          optedOut: true,
          area: { select: { id: true, name: true } },
          plan: { select: { id: true, name: true } },
        },
      },
      payments: { select: { amount: true } },
    },
    orderBy: [{ dueDate: "asc" }, { customer: { name: "asc" } }],
  });
}

export function listByMonthForNotices(companyId: string, billingMonth: Date) {
  return db.bill.findMany({
    where: { companyId, billingMonth },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          whatsappNumber: true,
          isActive: true,
          optedOut: true,
          areaId: true,
        },
      },
    },
    orderBy: { customer: { name: "asc" } },
  });
}

export function listUnpaidWithCustomer(
  companyId: string,
  options: { billingMonth?: Date; areaId?: string },
) {
  return db.bill.findMany({
    where: {
      companyId,
      status: { in: ["UNPAID", "PART_PAID"] },
      ...(options.billingMonth ? { billingMonth: options.billingMonth } : {}),
      customer: {
        isActive: true,
        ...(options.areaId ? { areaId: options.areaId } : {}),
      },
    },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          whatsappNumber: true,
          optedOut: true,
          areaId: true,
          area: { select: { name: true } },
        },
      },
      payments: { select: { amount: true } },
    },
    orderBy: [{ billingMonth: "desc" }, { customer: { name: "asc" } }],
  });
}

