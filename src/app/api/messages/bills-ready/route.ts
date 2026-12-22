import { NextResponse } from "next/server";
import { errorResponse, requireAnyRouteSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { sendBillsReadyNotices } from "@/services/messagingService";

export async function POST(request: Request) {
  try {
    const session = await requireAnyRouteSession([ROUTES.bills, ROUTES.messages]);
    const body = (await request.json().catch(() => null)) as { billingMonth?: unknown } | null;
    const billingMonth = typeof body?.billingMonth === "string" ? body.billingMonth : "";
    const result = await sendBillsReadyNotices(session.companyId, session.userId, billingMonth);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
