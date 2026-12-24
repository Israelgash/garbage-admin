"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import LogoutButton from "@/components/LogoutButton";
import { Badge } from "@/components/ui/Badge";
import BrandLogo from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeProvider";
import { allowedRoutes, type RoleName } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type Props = {
  userName: string;
  userRole: RoleName;
  children: ReactNode;
};

export default function AppShell({ userName, userRole, children }: Props) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = allowedRoutes(userRole);

  function isActive(path: string) {
    return pathname === path || pathname.startsWith(path + "/");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      {/* Mobile top bar */}
      <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 lg:hidden print:hidden">
        <BrandLogo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-muted"
          >
            {mobileOpen ? STRINGS.navClose : STRINGS.navMenu}
          </button>
        </div>
      </header>

      {/* Sidebar navigation */}
      <aside
        className={`${mobileOpen ? "flex" : "hidden"} w-full shrink-0 flex-col justify-between border-b border-border bg-surface p-4 lg:flex lg:w-64 lg:border-b-0 lg:border-r print:hidden`}
      >
        <div className="flex flex-col gap-6">
          <div className="hidden lg:block">
            <BrandLogo />
          </div>

          <nav aria-label={STRINGS.dashboard.menuTitle} className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-all ${active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-surface-muted"}`}
                >
                  {STRINGS.nav[item.path]}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 pt-4 border-t border-border">
            <ThemeToggle />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium text-foreground">{userName}</span>
            <Badge>{userRole}</Badge>
          </div>
          <LogoutButton />
        </div>
      </aside>

      {/* Main page content */}
      <main className="flex-1 p-5 sm:p-8 print:p-0">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
