"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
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
  formatMonthLabel,
} from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type BillRow = {
  id: string;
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
};

type Summary = {
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
};

const STATUS_OPTIONS = ["ALL", "UNPAID", "PART_PAID", "PAID"] as const;

export default function BillsPage() {
  const initialMonth = currentMonthKey();
  const [runMonth, setRunMonth] = useState(initialMonth);
  const [runDueDate, setRunDueDate] = useState(() => defaultDueDateForMonth(initialMonth));
  const [running, setRunning] = useState(false);
  const [notifying, setNotifying] = useState(false);
  const [runError, setRunError] = useState("");
  const [runMessage, setRunMessage] = useState("");

  const [filterMonth, setFilterMonth] = useState(initialMonth);
  const [filterAreaId, setFilterAreaId] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [bills, setBills] = useState<BillRow[]>([]);
  const [areas, setAreas] = useState<{ id: string; name: string }[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalBilled: 0,
    totalCollected: 0,
    totalOutstanding: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const text = STRINGS.bills;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filterMonth) params.set("month", filterMonth);
    if (filterAreaId) params.set("areaId", filterAreaId);
    if (filterStatus !== "ALL") params.set("status", filterStatus);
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
  }, [filterMonth, filterAreaId, filterStatus, debouncedSearch, refreshTick]);

  function handleRunMonthChange(nextMonth: string) {
    setRunMonth(nextMonth);
    if (nextMonth) {
      setRunDueDate(defaultDueDateForMonth(nextMonth));
    }
  }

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

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader
        title={text.title}
        subtitle="Create, view, and manage customer billing."
        actions={
          <Link href={ROUTES.plans} className={buttonClassName("secondary")}>
            {text.managePlans}
          </Link>
        }
      />

      <Card>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">{text.runTitle}</h2>
          <p className="text-sm text-muted">{text.runDescription}</p>
        </div>
        <form onSubmit={handleBillRun} className="flex flex-wrap items-end gap-4">
          <FormField label={text.monthLabel}>
            <Input
              type="month"
              value={runMonth}
              onChange={(e) => handleRunMonthChange(e.target.value)}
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
            variant="secondary"
            disabled={notifying || !runMonth}
            onClick={() => void handleNotifyBillsReady()}
          >
            {notifying ? text.notifyingReady : text.notifyReady}
          </Button>
        </form>
        <div className="mt-3 flex flex-col gap-2">
          <ErrorAlert message={runError} />
          <StatusAlert message={runMessage} />
        </div>
      </Card>

      <Card>
        <div className="grid gap-4 sm:grid-cols-3">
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
                  className="shrink-0 text-xs font-medium text-primary hover:text-primary-hover hover:underline"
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

          <FormField label={text.filterStatusLabel}>
            <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              {STATUS_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {text.statuses[value]}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label={text.searchLabel}>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer"
            />
          </FormField>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={text.summaryBilled} value={formatMoney(summary.totalBilled)} />
        <StatCard
          label={text.summaryCollected}
          value={formatMoney(summary.totalCollected)}
        />
        <StatCard
          label={text.summaryBalance}
          value={formatMoney(summary.totalOutstanding)}
        />
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted animate-pulse-gentle">
          <span className="h-3 w-3 rounded-full bg-surface-muted animate-shimmer" />
          {text.loading}
        </div>
      )}
      <ErrorAlert message={loadError} />
      {!loading && !loadError && bills.length === 0 && (
        <Card className="text-center py-8">
          <p className="text-sm text-muted">{text.empty}</p>
        </Card>
      )}

      {bills.length > 0 && (
        <DataTable>
          <TableHead>
            <tr>
              <Th>{text.columnCustomer}</Th>
              <Th>{text.columnArea}</Th>
              <Th>{text.columnPlan}</Th>
              <Th>{text.columnMonth}</Th>
              <Th className="text-right">{text.columnAmount}</Th>
              <Th className="text-right">{text.columnPaid}</Th>
              <Th className="text-right">{text.columnBalance}</Th>
              <Th>{text.columnDueDate}</Th>
              <Th>{text.columnStatus}</Th>
              <Th className="text-right">{text.columnActions}</Th>
            </tr>
          </TableHead>
          <tbody>
            {bills.map((bill) => (
              <tr
                key={bill.id}
                className="hover:bg-surface-muted/40 transition-colors"
              >
                <Td className="font-medium text-foreground">{bill.customerName}</Td>
                <Td>{bill.areaName}</Td>
                <Td>{bill.planName}</Td>
                <Td>{formatMonthLabel(bill.billingMonth)}</Td>
                <Td className="font-mono tabular-nums text-muted text-right">
                  {formatMoney(bill.amount)}
                </Td>
                <Td className="font-mono tabular-nums text-right">
                  {formatMoney(bill.paidAmount)}
                </Td>
                <Td className="font-mono tabular-nums text-right">
                  {formatMoney(bill.balance)}
                </Td>
                <Td className="font-mono text-xs text-muted">{bill.dueDate}</Td>
                <Td>
                  <BillStatusBadge status={bill.status} />
                </Td>
                <Td className="text-right">
                  <div className="flex flex-wrap gap-2 font-medium">
                    {bill.balance > 0 && (
                      <Link
                        href={`${ROUTES.payments}?billId=${bill.id}`}
                        className="text-primary hover:text-primary-hover hover:underline"
                      >
                        {text.recordPayment}
                      </Link>
                    )}
                    <Link
                      href={`${ROUTES.customers}/${bill.customerId}/statement`}
                      className="text-muted hover:text-foreground hover:underline"
                    >
                      {text.viewStatement}
                    </Link>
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
