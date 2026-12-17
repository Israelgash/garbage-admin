"use client";

import { useState, type FormEvent } from "react";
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
    return <p>{text.noOpenBills}</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-lg flex-col gap-3">
      <label className="flex flex-col gap-1">
        {text.billLabel}
        <select
          value={billId}
          onChange={(e) => handleBillChange(e.target.value)}
          required
          className="rounded border bg-transparent p-2"
        >
          <option value="">{text.selectBill}</option>
          {openBills.map((bill) => (
            <option key={bill.id} value={bill.id}>
              {bill.customerName} — {formatMonthLabel(bill.billingMonth)} ({formatMoney(bill.balance)})
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap gap-4">
        <label className="flex flex-1 flex-col gap-1">
          {text.amountLabel}
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            required
            className="rounded border bg-transparent p-2"
          />
        </label>

        <label className="flex flex-1 flex-col gap-1">
          {text.methodLabel}
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="rounded border bg-transparent p-2"
          >
            {METHODS.map((value) => (
              <option key={value} value={value}>
                {text.methods[value]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex flex-1 flex-col gap-1">
          {text.referenceLabel}
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={text.referencePlaceholder}
            className="rounded border bg-transparent p-2"
          />
        </label>

        <label className="flex flex-col gap-1">
          {text.paidAtLabel}
          <input
            type="date"
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            required
            className="rounded border bg-transparent p-2"
          />
        </label>
      </div>

      {error && <p role="alert">{error}</p>}

      <div>
        <button
          type="submit"
          disabled={saving}
          className="rounded border px-4 py-2 font-medium disabled:opacity-50"
        >
          {saving ? text.saving : text.submit}
        </button>
      </div>
    </form>
  );
}
