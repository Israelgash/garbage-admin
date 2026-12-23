import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { getFleetOverview } from "@/services/fleetService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.areas);
    const areaId = request.nextUrl.searchParams.get("areaId") ?? undefined;
    const fleet = await getFleetOverview(session.companyId, areaId || undefined);
    return NextResponse.json(fleet);
  } catch (error) {
    return errorResponse(error);
  }
}
