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
          : "cyan";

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

export function MessageStatusBadge({ status }: { status: string }) {
  const label = STRINGS.messages.statuses[status] ?? status;
  const tone =
    status === "READ" || status === "DELIVERED"
      ? "success"
      : status === "FAILED"
        ? "danger"
        : status === "SENT"
          ? "cyan"
          : "warning";

  return <Badge tone={tone}>{label}</Badge>;
}

export function TruckStatusBadge({ status }: { status: string }) {
  const label =
    status === "ON_TRACK"
      ? "On track"
      : status === "DELAYED"
        ? "Delayed"
        : "Completed";
  const tone =
    status === "ON_TRACK" || status === "COMPLETED" ? "success" : "warning";
  return <Badge tone={tone}>{label}</Badge>;
}
