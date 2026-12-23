import type { ReactNode } from "react";
import AppShell from "@/components/layout/AppShell";
import { addUtcDays, startOfUtcDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { getSession } from "@/lib/getSession";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session) return null;

  const today = startOfUtcDay(new Date());
  const inFiveDays = addUtcDays(today, 5);

  const [pendingDueCount, openRequestsCount] = await Promise.all([
    db.bill.count({
      where: {
        companyId: session.companyId,
        status: { in: ["UNPAID", "PART_PAID"] },
        dueDate: { gte: today, lte: inFiveDays },
      },
    }),
    db.serviceRequest.count({
      where: {
        companyId: session.companyId,
        status: { in: ["OPEN", "SCHEDULED"] },
      },
    }),
  ]);

  return (
    <AppShell
      userName={session.name}
      userRole={session.role}
      pendingDueCount={pendingDueCount}
      openRequestsCount={openRequestsCount}
    >
      {children}
    </AppShell>
  );
}
