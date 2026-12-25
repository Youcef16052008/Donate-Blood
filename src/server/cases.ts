import { randomInt } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { z } from "zod";
import { db } from "@/db";
import { caseMessages, casePledges, caseReports, organizationMembers, organizations, profiles, urgentCases, wilayas } from "@/db/schema";
import { canGive, patientsFor, type BloodComponent, type BloodType } from "@/lib/blood";
import type { CaseView, MessageView, PledgeView, Viewer } from "@/lib/types";
import type { caseInput } from "@/lib/validate";
import { audit } from "./audit";
import { canVerifyIn, hospitalOrgs } from "./auth";
import { ownedFile } from "./files";
import { ApiError } from "./http";
import { notify } from "./notify";
import { runRadarWave } from "./radar";

const vorg = alias(organizations, "vorg");

const columns = {
  id: urgentCases.id,
  code: urgentCases.code,
  bloodType: urgentCases.bloodType,
  component: urgentCases.component,
  bagsNeeded: urgentCases.bagsNeeded,
  bagsPledged: urgentCases.bagsPledged,
  bagsCompleted: urgentCases.bagsCompleted,
  wilayaId: urgentCases.wilayaId,
  wilayaAr: wilayas.nameAr,
  wilayaFr: wilayas.nameFr,
  orgId: urgentCases.organizationId,
  placeName: urgentCases.placeName,
  orgAr: organizations.nameAr,
  orgFr: organizations.nameFr,
  lat: urgentCases.lat,
  lng: urgentCases.lng,
  note: urgentCases.patientNote,
  verification: urgentCases.verificationStatus,
  verifiedByAr: vorg.nameAr,
  verifiedByFr: vorg.nameFr,
  verifiedByType: vorg.orgType,
  status: urgentCases.status,
  radarRadiusKm: urgentCases.radarRadiusKm,
  radarNotified: urgentCases.radarNotified,
  radarNextAt: urgentCases.radarNextAt,
  createdAt: urgentCases.createdAt,
  expiresAt: urgentCases.expiresAt,
  isDemo: urgentCases.isDemo,
};

const base = () =>
  db
    .select(columns)
    .from(urgentCases)
    .innerJoin(wilayas, eq(wilayas.id, urgentCases.wilayaId))
    .leftJoin(organizations, eq(organizations.id, urgentCases.organizationId))
    .leftJoin(vorg, eq(vorg.id, urgentCases.verifiedByOrg));

type Row = Awaited<ReturnType<typeof base>>[number];

function toView({ placeName, orgAr, orgFr, ...r }: Row): CaseView {
  return {
    ...r,
    placeAr: orgAr ?? placeName ?? r.wilayaAr,
    placeFr: orgFr ?? placeName ?? r.wilayaFr,
    radarNextAt: r.radarNextAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    // An open case past its deadline reads as expired even before the sweeper runs.
    status: r.status === "open" && r.expiresAt <= new Date() ? "expired" : r.status,
    expiresAt: r.expiresAt.toISOString(),
  };
}

const isLive = () => and(eq(urgentCases.status, "open"), gt(urgentCases.expiresAt, new Date()));

export type CaseFilter = {
  wilayaId?: number;
  bloodType?: BloodType;
  component?: BloodComponent;
  verified?: boolean;
  compatibleWith?: BloodType;
  limit?: number;
};

export async function listCases(f: CaseFilter = {}): Promise<CaseView[]> {
  const where: (SQL | undefined)[] = [isLive(), sql`${urgentCases.verificationStatus} not in ('rejected','suspended')`];
  if (f.wilayaId) where.push(eq(urgentCases.wilayaId, f.wilayaId));
  if (f.bloodType) where.push(eq(urgentCases.bloodType, f.bloodType));
  if (f.component) where.push(eq(urgentCases.component, f.component));
  if (f.verified) where.push(eq(urgentCases.verificationStatus, "verified"));
  if (f.compatibleWith) {
    where.push(
      or(
        and(eq(urgentCases.component, "whole_blood"), inArray(urgentCases.bloodType, patientsFor(f.compatibleWith, "whole_blood"))),
        and(
          inArray(urgentCases.component, ["platelets", "plasma"]),
          inArray(urgentCases.bloodType, patientsFor(f.compatibleWith, "plasma")),
        ),
      ),
    );
  }
  const rows = await base()
    .where(and(...where))
    .orderBy(
      // Still needs people first, then verified, then newest.
      asc(sql`(${urgentCases.bagsPledged} >= ${urgentCases.bagsNeeded})`),
      desc(sql`(${urgentCases.verificationStatus} = 'verified')`),
      desc(urgentCases.createdAt),
    )
    .limit(f.limit ?? 80);
  return rows.map(toView);
}

