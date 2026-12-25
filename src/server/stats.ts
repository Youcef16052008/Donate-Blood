import { asc, desc, eq, gt, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { alerts, auditLogs, broadcasts, caseReports, communes, profiles, urgentCases, wilayas } from "@/db/schema";
import type { AlertView, OrgType, WilayaView } from "@/lib/types";

export const listWilayas = cache(async (): Promise<WilayaView[]> =>
  db
    .select({ id: wilayas.id, ar: wilayas.nameAr, fr: wilayas.nameFr, lat: wilayas.lat, lng: wilayas.lng })
    .from(wilayas)
    .orderBy(asc(wilayas.id)),
);

export const listCommunes = (wilayaId: number) =>
  db
    .select({ id: communes.id, ar: communes.nameAr, fr: communes.nameFr })
    .from(communes)
    .where(eq(communes.wilayaId, wilayaId))
    .orderBy(asc(communes.nameFr));

const LIVE = sql`c.status = 'open' and c.expires_at > now() and c.verification_status not in ('rejected','suspended')`;

/** Open cases and bags still uncovered, per wilaya. Drives the 69-tile board. */
export async function casesByWilaya(): Promise<Record<number, { cases: number; missing: number }>> {
  const { rows } = await db.execute<{ w: number; cases: number; missing: number }>(sql`
    select c.wilaya_id as w, count(*)::int as cases, sum(greatest(c.bags_needed - c.bags_pledged, 0))::int as missing
    from urgent_cases c where ${LIVE} group by c.wilaya_id`);
  return Object.fromEntries(rows.map((r) => [r.w, { cases: r.cases, missing: r.missing }]));
}

export async function leaderboard(days = 30) {
  const { rows } = await db.execute<{
    id: string;
    name_ar: string;
    name_fr: string;
    org_type: OrgType;
    wilaya_ar: string;
    wilaya_fr: string;
    welcomed: number;
    donated: number;
    verified: number;
  }>(sql`
    select o.id, o.name_ar, o.name_fr, o.org_type, w.name_ar as wilaya_ar, w.name_fr as wilaya_fr,
      (select count(*)::int from drive_registrations r join blood_drives d on d.id = r.drive_id
        where d.organization_id = o.id and r.checked_in_at > now() - make_interval(days => ${days})) as welcomed,
      (select count(*)::int from drive_registrations r join blood_drives d on d.id = r.drive_id
        where d.organization_id = o.id and r.donated_at > now() - make_interval(days => ${days})) as donated,
      (select count(*)::int from urgent_cases c
        where c.verified_by_org = o.id and c.verified_at > now() - make_interval(days => ${days})) as verified
    from organizations o join wilayas w on w.id = o.wilaya_id
    where o.org_type <> 'hospital_cts' and o.verification_status = 'verified'
    order by donated desc, welcomed desc, verified desc, o.name_fr
    limit 50`);
  return rows;
}
export type ClubRow = Awaited<ReturnType<typeof leaderboard>>[number];

/* ---------------------------------- inbox --------------------------------- */

export async function inbox(userId: string): Promise<AlertView[]> {
  const rows = await db.select().from(alerts).where(eq(alerts.userId, userId)).orderBy(desc(alerts.createdAt)).limit(60);
  return rows.map((a) => ({
    id: a.id,
    kind: a.kind,
    caseId: a.caseId,
    payload: a.payload,
    readAt: a.readAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
  }));
}

export async function activeBroadcast(viewer: { bloodType: string | null; wilayaId: number | null } | null) {
  const rows = await db.select().from(broadcasts).where(gt(broadcasts.expiresAt, new Date())).orderBy(desc(broadcasts.createdAt)).limit(10);
  const hit = rows.find(
    (b) =>
      (!b.bloodType || !viewer?.bloodType || b.bloodType === viewer.bloodType) &&
      (!b.wilayaId || !viewer?.wilayaId || b.wilayaId === viewer.wilayaId),
  );
  return hit ? { id: hit.id, ar: hit.messageAr, fr: hit.messageFr, bloodType: hit.bloodType, wilayaId: hit.wilayaId } : null;
}

/* ---------------------------------- admin --------------------------------- */

export async function kpis() {
  const { rows } = await db.execute<{
    donors: number;
    ready: number;
    open_cases: number;
    verified_share: number | null;
    median_minutes: number | null;
    fulfilled_30d: number;
    wilayas_covered: number;
  }>(sql`
    select
      (select count(*)::int from profiles where consent_accepted_at is not null and blood_type is not null) as donors,
      (select count(*)::int from profiles where consent_accepted_at is not null and blood_type is not null and is_donor_active
         and (next_eligible_at is null or next_eligible_at <= now())) as ready,
      (select count(*)::int from urgent_cases c where ${LIVE}) as open_cases,
      (select round(100.0 * count(*) filter (where c.verification_status = 'verified') / nullif(count(*), 0))::int
         from urgent_cases c where ${LIVE}) as verified_share,
      (select round(percentile_cont(0.5) within group (order by extract(epoch from first_arrival_at - created_at) / 60))::int
         from urgent_cases where first_arrival_at is not null and created_at > now() - interval '30 days') as median_minutes,
      (select count(*)::int from urgent_cases where status = 'fulfilled' and updated_at > now() - interval '30 days') as fulfilled_30d,
      (select count(distinct wilaya_id)::int from organizations where verification_status = 'verified') as wilayas_covered`);
  return rows[0];
}

export async function openReports() {
  const rows = await db
    .select({
      id: caseReports.id,
      reason: caseReports.reason,
      createdAt: caseReports.createdAt,
      caseId: urgentCases.id,
      bloodType: urgentCases.bloodType,
      note: urgentCases.patientNote,
      verification: urgentCases.verificationStatus,
      wilayaAr: wilayas.nameAr,
      wilayaFr: wilayas.nameFr,
    })
    .from(caseReports)
    .innerJoin(urgentCases, eq(urgentCases.id, caseReports.caseId))
    .innerJoin(wilayas, eq(wilayas.id, urgentCases.wilayaId))
    .where(eq(caseReports.status, "open"))
    .orderBy(asc(caseReports.createdAt));
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
export type ReportRow = Awaited<ReturnType<typeof openReports>>[number];

export async function auditTrail(limit = 60) {
  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      targetId: auditLogs.targetId,
      createdAt: auditLogs.createdAt,
      actor: profiles.fullName,
    })
    .from(auditLogs)
    .leftJoin(profiles, eq(profiles.id, auditLogs.actorId))
    .orderBy(desc(auditLogs.id))
    .limit(limit);
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
export type AuditRow = Awaited<ReturnType<typeof auditTrail>>[number];
