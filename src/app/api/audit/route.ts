import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { getAuditTrail } from "@/services/auditService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.audit);
    const params = request.nextUrl.searchParams;
    const data = await getAuditTrail(session.companyId, {
      type: params.get("type") ?? "all",
      actorId: params.get("actorId") ?? "",
    });
    return NextResponse.json(data);
  } catch (error) {
    return errorResponse(error);
  }
}
