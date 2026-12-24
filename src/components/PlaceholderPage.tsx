import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { buttonClassName } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader
        title={title}
        actions={
          <Link href={ROUTES.dashboard} className={buttonClassName("secondary")}>
            {STRINGS.nav[ROUTES.dashboard]}
          </Link>
        }
      />
      <Card>
        <p className="text-sm text-muted">{STRINGS.placeholder}</p>
      </Card>
    </div>
  );
}
