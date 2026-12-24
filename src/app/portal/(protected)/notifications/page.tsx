"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/FormControls";
import { ErrorAlert } from "@/components/ui/Alert";

type Notification = { id: string; title: string; body: string; createdAt: string; readAt: string | null };

export default function PortalNotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/portal/notifications");
    const data = await res.json().catch(() => null);
    if (!res.ok) { setError(data?.error ?? "Failed to load notifications."); return; }
    setItems(data.notifications ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/portal/notifications");
      const data = await res.json().catch(() => null);
      if (cancelled) return;
      if (!res.ok) { setError(data?.error ?? "Failed to load notifications."); return; }
      setItems(data.notifications ?? []);
    })();
    return () => { cancelled = true; };
  }, []);

  async function markAllRead() {
    await fetch("/api/portal/notifications", { method: "POST" });
    await load();
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">Notifications</h1>
          <p className="mt-1 text-sm text-muted">Account updates and service messages.</p>
        </div>
        {items.some((n) => !n.readAt) && <Button variant="secondary" onClick={() => void markAllRead()}>Mark all read</Button>}
      </div>
      <ErrorAlert message={error} />
      <Card>
        {items.length === 0 ? <p className="text-sm text-muted">No notifications yet.</p> : (
          <div className="space-y-3">
            {items.map((n) => (
              <div key={n.id} className={`rounded-xl border border-border p-4 ${n.readAt ? "bg-surface" : "bg-accent-soft/40"}`}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-foreground">{n.title}</p>
                  <p className="text-xs text-muted">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
                <p className="mt-2 text-sm text-muted">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
