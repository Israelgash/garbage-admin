# CleanCity Admin (Garbage Admin)

Operations, billing, and WhatsApp notification platform for a waste collection company.

Live test environment: https://garbage-admin.vercel.app

## Features
- **Staff authentication & RBAC:** Email/password login with `ADMIN`, `FINANCE`, and `OPERATIONS` roles (`src/proxy.ts` + per-route checks in `src/lib/apiHelpers.ts`).
- **Areas, Plans & Customers:** Manage collection areas/weekdays, monthly rate plans, customer profiles, and bulk CSV import with phone validation (`+E.164`) and row error reporting.
- **Billing, Payments & Finance:** One-click monthly bill runs, partial/full payment recording (`Cash`, `Mobile money`, `Bank`), printable customer statements, 5-day due list, finance breakdown by area/month with CSV export, and dashboard KPIs.
- **WhatsApp Cloud API Notices:** Queue with rate limiting and exponential backoff retries, recipient picker with pre-send counts, bills-ready notifications, automated 5-day due reminders (`/api/cron/daily`), immediate/scheduled collection notices, missed pickup notices, delivery status tracking (`QUEUED`, `SENT`, `DELIVERED`, `READ`, `FAILED`), and `STOP` opt-out webhook handling.
- **Audit & Compliance:** Admin audit trail (`/audit`) for bills created, payments recorded, and messages sent, plus staff account management (`/users`).

## Tech Stack & Design Choices
- **Framework:** Next.js 16 App Router (TypeScript) + Tailwind CSS v4 (`src/app/globals.css` design tokens).
- **Database:** PostgreSQL (Supabase) via Prisma 7 (`@prisma/adapter-pg`). Every query is scoped by `companyId` for multi-tenant isolation.
- **Layered Architecture:**
  - `src/app/` — App Router pages and thin HTTP route handlers
  - `src/services/` — Business rules, validation, money/date calculations, queue/webhook logic
  - `src/repositories/` — Pure Prisma data access scoped to `companyId`
  - `src/lib/` — Shared helpers (`roles.ts`, `strings.ts`, `dates.ts`, `money.ts`, `phone.ts`, `csv.ts`, `session.ts`)
  - `src/components/` — Reusable UI primitives (`src/components/ui/`) and `AppShell` navigation
- **Auth:** `bcryptjs` password hashing + `jose` HS256 JWT stored in an `httpOnly`, `sameSite: lax` cookie (`secure` in production).
- **Centralized Strings & Tokens:** User-facing copy lives in `src/lib/strings.ts`, route permissions live in `src/lib/roles.ts`, and colours/fonts live in `src/app/globals.css` (`docs/brand-sheet.md`).

## Environment Variables
Copy `.env.example` to `.env` and set:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Supabase PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Random secret (32+ chars) for signing session JWTs |
| `SEED_USER_PASSWORD` | Seed only | Password used by `npm run db:seed` for demo staff users |
| `WHATSAPP_TOKEN` | Phase 2 | Meta Cloud API access token |
| `WHATSAPP_PHONE_NUMBER_ID` | Phase 2 | Meta WhatsApp Business Phone Number ID |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Phase 2 | Verify token configured in Meta Webhook settings |
| `WHATSAPP_APP_SECRET` | Recommended | Meta App Secret for `X-Hub-Signature-256` webhook verification |
| `CRON_SECRET` | Recommended | Bearer secret protecting `/api/cron/daily` in production |

## Run Locally
```bash
npm install
cp .env.example .env   # then fill in DATABASE_URL, AUTH_SECRET, SEED_USER_PASSWORD
npx prisma migrate deploy
npm run db:seed
npm run dev
```
Open `http://localhost:3000` and log in with `admin@example.com`, `finance@example.com`, or `operations@example.com` (using your `SEED_USER_PASSWORD`).

## Tests & Quality Checks
```bash
npm test       # Vitest unit tests for billing, payments, due reminders, queue retries, webhooks & CSV import
npm run lint   # ESLint check
npm run build  # prisma generate && next build
```
GitHub Actions (`.github/workflows/ci.yml`) runs `npx prisma generate`, `npm run lint`, `npm test`, and `npm run build` on every pull request targeting `main`.

## Deployment (Vercel)
1. Import the repository in Vercel and configure the environment variables above in **Project Settings → Environment Variables**.
2. `vercel.json` schedules `/api/cron/daily` at `06:00 UTC` daily to queue 5-day due reminders and flush retries/scheduled messages.
3. Verify `/api/health` returns `{"status":"ok"}`.
4. Ensure any new Prisma migrations are applied with `npx prisma migrate deploy`.

## Further Documentation
- [Brand Sheet (S6)](docs/brand-sheet.md)
- [Staff User Guide (T6)](docs/staff-user-guide.md)
- [E2E Walkthrough Script (T2)](docs/e2e-walkthrough.md)
- [Security & Backup Checklist (T4)](docs/security-backup-checklist.md)
- [Pilot Notes (T5)](docs/pilot-notes.md)
- [Final Demo & Code Walkthrough Guide (T7)](docs/final-demo-guide.md)
