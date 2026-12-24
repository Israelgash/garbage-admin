import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, CalendarDays, CreditCard, FileText, Phone, UserCircle2 } from "lucide-react";
import { Card, StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { getCustomerSession } from "@/lib/getCustomerSession";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatMonthLabel } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function PortalDashboardPage() {
  const session = await getCustomerSession();
  if (!session) redirect("/portal/login");

  const customer = await db.customer.findFirst({
    where: { id: session.customerId, companyId: session.companyId },
    include: {
      area: { select: { name: true, collectionDay: true } },
      plan: { select: { name: true, monthlyRate: true } },
      bills: {
        orderBy: { billingMonth: "desc" },
        include: { payments: { select: { amount: true } } },
        take: 12,
      },
    },
  });

  if (!customer) redirect("/portal/login");

  const bills = customer.bills.map((b) => {
    const paid = b.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const amount = Number(b.amount);
    const balance = Math.max(amount - paid, 0);
    return { ...b, paid, amount, balance };
  });
  const totalPaid = bills.reduce((s, b) => s + b.paid, 0);
  const outstanding = bills.reduce((s, b) => s + b.balance, 0);
  const latestBill = bills[0];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-sm font-medium text-primary">Welcome to your CleanCity Customer Portal</p>
        <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">Hello, {customer.name}</h1>
        <p className="mt-1 text-sm text-muted">Manage your account, bills, payments, and collection information.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Outstanding balance" value={formatMoney(outstanding)} />
        <StatCard label="Total paid (recent bills)" value={formatMoney(totalPaid)} />
        <StatCard label="Latest bill" value={latestBill ? formatMoney(latestBill.amount) : "—"} hint={latestBill ? formatMonthLabel(latestBill.billingMonth.toISOString().slice(0, 7)) : "No bills yet"} />
        <StatCard label="Collection day" value={String(customer.area.collectionDay)} hint={customer.area.name} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-heading text-lg font-semibold text-foreground">Account summary</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Customer ID</dt><dd className="font-mono font-medium text-foreground">{customer.customerCode}</dd></div>
            <div><dt className="text-muted">Account status</dt><dd><Badge tone={customer.portalStatus === "ACTIVE" ? "success" : "warning"}>{customer.portalStatus.replaceAll("_", " ")}</Badge></dd></div>
            <div><dt className="text-muted">Name</dt><dd className="font-medium text-foreground">{customer.name}</dd></div>
            <div><dt className="text-muted">WhatsApp</dt><dd className="font-mono text-foreground">{customer.whatsappNumber}</dd></div>
            <div><dt className="text-muted">Collection area</dt><dd className="text-foreground">{customer.area.name}</dd></div>
            <div><dt className="text-muted">Plan</dt><dd className="text-foreground">{customer.plan.name} ({formatMoney(Number(customer.plan.monthlyRate))}/month)</dd></div>
            <div className="sm:col-span-2"><dt className="text-muted">Address</dt><dd className="text-foreground">{customer.address}</dd></div>
          </dl>
        </Card>

        <Card>
          <h2 className="font-heading text-lg font-semibold text-foreground">Quick actions</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Link href="/portal/bills" className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm font-medium text-foreground hover:bg-surface-muted transition"><FileText className="h-4 w-4 text-primary" />View bills</Link>
            <Link href="/portal/payments" className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm font-medium text-foreground hover:bg-surface-muted transition"><CreditCard className="h-4 w-4 text-primary" />View payments</Link>
            <Link href="/portal/schedule" className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm font-medium text-foreground hover:bg-surface-muted transition"><CalendarDays className="h-4 w-4 text-primary" />Collection schedule</Link>
            <Link href="/portal/support" className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm font-medium text-foreground hover:bg-surface-muted transition"><Phone className="h-4 w-4 text-primary" />Request support</Link>
            <Link href="/portal/notifications" className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm font-medium text-foreground hover:bg-surface-muted transition"><Bell className="h-4 w-4 text-primary" />Notifications</Link>
            <Link href="/portal/statement" className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm font-medium text-foreground hover:bg-surface-muted transition"><FileText className="h-4 w-4 text-primary" />Download statement</Link>
            <Link href="/portal/profile" className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm font-medium text-foreground hover:bg-surface-muted transition"><UserCircle2 className="h-4 w-4 text-primary" />View profile</Link>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold text-foreground">Recent bills</h2>
          <Link href="/portal/bills" className="text-sm font-medium text-primary hover:underline">View all</Link>
        </div>
        {bills.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No bills have been issued yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="py-2 pr-4 font-medium">Month</th>
                  <th className="py-2 pr-4 font-medium">Amount</th>
                  <th className="py-2 pr-4 font-medium">Paid</th>
                  <th className="py-2 pr-4 font-medium">Balance</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {bills.slice(0, 6).map((b) => (
                  <tr key={b.id} className="border-b border-border/60">
                    <td className="py-2 pr-4 text-foreground">{formatMonthLabel(b.billingMonth.toISOString().slice(0, 7))}</td>
                    <td className="py-2 pr-4 font-mono text-muted">{formatMoney(b.amount)}</td>
                    <td className="py-2 pr-4 font-mono text-muted">{formatMoney(b.paid)}</td>
                    <td className="py-2 pr-4 font-mono text-muted">{formatMoney(b.balance)}</td>
                    <td className="py-2"><Badge tone={b.status === "PAID" ? "success" : b.status === "PART_PAID" ? "warning" : "danger"}>{b.status.replaceAll("_", " ")}</Badge></td>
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
