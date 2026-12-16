"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AreaForm, { type AreaFormValues } from "@/components/areas/AreaForm";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type Area = { id: string; name: string; collectionDay: string };

export default function AreasPage() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState<Area | null>(null);

  // The page only talks to our own API, never to the database.
  const loadAreas = useCallback(async () => {
    try {
      const response = await fetch(API_ROUTES.areas);
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setLoadError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setAreas(data.areas);
      setLoadError("");
    } catch {
      setLoadError(STRINGS.errors.network);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAreas();
  }, [loadAreas]);

  async function saveArea(values: AreaFormValues, id?: string): Promise<string | null> {
    try {
      const response = await fetch(id ? API_ROUTES.areas + "/" + id : API_ROUTES.areas, {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) return data?.error ?? STRINGS.errors.server;
      await loadAreas();
      return null;
    } catch {
      return STRINGS.errors.network;
    }
  }

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{STRINGS.areas.title}</h1>
        <Link href={ROUTES.dashboard} className="underline">
          {STRINGS.nav[ROUTES.dashboard]}
        </Link>
      </div>

      {loading && <p>{STRINGS.areas.loading}</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && areas.length === 0 && <p>{STRINGS.areas.empty}</p>}

      {areas.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full max-w-2xl border-collapse text-left">
            <thead>
              <tr>
                <th className="border-b p-2">{STRINGS.areas.columnName}</th>
                <th className="border-b p-2">{STRINGS.areas.columnDay}</th>
                <th className="border-b p-2">{STRINGS.areas.columnActions}</th>
              </tr>
            </thead>
            <tbody>
              {areas.map((area) => (
                <tr key={area.id}>
                  <td className="border-b p-2">{area.name}</td>
                  <td className="border-b p-2">{STRINGS.weekdays[area.collectionDay]}</td>
                  <td className="border-b p-2">
                    <button
                      type="button"
                      onClick={() => setEditing(area)}
                      className="underline"
                    >
                      {STRINGS.areas.edit}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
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
      </section>
    </main>
  );
}
