import { Badge } from "@/components/ui/Badge";
import { STRINGS } from "@/lib/strings";

export function BillStatusBadge({
  status,
  isOverdue = false,
}: {
  status: string;
  isOverdue?: boolean;
}) {
  const label = STRINGS.bills.statuses[status] ?? status;
  const tone =
    status === "PAID"
      ? "success"
      : isOverdue
        ? "danger"
        : status === "PART_PAID"
          ? "warning"
          : "neutral";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge tone={tone}>{label}</Badge>
      {isOverdue && <Badge tone="danger">{STRINGS.finance.overdueTag}</Badge>}
    </div>
  );
}

export function ActiveBadge({
  active,
  activeLabel,
  inactiveLabel,
}: {
  active: boolean;
  activeLabel: string;
  inactiveLabel: string;
}) {
  return (
    <Badge tone={active ? "success" : "danger"}>
      {active ? activeLabel : inactiveLabel}
    </Badge>
  );
}
