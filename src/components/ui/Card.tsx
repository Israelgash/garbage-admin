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
      className={`rounded-[14px] border border-border/80 bg-surface p-5 shadow-card ${className}`}
    >
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  badge,
  action,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  badge?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-2.5 rounded-[14px] border border-border/80 bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
        {action ?? badge}
      </div>
      <div>
        <p className="font-display text-2xl font-bold tracking-tight text-primary tabular-nums sm:text-[28px]">
          {value}
        </p>
        {hint && <p className="mt-1 text-xs font-medium text-muted">{hint}</p>}
      </div>
    </div>
  );
}
