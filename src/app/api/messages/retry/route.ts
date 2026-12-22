import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { retryMessage } from "@/services/messagingService";

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.messages);
    const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
    const id = typeof body?.id === "string" ? body.id : "";
    const result = await retryMessage(session.companyId, id);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
