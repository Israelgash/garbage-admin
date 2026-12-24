import { STRINGS } from "@/lib/strings";

export default function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M3 12a9 9 0 0 1 9-9c4.71 0 8.5 3.81 8.5 8.5 0 4.71-3.79 8.5-8.5 8.5a9 9 0 0 1-9-9Z" />
          <path d="M12 3L4 7v6c0 5 3.4 8.5 8 9 4.6-.5 8-4 8-9V7l-8-4z" />
          <path d="M9.5 13.5c1.5-2.5 3.5-3.5 5.5-3.5-0.5 2.5-1.5 4.5-4 5.5" />
        </svg>
      </span>
      {!compact && (
        <div className="leading-tight">
          <p className="font-heading text-sm font-semibold tracking-tight text-foreground">
            {STRINGS.appName}
          </p>
          <p className="text-xs text-muted">{STRINGS.appTagline}</p>
        </div>
      )}
    </div>
  );
}
