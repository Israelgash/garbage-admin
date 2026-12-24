import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCustomerSession } from "@/lib/getCustomerSession";
import { normalizeWhatsappNumber } from "@/lib/phone";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const customer = await db.customer.findFirst({
    where: { id: session.customerId, companyId: session.companyId },
    include: { area: { select: { name: true, collectionDay: true } }, plan: { select: { name: true, monthlyRate: true } } },
  });
  if (!customer) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json({ customer });
}

export async function PUT(request: Request) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const phoneNumber = typeof body?.phoneNumber === "string" ? body.phoneNumber.trim() : "";
  const whatsappNumberRaw = typeof body?.whatsappNumber === "string" ? body.whatsappNumber.trim() : "";

  const whatsappNumber = whatsappNumberRaw ? normalizeWhatsappNumber(whatsappNumberRaw) : null;
  if (whatsappNumberRaw && !whatsappNumber) {
    return NextResponse.json({ error: "Enter a valid WhatsApp number with country code." }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  await db.customer.update({
    where: { id: session.customerId },
    data: {
      email: email || null,
      phoneNumber: phoneNumber || null,
      ...(whatsappNumber ? { whatsappNumber } : {}),
    },
  });

  return NextResponse.json({ ok: true });
}
