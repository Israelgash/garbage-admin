"use client";

import { useState, type FormEvent } from "react";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button, FormField, Input, Select } from "@/components/ui/FormControls";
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
    <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-4">
      <FormField label={STRINGS.areas.nameLabel}>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </FormField>
      <FormField label={STRINGS.areas.dayLabel}>
        <Select value={collectionDay} onChange={(e) => setCollectionDay(e.target.value)}>
          {WEEKDAYS.map((day) => (
            <option key={day} value={day}>
              {STRINGS.weekdays[day]}
            </option>
          ))}
        </Select>
      </FormField>
      <ErrorAlert message={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? STRINGS.areas.saving : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            {STRINGS.areas.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}
