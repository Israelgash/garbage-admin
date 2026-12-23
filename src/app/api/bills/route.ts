import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { listBills } from "@/services/billService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.bills);
    const params = request.nextUrl.searchParams;
    const result = await listBills(session.companyId, {
      month: params.get("month") ?? "",
      status: params.get("status") ?? "",
      areaId: params.get("areaId") ?? "",
      q: params.get("q") ?? "",
      dueSoon: params.get("dueSoon") === "1",
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
