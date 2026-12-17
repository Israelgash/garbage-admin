import { formatBillingMonth, formatDateOnly } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { roundMoney } from "@/lib/money";
import { STRINGS } from "@/lib/strings";
import * as customerRepository from "@/repositories/customerRepository";

export async function getCustomerStatement(companyId: string, customerId: string) {
  const customer = await customerRepository.findStatementData(companyId, customerId);
  if (!customer) {
    throw new AppError(STRINGS.statement.notFound, 404);
  }

  const bills = customer.bills.map((bill) => {
    const amount = roundMoney(Number(bill.amount));
    const paidAmount = roundMoney(
      bill.payments.reduce((sum, payment) => sum + Number(payment.amount), 0),
    );
    const balance = roundMoney(Math.max(0, amount - paidAmount));
    return {
      id: bill.id,
      billingMonth: formatBillingMonth(bill.billingMonth),
      dueDate: formatDateOnly(bill.dueDate),
      amount,
      paidAmount,
      balance,
      status: bill.status,
    };
  });

  const payments = customer.bills
    .flatMap((bill) =>
      bill.payments.map((payment) => ({
        id: payment.id,
        billId: bill.id,
        billingMonth: formatBillingMonth(bill.billingMonth),
        paidAt: formatDateOnly(payment.paidAt),
        amount: roundMoney(Number(payment.amount)),
        method: payment.method,
        reference: payment.reference ?? "",
        recordedByName: payment.recordedBy.name,
      })),
    )
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt));

  const totalBilled = roundMoney(bills.reduce((sum, b) => sum + b.amount, 0));
  const totalPaid = roundMoney(bills.reduce((sum, b) => sum + b.paidAmount, 0));
  const balance = roundMoney(Math.max(0, totalBilled - totalPaid));

  return {
    companyName: customer.company.name,
    generatedOn: formatDateOnly(new Date()),
    customer: {
      id: customer.id,
      name: customer.name,
      whatsappNumber: customer.whatsappNumber,
      address: customer.address,
      areaName: customer.area.name,
      collectionDay: customer.area.collectionDay,
      planName: customer.plan.name,
      monthlyRate: roundMoney(Number(customer.plan.monthlyRate)),
      isActive: customer.isActive,
    },
    summary: {
      totalBilled,
      totalPaid,
      balance,
    },
    bills,
    payments,
  };
}
