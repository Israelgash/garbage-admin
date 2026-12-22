import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { previewRecipients } from "@/services/messagingService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.messages);
    const params = request.nextUrl.searchParams;
    const result = await previewRecipients(session.companyId, {
      mode: params.get("mode") ?? "area",
      customerId: params.get("customerId") ?? undefined,
      areaId: params.get("areaId") ?? undefined,
      month: params.get("month") ?? undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
