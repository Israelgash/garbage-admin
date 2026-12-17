import {
  addUtcDays,
  currentMonthKey,
  formatMonthLabel,
  parseBillingMonth,
  startOfUtcDay,
} from "@/lib/dates";
import { roundMoney } from "@/lib/money";
import * as dashboardRepository from "@/repositories/dashboardRepository";

export async function getDashboardStats(companyId: string) {
  const monthKey = currentMonthKey();
  const billingMonth = parseBillingMonth(monthKey)!;
  const todayStart = startOfUtcDay(new Date());
  const dueWindowEnd = addUtcDays(todayStart, 5);

  const [activeCustomers, totalCustomers, monthBills, dueSoonCount, overdueCount] =
    await dashboardRepository.getDashboardSnapshot(
      companyId,
      billingMonth,
      todayStart,
      dueWindowEnd,
    );

  let billedThisMonth = 0;
  let collectedThisMonth = 0;
  for (const bill of monthBills) {
    billedThisMonth += Number(bill.amount);
    for (const payment of bill.payments) {
      collectedThisMonth += Number(payment.amount);
    }
  }

  billedThisMonth = roundMoney(billedThisMonth);
  collectedThisMonth = roundMoney(collectedThisMonth);
  const outstandingThisMonth = roundMoney(Math.max(0, billedThisMonth - collectedThisMonth));

  return {
    monthKey,
    monthLabel: formatMonthLabel(monthKey),
    activeCustomers,
    inactiveCustomers: Math.max(0, totalCustomers - activeCustomers),
    totalCustomers,
    billedThisMonth,
    collectedThisMonth,
    outstandingThisMonth,
    dueSoonCount,
    overdueCount,
  };
}
