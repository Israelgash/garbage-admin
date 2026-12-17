"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { currentMonthKey, formatMonthLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type FinanceBill = {
  id: string;
  customerId: string;
  customerName: string;
  whatsappNumber: string;
  areaName: string;
  billingMonth: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  balance: number;
  status: string;
  isOverdue: boolean;
};

type AreaBreakdown = {
  areaId: string;
  areaName: string;
  billCount: number;
  billed: number;
  collected: number;
  outstanding: number;
  overdueAmount: number;
  overdueCount: number;
};

type Totals = {
  billed: number;
  collected: number;
  outstanding: number;
  paidCount: number;
  unpaidCount: number;
  overdueAmount: number;
  overdueCount: number;
};

const BUCKETS = ["all", "paid", "unpaid", "overdue"] as const;

export default function FinancePage() {
  const [month, setMonth] = useState(() => currentMonthKey());
  const [areaId, setAreaId] = useState("");
  const [bucket, setBucket] = useState("all");

  const [bills, setBills] = useState<FinanceBill[]>([]);
  const [byArea, setByArea] = useState<AreaBreakdown[]>([]);
  const [areas, setAreas] = useState<{ id: string; name: string }[]>([]);
  const [totals, setTotals] = useState<Totals>({
    billed: 0,
    collected: 0,
    outstanding: 0,
    paidCount: 0,
    unpaidCount: 0,
    overdueAmount: 0,
    overdueCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const text = STRINGS.finance;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (month) params.set("month", month);
    if (areaId) params.set("areaId", areaId);
    params.set("bucket", bucket);

    async function loadReport() {
      try {
        const response = await fetch(`${API_ROUTES.finance}?${params.toString()}`);
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          setError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setBills(data.bills);
        setTotals(data.totals);
        setByArea(data.byArea);
        setAreas(data.areas);
        setError("");
      } catch {
        if (!cancelled) setError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadReport();
    return () => {
      cancelled = true;
    };
  }, [month, areaId, bucket]);

  const exportParams = new URLSearchParams();
  if (month) exportParams.set("month", month);
  if (areaId) exportParams.set("areaId", areaId);
  exportParams.set("bucket", bucket);
  exportParams.set("format", "csv");
  const exportHref = `${API_ROUTES.finance}?${exportParams.toString()}`;

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{text.title}</h1>
        <div className="flex gap-4">
          <a href={exportHref} className="rounded border px-3 py-1.5 font-medium">
            {text.exportCsv}
          </a>
          <Link href={ROUTES.dashboard} className="underline">
            {STRINGS.nav[ROUTES.dashboard]}
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1">
          {text.monthLabel}
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded border bg-transparent p-2"
            />
            {month && (
              <button
                type="button"
                onClick={() => setMonth("")}
                className="text-sm underline"
              >
                {text.allMonths}
              </button>
            )}
          </div>
        </label>

        <label className="flex flex-col gap-1">
          {text.areaLabel}
          <select
            value={areaId}
            onChange={(e) => setAreaId(e.target.value)}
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
          {text.bucketLabel}
          <select
            value={bucket}
            onChange={(e) => setBucket(e.target.value)}
            className="rounded border bg-transparent p-2"
          >
            {BUCKETS.map((value) => (
              <option key={value} value={value}>
                {text.buckets[value]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded border p-4">
          <p className="text-sm">{text.summaryBilled}</p>
          <p className="text-xl font-semibold">{formatMoney(totals.billed)}</p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm">{text.summaryCollected}</p>
          <p className="text-xl font-semibold">{formatMoney(totals.collected)}</p>
          <p className="text-xs">{text.billsCount(totals.paidCount)}</p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm">{text.summaryOutstanding}</p>
          <p className="text-xl font-semibold">{formatMoney(totals.outstanding)}</p>
          <p className="text-xs">{text.billsCount(totals.unpaidCount)}</p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm">{text.summaryOverdue}</p>
          <p className="text-xl font-semibold">{formatMoney(totals.overdueAmount)}</p>
          <p className="text-xs">{text.billsCount(totals.overdueCount)}</p>
        </div>
      </section>

      {byArea.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{text.byAreaTitle}</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="border-b p-2">{text.columnArea}</th>
                  <th className="border-b p-2">{text.columnCount}</th>
                  <th className="border-b p-2">{text.columnBilled}</th>
                  <th className="border-b p-2">{text.columnCollected}</th>
                  <th className="border-b p-2">{text.columnOutstanding}</th>
                  <th className="border-b p-2">{text.columnOverdue}</th>
                </tr>
              </thead>
              <tbody>
                {byArea.map((row) => (
                  <tr key={row.areaId}>
                    <td className="border-b p-2">{row.areaName}</td>
                    <td className="border-b p-2">{row.billCount}</td>
                    <td className="border-b p-2">{formatMoney(row.billed)}</td>
                    <td className="border-b p-2">{formatMoney(row.collected)}</td>
                    <td className="border-b p-2">{formatMoney(row.outstanding)}</td>
                    <td className="border-b p-2">
                      {formatMoney(row.overdueAmount)} ({row.overdueCount})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">
          {text.billsTitle} ({bills.length})
        </h2>
        {loading && <p>{text.loading}</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && bills.length === 0 && <p>{text.empty}</p>}

        {bills.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="border-b p-2">{text.columnCustomer}</th>
                  <th className="border-b p-2">{text.columnArea}</th>
                  <th className="border-b p-2">{text.columnMonth}</th>
                  <th className="border-b p-2">{text.columnDueDate}</th>
                  <th className="border-b p-2">{text.columnBilled}</th>
                  <th className="border-b p-2">{text.columnCollected}</th>
                  <th className="border-b p-2">{text.columnOutstanding}</th>
                  <th className="border-b p-2">{text.columnStatus}</th>
                  <th className="border-b p-2">{text.columnActions}</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => (
                  <tr key={bill.id}>
                    <td className="border-b p-2">{bill.customerName}</td>
                    <td className="border-b p-2">{bill.areaName}</td>
                    <td className="border-b p-2">{formatMonthLabel(bill.billingMonth)}</td>
                    <td className="border-b p-2">{bill.dueDate}</td>
                    <td className="border-b p-2">{formatMoney(bill.amount)}</td>
                    <td className="border-b p-2">{formatMoney(bill.paidAmount)}</td>
                    <td className="border-b p-2">{formatMoney(bill.balance)}</td>
                    <td className="border-b p-2">
                      {STRINGS.bills.statuses[bill.status] ?? bill.status}
                      {bill.isOverdue && (
                        <span className="ml-2 text-xs font-medium">({text.overdueTag})</span>
                      )}
                    </td>
                    <td className="border-b p-2">
                      <div className="flex gap-3">
                        {bill.balance > 0 && (
                          <Link href={`${ROUTES.payments}?billId=${bill.id}`} className="underline">
                            {text.recordPayment}
                          </Link>
                        )}
                        <Link
                          href={`${ROUTES.customers}/${bill.customerId}/statement`}
                          className="underline"
                        >
                          {text.statement}
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
