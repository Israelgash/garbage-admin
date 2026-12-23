import type { ReactNode } from "react";

type BadgeTone = "neutral" | "navy" | "cyan" | "success" | "warning" | "danger";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-muted border-border",
  navy: "bg-primary text-primary-foreground border-primary",
  cyan: "bg-cyan-soft text-cyan-dark border-cyan/20",
  success: "bg-accent-soft text-accent border-accent/20",
  warning: "bg-warning-soft text-warning border-warning/20",
  danger: "bg-danger-soft text-danger border-danger/20",
};

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
