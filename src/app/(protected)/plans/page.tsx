"use client";

import { useEffect, useState } from "react";
import PlanForm, { type PlanFormValues } from "@/components/plans/PlanForm";
import { ErrorAlert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { ActiveBadge } from "@/components/ui/StatusBadge";
import { formatMoney } from "@/lib/money";
import { API_ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type PlanRow = {
  id: string;
  name: string;
  monthlyRate: number;
  isActive: boolean;
};

export default function PlansPage() {
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState<PlanRow | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const text = STRINGS.plans;

  useEffect(() => {
    let cancelled = false;
    async function loadPlans() {
      try {
        const response = await fetch(API_ROUTES.plans);
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          setLoadError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setPlans(data.plans);
        setLoadError("");
      } catch {
        if (!cancelled) setLoadError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadPlans();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  async function savePlan(values: PlanFormValues, id?: string): Promise<string | null> {
    try {
      const response = await fetch(id ? API_ROUTES.plans + "/" + id : API_ROUTES.plans, {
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

  async function toggleActive(plan: PlanRow) {
    setActionError("");
    const message = await savePlan(
      {
        name: plan.name,
        monthlyRate: plan.monthlyRate,
        isActive: !plan.isActive,
      },
      plan.id,
    );
    if (message) setActionError(message);
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader
        title={text.title}
        subtitle="Manage monthly rate plans for households and businesses."
      />

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted animate-pulse-gentle">
          <span className="h-3 w-3 rounded-full bg-surface-muted animate-shimmer" />
          {text.loading}
        </div>
      )}
      <ErrorAlert message={loadError} />
      <ErrorAlert message={actionError} />
      {!loading && !loadError && plans.length === 0 && (
        <Card className="text-center py-8">
          <p className="text-sm text-muted">{text.empty}</p>
        </Card>
      )}

      {plans.length > 0 && (
        <Card>
          <DataTable>
            <TableHead>
              <tr>
                <Th>{text.columnName}</Th>
                <Th className="text-right">{text.columnRate}</Th>
                <Th>{text.columnStatus}</Th>
                <Th className="text-right">{text.columnActions}</Th>
              </tr>
            </TableHead>
            <tbody>
              {plans.map((plan) => (
                <tr
                  key={plan.id}
                  className="hover:bg-surface-muted/40 transition-colors"
                >
                  <Td className="font-medium text-foreground">{plan.name}</Td>
                  <Td className="font-mono tabular-nums text-muted text-right">
                    {formatMoney(plan.monthlyRate)}
                  </Td>
                  <Td>
                    <ActiveBadge
                      active={plan.isActive}
                      activeLabel={text.statusActive}
                      inactiveLabel={text.statusInactive}
                    />
                  </Td>
                  <Td className="text-right">
                    <div className="flex gap-2 font-medium">
                      <button
                        type="button"
                        onClick={() => setEditing(plan)}
                        className="text-primary hover:text-primary-hover hover:underline"
                      >
                        {text.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleActive(plan)}
                        className="text-muted hover:text-foreground hover:underline"
                      >
                        {plan.isActive ? text.deactivate : text.activate}
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </Card>
      )}

      <Card>
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          {editing ? text.editTitle : text.addTitle}
        </h2>
        {editing ? (
          <PlanForm
            key={editing.id}
            initial={{
              name: editing.name,
              monthlyRate: editing.monthlyRate,
              isActive: editing.isActive,
            }}
            submitLabel={text.save}
            onSubmit={async (values) => {
              const message = await savePlan(values, editing.id);
              if (!message) setEditing(null);
              return message;
            }}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <PlanForm submitLabel={text.add} onSubmit={(values) => savePlan(values)} />
        )}
      </Card>
    </div>
  );
}
