import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCustomerSession } from "@/lib/getCustomerSession";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const notifications = await db.customerNotification.findMany({
    where: { customerId: session.customerId, companyId: session.companyId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ notifications });
}

export async function POST() {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  await db.customerNotification.updateMany({
    where: { customerId: session.customerId, companyId: session.companyId, readAt: null },
    data: { readAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
