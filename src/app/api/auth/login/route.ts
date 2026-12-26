import { NextResponse } from "next/server";
import { login } from "@/services/authService";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/session";
import { STRINGS } from "@/lib/strings";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ error: STRINGS.login.missingFields }, { status: 400 });
    }

    const result = await login(email, password);
    if (!result) {
      return NextResponse.json({ error: STRINGS.login.invalid }, { status: 401 });
    }

    const response = NextResponse.json({ name: result.user.name, role: result.user.role });
    response.cookies.set(SESSION_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return response;
  } catch (error) {
    console.error("Login failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: STRINGS.login.serverError }, { status: 500 });
  }
}
