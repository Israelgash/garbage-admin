import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { createArea, listAreas } from "@/services/areaService";

export async function GET() {
  try {
    const session = await requireSession(ROUTES.areas);
    const areas = await listAreas(session.companyId);
    return NextResponse.json({ areas });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.areas);
    const body = await request.json().catch(() => null);
    const area = await createArea(session.companyId, body);
    return NextResponse.json({ area }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
