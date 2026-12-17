import {
  addUtcDays,
  diffUtcDays,
  formatDateOnly,
  startOfUtcDay,
} from "@/lib/dates";
import { roundMoney } from "@/lib/money";
import * as billRepository from "@/repositories/billRepository";
import { serializeBill } from "@/services/billService";

export async function listBillsDueSoon(
  companyId: string,
  days = 5,
  referenceDate: Date = new Date(),
) {
  const safeDays = Math.max(0, Math.min(30, Math.floor(days)));
  const startDate = startOfUtcDay(referenceDate);
  const endDate = addUtcDays(startDate, safeDays);

  const rows = await billRepository.listDueInWindow(companyId, startDate, endDate);

  const bills = rows.map((row) => {
    const base = serializeBill(row);
    const daysUntilDue = diffUtcDays(startDate, row.dueDate);
    return {
      ...base,
      daysUntilDue,
      isActive: row.customer.isActive,
      optedOut: row.customer.optedOut,
      eligibleForReminder: row.customer.isActive && !row.customer.optedOut,
    };
  });

  const summary = bills.reduce(
    (acc, bill) => {
      acc.totalBills += 1;
      acc.totalBalance = roundMoney(acc.totalBalance + bill.balance);
      if (bill.eligibleForReminder) acc.eligibleCount += 1;
      if (bill.optedOut) acc.optedOutCount += 1;
      return acc;
    },
    {
      totalBills: 0,
      totalBalance: 0,
      eligibleCount: 0,
      optedOutCount: 0,
    },
  );

  return {
    windowStart: formatDateOnly(startDate),
    windowEnd: formatDateOnly(endDate),
    days: safeDays,
    summary,
    bills,
  };
}
