"use client";

import { STRINGS } from "@/lib/strings";

export default function PrintStatementButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded border px-4 py-2 font-medium print:hidden"
    >
      {STRINGS.statement.print}
    </button>
  );
}
