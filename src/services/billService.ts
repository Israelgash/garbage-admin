import type { BillStatus } from "@/generated/prisma/enums";
import {
  addUtcDays,
  formatBillingMonth,
  formatDateOnly,
  parseBillingMonth,
  parseDateOnly,
  startOfUtcDay,
} from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { roundMoney } from "@/lib/money";
import { STRINGS } from "@/lib/strings";
import * as areaRepository from "@/repositories/areaRepository";
import * as billRepository from "@/repositories/billRepository";

const VALID_STATUSES: BillStatus[] = ["UNPAID", "PART_PAID", "PAID"];

export type BillRowDto = {
  id: string;
  billCode: string;
  customerId: string;
  customerName: string;
  whatsappNumber: string;
  areaId: string;
  areaName: string;
  planName: string;
  billingMonth: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  balance: number;
  status: BillStatus;
  paymentMethod: string | null;
  paymentReference: string | null;
};

export function serializeBill(bill: {
  id: string;
  billingMonth: Date;
  dueDate: Date;
  amount: unknown;
  status: BillStatus;
  customer: {
    id: string;
    name: string;
    whatsappNumber: string;
    area: { id: string; name: string; zoneCode?: string | null };
    plan: { name: string };
  };
  payments: { amount: unknown; method?: string; reference?: string | null }[];
}): BillRowDto {
  const amount = roundMoney(Number(bill.amount));
  const paidAmount = roundMoney(
    bill.payments.reduce((sum, p) => sum + Number(p.amount), 0),
  );
  const balance = roundMoney(Math.max(0, amount - paidAmount));
  const latestPayment = bill.payments[0];
  return {
    id: bill.id,
    billCode: `EC-${bill.id.slice(0, 4).toUpperCase()}`,
    customerId: bill.customer.id,
    customerName: bill.customer.name,
    whatsappNumber: bill.customer.whatsappNumber,
    areaId: bill.customer.area.id,
    areaName: bill.customer.area.zoneCode ?? bill.customer.area.name,
    planName: bill.customer.plan.name,
    billingMonth: formatBillingMonth(bill.billingMonth),
    dueDate: formatDateOnly(bill.dueDate),
    amount,
    paidAmount,
    balance,
    status: bill.status,
    paymentMethod: latestPayment?.method ?? null,
    paymentReference: latestPayment?.reference ?? null,
  };
}

export type BillListQuery = {
  month: string;
  status: string;
  areaId: string;
  q: string;
  dueSoon?: boolean;
};

export async function listBills(companyId: string, query: BillListQuery) {
  const parsedMonth = query.month ? parseBillingMonth(query.month) : null;
  const status = VALID_STATUSES.includes(query.status as BillStatus)
    ? (query.status as BillStatus)
    : undefined;

  const [rows, areas] = await Promise.all([
    billRepository.listByCompany(companyId, {
      billingMonth: parsedMonth ?? undefined,
      status: query.dueSoon ? undefined : status,
      areaId: query.areaId || undefined,
      q: query.q.trim() || undefined,
    }),
    areaRepository.listByCompany(companyId),
  ]);

  const today = formatDateOnly(startOfUtcDay(new Date()));
  const inFiveDays = formatDateOnly(addUtcDays(startOfUtcDay(new Date()), 5));

  let mobileMoneyAmount = 0;
  const allSerialized = rows.map((row) => {
    for (const p of row.payments) {
      if (p.method === "MOBILE_MONEY") {
        mobileMoneyAmount += Number(p.amount);
      }
    }
    return serializeBill(row);
  });

  const bills = query.dueSoon
    ? allSerialized.filter(
        (b) => b.status !== "PAID" && b.dueDate >= today && b.dueDate <= inFiveDays,
      )
    : allSerialized;

  const summary = allSerialized.reduce(
    (acc, bill) => {
      acc.totalBilled = roundMoney(acc.totalBilled + bill.amount);
      acc.totalCollected = roundMoney(acc.totalCollected + bill.paidAmount);
      acc.totalOutstanding = roundMoney(acc.totalOutstanding + bill.balance);
      return acc;
    },
    {
      totalBilled: 0,
      totalCollected: 0,
      totalOutstanding: 0,
      mobileMoneySharePct: 0,
    },
  );
  summary.mobileMoneySharePct =
    summary.totalCollected > 0
      ? roundMoney((mobileMoneyAmount / summary.totalCollected) * 100)
      : 0;

  return {
    bills,
    summary,
    areas: areas.map((area) => ({ id: area.id, name: area.name })),
  };
}

export async function runMonthlyBillRun(
  companyId: string,
  createdById: string,
  input: unknown,
) {
  const data = (input ?? {}) as Record<string, unknown>;
  const errors = STRINGS.bills.errors;

  const monthRaw = typeof data.billingMonth === "string" ? data.billingMonth : "";
  const billingMonth = parseBillingMonth(monthRaw);
  if (!billingMonth) throw new AppError(errors.monthInvalid, 400);

  const dueDateRaw = typeof data.dueDate === "string" ? data.dueDate : "";
  const dueDate = parseDateOnly(dueDateRaw);
  if (!dueDate) throw new AppError(errors.dueDateInvalid, 400);

  const activeCustomers = await billRepository.listActiveCustomersWithPlan(companyId);
  if (activeCustomers.length === 0) {
    throw new AppError(errors.noActiveCustomers, 400);
  }

  const existing = await billRepository.listBilledCustomerIdsForMonth(companyId, billingMonth);
  const alreadyBilled = new Set(existing.map((row) => row.customerId));

  const toCreate = activeCustomers
    .filter((customer) => !alreadyBilled.has(customer.id))
    .map((customer) => ({
      companyId,
      customerId: customer.id,
      billingMonth,
      amount: roundMoney(Number(customer.plan.monthlyRate)),
      dueDate,
      status: "UNPAID" as const,
      createdById,
    }));

  let createdCount = 0;
  if (toCreate.length > 0) {
    const result = await billRepository.createBatch(toCreate);
    createdCount = result.count;
  }

  return {
    createdCount,
    skippedCount: activeCustomers.length - createdCount,
    totalActive: activeCustomers.length,
    billingMonth: formatBillingMonth(billingMonth),
  };
}
