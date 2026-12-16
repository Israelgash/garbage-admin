import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { sendTestTemplateMessage } from "@/services/whatsappService";

export async function POST(request: Request) {
  try {
    await requireSession(ROUTES.messages);
    const body = await request.json().catch(() => null);
    const result = await sendTestTemplateMessage(body);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
