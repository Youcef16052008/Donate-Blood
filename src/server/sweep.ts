import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { deleteOrphanFiles } from "./files";
import { notify } from "./notify";
import { runRadarWave } from "./radar";
import { getSetting, isDemoMode, setSetting } from "./settings";

const LOCK = 690_002;

/**
 * Anti-ghost sweeper, run every minute by the server and by /api/cron/sweep.
 * An advisory lock keeps two servers from doing the same work twice.
 */
export async function sweep() {
  const client = await pool.connect();
  try {
    const { rows } = await client.query<{ ok: boolean }>("select pg_try_advisory_lock($1) as ok", [LOCK]);
    if (!rows[0].ok) return { skipped: true };
    try {
      if (isDemoMode()) await keepDemoFresh();
      const expired = await db.execute(sql`
        update urgent_cases set status = 'expired', radar_next_at = null, updated_at = now()
        where status = 'open' and expires_at <= now() returning id`);

      // A donor who said "on my way" twelve hours ago is not coming. Free the bag for somebody else.
      const released = await db.execute(sql`
        update case_pledges p set status = 'cancelled', updated_at = now()
        from urgent_cases c
        where c.id = p.case_id and not c.is_demo
          and p.status = 'on_the_way' and p.updated_at < now() - interval '12 hours'
        returning p.id`);

      const expiring = await db.execute<{ id: string; created_by: string }>(sql`
        update urgent_cases set expiry_warned_at = now()
        where status = 'open' and expiry_warned_at is null and not is_demo
          and expires_at between now() and now() + interval '6 hours'
        returning id, created_by`);
      for (const c of expiring.rows) await notify([c.created_by], "case_expiring", {}, c.id);

      // Widen the radius of verified cases that still lack donors.
      const due = await db.execute<{ id: string }>(sql`
        select id from urgent_cases
        where status = 'open' and expires_at > now() and radar_next_at <= now()
          and bags_pledged < bags_needed
        order by radar_next_at limit 25`);
      for (const c of due.rows) await runRadarWave(c.id);

      await db.execute(sql`delete from sessions where expires_at < now()`);
      await db.execute(sql`delete from otp_codes where created_at < now() - interval '1 day'`);
      await deleteOrphanFiles();
      return { expired: expired.rows.length, released: released.rows.length, widened: due.rows.length };
    } finally {
      await client.query("select pg_advisory_unlock($1)", [LOCK]);
    }
  } finally {
    client.release();
  }
}

/** Slides sample rows forward once a day so the demo never looks abandoned. */
async function keepDemoFresh() {
  const anchor = await getSetting<string>("demo_anchor");
  if (!anchor) return;
  const age = Date.now() - new Date(anchor).getTime();
  if (age < 12 * 3_600_000) return;
  const by = sql`make_interval(secs => ${Math.round(age / 1000)})`;
  await db.execute(sql`update urgent_cases set created_at = created_at + ${by}, expires_at = expires_at + ${by},
    verified_at = verified_at + ${by}, first_arrival_at = first_arrival_at + ${by} where is_demo and status in ('open','fulfilled')`);
  await db.execute(sql`update blood_drives set starts_at = starts_at + ${by}, ends_at = ends_at + ${by} where is_demo`);
  await db.execute(sql`update drive_registrations r set checked_in_at = r.checked_in_at + ${by}, donated_at = r.donated_at + ${by}
    from blood_drives d where d.id = r.drive_id and d.is_demo and r.checked_in_at is not null`);
  await db.execute(sql`update hospital_blood_stocks s set updated_at = s.updated_at + ${by}
    from organizations o where o.id = s.organization_id and o.is_demo`);
  await db.execute(sql`update broadcasts set expires_at = expires_at + ${by} where is_demo`);
  await setSetting("demo_anchor", new Date().toISOString());
}
