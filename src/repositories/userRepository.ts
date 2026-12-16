import { db } from "@/lib/db";

// Data access only: no passwords checked, no rules here.
export async function findActiveUserByEmail(email: string) {
  return db.user.findFirst({ where: { email, isActive: true } });
}
