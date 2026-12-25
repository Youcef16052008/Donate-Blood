# HayatDZ

Blood donation platform for Algeria's 69 wilayas, in Arabic and French. Next.js (App Router), PostgreSQL through Drizzle ORM, installable PWA.

## Run

```bash
npm install
npm run build && npm run start
```

`DATABASE_URL` is the only required variable. On an empty database the server creates its tables and triggers, then loads the 69 wilayas, 1,541 communes and 149 hospitals. Other variables are listed in `.env.example`.

After changing `src/db/schema.ts`, run `npx drizzle-kit generate` for new databases and `npx drizzle-kit push` for existing ones.

## Test

```bash
ENABLE_DEMO_AUTH=true npm run dev
BASE_URL=http://localhost:3000 node --test "tests/*.test.mjs"
```

The tests need demo mode (`ENABLE_DEMO_AUTH=true`, development only) and write rows, so point them at a throwaway database.

## Demo mode

Strictly opt-in and development-only: requires `ENABLE_DEMO_AUTH=true` and `NODE_ENV !== "production"`. It loads sample people, cases, stock and drives, prints the sign-in code on screen, and offers one-tap accounts for each role. In production `/api/auth/demo` returns `403` and SMS OTP uses `SMS_PROVIDER` (fails closed when unconfigured).

**Before going live** — see [`DEPLOYMENT_RUNBOOK.md`](DEPLOYMENT_RUNBOOK.md):

1. Configure `DATABASE_URL` (Supavisor pooler), `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, `ENABLE_DEMO_AUTH=false`, `ADMIN_PHONE`, `SMS_PROVIDER` and `CRON_SECRET`.
2. Run `supabase/rls_and_storage.sql` in Supabase SQL Editor.
3. Sign in with the admin phone and remove sample data via `POST /api/admin/purge`.
4. Configure `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Google sign-in.
5. Obtain the ANPDP authorization required for health data (Laws 18-07 and 25-11).

## Where things live

| Path                                 | Role                                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------------- |
| `src/db/logic.ts`                    | Rules enforced inside PostgreSQL: bag counters, pledges, cooldowns, append-only audit |
| `src/server/radar.ts`                | Blood Radar waves, 15 km to 500 km                                                    |
| `src/server/sweep.ts`                | Minute job: expiry, ghost pledges, radar widening                                     |
| `src/server/files.ts`                | Private documents and five-minute signed links                                        |
| `src/lib/offline.ts`, `public/sw.js` | IndexedDB cache, delivery queue, push                                                 |
| `src/server/story.ts`                | 9:16 story cards and link previews                                                    |

## Data sources

- Wilaya numbers 59 to 69: presidential decree 26-206, Journal Officiel n° 40 (2026).
- Communes: `alaeddine3006/Algeria-Cities` (MIT), checked against `syscli/algeria` (MIT).
- Hospitals: OpenStreetMap contributors (ODbL). Unverified until the hospital claims its entry.
- Donation intervals: Agence nationale du sang.
