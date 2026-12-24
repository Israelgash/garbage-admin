import Link from "next/link";
import { redirect } from "next/navigation";
import PrintStatementButton from "@/components/customers/PrintStatementButton";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { BillStatusBadge } from "@/components/ui/StatusBadge";
import { formatMonthLabel } from "@/lib/dates";
import { getCustomerSession } from "@/lib/getCustomerSession";
import { formatMoney } from "@/lib/money";
import { STRINGS } from "@/lib/strings";
import { getCustomerStatement } from "@/services/statementService";

export const dynamic = "force-dynamic";

export default async function PortalStatementPage() {
  const session = await getCustomerSession();
  if (!session) redirect("/portal/login");
  const statement = await getCustomerStatement(session.companyId, session.customerId);
  const text = STRINGS.statement;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">Statement</h1>
          <p className="mt-1 text-sm text-muted">Your billing and payment statement.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/portal/dashboard" className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted">Back</Link>
          <PrintStatementButton />
        </div>
      </div>
      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label={text.totalBilled} value={formatMoney(statement.summary.totalBilled)} />
        <StatCard label={text.totalPaid} value={formatMoney(statement.summary.totalPaid)} />
        <StatCard label={text.balanceOwed} value={formatMoney(statement.summary.balance)} />
      </section>
      <Card>
        <h2 className="font-heading text-base font-semibold text-foreground">{text.billsTitle}</h2>
        {statement.bills.length === 0 ? <p className="mt-3 text-sm text-muted">{text.noBills}</p> : (
          <DataTable>
            <TableHead><tr><Th>{text.columnMonth}</Th><Th>{text.columnDueDate}</Th><Th className="text-right">{text.columnAmount}</Th><Th className="text-right">{text.columnPaid}</Th><Th className="text-right">{text.columnBalance}</Th><Th>{text.columnStatus}</Th></tr></TableHead>
            <tbody>
              {statement.bills.map((bill) => (
                <tr key={bill.id} className="hover:bg-surface-muted/40 transition-colors">
                  <Td className="font-medium text-foreground">{formatMonthLabel(bill.billingMonth)}</Td>
                  <Td className="font-mono text-xs text-muted">{bill.dueDate}</Td>
                  <Td className="font-mono tabular-nums text-right text-muted">{formatMoney(bill.amount)}</Td>
                  <Td className="font-mono tabular-nums text-right text-muted">{formatMoney(bill.paidAmount)}</Td>
                  <Td className="font-mono tabular-nums text-right text-muted">{formatMoney(bill.balance)}</Td>
                  <Td><BillStatusBadge status={bill.status} /></Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Card>
    </div>
  );
}
