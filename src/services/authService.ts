import bcrypt from "bcryptjs";
import { findActiveUserByEmail } from "@/repositories/userRepository";
import { createSessionToken, type SessionData } from "@/lib/session";

export type LoginResult = { token: string; user: SessionData };

// Business rule: right email + right password = a signed session. Otherwise null.
export async function login(email: string, password: string): Promise<LoginResult | null> {
  const user = await findActiveUserByEmail(email.trim().toLowerCase());
  if (!user) return null;

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) return null;

  const session: SessionData = {
    userId: user.id,
    companyId: user.companyId,
    name: user.name,
    role: user.role,
  };
  return { token: await createSessionToken(session), user: session };
}
