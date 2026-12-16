import { SignJWT, jwtVerify } from "jose";
import { isRoleName, type RoleName } from "@/lib/roles";

export const SESSION_COOKIE = "session";
const SESSION_HOURS = 8;
export const SESSION_MAX_AGE_SECONDS = SESSION_HOURS * 60 * 60;

export type SessionData = {
  userId: string;
  companyId: string;
  name: string;
  role: RoleName;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(data: SessionData): Promise<string> {
  return new SignJWT(data)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(SESSION_HOURS + "h")
    .sign(secretKey());
}

// Returns the session if the token is genuine and not expired, otherwise null.
export async function readSessionToken(token: string): Promise<SessionData | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.companyId !== "string" ||
      typeof payload.name !== "string" ||
      !isRoleName(payload.role)
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      companyId: payload.companyId,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}
