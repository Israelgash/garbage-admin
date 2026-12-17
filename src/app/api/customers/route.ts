import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { CUSTOMER_EDIT_ROLES, ROUTES, canEditCustomers } from "@/lib/roles";
import { createCustomer, listCustomers } from "@/services/customerService";

export async function GET(request: Request) {
  try {
    const session = await requireSession(ROUTES.customers);
    const params = new URL(request.url).searchParams;
    const customers = await listCustomers(session.companyId, {
      q: params.get("q") ?? "",
      areaId: params.get("areaId") ?? "",
      status: params.get("status") ?? "active",
    });
    return NextResponse.json({ customers, canEdit: canEditCustomers(session.role) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.customers, CUSTOMER_EDIT_ROLES);
    const body = await request.json().catch(() => null);
    const customer = await createCustomer(session.companyId, body);
    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
