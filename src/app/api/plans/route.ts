import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { createPlan, listPlans } from "@/services/planService";

export async function GET() {
  try {
    const session = await requireSession(ROUTES.plans);
    const plans = await listPlans(session.companyId);
    return NextResponse.json({ plans });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.plans);
    const body = await request.json().catch(() => null);
    const plan = await createPlan(session.companyId, body);
    return NextResponse.json({ plan }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
