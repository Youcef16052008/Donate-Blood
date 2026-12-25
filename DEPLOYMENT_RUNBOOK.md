# HayatDZ — Deployment Runbook (Vercel + Supabase, Algeria)

## 1. Supabase setup

1. Create a Supabase project in the region closest to Algeria (Frankfurt `eu-central-1` or Paris `eu-west-3`).
2. **Database**: copy the **Transaction Pooler** connection string (port `6543`, `sslmode=require`) into `DATABASE_URL`.
3. **Storage**: run [`supabase/rls_and_storage.sql`](supabase/rls_and_storage.sql) in the SQL Editor. It creates the private `private-medical-docs` bucket (5 MB, JPEG/PNG/WebP/PDF) and fail-closed RLS policies. Copy Project URL + **Service Role Key** into `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Never expose the service-role key to the browser.
4. **Schema & reference data**: on first request, `src/instrumentation.ts` calls `ensureDatabase()` which applies `drizzle/0000_init.sql`, idempotent PostgreSQL logic (`src/db/logic.ts`), the 69 wilayas, 1,541 communes, and the 149-centre directory under an advisory lock. Build-time (`NEXT_PHASE=phase-production-build`) is skipped, so no credentials are needed at build time.
5. **First super admin**: set `ADMIN_PHONE` to the director's Algerian number. That account receives `super_admin` on its first OTP sign-in.

## 2. Authentication & notifications

- **Google OAuth**: create OAuth 2.0 credentials in Google Cloud Console with authorized redirect URI `https://<APP_URL>/api/auth/google/callback`; set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- **SMS OTP**: set `SMS_PROVIDER=custom_dz` with `SMS_WEBHOOK_URL` + `SMS_WEBHOOK_TOKEN` for an Algerian SMS gateway (or `twilio` with `TWILIO_*`). If left as `mock`, OTP fails closed in production with `sms_unavailable` and the login screen directs users to Google sign-in.
- **Demo lockout**: `ENABLE_DEMO_AUTH` must be unset or `false` in production. `/api/auth/demo` returns `403` and demo personas/OTP previews are never shown.
- **Web Push**: set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (or leave blank to generate once into `app_settings`).
- **Cron**: set `CRON_SECRET` to a long random value. `vercel.json` calls `/api/cron/sweep` hourly with `Authorization: Bearer <CRON_SECRET>`.

## 3. Vercel setup

1. Import the repository (Root Directory = project root). Framework preset: Next.js.
2. Add every variable from [`.env.example`](.env.example) under **Environment Variables** (Production + Preview).
3. Deploy. Verify `/api/health`, `/fr`, `/ar`, `/fr/manifest.webmanifest`, and `/api/story/site/home?l=fr&format=og`.
4. In Supabase, confirm `storage.objects` has no objects readable by `anon`, and that `/api/files/<id>/link` returns `403` for a citizen requesting another user's *bon de sang*.
5. Once the public pilot is live, call `POST /api/admin/purge` as `super_admin` to delete all seeded demo rows (audit-logged).

## 4. Oran pilot launch checklist (youth clubs & hospitals)

- [ ] Register the Oran CTS / CHU and 2–3 university youth clubs via `/[locale]/join`, uploading each *agrément* to `private-medical-docs`.
- [ ] Super admin approves each organization; verify org admins can access `/desk`.
- [ ] Seed or confirm `centres.json` entries for Oran wilaya (31); check GPS links and Ramadan / post-Taraweeh hours.
- [ ] Run a tabletop drill: family posts urgent case → local team verifies → donor pledges → donor arrives → staff confirms donation → cooldown (90d M / 120d F) applies → pride card unlocks.
- [ ] Run an offline drill in a hospital basement: queue an urgent case + a QR check-in, go online, confirm exactly one record created via idempotency keys.
- [ ] Share the 9:16 urgent Appeal Story + smart QR `/q/[code]` and the Post-Donation Pride Card with pilot clubs.
- [ ] Enable Web Push opt-in on the pilot donor cohort and check bilingual Arabic RTL / French LTR alerts.

## 5. Migrating to a local Algerian VPS (Law 18-07 / 25-11, ANPDP)

When official public CHUs require data residency:

1. Provision PostgreSQL 16+ and an S3-compatible object store (MinIO) on an Algerian VPS.
2. Apply `drizzle/0000_init.sql` and `supabase/rls_and_storage.sql` (the storage bucket SQL maps to MinIO's private bucket with equivalent server-side service credentials).
3. Point `DATABASE_URL` at the local PostgreSQL instance; point `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` at the local S3-compatible gateway (or swap `src/server/storage.ts` for the local S3 client — the storage interface is isolated in that single file).
4. Run the Next.js server behind TLS with `APP_URL` set to the official `.dz` domain. Replace Vercel Cron with a system `cron` entry calling `curl -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/cron/sweep` hourly.
5. Obtain written ANPDP authorization before processing health data at national scale; keep `consent_accepted_at`, `consent_version`, `/api/me/export` and `/api/me` DELETE (right to erasure), and the immutable `audit_logs` trail (protected by `trg_audit_immutable`).
6. Keep `ENABLE_DEMO_AUTH` disabled; no medical documents may ever be written to local disk — all uploads go to the private bucket.
