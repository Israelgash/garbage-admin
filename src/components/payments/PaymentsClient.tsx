"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PaymentForm, {
  type OpenBillOption,
  type PaymentFormValues,
} from "@/components/payments/PaymentForm";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { buttonClassName, FormField, Input, Select } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { BillStatusBadge } from "@/components/ui/StatusBadge";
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
    <div className="flex flex-col gap-6">
      <PageHeader
        title={text.title}
        actions={
          <Link href={ROUTES.bills} className={buttonClassName("secondary")}>
            {STRINGS.nav[ROUTES.bills]}
          </Link>
        }
      />

      <Card>
        <h2 className="mb-4 text-lg font-semibold text-foreground">{text.formTitle}</h2>
        {!loading && (
          <PaymentForm
            key={`${initialBillId ?? "default"}-${openBills.map((b) => b.id + b.balance).join(",")}`}
            openBills={openBills}
            initialBillId={initialBillId}
            onSubmit={handleRecordPayment}
          />
        )}
        <div className="mt-3">
          <StatusAlert message={successMessage} />
        </div>
      </Card>

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={text.filterMethodLabel}>
            <Select value={filterMethod} onChange={(e) => setFilterMethod(e.target.value)}>
              {METHOD_OPTIONS.map((value) => (
                <option key={value || "all"} value={value}>
                  {value ? text.methods[value] : text.allMethods}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label={text.searchLabel}>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} />
          </FormField>
        </div>
      </Card>

      {loading && <p className="text-sm text-muted">{text.loading}</p>}
      <ErrorAlert message={loadError} />
      {!loading && !loadError && payments.length === 0 && (
        <Card>
          <p className="text-sm text-muted">{text.empty}</p>
        </Card>
      )}

      {payments.length > 0 && (
        <DataTable>
          <TableHead>
            <tr>
              <Th>{text.columnDate}</Th>
              <Th>{text.columnCustomer}</Th>
              <Th>{text.columnMonth}</Th>
              <Th>{text.columnAmount}</Th>
              <Th>{text.columnMethod}</Th>
              <Th>{text.columnReference}</Th>
              <Th>{text.columnStatus}</Th>
              <Th>{text.columnRecordedBy}</Th>
            </tr>
          </TableHead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id} className="hover:bg-surface-muted/40">
                <Td className="font-mono text-xs">{payment.paidAt}</Td>
                <Td className="font-medium">
                  <Link
                    href={`${ROUTES.customers}/${payment.customerId}/statement`}
                    className="text-primary hover:underline"
                  >
                    {payment.customerName}
                  </Link>
                </Td>
                <Td>{formatMonthLabel(payment.billingMonth)}</Td>
                <Td className="font-mono tabular-nums">{formatMoney(payment.amount)}</Td>
                <Td>{text.methods[payment.method] ?? payment.method}</Td>
                <Td className="font-mono text-xs">{payment.reference || "—"}</Td>
                <Td>
                  <BillStatusBadge status={payment.billStatus} />
                </Td>
                <Td className="text-muted">{payment.recordedByName}</Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
