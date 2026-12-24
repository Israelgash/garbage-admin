import Link from "next/link";
import { notFound } from "next/navigation";
import PrintStatementButton from "@/components/customers/PrintStatementButton";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { buttonClassName } from "@/components/ui/FormControls";
import { BillStatusBadge } from "@/components/ui/StatusBadge";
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
  const canViewMessages = canAccess(session.role, ROUTES.messages);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 print:max-w-none animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link href={ROUTES.customers} className={buttonClassName("secondary")}>
          {text.backToCustomers}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {canViewMessages && (
            <Link
              href={`${ROUTES.messages}?customerId=${statement.customer.id}`}
              className={buttonClassName("secondary")}
            >
              {STRINGS.nav[ROUTES.messages]}
            </Link>
          )}
          <PrintStatementButton />
        </div>
      </div>

      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-sm font-medium text-primary">{statement.companyName}</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{text.title}</h1>
        </div>
        <p className="text-sm text-muted">
          {text.generatedOn}: <span className="font-mono">{statement.generatedOn}</span>
        </p>
      </header>

      <Card className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 text-sm">
          <h2 className="text-base font-semibold text-foreground">{statement.customer.name}</h2>
          <p className="text-muted">
            {text.whatsapp}:{" "}
            <span className="font-mono text-foreground">{statement.customer.whatsappNumber}</span>
          </p>
          <p className="text-muted">
            {text.address}: <span className="text-foreground">{statement.customer.address}</span>
          </p>
        </div>
        <div className="space-y-1 text-sm">
          <p className="text-muted">
            {text.area}:{" "}
            <span className="text-foreground">
              {statement.customer.areaName} ({STRINGS.weekdays[statement.customer.collectionDay]})
            </span>
          </p>
          <p className="text-muted">
            {text.plan}:{" "}
            <span className="text-foreground">
              {statement.customer.planName} ({formatMoney(statement.customer.monthlyRate)})
            </span>
          </p>
          <p className="text-muted">
            {text.status}:{" "}
            <span className="text-foreground">
              {statement.customer.isActive
                ? STRINGS.customers.statusActive
                : STRINGS.customers.statusInactive}
            </span>
          </p>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label={text.totalBilled} value={formatMoney(statement.summary.totalBilled)} />
        <StatCard label={text.totalPaid} value={formatMoney(statement.summary.totalPaid)} />
        <StatCard label={text.balanceOwed} value={formatMoney(statement.summary.balance)} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-foreground">{text.billsTitle}</h2>
        {statement.bills.length === 0 ? (
          <Card>
            <p className="text-sm text-muted">{text.noBills}</p>
          </Card>
        ) : (
          <DataTable>
            <TableHead>
              <tr>
                <Th>{text.columnMonth}</Th>
                <Th>{text.columnDueDate}</Th>
                <Th>{text.columnAmount}</Th>
                <Th>{text.columnPaid}</Th>
                <Th>{text.columnBalance}</Th>
                <Th>{text.columnStatus}</Th>
                {canRecordPayments && <Th className="print:hidden" />}
              </tr>
            </TableHead>
            <tbody>
              {statement.bills.map((bill) => (
                <tr key={bill.id} className="hover:bg-surface-muted/40 transition-colors">
                  <Td className="font-medium text-foreground">
                    {formatMonthLabel(bill.billingMonth)}
                  </Td>
                  <Td className="font-mono text-xs text-muted">{bill.dueDate}</Td>
                  <Td className="font-mono tabular-nums text-muted">{formatMoney(bill.amount)}</Td>
                  <Td className="font-mono tabular-nums text-muted">{formatMoney(bill.paidAmount)}</Td>
                  <Td className="font-mono tabular-nums text-muted">{formatMoney(bill.balance)}</Td>
                  <Td>
                    <BillStatusBadge status={bill.status} />
                  </Td>
                  {canRecordPayments && (
                    <Td className="print:hidden">
                      {bill.balance > 0 && (
                        <Link
                          href={`${ROUTES.payments}?billId=${bill.id}`}
                          className="font-medium text-primary hover:text-primary-hover hover:underline"
                        >
                          {text.recordPayment}
                        </Link>
                      )}
                    </Td>
                  )}
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-foreground">{text.paymentsTitle}</h2>
        {statement.payments.length === 0 ? (
          <Card>
            <p className="text-sm text-muted">{text.noPayments}</p>
          </Card>
        ) : (
          <DataTable>
            <TableHead>
              <tr>
                <Th>{text.columnDate}</Th>
                <Th>{text.columnMonth}</Th>
                <Th>{text.columnMethod}</Th>
                <Th>{text.columnReference}</Th>
                <Th>{text.columnAmount}</Th>
                <Th>{text.columnRecordedBy}</Th>
              </tr>
            </TableHead>
            <tbody>
              {statement.payments.map((payment) => (
                <tr key={payment.id} className="hover:bg-surface-muted/40 transition-colors">
                  <Td className="font-mono text-xs text-muted">{payment.paidAt}</Td>
                  <Td>{formatMonthLabel(payment.billingMonth)}</Td>
                  <Td>{STRINGS.payments.methods[payment.method] ?? payment.method}</Td>
                  <Td className="font-mono text-xs text-muted">{payment.reference || "—"}</Td>
                  <Td className="font-mono tabular-nums text-muted">{formatMoney(payment.amount)}</Td>
                  <Td className="text-muted">{payment.recordedByName}</Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>
    </div>
  );
}
