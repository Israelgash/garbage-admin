import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { CUSTOMER_EDIT_ROLES, ROUTES } from "@/lib/roles";

const STATUSES = ["PENDING_ACTIVATION", "ACTIVE", "SUSPENDED", "DEACTIVATED"] as const;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(ROUTES.customers, CUSTOMER_EDIT_ROLES);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const status = typeof body?.status === "string" ? body.status : "";
    if (!STATUSES.includes(status as typeof STATUSES[number])) {
      return NextResponse.json({ error: "Invalid portal status." }, { status: 400 });
    }
    const customer = await db.customer.findFirst({ where: { id, companyId: session.companyId } });
    if (!customer) return NextResponse.json({ error: "Customer not found." }, { status: 404 });

    await db.$transaction(async (tx) => {
      await tx.customer.update({ where: { id }, data: { portalStatus: status as typeof STATUSES[number] } });
      if (status !== "ACTIVE") {
        // Revoke outstanding invitations when suspending/deactivating/resetting.
        await tx.customerPortalInvitation.updateMany({
          where: { customerId: id, usedAt: null, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
