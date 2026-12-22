# Backup Schedule & Basic Security Checklist (T4)

## 1. Database Backup & Recovery Schedule
CleanCity Admin runs on **Supabase PostgreSQL**.

| Backup Type | Frequency | Retention | Owner | Verification |
|---|---|---|---|---|
| **Supabase Managed Daily Backup** | Daily (automated) | 7 days (Free) / 30 days (Pro) | Admin / DevOps | Check Supabase Dashboard → Database → Backups weekly |
| **Manual Logical Export (`pg_dump`)** | Weekly (Fridays 18:00 CAT) & before major migrations | 90 days (encrypted local/cloud drive) | Admin | Monthly test restore into a staging database |
| **Finance CSV Snapshot** | Monthly (after bill run & month-end close) | 1 year | Finance | Exported from `/finance?format=csv` |

### Manual `pg_dump` Command (Weekly / Pre-Migration)
```bash
pg_dump "$DATABASE_URL" --format=custom --no-owner --file="backup-$(date +%F).dump"
```
*(Store backup files outside the git repository and never commit `.dump` or `.sql` exports with customer data.)*

---

## 2. Security Checklist (Verified Against Codebase)

### Passwords & Authentication
- [x] **Hashed passwords:** Staff passwords are hashed with `bcryptjs` (`cost = 10`) in `prisma/seed.ts` and `src/services/userService.ts`; `passwordHash` is never returned in API responses (`src/repositories/userRepository.ts`).
- [x] **Signed sessions:** Session tokens use `jose` HS256 JWTs signed with `AUTH_SECRET` (`src/lib/session.ts`) and expire after 8 hours.
- [x] **Hardened cookies:** Login sets `httpOnly: true`, `sameSite: "lax"`, `secure: true` in production (`src/app/api/auth/login/route.ts`).
- [x] **Inactive user block:** Login queries `isActive: true` (`findActiveUserByEmail`), so deactivated staff accounts cannot log in (`src/repositories/userRepository.ts`).

### Role-Based Access Control (RBAC) & Tenant Isolation
- [x] **Edge / Middleware guard:** `src/proxy.ts` enforces authentication on all app routes and checks `canAccess(session.role, pathname)` against `ROUTE_ACCESS` (`src/lib/roles.ts`).
- [x] **Per-API enforcement:** Every protected API handler calls `requireSession(...)` or `requireAnyRouteSession(...)` (`src/lib/apiHelpers.ts`) — API routes never rely solely on client UI hiding.
- [x] **Customer edit restriction:** `FINANCE` can view customers and statements, while only `ADMIN` and `OPERATIONS` can create, edit, or CSV-import customers (`CUSTOMER_EDIT_ROLES`).
- [x] **Company scoping:** Repository queries scope reads and writes by `session.companyId`.

### Secrets, Webhooks & Cron Protection
- [x] **No committed secrets:** `.gitignore` ignores `.env*`; `.env.example` contains placeholder keys only.
- [x] **Webhook signature verification:** `POST /api/webhooks/whatsapp` verifies `X-Hub-Signature-256` with `crypto.timingSafeEqual` when `WHATSAPP_APP_SECRET` is set (`src/app/api/webhooks/whatsapp/route.ts`).
- [x] **Cron authorization:** `/api/cron/daily` requires `Authorization: Bearer <CRON_SECRET>` when `CRON_SECRET` is configured (`src/app/api/cron/daily/route.ts`).

### Personal Data & Messaging Hygiene
- [x] **Opt-out enforcement:** Customers with `optedOut = true` (via WhatsApp `STOP` reply or staff edit) are excluded in recipient resolution and blocked inside `processMessageQueue` (`src/services/messageQueueService.ts`).
- [x] **Input validation & CSV safety:** Phone numbers are normalized/validated (`src/lib/phone.ts`), SQL queries use Prisma parameterized queries, and error responses return generic user messages without stack traces (`src/lib/apiHelpers.ts`).

### Supervisor Sign-off
- Reviewed by: ___________________________
- Date: ___________________________
