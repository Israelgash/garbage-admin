import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createCustomerSessionToken, CUSTOMER_SESSION_COOKIE, CUSTOMER_SESSION_MAX_AGE_SECONDS } from "@/lib/customerSession";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const customerCode = typeof body?.customerCode === "string" ? body.customerCode.trim().toUpperCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!customerCode || !password) {
      return NextResponse.json({ error: "Enter your Customer ID and password." }, { status: 400 });
    }

    const customer = await db.customer.findFirst({
      where: { customerCode },
      include: { portalAccount: true },
    });

    // Generic message to avoid account enumeration.
    const invalid = () => NextResponse.json({ error: "Invalid Customer ID or password." }, { status: 401 });

    if (!customer || !customer.portalAccount?.passwordHash) return invalid();
    if (customer.portalStatus !== "ACTIVE" || !customer.isActive) {
      return NextResponse.json({ error: "This portal account is not active. Please contact CleanCity." }, { status: 403 });
    }

    const ok = await bcrypt.compare(password, customer.portalAccount.passwordHash);
    if (!ok) return invalid();

    await db.customerPortalAccount.update({
      where: { id: customer.portalAccount.id },
      data: { lastLoginAt: new Date() },
    }).catch(() => {});

    const token = await createCustomerSessionToken({
      customerId: customer.id,
      companyId: customer.companyId,
      customerCode: customer.customerCode,
      name: customer.name,
    });

    const response = NextResponse.json({ ok: true, name: customer.name });
    response.cookies.set(CUSTOMER_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: CUSTOMER_SESSION_MAX_AGE_SECONDS,
    });
    return response;
  } catch (error) {
    console.error("Customer portal login failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Login service is unavailable right now. Please try again in a moment." }, { status: 500 });
  }
}
