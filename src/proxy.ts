import { NextRequest, NextResponse } from "next/server";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";
import { canAccess, ROUTES } from "@/lib/roles";

// Runs before a page opens: no login -> login page; wrong role -> dashboard.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await readSessionToken(token) : null;

  if (!session) {
    return NextResponse.redirect(new URL(ROUTES.login, request.url));
  }

  if (pathname !== ROUTES.home && !canAccess(session.role, pathname)) {
    return NextResponse.redirect(new URL(ROUTES.dashboard + "?denied=1", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/customers/:path*",
    "/areas/:path*",
    "/plans/:path*",
    "/bills/:path*",
    "/due/:path*",
    "/payments/:path*",
    "/finance/:path*",
    "/messages/:path*",
    "/support/:path*",
    "/audit/:path*",
    "/users/:path*",
  ],
};
