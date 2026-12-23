import Link from "next/link";
import { ErrorAlert } from "@/components/ui/Alert";
import { Card, StatCard } from "@/components/ui/Card";
import { buttonClassName } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { getSession } from "@/lib/getSession";
import { formatMoney } from "@/lib/money";
import { allowedRoutes, canAccess, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import { getDashboardStats } from "@/services/dashboardService";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { denied } = await searchParams;
  const session = await getSession();
  if (!session) return null;

  const stats = await getDashboardStats(session.companyId);
  const text = STRINGS.dashboard;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={text.title}
        subtitle={text.overviewFor(stats.monthLabel)}
      />

      {denied && <ErrorAlert message={text.accessDenied} />}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={text.activeCustomers}
          value={stats.activeCustomers}
          hint={text.ofTotalCustomers(stats.totalCustomers)}
        />
        <StatCard
          label={text.billedThisMonth}
          value={formatMoney(stats.billedThisMonth)}
        />
        <StatCard
          label={text.collectedThisMonth}
          value={formatMoney(stats.collectedThisMonth)}
        />
        <StatCard
          label={text.outstandingThisMonth}
          value={formatMoney(stats.outstandingThisMonth)}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label={text.dueIn5Days}
          value={stats.dueSoonCount}
          action={
            canAccess(session.role, ROUTES.due) && (
              <Link href={ROUTES.due} className="text-sm font-medium text-primary hover:underline">
                {text.viewDueList}
              </Link>
            )
          }
        />
        <StatCard
          label={text.overdueBills}
          value={stats.overdueCount}
          action={
            canAccess(session.role, ROUTES.finance) && (
              <Link
                href={`${ROUTES.finance}?bucket=overdue`}
                className="text-sm font-medium text-primary hover:underline"
              >
                {text.viewFinance}
              </Link>
            )
          }
        />
      </section>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-foreground">{text.menuTitle}</h2>
        <div className="flex flex-wrap gap-2.5">
          {allowedRoutes(session.role).map((rule) => (
            <Link
              key={rule.path}
              href={rule.path}
              className={buttonClassName("secondary")}
            >
              {STRINGS.nav[rule.path]}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
