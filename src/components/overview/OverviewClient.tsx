"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { Button, buttonClassName, Input } from "@/components/ui/FormControls";
import { BillStatusBadge, MessageStatusBadge, TruckStatusBadge } from "@/components/ui/StatusBadge";
import { currentMonthKey, defaultDueDateForMonth } from "@/lib/dates";
import { formatMoney, formatMoneyWhole } from "@/lib/money";
import { API_ROUTES, ROUTES } from "@/lib/roles";

type OverviewData = {
  monthKey: string;
  monthLabel: string;
  kpis: {
    activeCustomers: number;
    totalCustomers: number;
    billedThisMonth: number;
    collectedThisMonth: number;
    collectionRatePct: number;
    outstandingThisMonth: number;
    unpaidCount: number;
  };
  pulse: {
    mobileMoney: number;
    bank: number;
    cash: number;
    unpaid: number;
  };
  areas: {
    id: string;
    name: string;
    zoneCode: string;
    collectionDay: string;
    pickupWindow: string;
    customerCount: number;
    paidRatePct: number;
    paidCount: number;
    billCount: number;
    truckCode: string | null;
    truckStatus: string | null;
  }[];
  fleetSummary: {
    activeTrucks: number;
    totalTrucks: number;
    stopsCompleted: number;
    stopsTotal: number;
    totalDistanceKm: number;
    totalFuelSavedZmw: number;
  };
  trucks: {
    id: string;
    code: string;
    driverName: string;
    areaName: string;
    zoneCode: string;
    status: string;
    etaLabel: string;
    stopsDone: number;
    stopsTotal: number;
    capacityPct: number;
  }[];
  recentBills: {
    id: string;
    customerId: string;
    customerName: string;
    areaName: string;
    planName: string;
    dueDate: string;
    amount: number;
    paidAmount: number;
    balance: number;
    status: string;
    method: string | null;
    reference: string | null;
  }[];
  dueSoon: {
    count: number;
    bills: {
      id: string;
      customerId: string;
      customerName: string;
      areaName: string;
      dueDate: string;
      daysUntilDue: number;
      balance: number;
    }[];
  };
  dispatchLog: {
    metaLive: boolean;
    batches: {
      batchId: string;
      type: string;
      areaName: string;
      createdAt: string;
      total: number;
      sent: number;
      delivered: number;
      read: number;
      failed: number;
    }[];
  };
};

