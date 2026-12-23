import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";

export function DataTable({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-x-auto rounded-xl border border-border bg-surface shadow-xs ${className}`}
    >
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">{children}</thead>;
}

export function Th({
  children,
  className = "",
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th className={`border-b border-border px-4 py-3 font-semibold ${className}`} {...props}>
      {children}
    </th>
  );
}

export function Td({
  children,
  className = "",
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={`border-b border-border/70 px-4 py-3 align-top ${className}`} {...props}>
      {children}
    </td>
  );
}
