"use client";

import { Button } from "@/components/ui/FormControls";
import { STRINGS } from "@/lib/strings";

export default function PrintStatementButton() {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="print:hidden"
    >
      {STRINGS.statement.print}
    </Button>
  );
}
