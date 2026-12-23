# Final Supervisor Demo & Code Walkthrough Guide (T7)

Use this 10-minute agenda to demonstrate **CleanCity Admin** live at `https://garbage-admin.vercel.app` and explain how the codebase is structured.

---

## 1. Live Demo Flow (6 minutes)
1. **Login & RBAC (`S4`):**
   - Sign in at `/login` as `admin@example.com`.
   - Point out the sidebar links (`Dashboard`, `Customers`, `Areas`, `Plans & rates`, `Bills`, `Due in 5 days`, `Payments`, `Finance view`, `Messages`, `Audit trail`, `Staff users`).
   - Mention that `FINANCE` and `OPERATIONS` logins only see their permitted pages.
2. **Customers & CSV Import (`B1`–`B3`):**
   - Show `/areas` (collection weekdays) and `/customers` (search, area/status filter, active/inactive toggle).
   - Open `/customers/import` and upload `docs/pilot-sample.csv` to show E.164 phone validation and per-row error reporting without blocking valid rows.
3. **Monthly Bill Run & Payments (`B4`–`B7`):**
   - Open `/plans` (`Household` / `Business` monthly rates).
   - Open `/bills`, run monthly bills, and note duplicate-prevention when clicked again.
   - Click **Record payment** on a bill → record a partial payment (`PART_PAID`), then the remaining balance (`PAID`).
   - Open the customer's **Statement** (`/customers/[id]/statement`) and click **Print statement**.
4. **Due List, Finance View & Dashboard (`B8`–`B10`):**
   - Open `/due` (bills due in the next 5 days + eligibility flags).
   - Open `/finance` (totals by area, Paid/Unpaid/Overdue filter, and **Export CSV**).
   - Return to `/dashboard` to show updated Billed, Collected, and Outstanding figures.
5. **WhatsApp Notices, Opt-Out & Audit (`W1`–`W10`, `T3`):**
   - Open `/messages`: show the **Send notices** recipient counter (`One area`, `One customer`, `Unpaid`, `All`), immediate vs. scheduled notices, **By send (batches)**, and **Message log** (`QUEUED` / `SENT` / `DELIVERED` / `READ` / `FAILED`).
   - Open `/audit` to show who ran bills, recorded payments, and queued messages.

---

## 2. How to Explain Your Own Code (Supervisor Q&A Prep)

- **Layered folder structure:**
  - `src/app/` holds UI pages and thin HTTP route handlers.
  - `src/services/` holds all business rules (validation, rounding, bill-run deduplication, payment balance checks, queue retries, webhook parsing).
  - `src/repositories/` holds Prisma database queries, every one scoped by `companyId`.
  - `src/lib/` holds centralized configuration (`roles.ts`, `strings.ts`, `dates.ts`, `money.ts`, `phone.ts`, `csv.ts`, `session.ts`).
- **How authentication & roles work (`S4`):**
  - `src/app/api/auth/login/route.ts` verifies the `bcryptjs` password hash and signs a `jose` HS256 JWT stored in an `httpOnly`, `sameSite: lax` cookie (`secure` in production).
  - `src/proxy.ts` guards page routes, and `requireSession()` in `src/lib/apiHelpers.ts` checks both login and `ROUTE_ACCESS` on every API call.
- **How partial payments stay consistent (`B6`):**
  - `paymentRepository.createPaymentAndUpdateBill` runs inside `db.$transaction(...)`: it reads existing payments, rejects overpayments (`amount > remaining`), creates the payment row, and updates `Bill.status` (`PART_PAID` or `PAID`) atomically.
- **How WhatsApp queue, retries & `STOP` opt-out work (`W3`, `W6`, `W9`, `W10`):**
  - Messages are written to PostgreSQL as `QUEUED` first, then `processMessageQueue` sends in batches with an 80 ms delay and exponential backoff (`1m`, `5m`, `15m`, max 3 attempts) on transient `429`/`5xx` errors.
  - `POST /api/webhooks/whatsapp` verifies Meta's `X-Hub-Signature-256` HMAC header (`WHATSAPP_APP_SECRET`), updates delivery status (`SENT` → `DELIVERED` → `READ` without out-of-order downgrades), and sets `Customer.optedOut = true` when someone replies `STOP`.
  - `vercel.json` triggers `/api/cron/daily` every day at `06:00 UTC` (protected by `CRON_SECRET`) to send 5-day due reminders from `dueService.listBillsDueSoon` and flush queued/scheduled messages.
- **How quality is verified (`T1`):**
  - `npm test` runs 16 Vitest unit tests covering billing, payments, 5-day reminders, queue retries, webhooks, and CSV validation; `.github/workflows/ci.yml` runs `prisma generate`, `npm run lint`, `npm test`, and `npm run build` on every pull request to `main`.
