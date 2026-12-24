import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCustomerSession } from "@/lib/getCustomerSession";

const CATEGORIES = ["MISSED_COLLECTION","SERVICE_COMPLAINT","BILLING_ENQUIRY","PAYMENT_ENQUIRY","GENERAL"] as const;

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const tickets = await db.supportTicket.findMany({
    where: { customerId: session.customerId, companyId: session.companyId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ tickets });
}

export async function POST(request: Request) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const category = typeof body?.category === "string" ? body.category : "";
  const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  if (!CATEGORIES.includes(category as typeof CATEGORIES[number])) return NextResponse.json({ error: "Choose a valid category." }, { status: 400 });
  if (!subject) return NextResponse.json({ error: "Subject is required." }, { status: 400 });
  if (!description) return NextResponse.json({ error: "Description is required." }, { status: 400 });

  const ticket = await db.supportTicket.create({
    data: { companyId: session.companyId, customerId: session.customerId, category: category as typeof CATEGORIES[number], subject, description },
  });
  return NextResponse.json({ ticket }, { status: 201 });
}
