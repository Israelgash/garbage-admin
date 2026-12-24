"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Button, FormField, Input, Select } from "@/components/ui/FormControls";

type Ticket = { id: string; category: string; subject: string; description: string; status: string; createdAt: string };

const CATEGORIES = [
  ["MISSED_COLLECTION","Missed collection"],
  ["SERVICE_COMPLAINT","Service complaint"],
  ["BILLING_ENQUIRY","Billing enquiry"],
  ["PAYMENT_ENQUIRY","Payment enquiry"],
  ["GENERAL","General support"],
] as const;

export default function PortalSupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [category, setCategory] = useState<string>("GENERAL");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadTickets() {
    const res = await fetch("/api/portal/support");
    const data = await res.json().catch(() => null);
    if (res.ok) setTickets(data.tickets ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await fetch("/api/portal/support");
      const data = await res.json().catch(() => null);
      if (!cancelled && res.ok) setTickets(data.tickets ?? []);
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(""); setSuccess(""); setSaving(true);
    try {
      const res = await fetch("/api/portal/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category, subject, description }) });
      const data = await res.json().catch(() => null);
      if (!res.ok) { setError(data?.error ?? "Could not submit request."); return; }
      setSuccess("Support request submitted.");
      setSubject(""); setDescription(""); setCategory("GENERAL");
      await loadTickets();
    } catch { setError("Could not reach the server."); } finally { setSaving(false); }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">Support</h1>
        <p className="mt-1 text-sm text-muted">Submit a request and track its status.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-heading text-base font-semibold text-foreground">New request</h2>
          <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <FormField label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </FormField>
            <FormField label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief summary" /></FormField>
            <FormField label="Description">
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/20 focus:ring-4" placeholder="Describe the issue" />
            </FormField>
            <ErrorAlert message={error} />
            <StatusAlert message={success} />
            <Button type="submit" disabled={saving}>{saving ? "Submitting..." : "Submit request"}</Button>
          </form>
        </Card>
        <Card>
          <h2 className="font-heading text-base font-semibold text-foreground">Your requests</h2>
          {tickets.length === 0 ? <p className="mt-3 text-sm text-muted">No support requests yet.</p> : (
            <div className="mt-4 space-y-3">
              {tickets.map((t) => (
                <div key={t.id} className="rounded-xl border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{t.subject}</p>
                      <p className="text-xs text-muted">{t.category.replaceAll("_"," ")} • {new Date(t.createdAt).toLocaleString()}</p>
                    </div>
                    <Badge tone={t.status === "RESOLVED" || t.status === "CLOSED" ? "success" : t.status === "IN_PROGRESS" ? "info" : "warning"}>{t.status.replaceAll("_"," ")}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">{t.description}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
