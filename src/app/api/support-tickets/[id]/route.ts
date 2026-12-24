import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";

const STATUSES = ["SUBMITTED","UNDER_REVIEW","IN_PROGRESS","RESOLVED","CLOSED"] as const;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(ROUTES.support);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const status = typeof body?.status === "string" ? body.status : "";
    const adminNotes = typeof body?.adminNotes === "string" ? body.adminNotes.trim() : undefined;
    if (!STATUSES.includes(status as typeof STATUSES[number])) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    const existing = await db.supportTicket.findFirst({ where: { id, companyId: session.companyId } });
    if (!existing) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    const ticket = await db.supportTicket.update({ where: { id }, data: { status: status as typeof STATUSES[number], ...(adminNotes !== undefined ? { adminNotes } : {}) } });
    return NextResponse.json({ ticket });
  } catch (e) {
    return errorResponse(e);
  }
}
