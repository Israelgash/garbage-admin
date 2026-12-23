"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import BrandLogo from "@/components/ui/BrandLogo";
import { API_ROUTES, canAccess, ROUTES, type RoleName } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type Props = {
  userName: string;
  userRole: RoleName;
  pendingDueCount: number;
  openRequestsCount: number;
  children: ReactNode;
};

const TOP_NAV_PATHS = [
  ROUTES.dashboard,
  ROUTES.areas,
  ROUTES.customers,
  ROUTES.bills,
  ROUTES.messages,
  ROUTES.audit,
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatRoleLabel(role: RoleName): string {
  if (role === "ADMIN") return "Admin";
  if (role === "FINANCE") return "Finance";
  return "Operations";
}

export default function AppShell({
  userName,
  userRole,
  pendingDueCount,
  openRequestsCount,
  children,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const navItems = TOP_NAV_PATHS.filter((path) => canAccess(userRole, path));

  function isActive(path: string) {
    if (path === ROUTES.bills && (pathname === ROUTES.payments || pathname === ROUTES.finance || pathname === ROUTES.plans)) {
      return true;
    }
    return pathname === path || pathname.startsWith(path + "/");
  }

  async function handleLogout() {
    await fetch(API_ROUTES.logout, { method: "POST" });
    router.push(ROUTES.login);
    router.refresh();
  }

  const initials = getInitials(userName);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Sticky 64px top header */}
      <header className="sticky top-0 z-40 h-16 border-b border-border bg-surface/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href={ROUTES.dashboard} className="shrink-0">
              <BrandLogo />
            </Link>

            <nav aria-label={STRINGS.dashboard.menuTitle} className="hidden items-center gap-1 lg:flex">
              {navItems.map((path) => {
                const active = isActive(path);
                return (
                  <Link
                    key={path}
                    href={path}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted hover:bg-surface-muted hover:text-foreground"
                    }`}
                  >
                    <span>{STRINGS.nav[path]}</span>
                    {path === ROUTES.messages && pendingDueCount > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 font-mono text-[11px] font-semibold tabular-nums ${
                          active
                            ? "bg-cyan text-primary-foreground"
                            : "bg-cyan-soft text-cyan-dark"
                        }`}
                      >
                        {pendingDueCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={ROUTES.portal}
              className="hidden rounded-full border border-cyan/30 bg-cyan-soft px-3 py-1 text-xs font-semibold text-cyan-dark transition-colors hover:bg-cyan hover:text-primary-foreground xl:inline-flex"
            >
              {STRINGS.nav[ROUTES.portal]}
            </Link>

            {/* Notification bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((o) => !o)}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {(pendingDueCount > 0 || openRequestsCount > 0) && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-cyan ring-2 ring-surface" />
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-[14px] border border-border bg-surface p-3 shadow-card">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                    Alerts & Queue
                  </p>
                  <div className="flex flex-col gap-2 text-xs">
                    <Link
                      href={ROUTES.messages}
                      onClick={() => setBellOpen(false)}
                      className="flex items-center justify-between rounded-[8px] bg-surface-muted px-3 py-2 text-foreground hover:bg-surface-subtle"
                    >
                      <span>5-day due reminders pending</span>
                      <Badge tone="cyan">{pendingDueCount}</Badge>
                    </Link>
                    <Link
                      href={ROUTES.portal}
                      onClick={() => setBellOpen(false)}
                      className="flex items-center justify-between rounded-[8px] bg-surface-muted px-3 py-2 text-foreground hover:bg-surface-subtle"
                    >
                      <span>Resident portal requests</span>
                      <Badge tone="warning">{openRequestsCount}</Badge>
                    </Link>
                    {canAccess(userRole, ROUTES.users) && (
                      <Link
                        href={ROUTES.users}
                        onClick={() => setBellOpen(false)}
                        className="rounded-[8px] px-3 py-1.5 font-medium text-primary hover:bg-surface-muted"
                      >
                        Manage staff users →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Staff profile */}
            <div className="hidden items-center gap-2.5 rounded-full border border-border bg-surface-muted/70 py-1 pr-3 pl-1 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary font-display text-xs font-bold text-primary-foreground">
                {initials}
              </span>
              <span className="text-xs font-semibold text-foreground">
                {userName} · {formatRoleLabel(userRole)} · All areas
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="hidden rounded-[8px] border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-muted hover:bg-surface-muted hover:text-foreground sm:inline-flex"
            >
              {STRINGS.logout}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-expanded={mobileOpen}
              className="rounded-[8px] border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground lg:hidden"
            >
              {mobileOpen ? STRINGS.navClose : STRINGS.navMenu}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileOpen && (
          <div className="border-b border-border bg-surface px-4 py-3 shadow-card lg:hidden">
            <nav className="flex flex-col gap-1">
              {navItems.map((path) => {
                const active = isActive(path);
                return (
                  <Link
                    key={path}
                    href={path}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded-[8px] px-3 py-2 text-sm font-semibold ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    <span>{STRINGS.nav[path]}</span>
                    {path === ROUTES.messages && pendingDueCount > 0 && (
                      <Badge tone="cyan">{pendingDueCount}</Badge>
                    )}
                  </Link>
                );
              })}
              <Link
                href={ROUTES.portal}
                onClick={() => setMobileOpen(false)}
                className="rounded-[8px] px-3 py-2 text-sm font-semibold text-cyan hover:bg-surface-muted"
              >
                {STRINGS.nav[ROUTES.portal]}
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="mt-1 rounded-[8px] border border-border px-3 py-2 text-left text-sm font-semibold text-muted hover:bg-surface-muted"
              >
                {STRINGS.logout}
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Main workspace */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 print:p-0">
        {children}
      </main>
    </div>
  );
}
