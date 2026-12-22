import { NextRequest, NextResponse } from "next/server";
import { processMessageQueue } from "@/services/messageQueueService";
import { runDueDateReminders } from "@/services/messagingService";

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return process.env.NODE_ENV !== "production";
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reminders = await runDueDateReminders({ days: 5 });
  const queue = await processMessageQueue({ limit: 100 });
  return NextResponse.json({ ok: true, reminders, queue });
}

export async function POST(request: NextRequest) {
  return GET(request);
}
