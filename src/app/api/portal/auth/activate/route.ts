import { NextResponse } from "next/server";
import { activatePortalAccount } from "@/lib/portalInvitations";
import { createCustomerSessionToken, CUSTOMER_SESSION_COOKIE, CUSTOMER_SESSION_MAX_AGE_SECONDS } from "@/lib/customerSession";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const customerCode = typeof body?.customerCode === "string" ? body.customerCode : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

  if (!token || !customerCode || !password) {
    return NextResponse.json({ error: "Enter your customer ID and a new password." }, { status: 400 });
  }
  if (password !== confirmPassword) {
    return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
  }

  try {
    const result = await activatePortalAccount({ token, customerCode, password });
    const sessionToken = await createCustomerSessionToken({
      customerId: result.customerId,
      companyId: result.companyId,
      customerCode: result.customerCode,
      name: result.name,
    });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(CUSTOMER_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: CUSTOMER_SESSION_MAX_AGE_SECONDS,
    });
    return response;
  } catch (e: unknown) {
    const err = e as { message?: string; status?: number };
    return NextResponse.json({ error: err?.message ?? "Activation failed." }, { status: err?.status ?? 400 });
  }
}
