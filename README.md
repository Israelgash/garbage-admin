# Garbage Admin

Admin system for a garbage collection company: customers, billing and WhatsApp notices.

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env` and fill in the values
3. `npx prisma migrate deploy`
4. `npm run db:seed` (requires `SEED_USER_PASSWORD` in `.env`)
5. `npm run dev`

https://garbage-admin.vercel.app

## Deploy test environment (Vercel)
1. Import the GitHub repository in Vercel.
2. Add environment variables in Vercel Project Settings:
   - `DATABASE_URL` (Supabase pooler connection string)
   - `AUTH_SECRET` (random 32+ character string)
   - `WHATSAPP_TOKEN` (added in W1)
   - `WHATSAPP_PHONE_NUMBER_ID` (added in W1)
3. Deploy — Vercel runs `npm install` (which triggers `prisma generate`) and `npm run build`.
4. Verify `/api/health` returns `{"status":"ok"}` and log in at `/login`.
