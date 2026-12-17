import { db } from "@/lib/db";

export function getDashboardSnapshot(
  companyId: string,
  billingMonth: Date,
  todayStart: Date,
  dueWindowEnd: Date,
) {
  return Promise.all([
    db.customer.count({ where: { companyId, isActive: true } }),
    db.customer.count({ where: { companyId } }),
    db.bill.findMany({
      where: { companyId, billingMonth },
      select: {
        amount: true,
        payments: { select: { amount: true } },
      },
    }),
    db.bill.count({
      where: {
        companyId,
        status: { in: ["UNPAID", "PART_PAID"] },
        dueDate: { gte: todayStart, lte: dueWindowEnd },
      },
    }),
    db.bill.count({
      where: {
        companyId,
        status: { in: ["UNPAID", "PART_PAID"] },
        dueDate: { lt: todayStart },
      },
    }),
  ]);
}