export async function getCase(id: string): Promise<CaseView | null> {
  const [row] = await base().where(eq(urgentCases.id, id));
  return row ? toView(row) : null;
}

export async function getCaseByCode(code: string): Promise<CaseView | null> {
  const [row] = await base().where(eq(urgentCases.code, code));
  return row ? toView(row) : null;
}

export async function myCases(viewerId: string): Promise<CaseView[]> {
  const rows = await base().where(eq(urgentCases.createdBy, viewerId)).orderBy(desc(urgentCases.createdAt)).limit(20);
  return rows.map(toView);
}

/* ------------------------- one case, for one viewer ------------------------ */

const firstName = (full: string) => full.trim().split(/\s+/)[0] ?? "";

async function pledgesOf(caseId: string): Promise<PledgeView[]> {
  const rows = await db
    .select({
      id: casePledges.id,
      caseId: casePledges.caseId,
      donorId: casePledges.donorId,
      name: profiles.fullName,
      donorType: profiles.bloodType,
      status: casePledges.status,
      updatedAt: casePledges.updatedAt,
    })
    .from(casePledges)
    .innerJoin(profiles, eq(profiles.id, casePledges.donorId))
    .where(and(eq(casePledges.caseId, caseId), sql`${casePledges.status} <> 'cancelled'`))
    .orderBy(asc(casePledges.createdAt));
  // Families and teams see a first name only, never a phone number.
  return rows.map(({ name, updatedAt, ...r }) => ({ ...r, donorName: firstName(name), updatedAt: updatedAt.toISOString() }));
}

export async function caseContext(viewer: Viewer | null, caseId: string) {
  const view = await getCase(caseId);
  if (!view) return null;
  const [raw] = await db
    .select({ createdBy: urgentCases.createdBy, slip: urgentCases.slipFileId })
    .from(urgentCases)
    .where(eq(urgentCases.id, caseId));
  const isOwner = viewer?.id === raw.createdBy;
  const canVerify = canVerifyIn(viewer, view.wilayaId);
  const [mine] = viewer
    ? await db
        .select({ id: casePledges.id, status: casePledges.status })
        .from(casePledges)
        .where(and(eq(casePledges.caseId, caseId), eq(casePledges.donorId, viewer.id)))
    : [];
  return {
    view,
    isOwner,
    canVerify,
    myPledge: mine && mine.status !== "cancelled" ? mine : null,
    slipId: isOwner || canVerify ? raw.slip : null,
    pledges: isOwner || canVerify ? await pledgesOf(caseId) : [],
  };
}
export type CaseContext = NonNullable<Awaited<ReturnType<typeof caseContext>>>;

async function rawCase(caseId: string) {
  const [c] = await db.select().from(urgentCases).where(eq(urgentCases.id, caseId));
  if (!c) throw new ApiError(404, "not_found");
  return c;
}

async function placeOf(caseId: string) {
  const c = await getCase(caseId);
  return { bloodType: c?.bloodType, placeAr: c?.placeAr, placeFr: c?.placeFr };
}

/* --------------------------------- posting -------------------------------- */

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const shortCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

const CITIZEN_DAILY_LIMIT = 3;

