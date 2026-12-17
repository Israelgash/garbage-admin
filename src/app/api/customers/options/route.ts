import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { getCustomerOptions } from "@/services/customerService";

// The areas and plans that fill the dropdowns on the customers page.
export async function GET() {
  try {
    const session = await requireSession(ROUTES.customers);
    return NextResponse.json(await getCustomerOptions(session.companyId));
  } catch (error) {
    return errorResponse(error);
  }
}
