import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { CUSTOMER_EDIT_ROLES, ROUTES } from "@/lib/roles";
import { updateCustomer } from "@/services/customerService";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(ROUTES.customers, CUSTOMER_EDIT_ROLES);
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const customer = await updateCustomer(session.companyId, id, body);
    return NextResponse.json({ customer });
  } catch (error) {
    return errorResponse(error);
  }
}
