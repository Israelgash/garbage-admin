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
  type: "BILL" | "PAYMENT" | "MESSAGE";
  occurredAt: string;
  actorId: string | null;
  actorName: string;
  actorRole: string | null;
  summary: string;
};

const ACTIVITY_TYPES = ["all", "BILL", "PAYMENT", "MESSAGE"] as const;

function badgeToneForType(type: AuditEvent["type"]) {
  if (type === "PAYMENT") return "success";
  if (type === "MESSAGE") return "warning";
  return "neutral";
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
  const [typeFilter, setTypeFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("");
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [actors, setActors] = useState<{ id: string; name: string; role: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const text = STRINGS.audit;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ type: typeFilter });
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
  }, [typeFilter, actorFilter]);

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader title={text.title} subtitle={text.subtitle} />

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={text.filterTypeLabel}>
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              {ACTIVITY_TYPES.map((value) => (
                <option key={value} value={value}>
                  {text.types[value]}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label={text.filterActorLabel}>
            <Select value={actorFilter} onChange={(e) => setActorFilter(e.target.value)}>
              <option value="">{text.allActors}</option>
              <option value="system">{text.systemActor}</option>
              {actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.name} ({actor.role})
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Card>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted animate-pulse-gentle">
          <span className="h-3 w-3 rounded-full bg-surface-muted animate-shimmer" />
          {text.loading}
        </div>
      )}
      <ErrorAlert message={error} />
      {!loading && !error && events.length === 0 && (
        <Card className="text-center py-8">
          <p className="text-sm text-muted">{text.empty}</p>
        </Card>
      )}

      {events.length > 0 && (
        <Card>
          <DataTable>
          <TableHead>
            <tr>
              <Th>{text.columnWhen}</Th>
              <Th>{text.columnType}</Th>
              <Th>{text.columnActor}</Th>
              <Th>{text.columnSummary}</Th>
            </tr>
          </TableHead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id} className="hover:bg-surface-muted/40">
                <Td className="font-mono text-xs">{formatDateTime(event.occurredAt)}</Td>
                <Td>
                  <Badge tone={badgeToneForType(event.type)}>
                    {text.types[event.type] ?? event.type}
                  </Badge>
                </Td>
                <Td className="font-medium text-foreground">
                  {event.actorName}
                  {event.actorRole && (
                    <span className="ml-2 text-xs font-normal text-muted">
                      ({event.actorRole})
                    </span>
                  )}
                </Td>
                <Td>{event.summary}</Td>
              </tr>
            ))}
          </tbody>
          </DataTable>
        </Card>
      )}
    </div>
  );
}
