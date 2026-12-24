import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { getCustomerSession } from "@/lib/getCustomerSession";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatMonthLabel } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function PortalBillsPage() {
  const session = await getCustomerSession();
  if (!session) redirect("/portal/login");
  const bills = await db.bill.findMany({
    where: { customerId: session.customerId, companyId: session.companyId },
    include: { payments: { select: { amount: true } } },
    orderBy: { billingMonth: "desc" },
  });
  const rows = bills.map((b) => {
    const paid = b.payments.reduce((s, p) => s + Number(p.amount), 0);
    const amount = Number(b.amount);
    return { ...b, amount, paid, balance: Math.max(amount - paid, 0) };
  });
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">Bills</h1>
        <p className="mt-1 text-sm text-muted">Your billing history and current balances.</p>
      </div>
      <Card>
        {rows.length === 0 ? <p className="text-sm text-muted">No bills found.</p> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead><tr className="border-b border-border text-left text-muted"><th className="py-2 pr-4 font-medium">Month</th><th className="py-2 pr-4 font-medium">Due date</th><th className="py-2 pr-4 font-medium">Amount</th><th className="py-2 pr-4 font-medium">Paid</th><th className="py-2 pr-4 font-medium">Balance</th><th className="py-2 font-medium">Status</th></tr></thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id} className="border-b border-border/60">
                    <td className="py-2 pr-4 text-foreground">{formatMonthLabel(b.billingMonth.toISOString().slice(0,7))}</td>
                    <td className="py-2 pr-4 text-muted">{b.dueDate.toISOString().slice(0,10)}</td>
                    <td className="py-2 pr-4 font-mono text-muted">{formatMoney(b.amount)}</td>
                    <td className="py-2 pr-4 font-mono text-muted">{formatMoney(b.paid)}</td>
                    <td className="py-2 pr-4 font-mono text-muted">{formatMoney(b.balance)}</td>
                    <td className="py-2"><Badge tone={b.status === "PAID" ? "success" : b.status === "PART_PAID" ? "warning" : "danger"}>{b.status.replaceAll("_"," ")}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
