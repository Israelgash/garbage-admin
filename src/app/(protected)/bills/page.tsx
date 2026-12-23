"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import {
  Button,
  buttonClassName,
  FormField,
  Input,
  Select,
} from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { BillStatusBadge } from "@/components/ui/StatusBadge";
import {
  currentMonthKey,
  defaultDueDateForMonth,
  formatDateOnly,
  formatMonthLabel,
} from "@/lib/dates";
import { formatMoney, formatMoneyWhole } from "@/lib/money";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type BillRow = {
  id: string;
  billCode: string;
  customerId: string;
  customerName: string;
  whatsappNumber: string;
  areaId: string;
  areaName: string;
  planName: string;
  billingMonth: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  balance: number;
  status: "UNPAID" | "PART_PAID" | "PAID";
  paymentMethod: string | null;
  paymentReference: string | null;
};

type Summary = {
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
  mobileMoneySharePct: number;
};

type LedgerFilter = "ALL" | "PAID" | "DUE_5" | "PART_PAID";

const LEDGER_PILLS: { key: LedgerFilter; label: string }[] = [
  { key: "ALL", label: "All bills" },
  { key: "PAID", label: "Paid" },
  { key: "DUE_5", label: "Due in 5 days" },
  { key: "PART_PAID", label: "Part paid" },
];

