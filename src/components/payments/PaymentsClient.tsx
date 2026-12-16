"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PaymentForm, {
  type OpenBillOption,
  type PaymentFormValues,
} from "@/components/payments/PaymentForm";
import { formatMonthLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type PaymentRow = {
  id: string;
  billId: string;
  customerId: string;
  customerName: string;
  billingMonth: string;
  amount: number;
  method: string;
  reference: string;
  paidAt: string;
  billStatus: string;
  recordedByName: string;
};

const METHOD_OPTIONS = ["", "CASH", "MOBILE_MONEY", "BANK"] as const;

export default function PaymentsClient({ initialBillId }: { initialBillId?: string }) {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [openBills, setOpenBills] = useState<OpenBillOption[]>([]);
  const [filterMethod, setFilterMethod] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const text = STRINGS.payments;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (filterMethod) params.set("method", filterMethod);
    if (debouncedSearch) params.set("q", debouncedSearch);

    async function loadData() {
      try {
        const response = await fetch(`${API_ROUTES.payments}?${params.toString()}`);
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          setLoadError(data?.error ?? STRINGS.errors.server);
          return;
        }
        setPayments(data.payments);
        setOpenBills(data.openBills);
        setLoadError("");
      } catch {
        if (!cancelled) setLoadError(STRINGS.errors.network);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [filterMethod, debouncedSearch, refreshTick]);

  async function handleRecordPayment(values: PaymentFormValues): Promise<string | null> {
    setSuccessMessage("");
    try {
      const response = await fetch(API_ROUTES.payments, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) return data?.error ?? STRINGS.errors.server;
      const statusLabel = STRINGS.bills.statuses[data.billStatus] ?? data.billStatus;
      setSuccessMessage(
        text.recordedSuccess(formatMoney(data.amount), data.customerName, statusLabel),
      );
      setRefreshTick((t) => t + 1);
      return null;
    } catch {
      return STRINGS.errors.network;
    }
  }

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{text.title}</h1>
        <div className="flex gap-4">
          <Link href={ROUTES.bills} className="underline">
            {STRINGS.nav[ROUTES.bills]}
          </Link>
          <Link href={ROUTES.dashboard} className="underline">
            {STRINGS.nav[ROUTES.dashboard]}
          </Link>
        </div>
      </div>

      <section className="flex max-w-2xl flex-col gap-3 rounded border p-5">
        <h2 className="text-lg font-semibold">{text.formTitle}</h2>
        {!loading && (
          <PaymentForm
            key={`${initialBillId ?? "default"}-${openBills.map((b) => b.id + b.balance).join(",")}`}
            openBills={openBills}
            initialBillId={initialBillId}
            onSubmit={handleRecordPayment}
          />
        )}
        {successMessage && <p role="status">{successMessage}</p>}
      </section>

      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1">
          {text.filterMethodLabel}
          <select
            value={filterMethod}
            onChange={(e) => setFilterMethod(e.target.value)}
            className="rounded border bg-transparent p-2"
          >
            {METHOD_OPTIONS.map((value) => (
              <option key={value || "all"} value={value}>
                {value ? text.methods[value] : text.allMethods}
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

      {loading && <p>{text.loading}</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && payments.length === 0 && <p>{text.empty}</p>}

      {payments.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="border-b p-2">{text.columnDate}</th>
                <th className="border-b p-2">{text.columnCustomer}</th>
                <th className="border-b p-2">{text.columnMonth}</th>
                <th className="border-b p-2">{text.columnAmount}</th>
                <th className="border-b p-2">{text.columnMethod}</th>
                <th className="border-b p-2">{text.columnReference}</th>
                <th className="border-b p-2">{text.columnStatus}</th>
                <th className="border-b p-2">{text.columnRecordedBy}</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="border-b p-2">{payment.paidAt}</td>
                  <td className="border-b p-2">
                    <Link
                      href={`${ROUTES.customers}/${payment.customerId}/statement`}
                      className="underline"
                    >
                      {payment.customerName}
                    </Link>
                  </td>
                  <td className="border-b p-2">{formatMonthLabel(payment.billingMonth)}</td>
                  <td className="border-b p-2">{formatMoney(payment.amount)}</td>
                  <td className="border-b p-2">{text.methods[payment.method] ?? payment.method}</td>
                  <td className="border-b p-2">{payment.reference || "—"}</td>
                  <td className="border-b p-2">
                    {STRINGS.bills.statuses[payment.billStatus] ?? payment.billStatus}
                  </td>
                  <td className="border-b p-2">{payment.recordedByName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
