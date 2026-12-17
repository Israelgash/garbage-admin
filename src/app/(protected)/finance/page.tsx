"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorAlert } from "@/components/ui/Alert";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { buttonClassName, FormField, Input, Select } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { BillStatusBadge } from "@/components/ui/StatusBadge";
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
    <div className="flex flex-col gap-6">
      <PageHeader
        title={text.title}
        actions={
          <a href={exportHref} className={buttonClassName("primary")}>
            {text.exportCsv}
          </a>
        }
      />

      <Card>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label={text.monthLabel}>
            <div className="flex items-center gap-2">
              <Input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
              {month && (
                <button
                  type="button"
                  onClick={() => setMonth("")}
                  className="shrink-0 text-xs font-medium text-primary hover:underline"
                >
                  {text.allMonths}
                </button>
              )}
            </div>
          </FormField>

          <FormField label={text.areaLabel}>
            <Select value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">{text.allAreas}</option>
              {areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label={text.bucketLabel}>
            <Select value={bucket} onChange={(e) => setBucket(e.target.value)}>
              {BUCKETS.map((value) => (
                <option key={value} value={value}>
                  {text.buckets[value]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={text.summaryBilled} value={formatMoney(totals.billed)} />
        <StatCard
          label={text.summaryCollected}
          value={formatMoney(totals.collected)}
          hint={text.billsCount(totals.paidCount)}
        />
        <StatCard
          label={text.summaryOutstanding}
          value={formatMoney(totals.outstanding)}
          hint={text.billsCount(totals.unpaidCount)}
        />
        <StatCard
          label={text.summaryOverdue}
          value={formatMoney(totals.overdueAmount)}
          hint={text.billsCount(totals.overdueCount)}
        />
      </section>

      {byArea.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-foreground">{text.byAreaTitle}</h2>
          <DataTable>
            <TableHead>
              <tr>
                <Th>{text.columnArea}</Th>
                <Th>{text.columnCount}</Th>
                <Th>{text.columnBilled}</Th>
                <Th>{text.columnCollected}</Th>
                <Th>{text.columnOutstanding}</Th>
                <Th>{text.columnOverdue}</Th>
              </tr>
            </TableHead>
            <tbody>
              {byArea.map((row) => (
                <tr key={row.areaId} className="hover:bg-surface-muted/40">
                  <Td className="font-medium text-foreground">{row.areaName}</Td>
                  <Td className="font-mono tabular-nums">{row.billCount}</Td>
                  <Td className="font-mono tabular-nums">{formatMoney(row.billed)}</Td>
                  <Td className="font-mono tabular-nums">{formatMoney(row.collected)}</Td>
                  <Td className="font-mono tabular-nums">{formatMoney(row.outstanding)}</Td>
                  <Td className="font-mono tabular-nums">
                    {formatMoney(row.overdueAmount)} ({row.overdueCount})
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-foreground">
          {text.billsTitle} ({bills.length})
        </h2>
        {loading && <p className="text-sm text-muted">{text.loading}</p>}
        <ErrorAlert message={error} />
        {!loading && !error && bills.length === 0 && (
          <Card>
            <p className="text-sm text-muted">{text.empty}</p>
          </Card>
        )}

        {bills.length > 0 && (
          <DataTable>
            <TableHead>
              <tr>
                <Th>{text.columnCustomer}</Th>
                <Th>{text.columnArea}</Th>
                <Th>{text.columnMonth}</Th>
                <Th>{text.columnDueDate}</Th>
                <Th>{text.columnBilled}</Th>
                <Th>{text.columnCollected}</Th>
                <Th>{text.columnOutstanding}</Th>
                <Th>{text.columnStatus}</Th>
                <Th>{text.columnActions}</Th>
              </tr>
            </TableHead>
            <tbody>
              {bills.map((bill) => (
                <tr key={bill.id} className="hover:bg-surface-muted/40">
                  <Td className="font-medium text-foreground">{bill.customerName}</Td>
                  <Td>{bill.areaName}</Td>
                  <Td>{formatMonthLabel(bill.billingMonth)}</Td>
                  <Td className="font-mono text-xs">{bill.dueDate}</Td>
                  <Td className="font-mono tabular-nums">{formatMoney(bill.amount)}</Td>
                  <Td className="font-mono tabular-nums">{formatMoney(bill.paidAmount)}</Td>
                  <Td className="font-mono tabular-nums">{formatMoney(bill.balance)}</Td>
                  <Td>
                    <BillStatusBadge status={bill.status} isOverdue={bill.isOverdue} />
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-3 font-medium">
                      {bill.balance > 0 && (
                        <Link
                          href={`${ROUTES.payments}?billId=${bill.id}`}
                          className="text-primary hover:underline"
                        >
                          {text.recordPayment}
                        </Link>
                      )}
                      <Link
                        href={`${ROUTES.customers}/${bill.customerId}/statement`}
                        className="text-muted hover:text-foreground hover:underline"
                      >
                        {text.statement}
                      </Link>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>
    </div>
  );
}
