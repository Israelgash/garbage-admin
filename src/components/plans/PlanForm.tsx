"use client";

import { useState, type FormEvent } from "react";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button, FormField, Input } from "@/components/ui/FormControls";
import { STRINGS } from "@/lib/strings";

export type PlanFormValues = {
  name: string;
  monthlyRate: number;
  isActive: boolean;
};

type Props = {
  initial?: PlanFormValues;
  submitLabel: string;
  onSubmit: (values: PlanFormValues) => Promise<string | null>;
  onCancel?: () => void;
};

export default function PlanForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [rateText, setRateText] = useState(initial ? String(initial.monthlyRate) : "");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const text = STRINGS.plans;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const message = await onSubmit({
      name,
      monthlyRate: Number(rateText),
      isActive,
    });
    setSaving(false);
    if (message) {
      setError(message);
    } else if (!initial) {
      setName("");
      setRateText("");
      setIsActive(true);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-4">
      <FormField label={text.nameLabel}>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </FormField>

      <FormField label={text.rateLabel}>
        <Input
          type="number"
          step="0.01"
          min="0.01"
          value={rateText}
          onChange={(e) => setRateText(e.target.value)}
        />
      </FormField>

      {initial && (
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          {text.activeLabel}
        </label>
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
