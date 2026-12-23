import {
  currentMonthKey,
  formatDateOnly,
  formatMonthLabel,
  parseBillingMonth,
} from "@/lib/dates";
import { db } from "@/lib/db";
import { roundMoney } from "@/lib/money";
import { listBillsDueSoon } from "@/services/dueService";
import { getFleetOverview } from "@/services/fleetService";
import { getMessagingOverview } from "@/services/messagingService";

export async function getOperationsOverview(
  companyId: string,
  filters?: { areaId?: string; q?: string },
) {
  const monthKey = currentMonthKey();
  const billingMonth = parseBillingMonth(monthKey)!;
  const areaId = filters?.areaId || undefined;
  const q = filters?.q?.trim() || undefined;

  const [
    activeCustomers,
    totalCustomers,
    areas,
    bills,
    dueData,
    fleet,
    messaging,
  ] = await Promise.all([
    db.customer.count({
      where: {
        companyId,
        isActive: true,
        ...(areaId ? { areaId } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { whatsappNumber: { contains: q } },
              ],
            }
          : {}),
      },
    }),
    db.customer.count({
      where: {
        companyId,
        ...(areaId ? { areaId } : {}),
      },
    }),
    db.area.findMany({
      where: { companyId },
      include: {
        customers: {
          where: { isActive: true },
          select: { id: true },
        },
        trucks: {
          select: { code: true, status: true, etaLabel: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    db.bill.findMany({
      where: {
        companyId,
        billingMonth,
        ...(areaId || q
          ? {
              customer: {
                ...(areaId ? { areaId } : {}),
                ...(q
                  ? {
                      OR: [
                        { name: { contains: q, mode: "insensitive" } },
                        { whatsappNumber: { contains: q } },
                      ],
                    }
                  : {}),
              },
            }
          : {}),
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            areaId: true,
            area: { select: { name: true, zoneCode: true } },
            plan: { select: { name: true } },
          },
        },
        payments: {
          orderBy: { paidAt: "desc" },
          select: { amount: true, method: true, paidAt: true, reference: true },
        },
      },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }, { customer: { name: "asc" } }],
    }),
    listBillsDueSoon(companyId, 5),
    getFleetOverview(companyId, areaId),
    getMessagingOverview(companyId, { customerId: "", batchId: "", status: "", type: "" }),
  ]);

  let totalBilled = 0;
  let totalCollected = 0;
  let unpaidCount = 0;
  let mobileMoneyTotal = 0;
  let bankTotal = 0;
  let cashTotal = 0;

  const areaStats = new Map<
    string,
    { billed: number; collected: number; billCount: number; paidCount: number }
  >();

  for (const bill of bills) {
    const amt = Number(bill.amount);
    const paid = bill.payments.reduce((s, p) => s + Number(p.amount), 0);
    totalBilled += amt;
    totalCollected += paid;
    if (bill.status !== "PAID") unpaidCount += 1;

    for (const p of bill.payments) {
      const pAmt = Number(p.amount);
      if (p.method === "MOBILE_MONEY") mobileMoneyTotal += pAmt;
      else if (p.method === "BANK") bankTotal += pAmt;
      else cashTotal += pAmt;
    }

    const entry = areaStats.get(bill.customer.areaId) ?? {
      billed: 0,
      collected: 0,
      billCount: 0,
      paidCount: 0,
    };
    entry.billed += amt;
    entry.collected += paid;
    entry.billCount += 1;
    if (bill.status === "PAID") entry.paidCount += 1;
    areaStats.set(bill.customer.areaId, entry);
  }

  totalBilled = roundMoney(totalBilled);
  totalCollected = roundMoney(totalCollected);
  const totalOutstanding = roundMoney(Math.max(0, totalBilled - totalCollected));
  const collectionRatePct =
    totalBilled > 0 ? roundMoney((totalCollected / totalBilled) * 100) : 0;

  const areaCards = areas.map((area) => {
    const stats = areaStats.get(area.id) ?? {
      billed: 0,
      collected: 0,
      billCount: 0,
      paidCount: 0,
    };
    const paidRatePct =
      stats.billed > 0 ? roundMoney((stats.collected / stats.billed) * 100) : 0;
    return {
      id: area.id,
      name: area.name,
      zoneCode: area.zoneCode ?? area.name,
      collectionDay: area.collectionDay,
      pickupWindow: area.pickupWindow ?? "",
      customerCount: area.customers.length,
      paidRatePct,
      paidCount: stats.paidCount,
      billCount: stats.billCount,
      truckCode: area.trucks[0]?.code ?? null,
      truckStatus: area.trucks[0]?.status ?? null,
    };
  });

  const recentBills = bills.slice(0, 10).map((bill) => {
    const amount = roundMoney(Number(bill.amount));
    const paid = roundMoney(bill.payments.reduce((s, p) => s + Number(p.amount), 0));
    const latestPayment = bill.payments[0];
    return {
      id: bill.id,
      customerId: bill.customer.id,
      customerName: bill.customer.name,
      areaName: bill.customer.area.zoneCode ?? bill.customer.area.name,
      planName: bill.customer.plan.name,
      dueDate: formatDateOnly(bill.dueDate),
      amount,
      paidAmount: paid,
      balance: roundMoney(Math.max(0, amount - paid)),
      status: bill.status,
      method: latestPayment?.method ?? null,
      reference: latestPayment?.reference ?? null,
    };
  });

  const dueBills = (
    areaId
      ? dueData.bills.filter((b) => b.areaId === areaId)
      : dueData.bills
  ).filter((b) => b.eligibleForReminder);

  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim(),
  );

  return {
    monthKey,
    monthLabel: formatMonthLabel(monthKey),
    kpis: {
      activeCustomers,
      totalCustomers,
      billedThisMonth: totalBilled,
      collectedThisMonth: totalCollected,
      collectionRatePct,
      outstandingThisMonth: totalOutstanding,
      unpaidCount,
    },
    pulse: {
      mobileMoney: roundMoney(mobileMoneyTotal),
      bank: roundMoney(bankTotal),
      cash: roundMoney(cashTotal),
      unpaid: totalOutstanding,
    },
    areas: areaCards,
    fleetSummary: fleet.summary,
    trucks: fleet.trucks.map((t) => ({
      id: t.id,
      code: t.code,
      driverName: t.driverName,
      areaName: t.areaName,
      zoneCode: t.zoneCode,
      status: t.status,
      etaLabel: t.etaLabel,
      stopsDone: t.stopsDone,
      stopsTotal: t.stopsTotal,
      capacityPct: t.capacityPct,
    })),
    recentBills,
    dueSoon: {
      count: dueBills.length,
      bills: dueBills.slice(0, 18),
    },
    dispatchLog: {
      metaLive: whatsappConfigured,
      batches: messaging.batches.slice(0, 4),
    },
  };
}
