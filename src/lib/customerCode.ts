import { db } from "@/lib/db";

/**
 * Generates a concurrency-safe customer code like CC-2026-000123.
 * Uses a Postgres sequence (created in the customer_portal migration).
 */
export async function generateCustomerCode(): Promise<string> {
  const year = new Date().getFullYear();
  const rows = await db.$queryRaw<Array<{ nextval: bigint | number | string }>>`
    SELECT nextval('customer_code_seq') AS nextval
  `;
  const raw = rows[0]?.nextval;
  const n = typeof raw === "bigint" ? Number(raw) : Number(raw ?? 0);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error("Failed to generate customer code sequence value");
  }
  return `CC-${year}-${String(n).padStart(6, "0")}`;
}

export function formatCustomerCodeForDisplay(code: string | null | undefined): string {
  return code?.trim() || "—";
}
