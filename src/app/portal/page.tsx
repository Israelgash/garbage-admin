import PortalClient from "@/components/portal/PortalClient";
import { getResidentPortalData } from "@/services/portalService";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const initialData = await getResidentPortalData();
  if (!initialData) {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <p className="text-sm text-muted">
          Resident portal data is not initialized yet. Run database seed first.
        </p>
      </main>
    );
  }

  return <PortalClient initialData={initialData} />;
}
