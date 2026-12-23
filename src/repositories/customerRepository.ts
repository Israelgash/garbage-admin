import { db } from "@/lib/db";

// Data access only. Every query is limited to one company.
export type CustomerFilters = {
  q: string;
  areaId: string;
  status: "active" | "inactive" | "all";
};

export type CustomerData = {
  name: string;
  whatsappNumber: string;
  address: string;
  areaId: string;
  planId: string;
  isActive: boolean;
  optedOut?: boolean;
};

const withNames = {
  area: {
    select: {
      name: true,
      zoneCode: true,
      collectionDay: true,
      pickupWindow: true,
      trucks: {
        select: { code: true, driverName: true, plateNumber: true, status: true },
        take: 1,
      },
    },
  },
  plan: { select: { name: true, monthlyRate: true } },
  bills: {
    orderBy: { billingMonth: "desc" as const },
    take: 1,
    select: { id: true, status: true, amount: true, dueDate: true },
  },
} as const;

export function search(companyId: string, filters: CustomerFilters) {
  return db.customer.findMany({
    where: {
      companyId,
      ...(filters.areaId ? { areaId: filters.areaId } : {}),
      ...(filters.status === "active" ? { isActive: true } : {}),
      ...(filters.status === "inactive" ? { isActive: false } : {}),
      ...(filters.q
        ? {
            OR: [
              { name: { contains: filters.q, mode: "insensitive" as const } },
              { whatsappNumber: { contains: filters.q } },
            ],
          }
        : {}),
    },
    include: withNames,
    orderBy: { name: "asc" },
    take: 500,
  });
}

export function findById(companyId: string, id: string) {
  return db.customer.findFirst({ where: { id, companyId } });
}

export function listWhatsappNumbers(companyId: string) {
  return db.customer.findMany({
    where: { companyId },
    select: { whatsappNumber: true },
  });
}

export function createMany(companyId: string, rows: CustomerData[]) {
  return db.customer.createMany({
    data: rows.map((row) => ({ companyId, ...row })),
  });
}

export function findStatementData(companyId: string, id: string) {
  return db.customer.findFirst({
    where: { id, companyId },
    include: {
      company: { select: { name: true } },
      area: { select: { name: true, collectionDay: true } },
      plan: { select: { name: true, monthlyRate: true } },
      bills: {
        orderBy: { billingMonth: "desc" },
        include: {
          payments: {
            orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
            include: {
              recordedBy: { select: { name: true } },
            },
          },
        },
      },
    },
  });
}

export function create(companyId: string, data: CustomerData) {
  return db.customer.create({ data: { companyId, ...data }, include: withNames });
}

export function update(id: string, data: CustomerData) {
  return db.customer.update({ where: { id }, data, include: withNames });
}
