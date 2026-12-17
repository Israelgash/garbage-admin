import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Public health check used to verify the deployed app and database connection.
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed:", error);
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
