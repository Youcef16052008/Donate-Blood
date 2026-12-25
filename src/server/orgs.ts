import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/db";
import { communes, hospitalBloodStocks, organizationMembers, organizations, profiles, wilayas } from "@/db/schema";
import type { BloodType, StockLevel } from "@/lib/blood";
import type { OpeningHours } from "@/lib/hours";
import type { CentreView, Viewer } from "@/lib/types";
import { normalizePhone } from "@/lib/phone";
import type { orgInput } from "@/lib/validate";
import { audit } from "./audit";
import { ownedFile } from "./files";
import { ApiError } from "./http";
import { notify } from "./notify";

/** The whole directory in one read, small enough to keep on the phone for offline use. */
export async function listCentres(orgId?: string): Promise<CentreView[]> {
  const [rows, stocks] = await Promise.all([
    db
      .select({ o: organizations, communeAr: communes.nameAr, communeFr: communes.nameFr })
      .from(organizations)
      .leftJoin(communes, eq(communes.id, organizations.communeId))
      .where(
        and(
          eq(organizations.orgType, "hospital_cts"),
          // Unclaimed directory entries are public; applications only once verified.
          sql`(${organizations.source} = 'osm' or ${organizations.verificationStatus} = 'verified')`,
          orgId ? eq(organizations.id, orgId) : undefined,
        ),
      )
      .orderBy(asc(organizations.wilayaId), desc(sql`(${organizations.verificationStatus} = 'verified')`), asc(organizations.facilityKind)),
    db.select().from(hospitalBloodStocks),
  ]);
  const byOrg = new Map<string, { stock: Partial<Record<BloodType, StockLevel>>; at: Date }>();
  for (const s of stocks) {
    const entry = byOrg.get(s.organizationId) ?? { stock: {}, at: s.updatedAt };
    entry.stock[s.bloodType] = s.stockLevel;
    if (s.updatedAt > entry.at) entry.at = s.updatedAt;
    byOrg.set(s.organizationId, entry);
  }
  return rows.map(({ o, communeAr, communeFr }) => ({
    id: o.id,
    nameAr: o.nameAr,
    nameFr: o.nameFr,
    kind: o.facilityKind ?? "eph",
    wilayaId: o.wilayaId,
    communeAr,
    communeFr,
    address: o.address,
    lat: o.lat,
    lng: o.lng,
    phone: o.publicPhone,
    hours: o.openingHours,
    verified: o.verificationStatus === "verified",
    isDemo: o.isDemo,
    stock: byOrg.get(o.id)?.stock ?? {},
    stockUpdatedAt: byOrg.get(o.id)?.at.toISOString() ?? null,
  }));
}

/* -------------------------------- onboarding ------------------------------- */

export async function applyForOrg(viewer: Viewer, input: z.output<typeof orgInput>) {
  await ownedFile(viewer.id, input.proofFileId, "org_proof");
  const [open] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(and(eq(organizations.appliedBy, viewer.id), eq(organizations.verificationStatus, "pending")));
  if (open) throw new ApiError(409, "already_applied");

  // A coordinator claims the hospital already listed, instead of duplicating it.
  if (input.claimOrgId) {
    const [claimed] = await db
      .update(organizations)
      .set({ appliedBy: viewer.id, proofFileId: input.proofFileId, applicantNote: input.note || null })
      .where(
        and(
          eq(organizations.id, input.claimOrgId),
          eq(organizations.orgType, "hospital_cts"),
          eq(organizations.verificationStatus, "pending"),
          sql`${organizations.appliedBy} is null`,
        ),
      )
      .returning({ id: organizations.id });
    if (!claimed) throw new ApiError(409, "already_applied");
    await audit(viewer.id, "org.claim", "organizations", claimed.id);
    return claimed.id;
  }

  const [place] = input.communeId
    ? await db.select().from(communes).where(eq(communes.id, input.communeId))
    : await db.select().from(wilayas).where(eq(wilayas.id, input.wilayaId));
  const [org] = await db
    .insert(organizations)
    .values({
      nameAr: input.nameAr,
      nameFr: input.nameFr,
      orgType: input.orgType,
      facilityKind: input.orgType === "hospital_cts" ? "eph" : null,
      wilayaId: input.wilayaId,
      communeId: input.communeId ?? null,
      address: input.address,
      lat: place.lat,
      lng: place.lng,
      publicPhone: input.publicPhone ? (normalizePhone(input.publicPhone) ?? input.publicPhone) : null,
      proofFileId: input.proofFileId,
      appliedBy: viewer.id,
      applicantNote: input.note || null,
    })
    .returning({ id: organizations.id });
  await audit(viewer.id, "org.apply", "organizations", org.id, { type: input.orgType });
  return org.id;
}

