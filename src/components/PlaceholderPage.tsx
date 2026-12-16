import Link from "next/link";
import { ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <main className="flex flex-col gap-3 p-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p>{STRINGS.placeholder}</p>
      <Link href={ROUTES.dashboard} className="underline">
        {STRINGS.nav[ROUTES.dashboard]}
      </Link>
    </main>
  );
}
