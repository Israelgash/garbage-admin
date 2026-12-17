import type { BillStatus, PaymentMethod } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

export type PaymentFilters = {
  method?: PaymentMethod;
  q?: string;
};

export function listByCompany(companyId: string, filters: PaymentFilters) {
  return db.payment.findMany({
    where: {
      companyId,
      ...(filters.method ? { method: filters.method } : {}),
      ...(filters.q
        ? {
            OR: [
              { reference: { contains: filters.q, mode: "insensitive" } },
              { bill: { customer: { name: { contains: filters.q, mode: "insensitive" } } } },
            ],
          }
        : {}),
    },
    include: {
      recordedBy: { select: { name: true } },
      bill: {
        select: {
          id: true,
          billingMonth: true,
          amount: true,
          status: true,
          customer: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
    take: 500,
  });
}

export function listOpenBills(companyId: string) {
  return db.bill.findMany({
    where: {
      companyId,
      status: { in: ["UNPAID", "PART_PAID"] },
    },
    include: {
      customer: { select: { id: true, name: true, whatsappNumber: true } },
      payments: { select: { amount: true } },
    },
    orderBy: [{ billingMonth: "desc" }, { customer: { name: "asc" } }],
    take: 500,
  });
}

export async function createPaymentAndUpdateBill(params: {
  companyId: string;
  billId: string;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  paidAt: Date;
  recordedById: string;
  computeNextStatus: (billAmount: number, existingPaid: number) => {
    nextStatus: BillStatus;
    balance: number;
  };
}) {
  return db.$transaction(async (tx) => {
    const bill = await tx.bill.findFirst({
      where: { id: params.billId, companyId: params.companyId },
      include: {
        customer: { select: { name: true } },
        payments: { select: { amount: true } },
      },
    });
    if (!bill) return null;

    const billAmount = Number(bill.amount);
    const existingPaid = bill.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const { nextStatus } = params.computeNextStatus(billAmount, existingPaid);

    const payment = await tx.payment.create({
      data: {
        companyId: params.companyId,
        billId: bill.id,
        amount: params.amount,
        method: params.method,
        reference: params.reference,
        paidAt: params.paidAt,
        recordedById: params.recordedById,
      },
    });

    await tx.bill.update({
      where: { id: bill.id },
      data: { status: nextStatus },
    });

    return {
      payment,
      customerName: bill.customer.name,
      billStatus: nextStatus,
    };
  });
}
