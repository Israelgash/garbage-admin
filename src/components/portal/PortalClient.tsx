"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import BrandLogo from "@/components/ui/BrandLogo";
import { Card } from "@/components/ui/Card";
import { Button, FormField, Input, Select, Textarea } from "@/components/ui/FormControls";
import { BillStatusBadge } from "@/components/ui/StatusBadge";
import { formatMoney } from "@/lib/money";
import { API_ROUTES, ROUTES } from "@/lib/roles";

type PortalData = {
  companyName: string;
  resident: {
    id: string;
    name: string;
    address: string;
    whatsappNumber: string;
    areaId: string;
    areaName: string;
    zoneCode: string;
    planName: string;
    monthlyRate: number;
  } | null;
  sampleResidents: {
    id: string;
    name: string;
    zoneCode: string;
    planName: string;
  }[];
  areas: {
    id: string;
    name: string;
    zoneCode: string;
    collectionDay: string;
    pickupWindow: string;
    truck: { code: string; driverName: string; status: string; etaLabel: string } | null;
  }[];
  selectedArea: {
    id: string;
    name: string;
    zoneCode: string;
    collectionDay: string;
    pickupWindow: string;
    truck: { code: string; driverName: string; status: string; etaLabel: string } | null;
    weeklyStrip: {
      key: string;
      short: string;
      scheduled: boolean;
      timeLabel: string;
      isPrimary: boolean;
    }[];
  } | null;
  bills: {
    id: string;
    monthKey: string;
    monthLabel: string;
    dueDate: string;
    amount: number;
    paidAmount: number;
    balance: number;
    status: string;
  }[];
  requests: {
    id: string;
    type: string;
    address: string;
    preferredDate: string;
    driverNotes: string;
    status: string;
    areaName: string;
    residentName: string;
    createdAt: string;
  }[];
  areaNotices: {
    id: string;
    type: string;
    areaName: string;
    createdAt: string;
    message: string;
  }[];
};

const PORTAL_SECTIONS = [
  { id: "schedule", label: "My Schedule" },
  { id: "request", label: "Submit Request" },
  { id: "bills", label: "My Bills" },
  { id: "notices", label: "Area Notices" },
] as const;

const REQUEST_TYPES = [
  { value: "MISSED_PICKUP", label: "Missed pickup" },
  { value: "BULK_WASTE", label: "Bulk waste" },
  { value: "DAMAGED_BIN", label: "Damaged bin" },
  { value: "EXTRA_PICKUP", label: "Extra pickup" },
] as const;