export async function pendingOrgs() {
  const rows = await db
    .select({
      id: organizations.id,
      nameAr: organizations.nameAr,
      nameFr: organizations.nameFr,
      type: organizations.orgType,
      wilayaId: organizations.wilayaId,
      wilayaAr: wilayas.nameAr,
      wilayaFr: wilayas.nameFr,
      address: organizations.address,
      phone: organizations.publicPhone,
      note: organizations.applicantNote,
      proofFileId: organizations.proofFileId,
      claim: sql<boolean>`${organizations.source} = 'osm'`,
      applicant: profiles.fullName,
      applicantPhone: profiles.phone,
      createdAt: organizations.createdAt,
    })
    .from(organizations)
    .innerJoin(wilayas, eq(wilayas.id, organizations.wilayaId))
    .innerJoin(profiles, eq(profiles.id, organizations.appliedBy))
    .where(and(eq(organizations.verificationStatus, "pending"), isNotNull(organizations.appliedBy)))
    .orderBy(asc(organizations.createdAt));
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
export type PendingOrg = Awaited<ReturnType<typeof pendingOrgs>>[number];

export async function verifiedOrgs() {
  return db
    .select({
      id: organizations.id,
      nameAr: organizations.nameAr,
      nameFr: organizations.nameFr,
      type: organizations.orgType,
      wilayaAr: wilayas.nameAr,
      wilayaFr: wilayas.nameFr,
      wilayaId: organizations.wilayaId,
    })
    .from(organizations)
    .innerJoin(wilayas, eq(wilayas.id, organizations.wilayaId))
    .where(eq(organizations.verificationStatus, "verified"))
    .orderBy(asc(organizations.wilayaId));
}

export type VerifiedOrg = Awaited<ReturnType<typeof verifiedOrgs>>[number];

export async function decideOrg(admin: Viewer, orgId: string, decision: "verified" | "rejected" | "suspended") {
  await db.transaction(async (tx) => {
    const [org] = await tx.select().from(organizations).where(eq(organizations.id, orgId)).for("update");
    if (!org) throw new ApiError(404, "not_found");
    const now = new Date();

    // Refusing a claim frees the public directory entry; it does not remove the hospital.
    const releaseClaim = decision === "rejected" && org.source === "osm";
    await tx
      .update(organizations)
      .set({
        verificationStatus: releaseClaim ? "pending" : decision,
        verifiedBy: admin.id,
        verifiedAt: now,
        ...(releaseClaim && { appliedBy: null, proofFileId: null, applicantNote: null }),
      })
      .where(eq(organizations.id, orgId));

    if (decision === "verified" && org.appliedBy) {
      await tx
        .insert(organizationMembers)
        .values({ orgId, userId: org.appliedBy })
        .onConflictDoUpdate({
          target: [organizationMembers.orgId, organizationMembers.userId],
          set: { isActive: true, approvedAt: now },
        });
      const role = org.orgType === "hospital_cts" ? "hospital_admin" : "org_admin";
      await tx
        .update(profiles)
        .set({ role, updatedAt: now })
        .where(and(eq(profiles.id, org.appliedBy), sql`${profiles.role} in ('citizen','org_admin')`));
    }
    if (decision === "suspended") {
      await tx.update(organizationMembers).set({ isActive: false }).where(eq(organizationMembers.orgId, orgId));
    }
    if (org.appliedBy && decision !== "suspended") {
      await notify([org.appliedBy], decision === "verified" ? "org_approved" : "org_rejected", {
        orgAr: org.nameAr,
        orgFr: org.nameFr,
      });
    }
  });
  await audit(admin.id, `org.${decision}`, "organizations", orgId);
}

/* -------------------------------- stock pulse ------------------------------ */

function assertRuns(viewer: Viewer, orgId: string) {
  const ok = viewer.role === "super_admin" || viewer.orgs.some((o) => o.id === orgId && o.type === "hospital_cts");
  if (!ok) throw new ApiError(403, "forbidden");
}

export async function updateStock(viewer: Viewer, orgId: string, levels: Partial<Record<BloodType, StockLevel>>) {
  assertRuns(viewer, orgId);
  const rows = Object.entries(levels) as [BloodType, StockLevel][];
  if (!rows.length) return;
  const updatedAt = new Date();
  await db
    .insert(hospitalBloodStocks)
    .values(rows.map(([bloodType, stockLevel]) => ({ organizationId: orgId, bloodType, stockLevel, updatedBy: viewer.id, updatedAt })))
    .onConflictDoUpdate({
      target: [hospitalBloodStocks.organizationId, hospitalBloodStocks.bloodType],
      set: { stockLevel: sql`excluded.stock_level`, updatedBy: viewer.id, updatedAt },
    });
  await audit(viewer.id, "stock.update", "hospital_blood_stocks", orgId, levels);
}

export async function updateHours(viewer: Viewer, orgId: string, hours: OpeningHours) {
  assertRuns(viewer, orgId);
  await db.update(organizations).set({ openingHours: hours }).where(eq(organizations.id, orgId));
  await audit(viewer.id, "hours.update", "organizations", orgId);
}
