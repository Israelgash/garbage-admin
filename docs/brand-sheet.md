# EasyClean — Brand Sheet (S6)

## 1. Product Identity
- **Product Name:** EasyClean
- **Divider / Tagline:** Collection & Billing — Municipal & Private Waste Collection, Kwacha Billing & Fleet Tracking
- **Logo Mark:** EasyClean circular aquatic-cyan recycle + navy bin emblem (`public/easyclean-logo.jpg`, rendered via `src/components/ui/BrandLogo.tsx`) paired with `EasyClean` in Red Hat Display Bold (`#002B6B`).
- **Usage:** Top-left sticky header (`64px`), Resident Portal header, and staff sign-in card.

## 2. Colour Palette (Theme Tokens — Zero Green Anywhere)
All colours are defined as CSS custom properties in `src/app/globals.css` and exposed to Tailwind via `@theme inline`.

| Token | Hex | Usage |
|---|---|---|
| `--color-background` | `#f6f9fc` | Cool alabaster canvas background |
| `--color-surface` | `#ffffff` | Elevated cards (`14px` radius), sticky header, modals |
| `--color-surface-muted` | `#eef4fa` | Nested table headers, summary boxes |
| `--color-surface-subtle` | `#e6eef7` | Progress track backgrounds, hover accents |
| `--color-foreground` | `#0c1f3f` | Deep navy-slate headings & body text |
| `--color-muted` | `#4b5f7d` | Secondary labels, captions, hints |
| `--color-border` | `#dce6f2` | Subtle borders & dividers |
| `--color-primary` | `#002b6b` | Deep Navy Blue — primary buttons, active filter pills, KPIs, avatar badges |
| `--color-primary-hover` | `#0d3d87` | Primary hover/container state |
| `--color-cyan` / `--color-cyan-soft` / `--color-cyan-dark` | `#006974` / `#ccf5fa` / `#003b42` | Aquatic Cyan — 5-day due badges, WhatsApp queue counts, route savings, secondary CTAs |
| `--color-accent` / `--color-accent-soft` | `#0b5cad` / `#e0eeff` | Deep Cerulean Blue — Paid, On track, Delivered, Scheduled pickup |
| `--color-warning` / `--color-warning-soft` | `#8a5300` / `#fff3cd` | Warm Amber — Part paid, Delayed, Scheduled |
| `--color-danger` / `--color-danger-soft` | `#ba1a1a` / `#fdeaea` | Clay Red — Errors, inactive, opted-out (`STOP`) |

## 3. Typography & Currency
- **Headings & KPIs (`--font-display`):** `Red Hat Display` (600, 700)
- **Body, Labels & Tables (`--font-sans`):** `Instrument Sans` (400, 500, 600)
- **IDs, Phone Numbers, Timestamps & Kwacha (`--font-mono`):** `Red Hat Mono` (500) with `tabular-nums`
- **Currency:** Zambian Kwacha (`K` / `ZMW`), e.g. `K 350.00` (Household), `K 900.00 – K 2,400.00` (Business & Clinic)

## 4. Shape & Elevation
- Outer cards: `14px` radius (`shadow-card` soft navy-tinted ambient shadow)
- Buttons & form inputs: `8px` radius
- Status pills & filter chips: `9999px` (`rounded-full`)
