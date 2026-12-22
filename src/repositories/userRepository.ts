import type { Role } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

// Data access only: no passwords checked, no rules here.
export async function findActiveUserByEmail(email: string) {
  return db.user.findFirst({ where: { email, isActive: true } });
}

export function listByCompany(companyId: string) {
  return db.user.findMany({
    where: { companyId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: [{ name: "asc" }],
  });
}

export function findByEmail(email: string) {
  return db.user.findUnique({ where: { email } });
}

export function findById(companyId: string, id: string) {
  return db.user.findFirst({ where: { id, companyId } });
}

export function createUser(data: {
  companyId: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}) {
  return db.user.create({
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export function setActive(id: string, isActive: boolean) {
  return db.user.update({
    where: { id },
    data: { isActive },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });
}
