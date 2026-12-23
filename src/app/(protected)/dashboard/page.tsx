import OverviewClient from "@/components/overview/OverviewClient";
import { ErrorAlert } from "@/components/ui/Alert";
import { getSession } from "@/lib/getSession";
import { canAccess, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import { getOperationsOverview } from "@/services/overviewService";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { denied } = await searchParams;
  const session = await getSession();
  if (!session) return null;

  const initialData = await getOperationsOverview(session.companyId);
  const canRunBills = canAccess(session.role, ROUTES.bills);

  return (
    <div className="flex flex-col gap-4">
      {denied && <ErrorAlert message={STRINGS.dashboard.accessDenied} />}
      <OverviewClient initialData={initialData} canRunBills={canRunBills} />
    </div>
  );
}