export async function createCase(viewer: Viewer, input: z.output<typeof caseInput>): Promise<CaseView> {
  // A replay from the offline queue returns the case it already created.
  const [replay] = await db
    .select({ id: urgentCases.id, by: urgentCases.createdBy })
    .from(urgentCases)
    .where(eq(urgentCases.idempotencyKey, input.idempotencyKey));
  if (replay) {
    if (replay.by !== viewer.id) throw new ApiError(400, "invalid");
    return (await getCase(replay.id))!;
  }

  if (!viewer.orgs.length) {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(urgentCases)
      .where(
        and(
          eq(urgentCases.createdBy, viewer.id),
          eq(urgentCases.isDemo, false),
          gt(urgentCases.createdAt, new Date(Date.now() - 86_400_000)),
        ),
      );
    if (n >= (viewer.isDemo ? 30 : CITIZEN_DAILY_LIMIT)) throw new ApiError(429, "too_many_cases");
  }
  if (input.slipFileId) await ownedFile(viewer.id, input.slipFileId, "bon_de_sang");

  const [hospital] = input.organizationId
    ? await db
        .select()
        .from(organizations)
        .where(and(eq(organizations.id, input.organizationId), eq(organizations.orgType, "hospital_cts")))
    : [];
  if (!hospital && !input.placeName) throw new ApiError(400, "invalid");
  const [wilaya] = await db
    .select()
    .from(wilayas)
    .where(eq(wilayas.id, hospital?.wilayaId ?? input.wilayaId));

  // A coordinator posting for their own hospital is the verification.
  const own = hospital && hospitalOrgs(viewer).find((o) => o.id === hospital.id);
  const now = new Date();
  const [created] = await db
    .insert(urgentCases)
    .values({
      code: shortCode(),
      idempotencyKey: input.idempotencyKey,
      createdBy: viewer.id,
      organizationId: hospital?.id ?? null,
      placeName: hospital ? null : input.placeName,
      wilayaId: wilaya.id,
      lat: hospital?.lat ?? wilaya.lat,
      lng: hospital?.lng ?? wilaya.lng,
      bloodType: input.bloodType,
      component: input.component,
      bagsNeeded: input.bagsNeeded,
      patientNote: input.note || null,
      contactPhone: input.contactPhone,
      slipFileId: input.slipFileId ?? null,
      ...(own && { verificationStatus: "verified" as const, verifiedBy: viewer.id, verifiedByOrg: own.id, verifiedAt: now }),
    })
    .onConflictDoNothing({ target: urgentCases.idempotencyKey })
    .returning({ id: urgentCases.id });
  if (!created) return createCase(viewer, input);

  await audit(viewer.id, "case.create", "urgent_cases", created.id, { verified: Boolean(own) });
  await runRadarWave(created.id);
  if (!own) {
    // Verification is the slowest step, so the local teams are told straight away.
    const team = await db
      .select({ id: organizationMembers.userId })
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizations.id, organizationMembers.orgId))
      .where(
        and(
          eq(organizations.wilayaId, wilaya.id),
          eq(organizations.verificationStatus, "verified"),
          eq(organizationMembers.isActive, true),
          ne(organizationMembers.userId, viewer.id),
        ),
      );
    await notify(
      team.map((m) => m.id),
      "case_to_verify",
      await placeOf(created.id),
      created.id,
    );
  }
  return (await getCase(created.id))!;
}

/* --------------------------------- pledges -------------------------------- */

export async function pledge(viewer: Viewer, caseId: string, idempotencyKey?: string) {
  if (!viewer.bloodType) throw new ApiError(409, "profile_missing");
  const c = await rawCase(caseId);
  if (!canGive(viewer.bloodType, c.bloodType, c.component)) throw new ApiError(409, "incompatible");
  const [before] = await db
    .select({ status: casePledges.status })
    .from(casePledges)
    .where(and(eq(casePledges.caseId, caseId), eq(casePledges.donorId, viewer.id)));
  await db.execute(
    sql`select hz_pledge(${caseId}::uuid, ${viewer.id}::uuid, ${idempotencyKey ? sql`${idempotencyKey}::uuid` : sql`null::uuid`})`,
  );
  if (!before || before.status === "cancelled") {
    await notify([c.createdBy], "pledge_new", await placeOf(caseId), caseId);
  }
}

export async function cancelPledge(viewer: Viewer, caseId: string) {
  await db
    .update(casePledges)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(and(eq(casePledges.caseId, caseId), eq(casePledges.donorId, viewer.id), inArray(casePledges.status, ["on_the_way", "arrived"])));
}

export async function arrive(viewer: Viewer, caseId: string) {
  const [row] = await db
    .update(casePledges)
    .set({ status: "arrived", updatedAt: new Date() })
    .where(and(eq(casePledges.caseId, caseId), eq(casePledges.donorId, viewer.id), eq(casePledges.status, "on_the_way")))
    .returning({ id: casePledges.id });
  if (row) await notify([(await rawCase(caseId)).createdBy], "pledge_arrived", await placeOf(caseId), caseId);
}

/** Nobody should cross the city for a bag that is no longer needed. */
async function releaseDonors(caseId: string) {
  const freed = await db
    .update(casePledges)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(and(eq(casePledges.caseId, caseId), eq(casePledges.status, "on_the_way")))
    .returning({ donorId: casePledges.donorId });
  await notify(
    freed.map((f) => f.donorId),
    "donor_released",
    await placeOf(caseId),
    caseId,
  );
}

