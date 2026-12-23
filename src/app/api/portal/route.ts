import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/apiHelpers";
import { getResidentPortalData } from "@/services/portalService";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const data = await getResidentPortalData({
      customerId: params.get("customerId") ?? undefined,
      areaId: params.get("areaId") ?? undefined,
    });
    return NextResponse.json(data);
  } catch (error) {
    return errorResponse(error);
  }
}
