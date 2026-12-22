"use client";

import { useState } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/FormControls";
import { API_ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

export default function SendDueRemindersButton() {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const text = STRINGS.due;

  async function handleClick() {
    setSending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(API_ROUTES.messagesDueReminders, { method: "POST" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setMessage(
        text.remindersResult(data.queuedCount, data.skippedOptOut, data.alreadySentCount),
      );
    } catch {
      setError(STRINGS.errors.network);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button type="button" onClick={() => void handleClick()} disabled={sending}>
        {sending ? text.sendingReminders : text.sendReminders}
      </Button>
      <ErrorAlert message={error} />
      <StatusAlert message={message} />
    </div>
  );
}
