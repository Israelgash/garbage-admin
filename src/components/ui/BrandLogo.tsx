import Image from "next/image";
import { STRINGS } from "@/lib/strings";

export default function BrandLogo({
  subtitle = STRINGS.appDivider,
  compact = false,
}: {
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-border bg-surface">
        <Image
          src="/easyclean-logo.jpg"
          alt={STRINGS.appName}
          fill
          sizes="36px"
          className="object-cover"
          priority
        />
      </div>
      {!compact && (
        <div className="flex items-center gap-2.5">
          <span className="font-display text-lg font-bold tracking-tight text-primary">
            {STRINGS.appName}
          </span>
          {subtitle && (
            <>
              <span className="h-4 w-px bg-border" aria-hidden="true" />
              <span className="hidden text-xs font-medium text-muted sm:inline">
                {subtitle}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
