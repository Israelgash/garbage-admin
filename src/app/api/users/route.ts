import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { createStaffUser, listCompanyUsers } from "@/services/userService";

export async function GET() {
  try {
    const session = await requireSession(ROUTES.users);
    const users = await listCompanyUsers(session.companyId);
    return NextResponse.json({ users, currentUserId: session.userId });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.users);
    const body = await request.json().catch(() => null);
    const user = await createStaffUser(session.companyId, body);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
