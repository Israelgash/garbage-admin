import { db } from "@/lib/db";

export function listActiveByCompany(companyId: string) {
  return db.plan.findMany({
    where: { companyId, isActive: true },
    orderBy: { name: "asc" },
  });
}

export function findById(companyId: string, id: string) {
  return db.plan.findFirst({ where: { id, companyId } });
}
