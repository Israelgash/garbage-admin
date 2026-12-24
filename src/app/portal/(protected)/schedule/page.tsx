import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { getCustomerSession } from "@/lib/getCustomerSession";
import { db } from "@/lib/db";
import { STRINGS } from "@/lib/strings";

export const dynamic = "force-dynamic";

const DAY_INDEX: Record<string, number> = { SUNDAY:0, MONDAY:1, TUESDAY:2, WEDNESDAY:3, THURSDAY:4, FRIDAY:5, SATURDAY:6 };

function nextCollectionDate(weekday: string) {
  const target = DAY_INDEX[weekday];
  if (target === undefined) return null;
  const now = new Date();
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const diff = (target - d.getUTCDay() + 7) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().slice(0, 10);
}

export default async function PortalSchedulePage() {
  const session = await getCustomerSession();
  if (!session) redirect("/portal/login");
  const customer = await db.customer.findFirst({
    where: { id: session.customerId, companyId: session.companyId },
    include: { area: { select: { name: true, collectionDay: true } } },
  });
  if (!customer) redirect("/portal/login");
  const next = nextCollectionDate(customer.area.collectionDay);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">Collection schedule</h1>
        <p className="mt-1 text-sm text-muted">Your collection area and upcoming schedule.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-xs text-muted">Collection area</p><p className="mt-1 text-lg font-semibold text-foreground">{customer.area.name}</p></Card>
        <Card><p className="text-xs text-muted">Collection day</p><p className="mt-1 text-lg font-semibold text-foreground">{STRINGS.weekdays[customer.area.collectionDay] ?? customer.area.collectionDay}</p></Card>
        <Card><p className="text-xs text-muted">Next scheduled collection</p><p className="mt-1 text-lg font-semibold text-foreground">{next ?? "—"}</p></Card>
      </div>
      <Card>
        <h2 className="font-heading text-base font-semibold text-foreground">Schedule notes</h2>
        <p className="mt-2 text-sm text-muted">Collections follow your area&apos;s scheduled day. If a pickup is missed or delayed, please submit a support request so the CleanCity team can assist.</p>
      </Card>
    </div>
  );
}
