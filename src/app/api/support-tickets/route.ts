import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";

export async function GET() {
  try {
    const session = await requireSession(ROUTES.support);
    const tickets = await db.supportTicket.findMany({
      where: { companyId: session.companyId },
      include: { customer: { select: { name: true, customerCode: true, whatsappNumber: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ tickets });
  } catch (e) {
    return errorResponse(e);
  }
}
