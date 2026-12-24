import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { getCustomerSession } from "@/lib/getCustomerSession";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { formatMonthLabel } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function PortalPaymentsPage() {
  const session = await getCustomerSession();
  if (!session) redirect("/portal/login");
  const payments = await db.payment.findMany({
    where: { companyId: session.companyId, bill: { customerId: session.customerId } },
    include: { bill: { select: { billingMonth: true } } },
    orderBy: { paidAt: "desc" },
    take: 100,
  });
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">Payments</h1>
        <p className="mt-1 text-sm text-muted">Your payment history.</p>
      </div>
      <Card>
        {payments.length === 0 ? <p className="text-sm text-muted">No payments recorded yet.</p> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead><tr className="border-b border-border text-left text-muted"><th className="py-2 pr-4 font-medium">Date</th><th className="py-2 pr-4 font-medium">Bill month</th><th className="py-2 pr-4 font-medium">Amount</th><th className="py-2 pr-4 font-medium">Method</th><th className="py-2 font-medium">Reference</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-border/60">
                    <td className="py-2 pr-4 text-muted">{p.paidAt.toISOString().slice(0,10)}</td>
                    <td className="py-2 pr-4 text-foreground">{formatMonthLabel(p.bill.billingMonth.toISOString().slice(0,7))}</td>
                    <td className="py-2 pr-4 font-mono text-muted">{formatMoney(Number(p.amount))}</td>
                    <td className="py-2 pr-4 text-muted">{p.method.replaceAll("_"," ")}</td>
                    <td className="py-2 font-mono text-xs text-muted">{p.reference || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card>
        <h2 className="font-heading text-base font-semibold text-foreground">Payment instructions</h2>
        <p className="mt-2 text-sm text-muted">Use your Customer ID as the payment reference when paying. Contact CleanCity for official payment channels and confirmation. Payments appear here after they are recorded by CleanCity staff.</p>
      </Card>
    </div>
  );
}
