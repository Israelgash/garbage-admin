import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { listPaymentsAndOpenBills, recordPayment } from "@/services/paymentService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.payments);
    const params = request.nextUrl.searchParams;
    const result = await listPaymentsAndOpenBills(session.companyId, {
      method: params.get("method") ?? "",
      q: params.get("q") ?? "",
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.payments);
    const body = await request.json().catch(() => null);
    const result = await recordPayment(session.companyId, session.userId, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
