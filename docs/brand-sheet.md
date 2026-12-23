# CleanCity Admin — Brand Sheet (S6)

## 1. Product Identity
- **Product Name:** CleanCity Admin
- **Tagline:** Waste & Billing Operations
- **Logo Mark:** Geometric ocean-blue shield + leaf emblem (`src/components/ui/BrandLogo.tsx`), paired with `CleanCity Admin` wordmark in Plus Jakarta Sans SemiBold.
- **Usage:** Primary sidebar header, mobile top bar, and staff sign-in card. Keep at least 8px clear space around the icon.

## 2. Colour Palette (Theme Tokens — Clean Water / Clear Sky Eco)
All colours are defined as CSS custom properties in `src/app/globals.css` and exposed to Tailwind via `@theme inline` so no hard-coded hex colours appear in components.

| Token | Hex | Usage |
|---|---|---|
| `--color-background` | `#f4f8fb` | Clear-sky mist app canvas background |
| `--color-surface` | `#ffffff` | Cards, forms, tables, sidebar |
| `--color-surface-muted` | `#e8f1f8` | Soft water mist for table headers, secondary panels |
| `--color-foreground` | `#0f2233` | Deep ocean slate for primary headings & body text |
| `--color-muted` | `#4a6275` | Secondary labels, captions, hints |
| `--color-border` | `#d0e0ec` | Card outlines, table dividers, inputs |
| `--color-primary` | `#0369a1` | Clean-water ocean blue for primary buttons, active nav, brand icon |
| `--color-primary-hover` | `#075985` | Primary button hover state |
| `--color-primary-foreground` | `#ffffff` | Text on primary buttons |
| `--color-accent` / `--color-accent-soft` | `#075985` / `#e0f2fe` | Paid, active, and success badges/alerts (clear-sky blue) |
| `--color-warning` / `--color-warning-soft` | `#b45309` / `#fef3c7` | Part-paid, due-soon indicators (warm amber) |
| `--color-danger` / `--color-danger-soft` | `#b91c1c` / `#fee2e2` | Overdue, inactive, opted-out, and error alerts |

## 3. Typography
- **UI & Headings (`--font-sans`):** `Plus Jakarta Sans` (Weights 400, 500, 600, 700)
  - Page title: `text-2xl font-semibold tracking-tight`
  - Section title: `text-base font-semibold`
  - Body & table cells: `text-sm`
- **Numbers & Codes (`--font-mono`):** `JetBrains Mono` (`tabular-nums` for amounts, phone numbers, and references)

## 4. UI Rules
- Every status (`Paid`, `Part paid`, `Unpaid`, `Overdue`, `Active`, `Inactive`) uses semantic `<Badge>` tones rather than raw colour classes.
- Errors always render inside `<ErrorAlert>` (`role="alert"`) and confirmations inside `<StatusAlert>` (`role="status"`).
- Printable statements (`@media print`) switch to pure white background and hide navigation chrome (`print:hidden`).
