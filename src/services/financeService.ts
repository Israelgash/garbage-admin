import { formatDateOnly, parseBillingMonth } from "@/lib/dates";
import { roundMoney } from "@/lib/money";
import * as areaRepository from "@/repositories/areaRepository";
import * as billRepository from "@/repositories/billRepository";
import { serializeBill, type BillRowDto } from "@/services/billService";

export type FinanceBucket = "all" | "paid" | "unpaid" | "overdue";

export type FinanceBillDto = BillRowDto & {
  isOverdue: boolean;
};

export type AreaBreakdownDto = {
  areaId: string;
  areaName: string;
  billCount: number;
  billed: number;
  collected: number;
  outstanding: number;
  overdueAmount: number;
  overdueCount: number;
};

const VALID_BUCKETS: FinanceBucket[] = ["all", "paid", "unpaid", "overdue"];

export async function getFinanceReport(
  companyId: string,
  query: { month: string; areaId: string; bucket: string },
) {
  const parsedMonth = query.month ? parseBillingMonth(query.month) : null;
  const bucket: FinanceBucket = VALID_BUCKETS.includes(query.bucket as FinanceBucket)
    ? (query.bucket as FinanceBucket)
    : "all";

  const [rawBills, areas] = await Promise.all([
    billRepository.listByCompany(companyId, {
      billingMonth: parsedMonth ?? undefined,
      areaId: query.areaId || undefined,
    }),
    areaRepository.listByCompany(companyId),
  ]);

  const today = formatDateOnly(new Date());
  const allBills: FinanceBillDto[] = rawBills.map((raw) => {
    const serialized = serializeBill(raw);
    const isOverdue = serialized.status !== "PAID" && serialized.dueDate < today;
    return { ...serialized, isOverdue };
  });

  const totals = allBills.reduce(
    (acc, bill) => {
      acc.billed = roundMoney(acc.billed + bill.amount);
      acc.collected = roundMoney(acc.collected + bill.paidAmount);
      acc.outstanding = roundMoney(acc.outstanding + bill.balance);
      if (bill.status === "PAID") {
        acc.paidCount += 1;
      } else {
        acc.unpaidCount += 1;
      }
      if (bill.isOverdue) {
        acc.overdueAmount = roundMoney(acc.overdueAmount + bill.balance);
        acc.overdueCount += 1;
      }
      return acc;
    },
    {
      billed: 0,
      collected: 0,
      outstanding: 0,
      paidCount: 0,
      unpaidCount: 0,
      overdueAmount: 0,
      overdueCount: 0,
    },
  );

  const areaMap = new Map<string, AreaBreakdownDto>();
  for (const bill of allBills) {
    const entry = areaMap.get(bill.areaId) ?? {
      areaId: bill.areaId,
      areaName: bill.areaName,
      billCount: 0,
      billed: 0,
      collected: 0,
      outstanding: 0,
      overdueAmount: 0,
      overdueCount: 0,
    };
    entry.billCount += 1;
    entry.billed = roundMoney(entry.billed + bill.amount);
    entry.collected = roundMoney(entry.collected + bill.paidAmount);
    entry.outstanding = roundMoney(entry.outstanding + bill.balance);
    if (bill.isOverdue) {
      entry.overdueAmount = roundMoney(entry.overdueAmount + bill.balance);
      entry.overdueCount += 1;
    }
    areaMap.set(bill.areaId, entry);
  }

  const bills = allBills.filter((bill) => {
    if (bucket === "paid") return bill.status === "PAID";
    if (bucket === "unpaid") return bill.status !== "PAID";
    if (bucket === "overdue") return bill.isOverdue;
    return true;
  });

  return {
    bills,
    totals,
    byArea: Array.from(areaMap.values()).sort((a, b) =>
      a.areaName.localeCompare(b.areaName),
    ),
    areas: areas.map((area) => ({ id: area.id, name: area.name })),
  };
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

export function buildFinanceCsv(bills: FinanceBillDto[]): string {
  const headers = [
    "Customer",
    "WhatsApp",
    "Area",
    "Plan",
    "Month",
    "Due Date",
    "Amount",
    "Paid",
    "Balance",
    "Status",
    "Overdue",
  ];
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const bill of bills) {
    lines.push(
      [
        bill.customerName,
        bill.whatsappNumber,
        bill.areaName,
        bill.planName,
        bill.billingMonth,
        bill.dueDate,
        bill.amount.toFixed(2),
        bill.paidAmount.toFixed(2),
        bill.balance.toFixed(2),
        bill.status,
        bill.isOverdue ? "YES" : "NO",
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}
