import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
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
  if (!session) return null; // the proxy already sends logged-out visitors to the login page

  const stats = await getDashboardStats(session.companyId);
  const text = STRINGS.dashboard;

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{text.title}</h1>
          <p className="text-sm">{text.signedInAs(session.name, session.role)}</p>
        </div>
        <LogoutButton />
      </div>

      {denied && <p role="alert">{text.accessDenied}</p>}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{text.overviewFor(stats.monthLabel)}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded border p-4">
            <p className="text-sm">{text.activeCustomers}</p>
            <p className="text-2xl font-semibold">{stats.activeCustomers}</p>
            <p className="text-xs">{text.ofTotalCustomers(stats.totalCustomers)}</p>
          </div>
          <div className="rounded border p-4">
            <p className="text-sm">{text.billedThisMonth}</p>
            <p className="text-2xl font-semibold">{formatMoney(stats.billedThisMonth)}</p>
          </div>
          <div className="rounded border p-4">
            <p className="text-sm">{text.collectedThisMonth}</p>
            <p className="text-2xl font-semibold">{formatMoney(stats.collectedThisMonth)}</p>
          </div>
          <div className="rounded border p-4">
            <p className="text-sm">{text.outstandingThisMonth}</p>
            <p className="text-2xl font-semibold">{formatMoney(stats.outstandingThisMonth)}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded border p-4">
            <div>
              <p className="text-sm">{text.dueIn5Days}</p>
              <p className="text-xl font-semibold">{stats.dueSoonCount}</p>
            </div>
            {canAccess(session.role, ROUTES.due) && (
              <Link href={ROUTES.due} className="underline">
                {text.viewDueList}
              </Link>
            )}
          </div>
          <div className="flex items-center justify-between rounded border p-4">
            <div>
              <p className="text-sm">{text.overdueBills}</p>
              <p className="text-xl font-semibold">{stats.overdueCount}</p>
            </div>
            {canAccess(session.role, ROUTES.finance) && (
              <Link href={`${ROUTES.finance}?bucket=overdue`} className="underline">
                {text.viewFinance}
              </Link>
            )}
          </div>
        </div>
      </section>

      <nav className="flex flex-col gap-2">
        <h2 className="font-semibold">{text.menuTitle}</h2>
        <div className="flex flex-wrap gap-4">
          {allowedRoutes(session.role).map((rule) => (
            <Link key={rule.path} href={rule.path} className="underline">
              {STRINGS.nav[rule.path]}
            </Link>
          ))}
        </div>
      </nav>
    </main>
  );
}
