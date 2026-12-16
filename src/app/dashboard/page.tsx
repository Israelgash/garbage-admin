import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import { getSession } from "@/lib/getSession";
import { allowedRoutes } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { denied } = await searchParams;
  const session = await getSession();
  if (!session) return null; // the proxy already sends logged-out visitors to the login page

  return (
    <main className="flex flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">{STRINGS.dashboard.title}</h1>
      <p>{STRINGS.dashboard.signedInAs(session.name, session.role)}</p>
      {denied && <p role="alert">{STRINGS.dashboard.accessDenied}</p>}
      <nav className="flex flex-col gap-1">
        <h2 className="font-semibold">{STRINGS.dashboard.menuTitle}</h2>
        {allowedRoutes(session.role).map((rule) => (
          <Link key={rule.path} href={rule.path} className="underline">
            {STRINGS.nav[rule.path]}
          </Link>
        ))}
      </nav>
      <div>
        <LogoutButton />
      </div>
    </main>
  );
}
