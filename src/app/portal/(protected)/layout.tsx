import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/getCustomerSession";
import BrandLogo from "@/components/ui/BrandLogo";

export default async function PortalProtectedLayout({ children }: { children: ReactNode }) {
  const session = await getCustomerSession();
  if (!session) redirect("/portal/login");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/portal/dashboard" className="flex items-center gap-3">
            <BrandLogo />
            <div>
              <p className="font-heading text-sm font-semibold text-foreground">CleanCity Customer Portal</p>
              <p className="text-xs text-muted">{session.customerCode}</p>
            </div>
          </Link>
          <form action="/api/portal/auth/logout" method="post">
            <button className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted">Log out</button>
          </form>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-4 overflow-x-auto px-4 pb-3 text-sm sm:px-6">
          {[
            ["/portal/dashboard", "Dashboard"],
            ["/portal/bills", "Bills"],
            ["/portal/payments", "Payments"],
            ["/portal/schedule", "Schedule"],
            ["/portal/statement", "Statement"],
            ["/portal/notifications", "Notifications"],
            ["/portal/support", "Support"],
            ["/portal/profile", "Profile"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap text-muted hover:text-foreground transition-colors">
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
