"use client";

import { useEffect, useState } from "react";
import { ErrorAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { FormField, Select } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type AuditEvent = {
  id: string;
  module: "BILLING" | "WHATSAPP" | "ROUTES";
  occurredAt: string;
  actorId: string | null;
  actorName: string;
  actorRole: string | null;
  summary: string;
};

const MODULE_PILLS: { key: string; label: string }[] = [
  { key: "ALL", label: "All events" },
  { key: "BILLING", label: "Billing" },
  { key: "WHATSAPP", label: "WhatsApp" },
  { key: "ROUTES", label: "Routes" },
];

function badgeToneForModule(module: AuditEvent["module"]) {
  if (module === "BILLING") return "navy";
  if (module === "WHATSAPP") return "cyan";
  return "warning";
}

function moduleLabel(module: AuditEvent["module"]) {
  if (module === "BILLING") return "Billing";
  if (module === "WHATSAPP") return "WhatsApp";
  return "Routes";
}

function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AuditPage() {
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [actorFilter, setActorFilter] = useState("");
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [actors, setActors] = useState<{ id: string; name: string; role: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ type: moduleFilter });
    if (actorFilter) params.set("actorId", actorFilter);

    async function loadAudit() {
      try {
        const response = await fetch(`${API_ROUTES.audit}?${params.toString()}`);
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          setError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setEvents(data.events);
        setActors(data.actors);
        setError("");
      } catch {
        if (!cancelled) setError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadAudit();
    return () => {
      cancelled = true;
    };
  }, [moduleFilter, actorFilter]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="System Audit Log"
        subtitle="Immutable activity log across Billing, WhatsApp Meta API dispatches, and Fleet Routes."
        actions={<Badge tone="navy">Immutable log</Badge>}
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {MODULE_PILLS.map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setModuleFilter(pill.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  moduleFilter === pill.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface-muted text-muted hover:text-foreground"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="w-60">
            <FormField label="Actor">
              <Select value={actorFilter} onChange={(e) => setActorFilter(e.target.value)}>
                <option value="">All actors</option>
                <option value="system">Drivers / Meta API / Residents</option>
                {actors.map((actor) => (
                  <option key={actor.id} value={actor.id}>
                    {actor.name} ({actor.role})
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
        </div>
      </Card>

      {loading && <p className="text-sm text-muted">Loading activity log...</p>}
      <ErrorAlert message={error} />
      {!loading && !error && events.length === 0 && (
        <Card>
          <p className="text-sm text-muted">No recorded events match the selected filter.</p>
        </Card>
      )}

      {events.length > 0 && (
        <DataTable>
          <TableHead>
            <tr>
              <Th>Timestamp</Th>
              <Th>Actor</Th>
              <Th>Module</Th>
              <Th>Action details</Th>
            </tr>
          </TableHead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id} className="hover:bg-surface-muted/40">
                <Td className="font-mono text-xs text-muted">
                  {formatDateTime(event.occurredAt)}
                </Td>
                <Td className="font-semibold text-foreground">
                  {event.actorName}
                  {event.actorRole && (
                    <span className="ml-2 text-[11px] font-normal text-muted">
                      ({event.actorRole})
                    </span>
                  )}
                </Td>
                <Td>
                  <Badge tone={badgeToneForModule(event.module)}>
                    {moduleLabel(event.module)}
                  </Badge>
                </Td>
                <Td className="text-sm text-foreground">{event.summary}</Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