export default function OverviewClient({
  initialData,
  canRunBills,
}: {
  initialData: OverviewData;
  canRunBills: boolean;
}) {
  const [data, setData] = useState<OverviewData>(initialData);
  const [areaId, setAreaId] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedDueIds, setSelectedDueIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialData.dueSoon.bills.map((b) => [b.id, true])),
  );

  const [runningBills, setRunningBills] = useState(false);
  const [sendingReminders, setSendingReminders] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (areaId) params.set("areaId", areaId);
    if (debouncedSearch) params.set("q", debouncedSearch);

    async function load() {
      try {
        const res = await fetch(`${API_ROUTES.overview}?${params.toString()}`);
        const json = await res.json().catch(() => null);
        if (!cancelled && res.ok && json) {
          setData(json);
          setSelectedDueIds(
            Object.fromEntries(
              (json.dueSoon?.bills ?? []).map((b: { id: string }) => [b.id, true]),
            ),
          );
        }
      } catch {
        // retain previous state on transient network glitch
      }
    }

    if (areaId || debouncedSearch || refreshTick > 0) {
      void load();
    }
    return () => {
      cancelled = true;
    };
  }, [areaId, debouncedSearch, refreshTick]);

  async function handleRunMonthlyBills() {
    setRunningBills(true);
    setError("");
    setStatusMessage("");
    const monthKey = currentMonthKey();
    try {
      const res = await fetch(API_ROUTES.billsRun, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          billingMonth: monthKey,
          dueDate: defaultDueDateForMonth(monthKey),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error ?? "Unable to run monthly bills.");
        return;
      }
      setStatusMessage(
        `Monthly bill run (${data.monthLabel}): created ${json.createdCount} bills, skipped ${json.skippedCount} already billed.`,
      );
      setRefreshTick((t) => t + 1);
    } catch {
      setError("Network error while running monthly bills.");
    } finally {
      setRunningBills(false);
    }
  }

  async function handleSendDueReminders() {
    setSendingReminders(true);
    setError("");
    setStatusMessage("");
    try {
      const res = await fetch(API_ROUTES.messagesDueReminders, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error ?? "Unable to send 5-day reminders.");
        return;
      }
      setStatusMessage(
        `5-day due reminders: queued ${json.queuedCount}, skipped ${json.skippedOptOut} opted-out (${json.alreadySentCount} already notified).`,
      );
      setRefreshTick((t) => t + 1);
    } catch {
      setError("Network error while queuing WhatsApp reminders.");
    } finally {
      setSendingReminders(false);
    }
  }

  const pulseTotal = Math.max(
    1,
    data.pulse.mobileMoney + data.pulse.bank + data.pulse.cash + data.pulse.unpaid,
  );
  const mmPct = (data.pulse.mobileMoney / pulseTotal) * 100;
  const bankPct = (data.pulse.bank / pulseTotal) * 100;
  const cashPct = (data.pulse.cash / pulseTotal) * 100;
  const unpaidPct = (data.pulse.unpaid / pulseTotal) * 100;

  const selectedDueCount = data.dueSoon.bills.filter((b) => selectedDueIds[b.id]).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Utility sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border/80 bg-surface px-4 py-3 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAreaId("")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              areaId === ""
                ? "bg-primary text-primary-foreground"
                : "bg-surface-muted text-muted hover:text-foreground"
            }`}
          >
            All areas
          </button>
          {data.areas.map((area) => (
            <button
              key={area.id}
              type="button"
              onClick={() => setAreaId(area.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                areaId === area.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface-muted text-muted hover:text-foreground"
              }`}
            >
              {area.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-56">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer or bill..."
            />
          </div>
          <Badge tone="navy">{data.monthLabel}</Badge>
          {canRunBills && (
            <Button
              type="button"
              disabled={runningBills}
              onClick={() => void handleRunMonthlyBills()}
            >
              {runningBills ? "Running bills..." : "Run monthly bills"}
            </Button>
          )}
        </div>
      </div>

      <ErrorAlert message={error} />
      <StatusAlert message={statusMessage} />

      {/* 4 KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active customers"
          value={data.kpis.activeCustomers}
          hint={`${data.kpis.totalCustomers} total accounts`}
          badge={<Badge tone="cyan">Active</Badge>}
        />
        <StatCard
          label="Billed this month"
          value={formatMoneyWhole(data.kpis.billedThisMonth)}
          hint={`Cycle: ${data.monthLabel}`}
        />
        <StatCard
          label="Collected"
          value={formatMoneyWhole(data.kpis.collectedThisMonth)}
          hint={`${data.kpis.collectionRatePct.toFixed(1)}% collection rate`}
          badge={<Badge tone="success">{data.kpis.collectionRatePct.toFixed(1)}%</Badge>}
        />
        <StatCard
          label="Outstanding"
          value={formatMoneyWhole(data.kpis.outstandingThisMonth)}
          hint={`${data.kpis.unpaidCount} unpaid invoices`}
          badge={<Badge tone="warning">{data.kpis.unpaidCount} unpaid</Badge>}
        />
      </section>

      {/* Collection Pulse Bar */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-primary">
              {data.monthLabel} Collection Pulse
            </h2>
            <p className="text-xs text-muted">
              Payment channel breakdown across Mobile Money, Bank Transfer, Cash, and Unpaid Balance
            </p>
          </div>
          <Link
            href={ROUTES.bills}
            className="text-xs font-semibold text-cyan hover:underline"
          >
            Open full ledger →
          </Link>
        </div>

        <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-surface-muted">
          <div style={{ width: `${mmPct}%` }} className="bg-primary" title="Mobile Money" />
          <div style={{ width: `${bankPct}%` }} className="bg-cyan" title="Bank Transfer" />
          <div style={{ width: `${cashPct}%` }} className="bg-accent" title="Cash" />
          <div style={{ width: `${unpaidPct}%` }} className="bg-warning/70" title="Unpaid Balance" />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-[8px] bg-surface-muted px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Mobile Money
            </span>
            <span className="font-mono text-xs font-semibold text-primary tabular-nums">
              {formatMoneyWhole(data.pulse.mobileMoney)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-[8px] bg-surface-muted px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan" /> Bank Transfer
            </span>
            <span className="font-mono text-xs font-semibold text-cyan-dark tabular-nums">
              {formatMoneyWhole(data.pulse.bank)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-[8px] bg-surface-muted px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <span className="h-2.5 w-2.5 rounded-full bg-accent" /> Cash
            </span>
            <span className="font-mono text-xs font-semibold text-accent tabular-nums">
              {formatMoneyWhole(data.pulse.cash)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-[8px] bg-surface-muted px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <span className="h-2.5 w-2.5 rounded-full bg-warning" /> Unpaid Balance
            </span>
            <span className="font-mono text-xs font-semibold text-warning tabular-nums">
              {formatMoneyWhole(data.pulse.unpaid)}
            </span>
          </div>
        </div>
      </Card>

      {/* Main 2-column grid + sticky right rail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Collection Areas & Routes cards */}
          <section className="grid gap-4 sm:grid-cols-3">
            {data.areas.map((area) => (
              <Card key={area.id} className="flex flex-col justify-between gap-4 p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      {area.zoneCode}
                    </span>
                    {area.truckStatus && <TruckStatusBadge status={area.truckStatus} />}
                  </div>
                  <h3 className="mt-2 font-display text-sm font-bold text-foreground">
                    {area.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted">
                    {area.pickupWindow || area.collectionDay}
                  </p>
                </div>

                <div className="rounded-[8px] bg-surface-muted px-3 py-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted">Accounts</span>
                    <span className="font-mono font-semibold text-foreground">
                      {area.customerCount}
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between">
                    <span className="text-muted">Paid rate</span>
                    <span className="font-mono font-semibold text-primary">
                      {area.paidRatePct.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <Link
                  href={`${ROUTES.messages}?areaId=${area.id}`}
                  className={buttonClassName("secondary", "w-full py-1.5 text-xs")}
                >
                  Send area notice
                </Link>
              </Card>
            ))}
          </section>

          {/* Fleet Tracking & Route Map widget */}
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-primary">
                  Fleet Tracking & Live Routes
                </h2>
                <p className="text-xs text-muted">
                  {data.fleetSummary.stopsCompleted} / {data.fleetSummary.stopsTotal} stops completed across{" "}
                  {data.fleetSummary.activeTrucks} active trucks
                </p>
              </div>
              <Link href={ROUTES.areas} className={buttonClassName("cyan", "px-3 py-1.5 text-xs")}>
                Open Live Route Map
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {data.trucks.map((truck) => {
                const progressPct =
                  truck.stopsTotal > 0
                    ? Math.round((truck.stopsDone / truck.stopsTotal) * 100)
                    : 0;
                return (
                  <div
                    key={truck.id}
                    className="rounded-[10px] border border-border bg-surface-muted/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">
                        {truck.code}
                      </span>
                      <TruckStatusBadge status={truck.status} />
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-foreground">
                      {truck.zoneCode} · {truck.driverName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">{truck.etaLabel}</p>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        style={{ width: `${progressPct}%` }}
                        className={
                          truck.status === "DELAYED" ? "h-full bg-warning" : "h-full bg-cyan"
                        }
                      />
                    </div>
                    <p className="mt-1.5 font-mono text-[11px] text-muted tabular-nums">
                      {truck.stopsDone} / {truck.stopsTotal} stops · {truck.capacityPct}% load
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Recent Bills & Payments table */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-primary">
                Recent Bills & Payments
              </h2>
              <Link href={ROUTES.bills} className="text-xs font-semibold text-cyan hover:underline">
                View all invoices →
              </Link>
            </div>
            <DataTable>
              <TableHead>
                <tr>
                  <Th>Customer</Th>
                  <Th>Zone</Th>
                  <Th>Due date</Th>
                  <Th>Amount</Th>
                  <Th>Status</Th>
                  <Th>Actions</Th>
                </tr>
              </TableHead>
              <tbody>
                {data.recentBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-surface-muted/50">
                    <Td>
                      <p className="font-semibold text-foreground">{bill.customerName}</p>
                      <p className="text-xs text-muted">{bill.planName}</p>
                    </Td>
                    <Td className="text-xs text-muted">{bill.areaName}</Td>
                    <Td className="font-mono text-xs text-muted">{bill.dueDate}</Td>
                    <Td className="font-mono text-xs font-semibold text-foreground tabular-nums">
                      {formatMoney(bill.amount)}
                    </Td>
                    <Td>
                      <BillStatusBadge status={bill.status} />
                    </Td>
                    <Td>
                      <div className="flex gap-2.5 text-xs font-semibold">
                        <Link
                          href={`${ROUTES.customers}/${bill.customerId}/statement`}
                          className="text-primary hover:underline"
                        >
                          Statement
                        </Link>
                        {bill.balance > 0 && canRunBills && (
                          <Link
                            href={`${ROUTES.payments}?billId=${bill.id}`}
                            className="text-cyan hover:underline"
                          >
                            Record
                          </Link>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>
        </div>

        {/* Sticky right rail */}
        <aside className="flex flex-col gap-5 lg:col-span-4 lg:sticky lg:top-20 lg:self-start">
          {/* Due in next 5 days checklist */}
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-primary">
                  Due in next 5 days
                </h2>
                <p className="text-xs text-muted">
                  Eligible customers for automated reminder
                </p>
              </div>
              <Badge tone="cyan">{data.dueSoon.count} due</Badge>
            </div>

            {data.dueSoon.bills.length === 0 ? (
              <p className="rounded-[8px] bg-surface-muted px-3 py-4 text-center text-xs text-muted">
                No unpaid bills due in the next 5 days.
              </p>
            ) : (
              <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
                {data.dueSoon.bills.slice(0, 8).map((bill) => (
                  <label
                    key={bill.id}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-[8px] border border-border/70 bg-surface-muted/60 px-3 py-2 text-xs hover:bg-surface-muted"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedDueIds[bill.id])}
                        onChange={(e) =>
                          setSelectedDueIds((prev) => ({
                            ...prev,
                            [bill.id]: e.target.checked,
                          }))
                        }
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      <div className="truncate">
                        <p className="truncate font-semibold text-foreground">
                          {bill.customerName}
                        </p>
                        <p className="text-[11px] text-muted">
                          {bill.areaName} · {bill.daysUntilDue <= 0 ? "Due today" : `In ${bill.daysUntilDue}d`}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono font-semibold text-cyan-dark tabular-nums">
                      {formatMoneyWhole(bill.balance)}
                    </span>
                  </label>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <Button
                type="button"
                variant="cyan"
                disabled={sendingReminders || selectedDueCount === 0}
                onClick={() => void handleSendDueReminders()}
                className="w-full"
              >
                {sendingReminders
                  ? "Sending reminders..."
                  : `Send 5-day reminders (${selectedDueCount})`}
              </Button>
              <Link
                href={ROUTES.due}
                className="text-center text-xs font-semibold text-primary hover:underline"
              >
                View full 5-day due list →
              </Link>
            </div>
          </Card>

          {/* WhatsApp Dispatch Log */}
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-primary">
                WhatsApp Dispatch Log
              </h2>
              <Badge tone={data.dispatchLog.metaLive ? "success" : "cyan"}>
                {data.dispatchLog.metaLive ? "Meta API Live" : "Meta Sandbox Ready"}
              </Badge>
            </div>

            {data.dispatchLog.batches.length === 0 ? (
              <p className="text-xs text-muted">No dispatches queued yet.</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {data.dispatchLog.batches.map((batch) => (
                  <div
                    key={batch.batchId}
                    className="rounded-[8px] border border-border/70 bg-surface-muted/60 px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {batch.type.replace(/_/g, " ")}
                      </span>
                      <MessageStatusBadge
                        status={
                          batch.read > 0
                            ? "READ"
                            : batch.delivered > 0
                              ? "DELIVERED"
                              : batch.sent > 0
                                ? "SENT"
                                : "QUEUED"
                        }
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      {batch.areaName} · {batch.total} recipients ({batch.read} read ·{" "}
                      {batch.delivered} delivered)
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3">
              <Link
                href={ROUTES.messages}
                className={buttonClassName("secondary", "w-full py-1.5 text-xs")}
              >
                Open WhatsApp console
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
