import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";

const INVITE_HOURS = 72;

export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateInviteToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export async function createPortalInvitation(params: { companyId: string; customerId: string; createdById: string }) {
  const customer = await db.customer.findFirst({ where: { id: params.customerId, companyId: params.companyId } });
  if (!customer) throw new AppError("Customer not found.", 404);

  const token = generateInviteToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + INVITE_HOURS * 60 * 60 * 1000);

  await db.customerPortalInvitation.create({
    data: {
      customerId: customer.id,
      tokenHash,
      expiresAt,
      createdById: params.createdById,
    },
  });

  return { token, expiresAt, customerId: customer.id, customerCode: customer.customerCode, customerName: customer.name };
}

export async function revokePortalInvitations(params: { companyId: string; customerId: string }) {
  const customer = await db.customer.findFirst({ where: { id: params.customerId, companyId: params.companyId } });
  if (!customer) throw new AppError("Customer not found.", 404);
  await db.customerPortalInvitation.updateMany({
    where: { customerId: customer.id, usedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function activatePortalAccount(input: { token: string; customerCode: string; password: string }) {
  const token = input.token.trim();
  const customerCode = input.customerCode.trim().toUpperCase();
  const password = input.password;
  if (!token || !customerCode || !password) throw new AppError("Missing activation details.", 400);
  if (password.length < 8) throw new AppError("Password must be at least 8 characters.", 400);

  const tokenHash = hashToken(token);
  const now = new Date();

  return db.$transaction(async (tx) => {
    const invite = await tx.customerPortalInvitation.findUnique({
      where: { tokenHash },
      include: { customer: true },
    });

    if (!invite) throw new AppError("This invitation link is invalid.", 400);
    if (invite.usedAt) throw new AppError("This invitation link has already been used.", 400);
    if (invite.revokedAt) throw new AppError("This invitation link has been revoked.", 400);
    if (invite.expiresAt <= now) throw new AppError("This invitation link has expired.", 400);
    if (invite.customer.customerCode !== customerCode) throw new AppError("Customer ID does not match this invitation.", 400);
    if (!invite.customer.isActive) throw new AppError("This customer account is inactive. Contact CleanCity.", 403);

    const passwordHash = await bcrypt.hash(password, 12);

    await tx.customerPortalAccount.upsert({
      where: { customerId: invite.customerId },
      update: { passwordHash, activatedAt: now },
      create: { customerId: invite.customerId, passwordHash, activatedAt: now },
    });

    await tx.customerPortalInvitation.update({
      where: { id: invite.id },
      data: { usedAt: now },
    });

    // Revoke any other outstanding invitations for this customer.
    await tx.customerPortalInvitation.updateMany({
      where: { customerId: invite.customerId, id: { not: invite.id }, usedAt: null, revokedAt: null },
      data: { revokedAt: now },
    });

    await tx.customer.update({
      where: { id: invite.customerId },
      data: { portalStatus: "ACTIVE" },
    });

    return { customerId: invite.customerId, companyId: invite.customer.companyId, customerCode: invite.customer.customerCode, name: invite.customer.name };
  });
}
