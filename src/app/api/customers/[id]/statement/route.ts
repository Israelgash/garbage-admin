import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { getCustomerStatement } from "@/services/statementService";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(ROUTES.customers);
    const { id } = await params;
    const statement = await getCustomerStatement(session.companyId, id);
    return NextResponse.json(statement);
  } catch (error) {
    return errorResponse(error);
  }
}
