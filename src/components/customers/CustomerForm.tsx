"use client";

import { useState, type FormEvent } from "react";
import type { CustomerOptions } from "@/lib/customerTypes";
import { STRINGS } from "@/lib/strings";

export type CustomerFormValues = {
  name: string;
  whatsappNumber: string;
  address: string;
  areaId: string;
  planId: string;
  isActive: boolean;
};

type Props = {
  options: CustomerOptions;
  initial?: CustomerFormValues;
  submitLabel: string;
  // Returns an error message to show, or null when saving worked.
  onSubmit: (values: CustomerFormValues) => Promise<string | null>;
  onCancel?: () => void;
};

export default function CustomerForm({ options, initial, submitLabel, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<CustomerFormValues>(
    initial ?? {
      name: "",
      whatsappNumber: "",
      address: "",
      areaId: options.areas[0]?.id ?? "",
      planId: options.plans[0]?.id ?? "",
      isActive: true,
    },
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const text = STRINGS.customers;

  function setField<K extends keyof CustomerFormValues>(key: K, value: CustomerFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const message = await onSubmit(values);
    setSaving(false);
    if (message) {
      setError(message);
    } else if (!initial) {
      setValues((previous) => ({ ...previous, name: "", whatsappNumber: "", address: "" }));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-3">
      <label className="flex flex-col gap-1">
        {text.nameLabel}
        <input
          value={values.name}
          onChange={(e) => setField("name", e.target.value)}
          className="rounded border bg-transparent p-2"
        />
      </label>
      <label className="flex flex-col gap-1">
        {text.numberLabel}
        <input
          value={values.whatsappNumber}
          onChange={(e) => setField("whatsappNumber", e.target.value)}
          inputMode="tel"
          className="rounded border bg-transparent p-2"
        />
        <span className="text-sm">{text.numberHint}</span>
      </label>
      <label className="flex flex-col gap-1">
        {text.addressLabel}
        <input
          value={values.address}
          onChange={(e) => setField("address", e.target.value)}
          className="rounded border bg-transparent p-2"
        />
      </label>
      <label className="flex flex-col gap-1">
        {text.areaLabel}
        <select
          value={values.areaId}
          onChange={(e) => setField("areaId", e.target.value)}
          className="rounded border bg-transparent p-2"
        >
          {options.areas.map((area) => (
            <option key={area.id} value={area.id}>
              {area.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        {text.planLabel}
        <select
          value={values.planId}
          onChange={(e) => setField("planId", e.target.value)}
          className="rounded border bg-transparent p-2"
        >
          {options.plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
        </select>
      </label>
      {initial && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={values.isActive}
            onChange={(e) => setField("isActive", e.target.checked)}
          />
          {text.activeLabel}
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="rounded border px-3 py-2">
          {saving ? text.saving : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded border px-3 py-2">
            {text.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
