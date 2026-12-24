"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/FormControls";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";

type Ticket = {
  id: string; category: string; subject: string; description: string; status: string; adminNotes: string | null; createdAt: string;
  customer: { name: string; customerCode: string; whatsappNumber: string };
};

const STATUSES = ["SUBMITTED","UNDER_REVIEW","IN_PROGRESS","RESOLVED","CLOSED"] as const;

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadTickets() {
    const res = await fetch("/api/support-tickets");
    const data = await res.json().catch(() => null);
    if (!res.ok) { setError(data?.error ?? "Failed to load tickets."); return; }
    setTickets(data.tickets ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await fetch("/api/support-tickets");
      const data = await res.json().catch(() => null);
      if (cancelled) return;
      if (!res.ok) { setError(data?.error ?? "Failed to load tickets."); return; }
      setTickets(data.tickets ?? []);
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  async function updateStatus(id: string, status: string) {
    setError(""); setMessage("");
    const res = await fetch(`/api/support-tickets/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const data = await res.json().catch(() => null);
    if (!res.ok) { setError(data?.error ?? "Failed to update ticket."); return; }
    setMessage("Ticket updated.");
    await loadTickets();
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader title="Support tickets" subtitle="Customer support requests from the portal." />
      <ErrorAlert message={error} />
      <StatusAlert message={message} />
      <Card>
        {tickets.length === 0 ? <p className="text-sm text-muted">No support tickets yet.</p> : (
          <DataTable>
            <TableHead>
              <tr>
                <Th>When</Th>
                <Th>Customer</Th>
                <Th>Category</Th>
                <Th>Subject</Th>
                <Th>Status</Th>
                <Th>Action</Th>
              </tr>
            </TableHead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-surface-muted/40 transition-colors">
                  <Td className="font-mono text-xs text-muted">{new Date(t.createdAt).toLocaleString()}</Td>
                  <Td><div className="font-medium text-foreground">{t.customer.name}</div><div className="font-mono text-xs text-muted">{t.customer.customerCode}</div></Td>
                  <Td>{t.category.replaceAll("_"," ")}</Td>
                  <Td><div className="font-medium text-foreground">{t.subject}</div><div className="max-w-md text-xs text-muted">{t.description}</div></Td>
                  <Td><Badge tone={t.status === "RESOLVED" || t.status === "CLOSED" ? "success" : t.status === "IN_PROGRESS" ? "info" : "warning"}>{t.status.replaceAll("_"," ")}</Badge></Td>
                  <Td>
                    <Select value={t.status} onChange={(e) => void updateStatus(t.id, e.target.value)}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}
                    </Select>
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Card>
    </div>
  );
}
