import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { listBillsDueSoon } from "@/services/dueService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.due);
    const rawDays = request.nextUrl.searchParams.get("days");
    const parsedDays = rawDays ? Number(rawDays) : 5;
    const days = Number.isFinite(parsedDays) ? parsedDays : 5;
    const result = await listBillsDueSoon(session.companyId, days);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
