import bcrypt from "bcryptjs";
import type { Role } from "@/generated/prisma/enums";
import { AppError } from "@/lib/errors";
import { isRoleName } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import * as userRepository from "@/repositories/userRepository";

export function listCompanyUsers(companyId: string) {
  return userRepository.listByCompany(companyId);
}

export async function createStaffUser(companyId: string, input: unknown) {
  const data = (input ?? {}) as Record<string, unknown>;
  const errors = STRINGS.users.errors;

  const name = typeof data.name === "string" ? data.name.trim() : "";
  if (!name) throw new AppError(errors.nameRequired, 400);

  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(errors.emailInvalid, 400);
  }

  const password = typeof data.password === "string" ? data.password : "";
  if (password.length < 8) {
    throw new AppError(errors.passwordTooShort, 400);
  }

  if (!isRoleName(data.role)) {
    throw new AppError(errors.roleInvalid, 400);
  }

  const existing = await userRepository.findByEmail(email);
  if (existing) throw new AppError(errors.duplicateEmail, 409);

  const passwordHash = await bcrypt.hash(password, 10);
  return userRepository.createUser({
    companyId,
    name,
    email,
    passwordHash,
    role: data.role as Role,
  });
}

export async function toggleStaffUserActive(
  companyId: string,
  actingUserId: string,
  targetUserId: string,
  isActive: boolean,
) {
  const existing = await userRepository.findById(companyId, targetUserId);
  if (!existing) throw new AppError(STRINGS.users.errors.notFound, 404);
  if (existing.id === actingUserId && !isActive) {
    throw new AppError(STRINGS.users.errors.cannotDeactivateSelf, 400);
  }
  return userRepository.setActive(existing.id, isActive);
}
