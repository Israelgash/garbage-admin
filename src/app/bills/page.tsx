"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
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

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{text.title}</h1>
        <div className="flex gap-4">
          <Link href={ROUTES.plans} className="underline">
            {text.managePlans}
          </Link>
          <Link href={ROUTES.dashboard} className="underline">
            {STRINGS.nav[ROUTES.dashboard]}
          </Link>
        </div>
      </div>

      <section className="flex max-w-2xl flex-col gap-3 rounded border p-5">
        <div>
          <h2 className="text-lg font-semibold">{text.runTitle}</h2>
          <p className="text-sm">{text.runDescription}</p>
        </div>
        <form onSubmit={handleBillRun} className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1">
            {text.monthLabel}
            <input
              type="month"
              value={runMonth}
              onChange={(e) => handleRunMonthChange(e.target.value)}
              required
              className="rounded border bg-transparent p-2"
            />
          </label>
          <label className="flex flex-col gap-1">
            {text.dueDateLabel}
            <input
              type="date"
              value={runDueDate}
              onChange={(e) => setRunDueDate(e.target.value)}
              required
              className="rounded border bg-transparent p-2"
            />
          </label>
          <button
            type="submit"
            disabled={running}
            className="rounded border px-4 py-2 font-medium disabled:opacity-50"
          >
            {running ? text.running : text.runButton}
          </button>
        </form>
        {runError && <p role="alert">{runError}</p>}
        {runMessage && <p role="status">{runMessage}</p>}
      </section>

      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1">
          {text.filterMonthLabel}
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="rounded border bg-transparent p-2"
            />
            {filterMonth && (
              <button
                type="button"
                onClick={() => setFilterMonth("")}
                className="text-sm underline"
              >
                {text.allMonths}
              </button>
            )}
          </div>
        </label>

        <label className="flex flex-col gap-1">
          {text.filterAreaLabel}
          <select
            value={filterAreaId}
            onChange={(e) => setFilterAreaId(e.target.value)}
            className="rounded border bg-transparent p-2"
          >
            <option value="">{text.allAreas}</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          {text.filterStatusLabel}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded border bg-transparent p-2"
          >
            {STATUS_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {text.statuses[value]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          {text.searchLabel}
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded border bg-transparent p-2"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-6 text-sm">
        <div>
          <span className="font-medium">{text.summaryBilled}: </span>
          {formatMoney(summary.totalBilled)}
        </div>
        <div>
          <span className="font-medium">{text.summaryCollected}: </span>
          {formatMoney(summary.totalCollected)}
        </div>
        <div>
          <span className="font-medium">{text.summaryBalance}: </span>
          {formatMoney(summary.totalOutstanding)}
        </div>
      </div>

      {loading && <p>{text.loading}</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && bills.length === 0 && <p>{text.empty}</p>}

      {bills.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="border-b p-2">{text.columnCustomer}</th>
                <th className="border-b p-2">{text.columnArea}</th>
                <th className="border-b p-2">{text.columnPlan}</th>
                <th className="border-b p-2">{text.columnMonth}</th>
                <th className="border-b p-2">{text.columnAmount}</th>
                <th className="border-b p-2">{text.columnPaid}</th>
                <th className="border-b p-2">{text.columnBalance}</th>
                <th className="border-b p-2">{text.columnDueDate}</th>
                <th className="border-b p-2">{text.columnStatus}</th>
                <th className="border-b p-2">{text.columnActions}</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <tr key={bill.id}>
                  <td className="border-b p-2">{bill.customerName}</td>
                  <td className="border-b p-2">{bill.areaName}</td>
                  <td className="border-b p-2">{bill.planName}</td>
                  <td className="border-b p-2">{formatMonthLabel(bill.billingMonth)}</td>
                  <td className="border-b p-2">{formatMoney(bill.amount)}</td>
                  <td className="border-b p-2">{formatMoney(bill.paidAmount)}</td>
                  <td className="border-b p-2">{formatMoney(bill.balance)}</td>
                  <td className="border-b p-2">{bill.dueDate}</td>
                  <td className="border-b p-2">{text.statuses[bill.status]}</td>
                  <td className="border-b p-2">
                    <div className="flex gap-3">
                      {bill.balance > 0 && (
                        <Link
                          href={`${ROUTES.payments}?billId=${bill.id}`}
                          className="underline"
                        >
                          {text.recordPayment}
                        </Link>
                      )}
                      <Link
                        href={`${ROUTES.customers}/${bill.customerId}/statement`}
                        className="underline"
                      >
                        {text.viewStatement}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
