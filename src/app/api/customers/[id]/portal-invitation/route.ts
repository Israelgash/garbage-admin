import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { CUSTOMER_EDIT_ROLES, ROUTES } from "@/lib/roles";
import { createPortalInvitation, revokePortalInvitations } from "@/lib/portalInvitations";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(ROUTES.customers, CUSTOMER_EDIT_ROLES);
    const { id } = await context.params;
    const result = await createPortalInvitation({ companyId: session.companyId, customerId: id, createdById: session.userId });
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "";
    const activationPath = `/portal/activate?token=${encodeURIComponent(result.token)}`;
    return NextResponse.json({
      ok: true,
      activationPath,
      activationUrl: baseUrl ? `${baseUrl}${activationPath}` : activationPath,
      expiresAt: result.expiresAt,
      customerCode: result.customerCode,
      customerName: result.customerName,
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(ROUTES.customers, CUSTOMER_EDIT_ROLES);
    const { id } = await context.params;
    await revokePortalInvitations({ companyId: session.companyId, customerId: id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
