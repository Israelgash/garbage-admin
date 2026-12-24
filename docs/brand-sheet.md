# CleanCity Admin — Brand Sheet

## 1. Product Identity
- **Product Name:** CleanCity Admin
- **Tagline:** Waste & Billing Operations
- **Logo Mark:** Geometric water-droplet shield emblem (`src/components/ui/BrandLogo.tsx`) paired with `CleanCity Admin` wordmark in Plus Jakarta Sans SemiBold.
- **Usage:** Primary sidebar header, mobile top bar, and staff sign-in card. Keep at least 8px clear space around the icon.

## 2. Colour Palette (Crystal Water Blue)
All colours are defined as CSS custom properties in `src/app/globals.css` and exposed to Tailwind via `@theme inline` so no hard-coded hex colours appear in components. Light mode is the default; dark mode is activated via the `.dark` class on `<html>` and persisted in `localStorage` (`cleancity-theme`).

### Light Mode
| Token | Hex | Usage |
|---|---|---|
| `--color-background` | `#F6FCFF` | App canvas background |
| `--color-surface` | `#FFFFFF` | Cards, forms, tables, sidebar |
| `--color-surface-muted` | `#EEF8FD` | Table headers, secondary panels, soft fills |
| `--color-foreground` | `#1F3A45` | Primary headings & body text |
| `--color-muted` | `#6B8793` | Secondary labels, captions, hints |
| `--color-border` | `#D9EDF5` | Card outlines, table dividers, inputs |
| `--color-primary` | `#7EC8E3` | Primary buttons, active nav, brand accent |
| `--color-primary-hover` | `#5FB6D6` | Primary button hover state |
| `--color-primary-foreground` | `#FFFFFF` | Text on primary buttons |
| `--color-accent` / `--color-accent-soft` | `#5FB6D6` / `#DDF3FA` | Informational/success-adjacent highlights |
| `--color-warning` / `--color-warning-soft` | `#C9A86A` / `#FBF4E6` | Part-paid / due-soon indicators (warm sand, restrained) |
| `--color-danger` / `--color-danger-soft` | `#D96C6C` / `#FBEAEA` | Overdue, inactive, opted-out, and error alerts |

### Dark Mode (Charcoal Teal)
| Token | Hex | Usage |
|---|---|---|
| `--color-background` | `#15262D` | App canvas |
| `--color-surface` | `#1C323B` | Cards, sidebar, inputs |
| `--color-surface-muted` | `#223B45` | Table headers, secondary panels |
| `--color-foreground` | `#EAF6FA` | Primary text |
| `--color-muted` | `#A9C3CD` | Secondary text |
| `--color-border` | `#35515C` | Borders/dividers |
| `--color-primary` | `#8FD3E8` | Primary actions/active nav |
| `--color-primary-hover` | `#A6DEEE` | Hover |
| `--color-primary-foreground` | `#163038` | Text on primary buttons |
| `--color-accent` / `--color-accent-soft` | `#8FD3E8` / `#24424D` | Soft accent fills |
| `--color-warning` / `--color-warning-soft` | `#E2C98A` / `#3A3528` | Warnings |
| `--color-danger` / `--color-danger-soft` | `#E98A8A` / `#3E2C31` | Errors/danger |

## 3. Typography
- **UI & Body (`--font-sans`):** `Manrope` (preferred) with system sans-serif fallback. Configured in `src/app/layout.tsx` and `src/app/globals.css`.
- **Headings (`--font-heading`):** `Plus Jakarta Sans` (weights 400–700) via `next/font/google`.
- **Numbers & Codes (`--font-mono`):** `JetBrains Mono` (`tabular-nums` for amounts, phone numbers, references).
- **Scale:** Page title `text-2xl font-semibold tracking-tight`; section title `text-lg font-semibold`; body/table `text-sm`.

## 4. UI Rules
- Light mode is default; dark mode uses charcoal teal (not navy/black) and preserves readability.
- Every status (`Paid`, `Part paid`, `Unpaid`, `Overdue`, `Active`, `Inactive`) uses semantic `<Badge>` / status components rather than raw colour classes.
- Errors render inside `<ErrorAlert>` (`role="alert"`) and confirmations inside `<StatusAlert>` (`role="status"`).
- Primary actions use Crystal Water Blue; no green/purple/gold/bronze/navy accents.
- Motion is subtle (fade/slide/hover lift) and respects `prefers-reduced-motion`.
- Icons use Lucide React consistently across navigation and key UI actions.
- Printable statements (`@media print`) use a white background and hide navigation chrome (`print:hidden`).
