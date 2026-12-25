import { sql } from "drizzle-orm";
import { db } from "@/db";
import { donorsFor, type BloodComponent, type BloodType } from "@/lib/blood";
import { RADAR_STEPS, RADAR_WAVE_MINUTES } from "@/lib/geo";
import type { AlertPayload } from "@/db/schema";
import { pushTo } from "./notify";
import { currentSeason } from "./settings";

type RadarCase = {
  id: string;
  blood_type: BloodType;
  component: BloodComponent;
  verification_status: string;
  radar_radius_km: number;
  place_ar: string;
  place_fr: string;
};

/**
 * Blood Radar. One wave alerts every compatible, eligible, consenting donor
 * inside the current radius who has not been alerted about this case yet.
 *
 * Community posts stay at the first ring (15 km) until somebody qualified
 * verifies them, so an unverified post can never wake up half the country.
 */
export async function runRadarWave(caseId: string, opts: { silent?: boolean } = {}): Promise<number> {
  const found = await db.execute<RadarCase>(sql`
    select c.id, c.blood_type, c.component, c.verification_status, c.radar_radius_km,
           coalesce(o.name_ar, c.place_name, w.name_ar) as place_ar,
           coalesce(o.name_fr, c.place_name, w.name_fr) as place_fr
    from urgent_cases c
    join wilayas w on w.id = c.wilaya_id
    left join organizations o on o.id = c.organization_id
    where c.id = ${caseId} and c.status = 'open' and c.expires_at > now()`);
  const c = found.rows[0];
  if (!c) return 0;

  const verified = c.verification_status === "verified";
  const nextRadius = RADAR_STEPS.find((r) => r > c.radar_radius_km);
  if (!nextRadius || (!verified && c.radar_radius_km > 0)) {
    await db.execute(sql`update urgent_cases set radar_next_at = null where id = ${caseId}`);
    return 0;
  }

  const types = donorsFor(c.blood_type, c.component);
  const base: AlertPayload = { bloodType: c.blood_type, component: c.component, placeAr: c.place_ar, placeFr: c.place_fr };
  const inserted = await db.execute<{ user_id: string; km: number }>(sql`
    insert into alerts (user_id, kind, case_id, payload)
    select p.id, 'case_match', c.id,
           ${JSON.stringify(base)}::jsonb || jsonb_build_object('km', greatest(1, round(hz_distance_km(c.lat, c.lng, p.lat, p.lng))))
    from urgent_cases c
    cross join profiles p
    where c.id = ${caseId}
      and p.is_donor_active
      and p.consent_accepted_at is not null
      and p.id <> c.created_by
      and p.lat is not null
      and p.blood_type::text in (${sql.join(
        types.map((t) => sql`${t}`),
        sql`, `,
      )})
      and (p.next_eligible_at is null or p.next_eligible_at <= now())
      and (${c.component !== "platelets"} or p.gives_platelets)
      and hz_distance_km(c.lat, c.lng, p.lat, p.lng) <= ${nextRadius}
    order by hz_distance_km(c.lat, c.lng, p.lat, p.lng)
    limit 400
    on conflict do nothing
    returning user_id, (payload->>'km')::int as km`);

  // In summer donors are away, so the search spreads twice as fast.
  const minutes = (await currentSeason()).season === "summer" ? RADAR_WAVE_MINUTES / 2 : RADAR_WAVE_MINUTES;
  const more = verified && nextRadius < RADAR_STEPS[RADAR_STEPS.length - 1];
  await db.execute(sql`
    update urgent_cases
    set radar_radius_km = ${nextRadius},
        radar_notified = radar_notified + ${inserted.rows.length},
        radar_next_at = ${more ? sql`now() + make_interval(mins => ${minutes}::int)` : sql`null`}
    where id = ${caseId}`);

  if (!opts.silent) {
    // Donors at different distances read a different number of kilometres.
    const byKm = new Map<number, string[]>();
    for (const r of inserted.rows) byKm.set(r.km, [...(byKm.get(r.km) ?? []), r.user_id]);
    for (const [km, ids] of byKm) void pushTo(ids, "case_match", { ...base, km }, caseId).catch(() => {});
  }
  return inserted.rows.length;
}
