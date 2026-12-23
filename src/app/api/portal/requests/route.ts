import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/apiHelpers";
import { createResidentServiceRequest } from "@/services/portalService";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const created = await createResidentServiceRequest(body);
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
