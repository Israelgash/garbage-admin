import Link from "next/link";
import { notFound } from "next/navigation";
import PrintStatementButton from "@/components/customers/PrintStatementButton";
import { formatMonthLabel } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { getSession } from "@/lib/getSession";
import { formatMoney } from "@/lib/money";
import { canAccess, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import { getCustomerStatement } from "@/services/statementService";

export default async function CustomerStatementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) return null;

  const { id } = await params;
  let statement;
  try {
    statement = await getCustomerStatement(session.companyId, id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  const text = STRINGS.statement;
  const canRecordPayments = canAccess(session.role, ROUTES.payments);

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-8 print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link href={ROUTES.customers} className="underline">
          {text.backToCustomers}
        </Link>
        <div className="flex items-center gap-4">
          <PrintStatementButton />
          <Link href={ROUTES.dashboard} className="underline">
            {STRINGS.nav[ROUTES.dashboard]}
          </Link>
        </div>
      </div>

      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
        <div>
          <p className="text-sm">{statement.companyName}</p>
          <h1 className="text-2xl font-semibold">{text.title}</h1>
        </div>
        <p className="text-sm">
          {text.generatedOn}: {statement.generatedOn}
        </p>
      </header>

      <section className="grid gap-4 rounded border p-4 sm:grid-cols-2">
        <div>
          <h2 className="mb-2 font-semibold">{statement.customer.name}</h2>
          <p className="text-sm">
            {text.whatsapp}: {statement.customer.whatsappNumber}
          </p>
          <p className="text-sm">
            {text.address}: {statement.customer.address}
          </p>
        </div>
        <div>
          <p className="text-sm">
            {text.area}: {statement.customer.areaName} (
            {STRINGS.weekdays[statement.customer.collectionDay]})
          </p>
          <p className="text-sm">
            {text.plan}: {statement.customer.planName} ({formatMoney(statement.customer.monthlyRate)})
          </p>
          <p className="text-sm">
            {text.status}:{" "}
            {statement.customer.isActive
              ? STRINGS.customers.statusActive
              : STRINGS.customers.statusInactive}
          </p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded border p-4">
          <p className="text-sm">{text.totalBilled}</p>
          <p className="text-xl font-semibold">{formatMoney(statement.summary.totalBilled)}</p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm">{text.totalPaid}</p>
          <p className="text-xl font-semibold">{formatMoney(statement.summary.totalPaid)}</p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm">{text.balanceOwed}</p>
          <p className="text-xl font-semibold">{formatMoney(statement.summary.balance)}</p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{text.billsTitle}</h2>
        {statement.bills.length === 0 ? (
          <p>{text.noBills}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="border-b p-2">{text.columnMonth}</th>
                  <th className="border-b p-2">{text.columnDueDate}</th>
                  <th className="border-b p-2">{text.columnAmount}</th>
                  <th className="border-b p-2">{text.columnPaid}</th>
                  <th className="border-b p-2">{text.columnBalance}</th>
                  <th className="border-b p-2">{text.columnStatus}</th>
                  {canRecordPayments && <th className="border-b p-2 print:hidden" />}
                </tr>
              </thead>
              <tbody>
                {statement.bills.map((bill) => (
                  <tr key={bill.id}>
                    <td className="border-b p-2">{formatMonthLabel(bill.billingMonth)}</td>
                    <td className="border-b p-2">{bill.dueDate}</td>
                    <td className="border-b p-2">{formatMoney(bill.amount)}</td>
                    <td className="border-b p-2">{formatMoney(bill.paidAmount)}</td>
                    <td className="border-b p-2">{formatMoney(bill.balance)}</td>
                    <td className="border-b p-2">
                      {STRINGS.bills.statuses[bill.status] ?? bill.status}
                    </td>
                    {canRecordPayments && (
                      <td className="border-b p-2 print:hidden">
                        {bill.balance > 0 && (
                          <Link href={`${ROUTES.payments}?billId=${bill.id}`} className="underline">
                            {text.recordPayment}
                          </Link>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{text.paymentsTitle}</h2>
        {statement.payments.length === 0 ? (
          <p>{text.noPayments}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="border-b p-2">{text.columnDate}</th>
                  <th className="border-b p-2">{text.columnMonth}</th>
                  <th className="border-b p-2">{text.columnMethod}</th>
                  <th className="border-b p-2">{text.columnReference}</th>
                  <th className="border-b p-2">{text.columnAmount}</th>
                  <th className="border-b p-2">{text.columnRecordedBy}</th>
                </tr>
              </thead>
              <tbody>
                {statement.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="border-b p-2">{payment.paidAt}</td>
                    <td className="border-b p-2">{formatMonthLabel(payment.billingMonth)}</td>
                    <td className="border-b p-2">
                      {STRINGS.payments.methods[payment.method] ?? payment.method}
                    </td>
                    <td className="border-b p-2">{payment.reference || "—"}</td>
                    <td className="border-b p-2">{formatMoney(payment.amount)}</td>
                    <td className="border-b p-2">{payment.recordedByName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