export default function BillsPage() {
  const initialMonth = currentMonthKey();
  const [runMonth, setRunMonth] = useState(initialMonth);
  const [runDueDate, setRunDueDate] = useState(() => defaultDueDateForMonth(initialMonth));
  const [running, setRunning] = useState(false);
  const [notifying, setNotifying] = useState(false);
  const [showBillRun, setShowBillRun] = useState(false);
  const [runError, setRunError] = useState("");
  const [runMessage, setRunMessage] = useState("");

  const [filterMonth, setFilterMonth] = useState(initialMonth);
  const [filterAreaId, setFilterAreaId] = useState("");
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [bills, setBills] = useState<BillRow[]>([]);
  const [areas, setAreas] = useState<{ id: string; name: string }[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalBilled: 0,
    totalCollected: 0,
    totalOutstanding: 0,
    mobileMoneySharePct: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const text = STRINGS.bills;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filterMonth) params.set("month", filterMonth);
    if (filterAreaId) params.set("areaId", filterAreaId);
    if (ledgerFilter === "PAID") params.set("status", "PAID");
    else if (ledgerFilter === "PART_PAID") params.set("status", "PART_PAID");
    else if (ledgerFilter === "DUE_5") params.set("dueSoon", "1");
    if (debouncedSearch) params.set("q", debouncedSearch);

    async function loadBills() {
      try {
        const response = await fetch(`${API_ROUTES.bills}?${params.toString()}`);
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          setLoadError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setBills(data.bills);
        setSummary(data.summary);
        setAreas(data.areas);
        setLoadError("");
      } catch {
        if (!cancelled) setLoadError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadBills();
    return () => {
      cancelled = true;
    };
  }, [filterMonth, filterAreaId, ledgerFilter, debouncedSearch, refreshTick]);

  async function handleBillRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRunning(true);
    setRunError("");
    setRunMessage("");

    try {
      const response = await fetch(API_ROUTES.billsRun, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billingMonth: runMonth, dueDate: runDueDate }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setRunError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setRunMessage(
        text.runResult(
          data.createdCount,
          data.skippedCount,
          formatMonthLabel(data.billingMonth),
        ),
      );
      setFilterMonth(data.billingMonth);
      setRefreshTick((t) => t + 1);
    } catch {
      setRunError(STRINGS.errors.network);
    } finally {
      setRunning(false);
    }
  }

  async function handleNotifyBillsReady() {
    setNotifying(true);
    setRunError("");
    setRunMessage("");
    try {
      const response = await fetch(API_ROUTES.messagesBillsReady, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billingMonth: runMonth }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setRunError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setRunMessage(
        text.notifyReadyResult(data.queuedCount, data.skippedOptOut, data.alreadySentCount),
      );
    } catch {
      setRunError(STRINGS.errors.network);
    } finally {
      setNotifying(false);
    }
  }

  async function handleMarkPaid(bill: BillRow) {
    setMarkingId(bill.id);
    setRunError("");
    setRunMessage("");
    try {
      const response = await fetch(API_ROUTES.payments, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          billId: bill.id,
          amount: bill.balance,
          method: "MOBILE_MONEY",
          reference: `MM-${bill.billCode}`,
          paidAt: formatDateOnly(new Date()),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setRunError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setRunMessage(
        `Marked ${bill.billCode} (${bill.customerName}) as Paid (${formatMoney(bill.balance)}).`,
      );
      setRefreshTick((t) => t + 1);
    } catch {
      setRunError(STRINGS.errors.network);
    } finally {
      setMarkingId(null);
    }
  }

  const exportParams = new URLSearchParams();
  if (filterMonth) exportParams.set("month", filterMonth);
  if (filterAreaId) exportParams.set("areaId", filterAreaId);
  if (ledgerFilter === "PAID") exportParams.set("bucket", "paid");
  else if (ledgerFilter === "PART_PAID" || ledgerFilter === "DUE_5") {
    exportParams.set("bucket", "unpaid");
  }
  exportParams.set("format", "csv");
  const exportHref = `${API_ROUTES.finance}?${exportParams.toString()}`;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Billing & Payments Ledger"
        subtitle="Track invoices, Kwacha collections, Mobile Money share, and monthly bill runs."
        actions={
          <>
            <Link href={ROUTES.plans} className={buttonClassName("secondary")}>
              {text.managePlans}
            </Link>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowBillRun((s) => !s)}
            >
              {showBillRun ? "Hide bill run" : "Monthly bill run"}
            </Button>
            <a href={exportHref} className={buttonClassName("secondary")}>
              Export CSV
            </a>
            <Link href={ROUTES.payments} className={buttonClassName("primary")}>
              Record payment
            </Link>
          </>
        }
      />

      {/* 4 financial KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Billed" value={formatMoneyWhole(summary.totalBilled)} />
        <StatCard
          label="Collected"
          value={formatMoneyWhole(summary.totalCollected)}
          badge={<Badge tone="success">Settled</Badge>}
        />
        <StatCard
          label="Outstanding"
          value={formatMoneyWhole(summary.totalOutstanding)}
          badge={<Badge tone="warning">Open</Badge>}
        />
        <StatCard
          label="Mobile Money share"
          value={`${summary.mobileMoneySharePct.toFixed(1)}%`}
          hint="Share of collected revenue"
          badge={<Badge tone="cyan">MoMo</Badge>}
        />
      </section>

      {showBillRun && (
        <Card>
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-primary">{text.runTitle}</h2>
            <p className="text-xs text-muted">{text.runDescription}</p>
          </div>
          <form onSubmit={handleBillRun} className="flex flex-wrap items-end gap-4">
            <FormField label={text.monthLabel}>
              <Input
                type="month"
                value={runMonth}
                onChange={(e) => {
                  setRunMonth(e.target.value);
                  if (e.target.value) setRunDueDate(defaultDueDateForMonth(e.target.value));
                }}
                required
              />
            </FormField>
            <FormField label={text.dueDateLabel}>
              <Input
                type="date"
                value={runDueDate}
                onChange={(e) => setRunDueDate(e.target.value)}
                required
              />
            </FormField>
            <Button type="submit" disabled={running}>
              {running ? text.running : text.runButton}
            </Button>
            <Button
              type="button"
              variant="cyan"
              disabled={notifying || !runMonth}
              onClick={() => void handleNotifyBillsReady()}
            >
              {notifying ? text.notifyingReady : text.notifyReady}
            </Button>
          </form>
        </Card>
      )}

      <ErrorAlert message={runError} />
      <StatusAlert message={runMessage} />

      {/* Status filter pills + search/month/area */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {LEDGER_PILLS.map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setLedgerFilter(pill.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  ledgerFilter === pill.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface-muted text-muted hover:text-foreground"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
          <Link href={ROUTES.finance} className="text-xs font-semibold text-cyan hover:underline">
            Area breakdown & overdue view →
          </Link>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <FormField label={text.filterMonthLabel}>
            <div className="flex items-center gap-2">
              <Input
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
              />
              {filterMonth && (
                <button
                  type="button"
                  onClick={() => setFilterMonth("")}
                  className="shrink-0 text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  {text.allMonths}
                </button>
              )}
            </div>
          </FormField>

          <FormField label={text.filterAreaLabel}>
            <Select value={filterAreaId} onChange={(e) => setFilterAreaId(e.target.value)}>
              <option value="">{text.allAreas}</option>
              {areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label={text.searchLabel}>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Customer or +260..."
            />
          </FormField>
        </div>
      </Card>

      {loading && <p className="text-sm text-muted">{text.loading}</p>}
      <ErrorAlert message={loadError} />
      {!loading && !loadError && bills.length === 0 && (
        <Card>
          <p className="text-sm text-muted">{text.empty}</p>
        </Card>
      )}

      {bills.length > 0 && (
        <DataTable>
          <TableHead>
            <tr>
              <Th>Bill ID</Th>
              <Th>Customer / Zone</Th>
              <Th>Due date</Th>
              <Th>Method</Th>
              <Th>Amount</Th>
              <Th>Balance</Th>
              <Th>Status</Th>
              <Th>Actions</Th>
            </tr>
          </TableHead>
          <tbody>
            {bills.map((bill) => (
              <tr key={bill.id} className="hover:bg-surface-muted/40">
                <Td className="font-mono text-xs font-semibold text-primary">
                  {bill.billCode}
                </Td>
                <Td>
                  <p className="font-semibold text-foreground">{bill.customerName}</p>
                  <p className="text-xs text-muted">
                    {bill.areaName} · {bill.planName}
                  </p>
                </Td>
                <Td className="font-mono text-xs text-muted">{bill.dueDate}</Td>
                <Td className="text-xs text-muted">
                  {bill.paymentMethod
                    ? STRINGS.payments.methods[bill.paymentMethod] ?? bill.paymentMethod
                    : "Pending"}
                </Td>
                <Td className="font-mono text-xs font-semibold text-foreground tabular-nums">
                  {formatMoney(bill.amount)}
                </Td>
                <Td className="font-mono text-xs font-semibold text-cyan-dark tabular-nums">
                  {formatMoney(bill.balance)}
                </Td>
                <Td>
                  <BillStatusBadge status={bill.status} />
                </Td>
                <Td>
                  <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                    <Link
                      href={`${ROUTES.customers}/${bill.customerId}/statement`}
                      className="text-primary hover:underline"
                    >
                      Receipt
                    </Link>
                    {bill.status === "UNPAID" && (
                      <button
                        type="button"
                        disabled={markingId === bill.id}
                        onClick={() => void handleMarkPaid(bill)}
                        className="text-cyan hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {markingId === bill.id ? "Saving..." : "Mark paid"}
                      </button>
                    )}
                    {bill.balance > 0 && (
                      <Link
                        href={`${ROUTES.payments}?billId=${bill.id}`}
                        className="text-muted hover:text-foreground hover:underline"
                      >
                        Record balance
                      </Link>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
