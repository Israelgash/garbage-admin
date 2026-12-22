import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { toggleStaffUserActive } from "@/services/userService";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(ROUTES.users);
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as { isActive?: unknown } | null;
    const isActive = typeof body?.isActive === "boolean" ? body.isActive : true;
    const user = await toggleStaffUserActive(session.companyId, session.userId, id, isActive);
    return NextResponse.json({ user });
  } catch (error) {
    return errorResponse(error);
  }
}
