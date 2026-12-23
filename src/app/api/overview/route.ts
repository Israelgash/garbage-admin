import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { getOperationsOverview } from "@/services/overviewService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.dashboard);
    const params = request.nextUrl.searchParams;
    const overview = await getOperationsOverview(session.companyId, {
      areaId: params.get("areaId") ?? undefined,
      q: params.get("q") ?? undefined,
    });
    return NextResponse.json(overview);
  } catch (error) {
    return errorResponse(error);
  }
}
