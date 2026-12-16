import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { updateArea } from "@/services/areaService";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(ROUTES.areas);
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const area = await updateArea(session.companyId, id, body);
    return NextResponse.json({ area });
  } catch (error) {
    return errorResponse(error);
  }
}