export default function PortalClient({ initialData }: { initialData: PortalData }) {
  const [data, setData] = useState<PortalData>(initialData);
  const [activeSection, setActiveSection] = useState<(typeof PORTAL_SECTIONS)[number]["id"]>("schedule");
  const [selectedZoneId, setSelectedZoneId] = useState(
    initialData.selectedArea?.id ?? initialData.areas[0]?.id ?? "",
  );
  const [selectedResidentId, setSelectedResidentId] = useState(
    initialData.resident?.id ?? "",
  );

  // Service request form
  const [requestType, setRequestType] = useState<string>("MISSED_PICKUP");
  const [address, setAddress] = useState(initialData.resident?.address ?? "");
  const [preferredDate, setPreferredDate] = useState("2026-12-26");
  const [driverNotes, setDriverNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function refreshPortal(nextCustomerId: string, nextAreaId: string) {
    const params = new URLSearchParams();
    if (nextCustomerId) params.set("customerId", nextCustomerId);
    if (nextAreaId) params.set("areaId", nextAreaId);
    const res = await fetch(`${API_ROUTES.portal}?${params.toString()}`);
    const json = await res.json().catch(() => null);
    if (res.ok && json) {
      setData(json);
      if (json.resident?.address) setAddress(json.resident.address);
    }
  }

  async function handleZoneChange(areaId: string) {
    setSelectedZoneId(areaId);
    await refreshPortal(selectedResidentId, areaId);
  }

  async function handleResidentChange(customerId: string) {
    setSelectedResidentId(customerId);
    await refreshPortal(customerId, "");
  }

  async function handleRequestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(API_ROUTES.portalRequests, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedResidentId || undefined,
          areaId: selectedZoneId,
          type: requestType,
          address,
          preferredDate,
          driverNotes,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error ?? "Unable to submit request.");
        return;
      }
      setSuccess("Service request submitted. Dispatch has received your ticket.");
      setDriverNotes("");
      await refreshPortal(selectedResidentId, selectedZoneId);
    } catch {
      setError("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  }

  const latestBill = data.bills[0] ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Simplified resident header */}
      <header className="sticky top-0 z-40 h-16 border-b border-border bg-surface">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href={ROUTES.portal}>
              <BrandLogo subtitle="Resident Portal" />
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {PORTAL_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`rounded-[8px] px-3 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                    activeSection === sec.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted hover:bg-surface-muted hover:text-foreground"
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {data.resident && (
              <div className="hidden items-center gap-2 rounded-full border border-border bg-surface-muted py-1 pr-3 pl-1 sm:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan font-display text-xs font-bold text-primary-foreground">
                  {data.resident.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)}
                </span>
                <span className="text-xs font-semibold text-foreground">
                  {data.resident.name} · {data.resident.zoneCode} · {data.resident.planName}
                </span>
              </div>
            )}
            <Link
              href={ROUTES.dashboard}
              className="rounded-[8px] border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:bg-surface-muted"
            >
              Staff Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        {/* Resident & Zone switcher bar */}
        <Card className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan">
              EasyClean Self-Service
            </p>
            <h1 className="font-display text-2xl font-bold text-primary">
              Collection Schedule & Service Requests
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="w-52">
              <FormField label="Collection zone">
                <Select
                  value={selectedZoneId}
                  onChange={(e) => void handleZoneChange(e.target.value)}
                >
                  {data.areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
            {data.sampleResidents.length > 0 && (
              <div className="w-52">
                <FormField label="Resident profile">
                  <Select
                    value={selectedResidentId}
                    onChange={(e) => void handleResidentChange(e.target.value)}
                  >
                    {data.sampleResidents.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.zoneCode})
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
            )}
          </div>
        </Card>

        {/* Top summary cards: Next Scheduled Collection + Latest Monthly Bill */}
        <div className="grid gap-6 lg:grid-cols-12">
          {data.selectedArea && (
            <Card className="lg:col-span-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded-full bg-cyan-soft px-2.5 py-0.5 text-xs font-semibold text-cyan-dark">
                    Next Scheduled Collection
                  </span>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-primary">
                    {data.selectedArea.name}
                  </h2>
                  <p className="text-xs text-muted">
                    {data.selectedArea.pickupWindow} · Crew{" "}
                    {data.selectedArea.truck
                      ? `${data.selectedArea.truck.code} (${data.selectedArea.truck.driverName})`
                      : "Assigned"}
                  </p>
                </div>
                {data.selectedArea.truck && (
                  <Badge
                    tone={
                      data.selectedArea.truck.status === "DELAYED" ? "warning" : "success"
                    }
                  >
                    {data.selectedArea.truck.etaLabel}
                  </Badge>
                )}
              </div>

              {/* 6-day weekly pickup strip */}
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {data.selectedArea.weeklyStrip.map((day) => (
                  <div
                    key={day.key}
                    className={`flex flex-col items-center justify-center rounded-[10px] border px-2 py-3 text-center ${
                      day.scheduled
                        ? "border-primary/30 bg-accent-soft text-primary"
                        : "border-border bg-surface-muted/60 text-muted"
                    }`}
                  >
                    <span className="text-xs font-bold">{day.short}</span>
                    <span className="mt-1 font-mono text-xs font-semibold">
                      {day.timeLabel}
                    </span>
                    <span className="mt-1 text-[10px] font-medium">
                      {day.scheduled ? "Pickup" : "No pickup"}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="flex flex-col justify-between gap-4 lg:col-span-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                {latestBill ? `${latestBill.monthLabel} Bill` : "Current Bill"}
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-primary tabular-nums">
                {latestBill ? formatMoney(latestBill.amount) : "K 350.00"}
              </p>
              <p className="mt-1 text-xs text-muted">
                {data.resident?.planName ?? "Household"} plan · Due{" "}
                <span className="font-mono">{latestBill?.dueDate ?? "2026-12-31"}</span>
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              {latestBill ? (
                <BillStatusBadge status={latestBill.status} />
              ) : (
                <Badge tone="success">Paid</Badge>
              )}
              <button
                type="button"
                onClick={() => setActiveSection("bills")}
                className="text-xs font-semibold text-cyan hover:underline cursor-pointer"
              >
                Billing history →
              </button>
            </div>
          </Card>
        </div>

        {/* Service Request Form + Recent Requests & Area Notices */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <h2 className="mb-1 font-display text-base font-bold text-primary">
              Submit a Service Request
            </h2>
            <p className="mb-4 text-xs text-muted">
              Report a missed collection, request bulk waste pickup, or flag a damaged bin.
            </p>

            <form onSubmit={handleRequestSubmit} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Request type">
                  <Select
                    value={requestType}
                    onChange={(e) => setRequestType(e.target.value)}
                  >
                    {REQUEST_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField label="Preferred date">
                  <Input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                  />
                </FormField>
              </div>

              <FormField label="Street address">
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot 12, Cairo Road"
                  required
                />
              </FormField>

              <FormField label="Driver notes (optional)">
                <Textarea
                  rows={3}
                  value={driverNotes}
                  onChange={(e) => setDriverNotes(e.target.value)}
                  placeholder="Gate code, bin location, or extra bags..."
                />
              </FormField>

              <ErrorAlert message={error} />
              <StatusAlert message={success} />

              <div>
                <Button type="submit" variant="cyan" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit service request"}
                </Button>
              </div>
            </form>
          </Card>

          <div className="flex flex-col gap-6 lg:col-span-6">
            {/* My Recent Requests */}
            <Card>
              <h2 className="mb-3 font-display text-base font-bold text-primary">
                My Recent Requests
              </h2>
              {data.requests.length === 0 ? (
                <p className="text-xs text-muted">No service requests submitted yet.</p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {data.requests.slice(0, 5).map((req) => (
                    <div
                      key={req.id}
                      className="rounded-[10px] border border-border bg-surface-muted/60 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-foreground">
                          {req.type.replace(/_/g, " ")}
                        </span>
                        <Badge
                          tone={
                            req.status === "COMPLETED"
                              ? "success"
                              : req.status === "SCHEDULED"
                                ? "cyan"
                                : "warning"
                          }
                        >
                          {req.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-muted">
                        {req.address} · Preferred:{" "}
                        <span className="font-mono">{req.preferredDate}</span>
                      </p>
                      {req.driverNotes && (
                        <p className="mt-1 text-[11px] text-muted">{req.driverNotes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Area Service Notices */}
            <Card>
              <h2 className="mb-3 font-display text-base font-bold text-primary">
                Area Service Notices
              </h2>
              {data.areaNotices.length === 0 ? (
                <p className="text-xs text-muted">
                  All routes operating normally in {data.selectedArea?.zoneCode ?? "your zone"}.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {data.areaNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className="rounded-[10px] border border-border bg-surface-muted/60 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-primary">{notice.areaName}</span>
                        <Badge
                          tone={
                            notice.type === "COLLECTION_MISSED" ? "warning" : "cyan"
                          }
                        >
                          {notice.type === "COLLECTION_MISSED"
                            ? "Delay notice"
                            : "Scheduled"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-foreground">{notice.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {activeSection === "bills" && data.bills.length > 0 && (
              <Card>
                <h2 className="mb-3 font-display text-base font-bold text-primary">
                  My Bills History
                </h2>
                <div className="flex flex-col gap-2">
                  {data.bills.map((bill) => (
                    <div
                      key={bill.id}
                      className="flex items-center justify-between rounded-[8px] bg-surface-muted px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-foreground">{bill.monthLabel}</p>
                        <p className="font-mono text-[11px] text-muted">Due {bill.dueDate}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-primary">
                          {formatMoney(bill.amount)}
                        </span>
                        <BillStatusBadge status={bill.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
