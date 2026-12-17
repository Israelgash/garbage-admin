import { db } from "@/lib/db";

export type PlanData = {
  name: string;
  monthlyRate: number;
  isActive: boolean;
};

export function listByCompany(companyId: string) {
  return db.plan.findMany({
    where: { companyId },
    orderBy: { name: "asc" },
  });
}

export function listActiveByCompany(companyId: string) {
  return db.plan.findMany({
    where: { companyId, isActive: true },
    orderBy: { name: "asc" },
  });
}

export function findById(companyId: string, id: string) {
  return db.plan.findFirst({ where: { id, companyId } });
}

export function findByName(companyId: string, name: string) {
  return db.plan.findFirst({
    where: { companyId, name: { equals: name, mode: "insensitive" } },
  });
}

export function create(companyId: string, data: PlanData) {
  return db.plan.create({ data: { companyId, ...data } });
}

export function update(id: string, data: PlanData) {
  return db.plan.update({ where: { id }, data });
}
