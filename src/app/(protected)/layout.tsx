import type { ReactNode } from "react";
import AppShell from "@/components/layout/AppShell";
import { getSession } from "@/lib/getSession";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session) return null;

  return (
    <AppShell userName={session.name} userRole={session.role}>
      {children}
    </AppShell>
  );
}
