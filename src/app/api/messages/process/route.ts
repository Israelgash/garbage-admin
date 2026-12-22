import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { processMessageQueue } from "@/services/messageQueueService";

export async function POST() {
  try {
    const session = await requireSession(ROUTES.messages);
    const result = await processMessageQueue({ companyId: session.companyId, limit: 50 });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
