# CleanCity Admin — Brand Sheet (S6)

## 1. Product Identity
- **Product Name:** CleanCity Admin
- **Tagline:** Waste & Billing Operations
- **Logo Mark:** Geometric emerald shield + leaf emblem (`src/components/ui/BrandLogo.tsx`), paired with `CleanCity Admin` wordmark in Plus Jakarta Sans SemiBold.
- **Usage:** Primary sidebar header, mobile top bar, and staff sign-in card. Keep at least 8px clear space around the icon.

## 2. Colour Palette (Theme Tokens)
All colours are defined as CSS custom properties in `src/app/globals.css` and exposed to Tailwind via `@theme inline` so no hard-coded hex colours appear in components.

| Token | Hex | Usage |
|---|---|---|
| `--color-background` | `#f6f8f7` | App canvas background |
| `--color-surface` | `#ffffff` | Cards, forms, tables, sidebar |
| `--color-surface-muted` | `#eef3f0` | Table headers, secondary panels |
| `--color-foreground` | `#0f241c` | Primary headings & body text |
| `--color-muted` | `#52665d` | Secondary labels, captions, hints |
| `--color-border` | `#d7e2dc` | Card outlines, table dividers, inputs |
| `--color-primary` | `#0f766e` | Primary buttons, active nav item, brand icon |
| `--color-primary-hover` | `#115e59` | Primary button hover state |
| `--color-primary-foreground` | `#ffffff` | Text on primary buttons |
| `--color-accent` / `--color-accent-soft` | `#15803d` / `#dcfce7` | Paid, active, and success badges/alerts |
| `--color-warning` / `--color-warning-soft` | `#b45309` / `#fef3c7` | Part-paid, due-soon indicators |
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
