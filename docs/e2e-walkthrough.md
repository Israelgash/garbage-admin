# End-to-End Walkthrough & Demo Script (T2)

Use this script for end-to-end verification and for recording the walkthrough demo.

## Preconditions
1. App is running locally (`npm run dev`) or deployed on Vercel (`https://garbage-admin.vercel.app`).
2. Database is migrated and seeded (`npx prisma migrate deploy && npm run db:seed`).
3. Have a sample CSV ready (for example `docs/pilot-sample.csv`).

---

## Step-by-Step Test Script

### Step 1: Login & Role Check
1. Open `/login` and sign in as **Admin** (`admin@example.com`).
2. Confirm redirect to `/dashboard` showing Active customers, Billed, Collected, Outstanding, Due in 5 days, and Overdue counts.
3. Verify the sidebar shows all Admin pages.

### Step 2: Import Customers from CSV (`B3`)
1. Go to **Customers → Import CSV** (`/customers/import`).
2. Upload `docs/pilot-sample.csv` (which contains valid rows plus intentional bad phone/unknown area rows).
3. **Expected:**
   - Summary shows Total rows, Valid rows, and Bad rows.
   - The **Rows with problems** table clearly flags the invalid WhatsApp number and unknown area with exact row numbers.
4. Click **Import X valid customers**.
5. **Expected:** Green confirmation banner appears; returning to `/customers` shows the newly imported customers.

### Step 3: Run Monthly Bills (`B5`)
1. Go to **Bills** (`/bills`).
2. Select a test billing month (e.g. next month) and a due date within the next 5 days (so Step 6 & `B9` can also be verified) or end of month.
3. Click **Run monthly bills**.
4. **Expected:** Bills are created for every active customer at their plan rate (`Household` or `Business`), and running it a second time skips already-billed customers (`created 0, skipped N`).

### Step 4: Notify Customers (`W4`, `W5`, `W7`, `W9`)
1. On `/bills`, click **Notify bills ready**.
2. **Expected:** Status banner reports how many `BILLS_READY` messages were queued (and how many opted-out customers were skipped).
3. Open **Messages** (`/messages`):
   - On **Send notices**, select **Collection coming to area**, choose an area, check the live recipient count, enter a collection date, and queue a notice (or schedule one for later).
   - Switch to **By send (batches)** and **Message log** to verify statuses (`Queued` / `Sent` / `Delivered` / `Read` / `Failed`).
4. Verify `/due` shows unpaid bills due in the next 5 days and **Send 5-day reminders** queues reminders without duplicating already-reminded bills.

### Step 5: Record Payments (`B6` & `B7`)
1. Go to **Bills** or **Payments** (`/payments`) and click **Record payment** on an unpaid bill.
2. Enter half the bill amount using **Mobile money** with a reference (e.g. `MTN-1001`) and submit.
3. **Expected:** Bill status updates to **Part paid** and remaining balance drops by half.
4. Record a second payment (**Cash**) for the remaining balance.
5. **Expected:** Bill status updates to **Paid** and disappears from the open-bills dropdown.
6. Open the customer's **Statement** (`/customers/[id]/statement`) and verify both payments, total paid, and `ZMW 0.00` balance, then test **Print statement**.

### Step 6: See Who Owes & Check Audit Trail (`B8`, `B10`, `T3`)
1. Open **Finance view** (`/finance`) and filter by **Unpaid & part paid** and **Overdue**.
2. Verify area totals and click **Export CSV** to download the filtered CSV.
3. Return to **Dashboard** (`/dashboard`) and confirm Collected and Outstanding amounts updated.
4. Open **Audit trail** (`/audit`) and verify the bill run, both payments, and the message sends appear with the acting staff member's name and timestamp.

---

## Demo Recording Checklist
- [ ] Show `/customers/import` catching a bad row and importing valid rows
- [ ] Show `/bills` running bills and clicking **Notify bills ready**
- [ ] Show `/messages` recipient count preview + delivery log
- [ ] Show `/payments` partial -> paid transition + `/customers/[id]/statement`
- [ ] Show `/finance` unpaid filter + CSV export + `/audit` trail
