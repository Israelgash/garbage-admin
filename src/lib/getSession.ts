import { cookies } from "next/headers";
import { readSessionToken, SESSION_COOKIE, type SessionData } from "@/lib/session";

// For server pages: who is logged in right now?
export async function getSession(): Promise<SessionData | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? readSessionToken(token) : null;
}
