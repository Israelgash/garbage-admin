import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { runMonthlyBillRun } from "@/services/billService";

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.bills);
    const body = await request.json().catch(() => null);
    const result = await runMonthlyBillRun(session.companyId, session.userId, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
