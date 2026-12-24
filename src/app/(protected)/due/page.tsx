import Link from "next/link";
import SendDueRemindersButton from "@/components/due/SendDueRemindersButton";
import { Badge } from "@/components/ui/Badge";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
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
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader
        title={text.title}
        subtitle={text.subtitle(data.windowStart, data.windowEnd)}
        actions={<SendDueRemindersButton />}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={text.totalBills} value={data.summary.totalBills} />
        <StatCard
          label={text.totalBalance}
          value={formatMoney(data.summary.totalBalance)}
        />
        <StatCard label={text.eligibleCount} value={data.summary.eligibleCount} />
        <StatCard label={text.optedOutCount} value={data.summary.optedOutCount} />
      </section>

      {data.bills.length === 0 ? (
        <Card className="text-center py-8">
          <p className="text-sm text-muted">{text.empty}</p>
        </Card>
      ) : (
        <Card>
          <DataTable>
            <TableHead>
              <tr>
                <Th>{text.columnCustomer}</Th>
                <Th>{text.columnWhatsapp}</Th>
                <Th>{text.columnArea}</Th>
                <Th>{text.columnMonth}</Th>
                <Th>{text.columnDueDate}</Th>
                <Th>{text.columnWhen}</Th>
                <Th className="text-right">{text.columnBalance}</Th>
                <Th>{text.columnReminder}</Th>
                <Th className="text-right">{text.columnActions}</Th>
              </tr>
            </TableHead>
            <tbody>
              {data.bills.map((bill) => (
                <tr
                  key={bill.id}
                  className="hover:bg-surface-muted/40 transition-colors"
                >
                  <Td className="font-medium text-foreground">{bill.customerName}</Td>
                  <Td className="font-mono text-xs text-muted">
                    {bill.whatsappNumber}
                  </Td>
                  <Td>{bill.areaName}</Td>
                  <Td>{formatMonthLabel(bill.billingMonth)}</Td>
                  <Td className="font-mono text-xs text-muted">
                    {bill.dueDate}
                  </Td>
                  <Td className="text-right">
                    <Badge
                      tone={
                        bill.daysUntilDue <= 0
                          ? "danger"
                          : bill.daysUntilDue <= 2
                            ? "warning"
                            : "info"
                      }
                    >
                      {bill.daysUntilDue <= 0 ? text.dueToday : text.inDays(bill.daysUntilDue)}
                    </Badge>
                  </Td>
                  <Td className="font-mono tabular-nums text-muted text-right">
                    {formatMoney(bill.balance)}
                  </Td>
                  <Td>
                    <Badge
                      tone={
                        bill.optedOut
                          ? "danger"
                          : !bill.isActive
                            ? "neutral"
                            : "success"
                      }
                    >
                      {bill.optedOut
                        ? text.optedOutBadge
                        : !bill.isActive
                          ? text.inactiveBadge
                          : text.readyBadge}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <div className="flex flex-wrap gap-2 font-medium">
                      <Link
                        href={`${ROUTES.customers}/${bill.customerId}/statement`}
                        className="text-primary hover:text-primary-hover hover:underline"
                      >
                        {text.statement}
                      </Link>
                      {canRecordPayments && (
                        <Link
                          href={`${ROUTES.payments}?billId=${bill.id}`}
                          className="text-muted hover:text-foreground hover:underline"
                        >
                          {text.recordPayment}
                        </Link>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </Card>
      )}
    </div>
  );
}
