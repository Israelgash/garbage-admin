"use client";

import { useEffect, useState } from "react";
import AreaForm, { type AreaFormValues } from "@/components/areas/AreaForm";
import { ErrorAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type Area = { id: string; name: string; collectionDay: string };

export default function AreasPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState<Area | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadAreas() {
      try {
        const response = await fetch(API_ROUTES.areas);
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          setLoadError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setAreas(data.areas);
        setLoadError("");
      } catch {
        if (!cancelled) setLoadError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadAreas();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  async function saveArea(values: AreaFormValues, id?: string): Promise<string | null> {
    try {
      const response = await fetch(id ? API_ROUTES.areas + "/" + id : API_ROUTES.areas, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) return data?.error ?? STRINGS.errors.server;
      setRefreshTick((t) => t + 1);
      return null;
    } catch {
      return STRINGS.errors.network;
    }
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader
        title={STRINGS.areas.title}
        subtitle="Manage collection areas and their weekly pickup schedules."
      />

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted animate-pulse-gentle">
          <span className="h-3 w-3 rounded-full bg-surface-muted animate-shimmer" />
          {STRINGS.areas.loading}
        </div>
      )}
      <ErrorAlert message={loadError} />
      {!loading && !loadError && areas.length === 0 && (
        <Card className="text-center py-8">
          <p className="text-sm text-muted">{STRINGS.areas.empty}</p>
        </Card>
      )}

      {areas.length > 0 && (
        <Card>
          <DataTable>
            <TableHead>
              <tr>
                <Th>{STRINGS.areas.columnName}</Th>
                <Th>{STRINGS.areas.columnDay}</Th>
                <Th className="text-right">{STRINGS.areas.columnActions}</Th>
              </tr>
            </TableHead>
            <tbody>
              {areas.map((area) => (
                <tr
                  key={area.id}
                  className="hover:bg-surface-muted/40 transition-colors"
                >
                  <Td className="font-medium text-foreground">{area.name}</Td>
                  <Td>
                    <Badge tone="info">
                      {STRINGS.weekdays[area.collectionDay]}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <button
                      type="button"
                      onClick={() => setEditing(area)}
                      className="font-medium text-primary hover:text-primary-hover hover:underline"
                    >
                      {STRINGS.areas.edit}
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </Card>
      )}

      <Card>
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          {editing ? STRINGS.areas.editTitle : STRINGS.areas.addTitle}
        </h2>
        {editing ? (
          <AreaForm
            key={editing.id}
            initial={{ name: editing.name, collectionDay: editing.collectionDay }}
            submitLabel={STRINGS.areas.save}
            onSubmit={async (values) => {
              const message = await saveArea(values, editing.id);
              if (!message) setEditing(null);
              return message;
            }}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <AreaForm submitLabel={STRINGS.areas.add} onSubmit={(values) => saveArea(values)} />
        )}
      </Card>
    </div>
  );
}
