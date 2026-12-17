"use client";

import { useState, type FormEvent } from "react";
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
    <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-3">
      <label className="flex flex-col gap-1">
        {text.nameLabel}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded border bg-transparent p-2"
        />
      </label>

      <label className="flex flex-col gap-1">
        {text.rateLabel}
        <input
          type="number"
          step="0.01"
          min="0.01"
          value={rateText}
          onChange={(e) => setRateText(e.target.value)}
          className="rounded border bg-transparent p-2"
        />
      </label>

      {initial && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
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
