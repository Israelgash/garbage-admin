"use client";

import { useState, type FormEvent } from "react";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button, FormField, Input, Select } from "@/components/ui/FormControls";
import type { CustomerOptions } from "@/lib/customerTypes";
import { STRINGS } from "@/lib/strings";

export type CustomerFormValues = {
  name: string;
  whatsappNumber: string;
  address: string;
  areaId: string;
  planId: string;
  isActive: boolean;
  optedOut?: boolean;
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
      optedOut: false,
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
    <form onSubmit={handleSubmit} className="flex max-w-lg flex-col gap-4">
      <FormField label={text.nameLabel}>
        <Input value={values.name} onChange={(e) => setField("name", e.target.value)} />
      </FormField>
      <FormField label={text.numberLabel} hint={text.numberHint}>
        <Input
          value={values.whatsappNumber}
          onChange={(e) => setField("whatsappNumber", e.target.value)}
          inputMode="tel"
        />
      </FormField>
      <FormField label={text.addressLabel}>
        <Input value={values.address} onChange={(e) => setField("address", e.target.value)} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={text.areaLabel}>
          <Select value={values.areaId} onChange={(e) => setField("areaId", e.target.value)}>
            {options.areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label={text.planLabel}>
          <Select value={values.planId} onChange={(e) => setField("planId", e.target.value)}>
            {options.plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      {initial && (
        <div className="flex flex-wrap gap-5">
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(e) => setField("isActive", e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            {text.activeLabel}
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={Boolean(values.optedOut)}
              onChange={(e) => setField("optedOut", e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            {text.optedOut}
          </label>
        </div>
      )}
      <ErrorAlert message={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? text.saving : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            {text.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}
