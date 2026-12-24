import { Suspense } from "react";
import PortalActivateClient from "./PortalActivateClient";

export default function PortalActivatePage() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-background p-6 text-sm text-muted">Loading...</main>}>
      <PortalActivateClient />
    </Suspense>
  );
}
