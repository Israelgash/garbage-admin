import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { runDueDateReminders } from "@/services/messagingService";

export async function POST() {
  try {
    const session = await requireSession(ROUTES.due);
    const result = await runDueDateReminders({
      companyId: session.companyId,
      userId: session.userId,
      days: 5,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
