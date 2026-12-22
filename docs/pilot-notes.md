# Pilot Notes — One-Area Dry Run (T5)

## Pilot Scope
- **Area:** `Kabulonga` (Collection day: `MONDAY`)
- **Dataset:** `docs/pilot-sample.csv` (5 realistic Lusaka household/business records + 2 intentional invalid test rows to verify CSV guardrails)
- **Workflows Covered:** CSV Import (`B3`) → Monthly Bill Run (`B5`) → Bills Ready Notice (`W5`) → Payment Recording (`B6`) → Statement (`B7`) → Finance View (`B8`) → Due List (`B9`) → Audit Trail (`T3`)

---

## Checks & Observations

### 1. CSV Import (`B3`)
- **Checked:** Uploaded `docs/pilot-sample.csv` with `00260 977 200 302` (spaced `00` prefix), `097123` (missing country code), and `Woodlands` (non-existent area).
- **Observed:**
  - `00260 977 200 302` normalized cleanly to `+260977200302`.
  - Row 7 (`Bad Number Test`) and Row 8 (`Unknown Area Test`) were flagged in **Rows with problems** without blocking the 5 valid rows from importing.

### 2. Monthly Bill Run & Duplicate Prevention (`B5`)
- **Checked:** Ran monthly bills twice for the same month.
- **Observed:** First run created bills using each customer's plan rate (`ZMW 80.00` Household / `ZMW 250.00` Business). Second run skipped already-billed customers cleanly (`created 0, skipped N`).

### 3. Payments & Overpayment Guard (`B6`)
- **Checked:** Recorded a partial payment of `ZMW 100.00` (`MOBILE_MONEY`) on a `ZMW 250.00` Business bill, then attempted to record `ZMW 200.00`, then recorded the exact `ZMW 150.00` balance (`CASH`).
- **Observed:**
  - Bill moved `UNPAID` → `PART_PAID` → `PAID`.
  - Overpayment attempt (`ZMW 200.00` against `ZMW 150.00` balance) was rejected with a clear balance message.

### 4. Opt-Out & Messaging Guardrails (`W3`, `W9`, `W10`)
- **Checked:** Verified recipient preview count excludes `optedOut = true` customers, and `processMessageQueue` refuses to send to opted-out customers even if already queued.
- **Bug Found & Fixed During Development:**
  1. *Bills page hook placement:* During W5 integration on `src/app/(protected)/bills/page.tsx`, an edit placed `handleNotifyBillsReady` inside `useEffect` hooks, triggering ESLint `react-hooks/exhaustive-deps` and unused-var warnings. Fixed and verified with `npm run lint` (0 warnings).
  2. *Vitest peer dependency with Node types:* Installing Vitest v5 conflicted with `@types/node@20`. Pinned `vitest@^3.2.4` so CI and local installs remain clean.
  3. *Vercel Hobby cron limits:* Configured `/api/cron/daily` in `vercel.json` at daily cadence (`0 6 * * *`) rather than sub-daily intervals, and added in-app queue flushing on send + manual **Process queue & retries now** on `/messages`.

### 5. Follow-up During Live Supervisor Pilot
- Record any live WhatsApp sandbox delivery feedback or UI tweaks from testing with real phone numbers here:
  - Date tested: _______________
  - Tester: _______________
  - Notes / Issues found: _______________
