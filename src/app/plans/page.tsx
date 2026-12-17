"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PlanForm, { type PlanFormValues } from "@/components/plans/PlanForm";
import { formatMoney } from "@/lib/money";
import { API_ROUTES, ROUTES } from "@/lib/roles";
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
    <main className="flex flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{text.title}</h1>
        <Link href={ROUTES.dashboard} className="underline">
          {STRINGS.nav[ROUTES.dashboard]}
        </Link>
      </div>

      {loading && <p>{text.loading}</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {actionError && <p role="alert">{actionError}</p>}
      {!loading && !loadError && plans.length === 0 && <p>{text.empty}</p>}

      {plans.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full max-w-2xl border-collapse text-left">
            <thead>
              <tr>
                <th className="border-b p-2">{text.columnName}</th>
                <th className="border-b p-2">{text.columnRate}</th>
                <th className="border-b p-2">{text.columnStatus}</th>
                <th className="border-b p-2">{text.columnActions}</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.id}>
                  <td className="border-b p-2">{plan.name}</td>
                  <td className="border-b p-2">{formatMoney(plan.monthlyRate)}</td>
                  <td className="border-b p-2">
                    {plan.isActive ? text.statusActive : text.statusInactive}
                  </td>
                  <td className="border-b p-2">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setEditing(plan)}
                        className="underline"
                      >
                        {text.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleActive(plan)}
                        className="underline"
                      >
                        {plan.isActive ? text.deactivate : text.activate}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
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
      </section>
    </main>
  );
}
