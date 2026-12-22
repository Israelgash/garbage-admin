# CleanCity Admin — Staff User Guide (T6)

Welcome to **CleanCity Admin**. This guide explains how staff members use the system day to day.

## 1. Logging In & Roles
Open the app and sign in with your company email and password at `/login`.

Each staff role only sees the pages it needs:
- **Admin:** Full access to all pages, including **Staff users** (`/users`) and **Audit trail** (`/audit`).
- **Finance:** **Dashboard**, **Customers** (read-only + statements), **Plans & rates**, **Bills**, **Due in 5 days**, **Payments**, and **Finance view**.
- **Operations:** **Dashboard**, **Customers** (add, edit, import CSV, mark inactive), **Areas**, **Due in 5 days**, and **Messages**.

---

## 2. Managing Areas & Customers (Operations / Admin)
### Areas (`/areas`)
- View each service area and its usual collection day (e.g., `Kabulonga — Monday`).
- Use the form below the table to add a new area or click **Edit** to update a collection day.

### Customers (`/customers` & `/customers/import`)
- Search by customer name or WhatsApp number, or filter by **Area** and **Status** (`Active`, `Inactive`, `All`).
- Click **Add customer** to register a new customer (always include country code, e.g., `+260971234567`).
- Click **Import CSV** to bulk-upload customers from a spreadsheet:
  1. Download the sample CSV if you need the column format (`name,whatsapp_number,address,area,plan`).
  2. Upload your `.csv` file — the system checks every WhatsApp number, area, plan, and duplicate automatically.
  3. Review any rows listed under **Rows with problems**, fix them if needed, and click **Import valid customers**.
- Click **Mark inactive** when a customer stops service (inactive customers are excluded from future bill runs).

---

## 3. Billing, Payments & Reports (Finance / Admin)
### Plans & Rates (`/plans`)
- Set monthly fees (for example, `Household` and `Business`). Monthly bill runs read directly from each customer's assigned plan.

### Monthly Bill Run (`/bills`)
1. Choose the **Billing month** and **Due date**.
2. Click **Run monthly bills** — one bill is created per active customer (customers already billed for that month are skipped safely).
3. Click **Notify bills ready** on the same card to queue WhatsApp "bills ready" notices to billed customers.

### Recording Payments (`/payments`)
1. Open **Payments** (or click **Record payment** directly on any unpaid bill).
2. Choose the unpaid/part-paid bill, confirm the amount, pick the method (`Cash`, `Mobile money`, or `Bank`), add an optional receipt/reference number, and submit.
3. Partial payments mark the bill **Part paid**; paying the remaining balance marks it **Paid**.

### Customer Statements (`/customers/[id]/statement`)
- Click **Statement** on any customer row to view their full bill history, payment history, and current balance owed. Click **Print statement** for a clean printable copy.

### Due in 5 Days (`/due`) & Finance View (`/finance`)
- **Due in 5 days** lists unpaid/part-paid bills due soon so staff know who needs a reminder. Click **Send 5-day reminders** to trigger due reminders immediately (automatic daily reminders also run at 06:00 UTC).
- **Finance view** breaks down billed, collected, unpaid, and overdue totals by area and month. Click **Export CSV** to download the filtered report for Excel.

---

## 4. WhatsApp Notices & Message Log (`/messages`)
- **Send notices:** Choose the notice type (`Collection coming`, `Missed or delayed pickup`, `Bills ready`, or `5-day due reminder`), pick recipients (`One area`, `One customer`, `Unpaid customers`, or `All active customers`), check the live eligible recipient count, and send now or schedule for a future date/time.
- **By send (batches) & Message log:** Track whether messages are `Queued`, `Sent`, `Delivered`, `Read`, or `Failed`. Click **Retry** on failed items or **Process queue & retries now** to flush pending sends.
- **Opt-outs (`STOP`):** Customers who reply `STOP` are automatically marked **Opted out of messages** and are excluded from all future sends.

---

## 5. Admin Oversight (`/audit` & `/users`)
- **Audit trail (`/audit`):** Filter by activity (`Bills created`, `Payments recorded`, `Messages sent`) or staff member to review who performed each action.
- **Staff users (`/users`):** Create new staff logins or deactivate accounts when a team member leaves.
