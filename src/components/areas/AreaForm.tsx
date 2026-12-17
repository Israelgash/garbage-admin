"use client";

import { useState, type FormEvent } from "react";
import { STRINGS } from "@/lib/strings";
import { WEEKDAYS } from "@/lib/weekdays";

export type AreaFormValues = { name: string; collectionDay: string };

type Props = {
  initial?: AreaFormValues;
  submitLabel: string;
  // Returns an error message to show, or null when saving worked.
  onSubmit: (values: AreaFormValues) => Promise<string | null>;
  onCancel?: () => void;
};

export default function AreaForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [collectionDay, setCollectionDay] = useState(initial?.collectionDay ?? WEEKDAYS[0]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const message = await onSubmit({ name, collectionDay });
    setSaving(false);
    if (message) {
      setError(message);
    } else if (!initial) {
      setName("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-3">
      <label className="flex flex-col gap-1">
        {STRINGS.areas.nameLabel}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded border bg-transparent p-2"
        />
      </label>
      <label className="flex flex-col gap-1">
        {STRINGS.areas.dayLabel}
        <select
          value={collectionDay}
          onChange={(e) => setCollectionDay(e.target.value)}
          className="rounded border bg-transparent p-2"
        >
          {WEEKDAYS.map((day) => (
            <option key={day} value={day}>
              {STRINGS.weekdays[day]}
            </option>
          ))}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="rounded border px-3 py-2">
          {saving ? STRINGS.areas.saving : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded border px-3 py-2">
            {STRINGS.areas.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
