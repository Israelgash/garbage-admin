import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { getMessagingOverview, queueAndSendNotice } from "@/services/messagingService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.messages);
    const params = request.nextUrl.searchParams;
    const overview = await getMessagingOverview(session.companyId, {
      customerId: params.get("customerId") ?? "",
      batchId: params.get("batchId") ?? "",
      status: params.get("status") ?? "",
      type: params.get("type") ?? "",
    });
    return NextResponse.json(overview);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.messages);
    const body = await request.json().catch(() => null);
    const result = await queueAndSendNotice(session.companyId, session.userId, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