/** The family, the hospital or a verified local team confirms what really happened. */
export async function settlePledge(viewer: Viewer, pledgeId: string, outcome: "completed" | "cancelled") {
  const [p] = await db.select().from(casePledges).where(eq(casePledges.id, pledgeId));
  if (!p) throw new ApiError(404, "not_found");
  const c = await rawCase(p.caseId);
  if (c.createdBy !== viewer.id && !canVerifyIn(viewer, c.wilayaId)) throw new ApiError(403, "forbidden");
  if (outcome === "completed" && c.status !== "open") throw new ApiError(409, "case_closed");

  const [changed] = await db
    .update(casePledges)
    .set({ status: outcome, verifiedBy: viewer.id, updatedAt: new Date() })
    .where(and(eq(casePledges.id, pledgeId), inArray(casePledges.status, ["on_the_way", "arrived"])))
    .returning({ id: casePledges.id });
  if (!changed) return;
  await audit(viewer.id, `pledge.${outcome}`, "case_pledges", pledgeId, { caseId: p.caseId });
  if (outcome === "completed") {
    const place = await placeOf(p.caseId);
    await notify([p.donorId], "donation_confirmed", place, p.caseId);
    if (c.status === "open" && (await rawCase(p.caseId)).status === "fulfilled") {
      await notify([c.createdBy], "case_fulfilled", place, p.caseId);
      await releaseDonors(p.caseId);
    }
  }
}

/** The number is released to somebody who committed to come, and the release is logged. */
export async function revealContact(viewer: Viewer, caseId: string) {
  const c = await rawCase(caseId);
  if (c.createdBy !== viewer.id && !canVerifyIn(viewer, c.wilayaId)) {
    const [p] = await db
      .select({ id: casePledges.id })
      .from(casePledges)
      .where(
        and(eq(casePledges.caseId, caseId), eq(casePledges.donorId, viewer.id), inArray(casePledges.status, ["on_the_way", "arrived"])),
      );
    if (!p) throw new ApiError(403, "forbidden");
  }
  await audit(viewer.id, "contact.reveal", "urgent_cases", caseId);
  return { phone: c.contactPhone, demo: c.isDemo };
}

/* ------------------------------- moderation ------------------------------- */

