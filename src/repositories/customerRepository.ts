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
  phoneNumber?: string | null;
  email?: string | null;
  address: string;
  areaId: string;
  planId: string;
  isActive: boolean;
  optedOut?: boolean;
  portalStatus?: "PENDING_ACTIVATION" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
};

const withNames = {
  area: { select: { name: true } },
  plan: { select: { name: true } },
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

export function createMany(
  companyId: string,
  rows: (CustomerData & { customerCode: string })[],
) {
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

export function create(companyId: string, data: CustomerData & { customerCode: string }) {
  return db.customer.create({ data: { companyId, ...data }, include: withNames });
}

export function update(id: string, data: CustomerData) {
  return db.customer.update({ where: { id }, data, include: withNames });
}
