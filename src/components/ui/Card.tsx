import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-border bg-surface p-5 shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  action,
  trend,
  icon,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  action?: ReactNode;
  trend?: { label: string; delta: number };
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-border bg-surface p-5 shadow-sm flex flex-col justify-between gap-3 animate-fade-in ${className || ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon && <div className="opacity-20">{icon}</div>}
          <p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
          {trend && (
            <span
              className={`text-xs font-semibold ${
                trend.delta >= 0 ? "text-success" : "text-danger"
              }`}
            >
              {trend.delta >= 0 ? "+" : ""}{trend.delta}%
            </span>
          )}
        </div>
        {action}
      </div>
      <div>
        <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
