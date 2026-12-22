import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { getSession } from "@/lib/getSession";
import { canAccess, type RoleName } from "@/lib/roles";
import type { SessionData } from "@/lib/session";
import { STRINGS } from "@/lib/strings";

// API routes are not covered by the page guard, so every route checks for itself:
// logged in, allowed to use the page this data belongs to, and (for changes)
// holding one of the roles that may change it.
export async function requireSession(
  pagePath: string,
  roles?: RoleName[],
): Promise<SessionData> {
  const session = await getSession();
  if (!session) throw new AppError(STRINGS.errors.notLoggedIn, 401);
  if (!canAccess(session.role, pagePath)) throw new AppError(STRINGS.errors.forbidden, 403);
  if (roles && !roles.includes(session.role)) throw new AppError(STRINGS.errors.forbidden, 403);
  return session;
}

export async function requireAnyRouteSession(pagePaths: string[]): Promise<SessionData> {
  const session = await getSession();
  if (!session) throw new AppError(STRINGS.errors.notLoggedIn, 401);
  if (!pagePaths.some((path) => canAccess(session.role, path))) {
    throw new AppError(STRINGS.errors.forbidden, 403);
  }
  return session;
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: STRINGS.errors.server }, { status: 500 });
}
