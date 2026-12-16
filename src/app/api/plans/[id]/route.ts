import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { updatePlan } from "@/services/planService";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(ROUTES.plans);
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const plan = await updatePlan(session.companyId, id, body);
    return NextResponse.json({ plan });
  } catch (error) {
    return errorResponse(error);
  }
}
