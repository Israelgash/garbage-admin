import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { optimizeCompanyRoutes } from "@/services/fleetService";

export async function POST() {
  try {
    const session = await requireSession(ROUTES.areas);
    const fleet = await optimizeCompanyRoutes(session.companyId);
    return NextResponse.json(fleet);
  } catch (error) {
    return errorResponse(error);
  }
}
