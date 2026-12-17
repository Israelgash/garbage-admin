import Link from "next/link";
import { formatMonthLabel } from "@/lib/dates";
import { getSession } from "@/lib/getSession";
import { formatMoney } from "@/lib/money";
import { canAccess, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import { listBillsDueSoon } from "@/services/dueService";

export default async function DueBillsPage() {
  const session = await getSession();
  if (!session) return null;

  const data = await listBillsDueSoon(session.companyId, 5);
  const text = STRINGS.due;
  const canRecordPayments = canAccess(session.role, ROUTES.payments);

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{text.title}</h1>
          <p className="text-sm">{text.subtitle(data.windowStart, data.windowEnd)}</p>
        </div>
        <Link href={ROUTES.dashboard} className="underline">
          {STRINGS.nav[ROUTES.dashboard]}
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded border p-4">
          <p className="text-sm">{text.totalBills}</p>
          <p className="text-xl font-semibold">{data.summary.totalBills}</p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm">{text.totalBalance}</p>
          <p className="text-xl font-semibold">{formatMoney(data.summary.totalBalance)}</p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm">{text.eligibleCount}</p>
          <p className="text-xl font-semibold">{data.summary.eligibleCount}</p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm">{text.optedOutCount}</p>
          <p className="text-xl font-semibold">{data.summary.optedOutCount}</p>
        </div>
      </section>

      {data.bills.length === 0 ? (
        <p>{text.empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="border-b p-2">{text.columnCustomer}</th>
                <th className="border-b p-2">{text.columnWhatsapp}</th>
                <th className="border-b p-2">{text.columnArea}</th>
                <th className="border-b p-2">{text.columnMonth}</th>
                <th className="border-b p-2">{text.columnDueDate}</th>
                <th className="border-b p-2">{text.columnWhen}</th>
                <th className="border-b p-2">{text.columnBalance}</th>
                <th className="border-b p-2">{text.columnReminder}</th>
                <th className="border-b p-2">{text.columnActions}</th>
              </tr>
            </thead>
            <tbody>
              {data.bills.map((bill) => (
                <tr key={bill.id}>
                  <td className="border-b p-2">{bill.customerName}</td>
                  <td className="border-b p-2">{bill.whatsappNumber}</td>
                  <td className="border-b p-2">{bill.areaName}</td>
                  <td className="border-b p-2">{formatMonthLabel(bill.billingMonth)}</td>
                  <td className="border-b p-2">{bill.dueDate}</td>
                  <td className="border-b p-2">
                    {bill.daysUntilDue <= 0 ? text.dueToday : text.inDays(bill.daysUntilDue)}
                  </td>
                  <td className="border-b p-2">{formatMoney(bill.balance)}</td>
                  <td className="border-b p-2">
                    {bill.optedOut
                      ? text.optedOutBadge
                      : !bill.isActive
                        ? text.inactiveBadge
                        : text.readyBadge}
                  </td>
                  <td className="border-b p-2">
                    <div className="flex gap-3">
                      <Link
                        href={`${ROUTES.customers}/${bill.customerId}/statement`}
                        className="underline"
                      >
                        {text.statement}
                      </Link>
                      {canRecordPayments && (
                        <Link
                          href={`${ROUTES.payments}?billId=${bill.id}`}
                          className="underline"
                        >
                          {text.recordPayment}
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
