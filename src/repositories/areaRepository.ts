import { db } from "@/lib/db";
import type { Weekday } from "@/lib/weekdays";

// Data access only. Every query is limited to one company.
type AreaData = { name: string; collectionDay: Weekday };

export function listByCompany(companyId: string) {
  return db.area.findMany({ where: { companyId }, orderBy: { name: "asc" } });
}

export function findById(companyId: string, id: string) {
  return db.area.findFirst({ where: { id, companyId } });
}

export function findByName(companyId: string, name: string) {
  return db.area.findFirst({ where: { companyId, name } });
}

export function create(companyId: string, data: AreaData) {
  return db.area.create({ data: { companyId, ...data } });
}

export function update(id: string, data: AreaData) {
  return db.area.update({ where: { id }, data });
}
