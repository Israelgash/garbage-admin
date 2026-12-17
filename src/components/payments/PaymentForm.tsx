"use client";

import { useState, type FormEvent } from "react";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button, FormField, Input, Select } from "@/components/ui/FormControls";
import { formatDateOnly, formatMonthLabel } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { STRINGS } from "@/lib/strings";

export type OpenBillOption = {
  id: string;
  customerName: string;
  billingMonth: string;
  amount: number;
  paidAmount: number;
  balance: number;
  status: "UNPAID" | "PART_PAID";
};

export type PaymentFormValues = {
  billId: string;
  amount: number;
  method: string;
  reference: string;
  paidAt: string;
};

type Props = {
  openBills: OpenBillOption[];
  initialBillId?: string;
  onSubmit: (values: PaymentFormValues) => Promise<string | null>;
};

const METHODS = ["CASH", "MOBILE_MONEY", "BANK"] as const;

export default function PaymentForm({ openBills, initialBillId, onSubmit }: Props) {
  const initialSelected =
    openBills.find((b) => b.id === initialBillId) ?? openBills[0] ?? null;

  const [billId, setBillId] = useState(initialSelected?.id ?? "");
  const [amountText, setAmountText] = useState(
    initialSelected ? String(initialSelected.balance) : "",
  );
  const [method, setMethod] = useState<string>("CASH");
  const [reference, setReference] = useState("");
  const [paidAt, setPaidAt] = useState(() => formatDateOnly(new Date()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const text = STRINGS.payments;

  function handleBillChange(nextBillId: string) {
    setBillId(nextBillId);
    const chosen = openBills.find((b) => b.id === nextBillId);
    if (chosen) {
      setAmountText(String(chosen.balance));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const message = await onSubmit({
      billId,
      amount: Number(amountText),
      method,
      reference,
      paidAt,
    });
    setSaving(false);
    if (message) {
      setError(message);
    } else {
      setReference("");
    }
  }

  if (openBills.length === 0) {
    return <p className="text-sm text-muted">{text.noOpenBills}</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4">
      <FormField label={text.billLabel}>
        <Select value={billId} onChange={(e) => handleBillChange(e.target.value)} required>
          <option value="">{text.selectBill}</option>
          {openBills.map((bill) => (
            <option key={bill.id} value={bill.id}>
              {bill.customerName} — {formatMonthLabel(bill.billingMonth)} ({formatMoney(bill.balance)})
            </option>
          ))}
        </Select>
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={text.amountLabel}>
          <Input
            type="number"
            step="0.01"
            min="0.01"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            required
          />
        </FormField>

        <FormField label={text.methodLabel}>
          <Select value={method} onChange={(e) => setMethod(e.target.value)}>
            {METHODS.map((value) => (
              <option key={value} value={value}>
                {text.methods[value]}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={text.referenceLabel}>
          <Input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={text.referencePlaceholder}
          />
        </FormField>

        <FormField label={text.paidAtLabel}>
          <Input
            type="date"
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            required
          />
        </FormField>
      </div>

      <ErrorAlert message={error} />

      <div>
        <Button type="submit" disabled={saving}>
          {saving ? text.saving : text.submit}
        </Button>
      </div>
    </form>
  );
}
