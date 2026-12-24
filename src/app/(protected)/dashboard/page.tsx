import Link from "next/link";
import { ErrorAlert } from "@/components/ui/Alert";
import { Card, StatCard } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { getSession } from "@/lib/getSession";
import { formatMoney } from "@/lib/money";
import { allowedRoutes, canAccess, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import { getDashboardStats } from "@/services/dashboardService";
import { MapPin, Clock, CreditCard, DollarSign, FileText, Home, LayoutList, Users } from "lucide-react";

const ICONS: Record<string, typeof Home> = {
  Home,
  Users,
  Area: MapPin,
  FileText,
  CreditCard,
  DollarSign,
  Clock,
  LayoutList,
};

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

  const statCards = [
    {
      id: "totalCustomers",
      label: "Total Customers",
      value: stats.totalCustomers,
      hint: `${stats.activeCustomers} active · ${Math.max(0, stats.totalCustomers - stats.activeCustomers)} inactive`,
      icon: "Users",
    },
    {
      id: "activeCustomers",
      label: "Active Customers",
      value: stats.activeCustomers,
      hint: text.ofTotalCustomers(stats.totalCustomers),
      icon: "Users",
    },
    {
      id: "collectionAreas",
      label: "Collection Areas",
      value: "3",
      hint: "Weekly pickups scheduled",
      icon: "Area",
    },
    {
      id: "monthlyBills",
      label: "Monthly Bills",
      value: formatMoney(stats.billedThisMonth),
      hint: `Month: ${stats.monthLabel}`,
      icon: "FileText",
    },
    {
      id: "paymentsReceived",
      label: "Payments Received",
      value: formatMoney(stats.collectedThisMonth),
      hint: "Collected this month",
      icon: "CreditCard",
    },
    {
      id: "outstandingBalances",
      label: "Outstanding Balances",
      value: formatMoney(stats.outstandingThisMonth),
      hint: "Unpaid balance",
      icon: "DollarSign",
    },
    {
      id: "overdueBills",
      label: "Overdue Bills",
      value: stats.overdueCount,
      hint: "Needs attention",
      icon: "Clock",
    },
    {
      id: "upcomingCollections",
      label: "Upcoming Collections",
      value: stats.dueSoonCount,
      hint: "Due in next 5 days",
      icon: "LayoutList",
    },
  ];

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Hero section */}
      <Card className="p-0 overflow-hidden shadow-sm border-primary/30">
        <div className="relative h-48 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-accent/10" />
          <div
            className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1581597293672-8b661ce83f53?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-25"
          />
          <div className="relative z-10 p-6 sm:p-8">
            <h1 className="font-heading text-2xl font-bold text-foreground tracking-tight">
              Welcome back, Administrator
            </h1>
            <p className="mt-1 text-sm text-muted max-w-2xl">
              Together, we&apos;re building cleaner communities through smarter waste
              management.
            </p>
          </div>
        </div>
      </Card>

      {denied && <ErrorAlert message={text.accessDenied} />}

      {/* Stat cards grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        {statCards.map((card) => {
          const Icon = ICONS[card.icon];
          return (
            <StatCard
              key={card.id}
              label={card.label}
              value={card.value}
              hint={card.hint}
              icon={<Icon className="h-5 w-5" />}
              className="relative overflow-hidden"
            />
          );
        })}
      </section>

      <Card>
        <PageHeader
          title={text.menuTitle}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              {canAccess(session.role, ROUTES.bills) && (
                <Link
                  href={ROUTES.bills}
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover transition-all"
                >
                  Run monthly bills
                </Link>
              )}
            </div>
          }
        />
        <div className="flex flex-wrap gap-2.5">
          {allowedRoutes(session.role).map((rule) => (
            <Link
              key={rule.path}
              href={rule.path}
              className="inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted transition-all"
            >
              {STRINGS.nav[rule.path]}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