export async function verifyCase(viewer: Viewer, caseId: string, decision: "verified" | "rejected") {
  const c = await rawCase(caseId);
  if (!canVerifyIn(viewer, c.wilayaId)) throw new ApiError(403, "forbidden");
  const local = viewer.orgs.filter((o) => o.wilayaId === c.wilayaId);
  const org = local.find((o) => o.id === c.organizationId) ?? local.find((o) => o.type === "hospital_cts") ?? local[0];
  await db
    .update(urgentCases)
    .set({
      verificationStatus: decision,
      verifiedBy: viewer.id,
      verifiedByOrg: decision === "verified" ? (org?.id ?? null) : null,
      verifiedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(urgentCases.id, caseId));
  await audit(viewer.id, `case.${decision}`, "urgent_cases", caseId, { org: org?.id ?? null });
  await notify(
    [c.createdBy],
    decision === "verified" ? "case_verified" : "case_rejected",
    { orgAr: org?.nameAr ?? "حياة DZ", orgFr: org?.nameFr ?? "HayatDZ" },
    caseId,
  );
  if (decision === "verified") await runRadarWave(caseId);
}

export async function renewCase(viewer: Viewer, caseId: string) {
  const c = await rawCase(caseId);
  if (c.createdBy !== viewer.id && !canVerifyIn(viewer, c.wilayaId)) throw new ApiError(403, "forbidden");
  if (c.status === "fulfilled" || c.status === "cancelled") throw new ApiError(409, "case_closed");
  await db
    .update(urgentCases)
    .set({
      status: "open",
      expiresAt: new Date(Date.now() + 48 * 3_600_000),
      expiryWarnedAt: null,
      radarNextAt: c.verificationStatus === "verified" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(urgentCases.id, caseId));
  await audit(viewer.id, "case.renew", "urgent_cases", caseId);
}

export async function closeCase(viewer: Viewer, caseId: string, outcome: "fulfilled" | "cancelled") {
  const c = await rawCase(caseId);
  if (c.createdBy !== viewer.id && !canVerifyIn(viewer, c.wilayaId)) throw new ApiError(403, "forbidden");
  await db
    .update(urgentCases)
    .set({ status: outcome, radarNextAt: null, updatedAt: new Date() })
    .where(and(eq(urgentCases.id, caseId), inArray(urgentCases.status, ["open", "expired"])));
  await releaseDonors(caseId);
  await audit(viewer.id, `case.close.${outcome}`, "urgent_cases", caseId);
}

export async function attachSlip(viewer: Viewer, caseId: string, fileId: string) {
  const c = await rawCase(caseId);
  if (c.createdBy !== viewer.id) throw new ApiError(403, "forbidden");
  await ownedFile(viewer.id, fileId, "bon_de_sang");
  await db
    .update(urgentCases)
    .set({
      slipFileId: fileId,
      verificationStatus: c.verificationStatus === "rejected" ? "pending" : c.verificationStatus,
      updatedAt: new Date(),
    })
    .where(eq(urgentCases.id, caseId));
}

export async function reportCase(viewer: Viewer, caseId: string, reason: string) {
  await rawCase(caseId);
  await db.insert(caseReports).values({ caseId, reporterId: viewer.id, reason }).onConflictDoNothing();
}

/** Everything a verified team should look at in its wilayas, most pressing first. */
export async function deskQueue(viewer: Viewer) {
  const wilayaIds = [...new Set(viewer.orgs.map((o) => o.wilayaId))];
  const scope = viewer.role === "super_admin" ? undefined : inArray(urgentCases.wilayaId, wilayaIds.length ? wilayaIds : [0]);
  const rows = await base()
    .where(and(isLive(), scope))
    .orderBy(asc(sql`(${urgentCases.verificationStatus} <> 'pending')`), desc(urgentCases.createdAt))
    .limit(60);
  const views = rows.map(toView);
  const ids = views.map((v) => v.id);
  const slips = ids.length
    ? await db.select({ id: urgentCases.id, slip: urgentCases.slipFileId }).from(urgentCases).where(inArray(urgentCases.id, ids))
    : [];
  const slipOf = new Map(slips.map((s) => [s.id, s.slip]));
  const pledges = await Promise.all(views.map((v) => (v.bagsPledged ? pledgesOf(v.id) : Promise.resolve([]))));
  return views.map((view, i) => ({ view, slipId: slipOf.get(view.id) ?? null, pledges: pledges[i] }));
}
export type DeskItem = Awaited<ReturnType<typeof deskQueue>>[number];

/* --------------------------------- messages ------------------------------- */

/** Resolves which donor's thread this person may open. */
async function threadDonor(viewer: Viewer, caseId: string, donorId?: string | null) {
  const c = await rawCase(caseId);
  const donor = c.createdBy === viewer.id ? donorId : viewer.id;
  if (!donor) throw new ApiError(400, "invalid");
  const [p] = await db
    .select({ id: casePledges.id })
    .from(casePledges)
    .where(and(eq(casePledges.caseId, caseId), eq(casePledges.donorId, donor)));
  if (!p) throw new ApiError(403, "forbidden");
  return { donor, other: c.createdBy === viewer.id ? donor : c.createdBy };
}

export async function listMessages(viewer: Viewer, caseId: string, donorId?: string | null): Promise<MessageView[]> {
  const { donor } = await threadDonor(viewer, caseId, donorId);
  const rows = await db
    .select()
    .from(caseMessages)
    .where(and(eq(caseMessages.caseId, caseId), eq(caseMessages.donorId, donor)))
    .orderBy(asc(caseMessages.createdAt))
    .limit(200);
  return rows.map((m) => ({ id: m.id, mine: m.senderId === viewer.id, body: m.body, createdAt: m.createdAt.toISOString() }));
}

export async function sendMessage(
  viewer: Viewer,
  caseId: string,
  input: { body: string; idempotencyKey: string; donorId?: string | null },
) {
  const { donor, other } = await threadDonor(viewer, caseId, input.donorId);
  const [row] = await db
    .insert(caseMessages)
    .values({ caseId, donorId: donor, senderId: viewer.id, body: input.body, idempotencyKey: input.idempotencyKey })
    .onConflictDoNothing()
    .returning({ id: caseMessages.id });
  if (row) {
    const text = input.body.slice(0, 90);
    await notify([other], "message", { textAr: text, textFr: text }, caseId);
  }
}
