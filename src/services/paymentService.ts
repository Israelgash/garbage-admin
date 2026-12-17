import type { BillStatus, PaymentMethod } from "@/generated/prisma/enums";
import { formatBillingMonth, formatDateOnly, parseDateOnly } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { formatMoney, roundMoney } from "@/lib/money";
import { STRINGS } from "@/lib/strings";
import * as paymentRepository from "@/repositories/paymentRepository";

const VALID_METHODS: PaymentMethod[] = ["CASH", "MOBILE_MONEY", "BANK"];
const REFERENCE_MAX_LENGTH = 100;

export async function listPaymentsAndOpenBills(
  companyId: string,
  query: { method: string; q: string },
) {
  const method = VALID_METHODS.includes(query.method as PaymentMethod)
    ? (query.method as PaymentMethod)
    : undefined;

  const [payments, openBills] = await Promise.all([
    paymentRepository.listByCompany(companyId, {
      method,
      q: query.q.trim() || undefined,
    }),
    paymentRepository.listOpenBills(companyId),
  ]);

  return {
    payments: payments.map((p) => ({
      id: p.id,
      billId: p.bill.id,
      customerId: p.bill.customer.id,
      customerName: p.bill.customer.name,
      billingMonth: formatBillingMonth(p.bill.billingMonth),
      amount: roundMoney(Number(p.amount)),
      method: p.method,
      reference: p.reference ?? "",
      paidAt: formatDateOnly(p.paidAt),
      billStatus: p.bill.status,
      recordedByName: p.recordedBy.name,
    })),
    openBills: openBills.map((b) => {
      const amount = roundMoney(Number(b.amount));
      const paid = roundMoney(b.payments.reduce((sum, p) => sum + Number(p.amount), 0));
      const balance = roundMoney(Math.max(0, amount - paid));
      return {
        id: b.id,
        customerName: b.customer.name,
        billingMonth: formatBillingMonth(b.billingMonth),
        amount,
        paidAmount: paid,
        balance,
        status: b.status,
      };
    }),
  };
}

export async function recordPayment(
  companyId: string,
  recordedById: string,
  input: unknown,
) {
  const data = (input ?? {}) as Record<string, unknown>;
  const errors = STRINGS.payments.errors;

  const billId = typeof data.billId === "string" ? data.billId.trim() : "";
  if (!billId) throw new AppError(errors.billRequired, 400);

  const rawAmount =
    typeof data.amount === "number"
      ? data.amount
      : typeof data.amount === "string"
        ? Number(data.amount.trim())
        : Number.NaN;
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    throw new AppError(errors.amountInvalid, 400);
  }
  const amount = roundMoney(rawAmount);
  if (amount <= 0) throw new AppError(errors.amountInvalid, 400);

  const method = data.method;
  if (typeof method !== "string" || !VALID_METHODS.includes(method as PaymentMethod)) {
    throw new AppError(errors.methodInvalid, 400);
  }

  const reference =
    typeof data.reference === "string" && data.reference.trim()
      ? data.reference.trim()
      : null;
  if (reference && reference.length > REFERENCE_MAX_LENGTH) {
    throw new AppError(errors.referenceTooLong, 400);
  }

  let paidAt = new Date();
  if (typeof data.paidAt === "string" && data.paidAt.trim()) {
    const parsedDate = parseDateOnly(data.paidAt.trim());
    if (!parsedDate) throw new AppError(errors.dateInvalid, 400);
    paidAt = parsedDate;
  }

  const result = await paymentRepository.createPaymentAndUpdateBill({
    companyId,
    billId,
    amount,
    method: method as PaymentMethod,
    reference,
    paidAt,
    recordedById,
    computeNextStatus: (billAmount, existingPaid) => {
      const remaining = roundMoney(billAmount - existingPaid);
      if (remaining <= 0) {
        throw new AppError(errors.alreadyPaid, 400);
      }
      if (amount > remaining) {
        throw new AppError(errors.amountExceedsBalance(formatMoney(remaining)), 400);
      }
      const nextTotalPaid = roundMoney(existingPaid + amount);
      const nextStatus: BillStatus =
        nextTotalPaid >= roundMoney(billAmount)
          ? "PAID"
          : nextTotalPaid > 0
            ? "PART_PAID"
            : "UNPAID";
      return {
        nextStatus,
        balance: roundMoney(Math.max(0, billAmount - nextTotalPaid)),
      };
    },
  });

  if (!result) throw new AppError(errors.billNotFound, 404);

  return {
    id: result.payment.id,
    amount,
    customerName: result.customerName,
    billStatus: result.billStatus,
  };
}
