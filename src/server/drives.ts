import { and, asc, eq, gt, isNull, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/db";
import { bloodDrives, communes, driveRegistrations, organizations, profiles, wilayas } from "@/db/schema";
import type { DriveView, Viewer } from "@/lib/types";
import type { checkinInput, driveInput } from "@/lib/validate";
import { audit } from "./audit";
import { shortCode } from "./cases";
import { ApiError } from "./http";

const registered = sql<number>`(select count(*)::int from ${driveRegistrations} r where r.drive_id = ${bloodDrives.id})`;

const base = () =>
  db
    .select({
      id: bloodDrives.id,
      code: bloodDrives.code,
      titleAr: bloodDrives.titleAr,
      titleFr: bloodDrives.titleFr,
      orgId: organizations.id,
      orgAr: organizations.nameAr,
      orgFr: organizations.nameFr,
      orgType: organizations.orgType,
      wilayaId: bloodDrives.wilayaId,
      wilayaAr: wilayas.nameAr,
      wilayaFr: wilayas.nameFr,
      address: bloodDrives.address,
      lat: bloodDrives.lat,
      lng: bloodDrives.lng,
      startsAt: bloodDrives.startsAt,
      endsAt: bloodDrives.endsAt,
      target: bloodDrives.targetDonors,
      registered,
      isDemo: bloodDrives.isDemo,
    })
    .from(bloodDrives)
    .innerJoin(organizations, eq(organizations.id, bloodDrives.organizationId))
    .innerJoin(wilayas, eq(wilayas.id, bloodDrives.wilayaId));

type Row = Awaited<ReturnType<typeof base>>[number];
const toView = (r: Row): DriveView => ({ ...r, startsAt: r.startsAt.toISOString(), endsAt: r.endsAt.toISOString() });

export async function upcomingDrives(opts: { wilayaId?: number; orgIds?: string[]; limit?: number } = {}) {
  const where: (SQL | undefined)[] = [eq(bloodDrives.isPublished, true), gt(bloodDrives.endsAt, new Date())];
  if (opts.wilayaId) where.push(eq(bloodDrives.wilayaId, opts.wilayaId));
  if (opts.orgIds)
    where.push(
      sql`${bloodDrives.organizationId} in (${sql.join(
        [...opts.orgIds, "00000000-0000-0000-0000-000000000000"].map((i) => sql`${i}::uuid`),
        sql`, `,
      )})`,
    );
  const rows = await base()
    .where(and(...where))
    .orderBy(asc(bloodDrives.startsAt))
    .limit(opts.limit ?? 50);
  return rows.map(toView);
}

export async function getDrive(where: { id?: string; code?: string }): Promise<DriveView | null> {
  const [row] = await base().where(where.id ? eq(bloodDrives.id, where.id) : eq(bloodDrives.code, where.code ?? ""));
  return row ? toView(row) : null;
}

/** Resolves a scanned QR ticket (full UUID or its 8-character short code) to its drive. */
export async function findDriveByTicketToken(token: string): Promise<DriveView | null> {
  const clean = token.trim().toLowerCase().replace(/^hz1:/, "");
  if (!/^[0-9a-f]{8}(-[0-9a-f-]{27})?$/.test(clean)) return null;
  const [row] = await base()
    .innerJoin(driveRegistrations, eq(driveRegistrations.driveId, bloodDrives.id))
    .where(sql`starts_with(${driveRegistrations.qrToken}::text, ${clean})`)
    .limit(1);
  return row ? toView(row) : null;
}

export async function createDrive(viewer: Viewer, input: z.output<typeof driveInput>) {
  const org = viewer.orgs.find((o) => o.id === input.organizationId);
  if (!org) throw new ApiError(403, "forbidden");
  const [place] = input.communeId ? await db.select().from(communes).where(eq(communes.id, input.communeId)) : [];
  const [drive] = await db
    .insert(bloodDrives)
    .values({
      code: shortCode(),
      organizationId: org.id,
      createdBy: viewer.id,
      titleAr: input.titleAr,
      titleFr: input.titleFr,
      wilayaId: place?.wilayaId ?? org.wilayaId,
      lat: place?.lat ?? org.lat,
      lng: place?.lng ?? org.lng,
      address: input.address,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      targetDonors: input.targetDonors,
    })
    .returning({ id: bloodDrives.id });
  await audit(viewer.id, "drive.publish", "blood_drives", drive.id, { org: org.id });
  return drive.id;
}

/* --------------------------------- tickets -------------------------------- */

export async function registerForDrive(viewer: Viewer, driveId: string) {
  const drive = await getDrive({ id: driveId });
  if (!drive) throw new ApiError(404, "not_found");
  if (new Date(drive.endsAt) <= new Date()) throw new ApiError(409, "drive_closed");
  await db.insert(driveRegistrations).values({ driveId, donorId: viewer.id }).onConflictDoNothing();
}

export async function leaveDrive(viewer: Viewer, driveId: string) {
  await db
    .delete(driveRegistrations)
    .where(and(eq(driveRegistrations.driveId, driveId), eq(driveRegistrations.donorId, viewer.id), isNull(driveRegistrations.checkedInAt)));
}

export async function myTicket(viewerId: string, driveId: string) {
  const [t] = await db
    .select({ token: driveRegistrations.qrToken, checkedInAt: driveRegistrations.checkedInAt, donatedAt: driveRegistrations.donatedAt })
    .from(driveRegistrations)
    .where(and(eq(driveRegistrations.driveId, driveId), eq(driveRegistrations.donorId, viewerId)));
  return t ? { token: t.token, checkedInAt: t.checkedInAt?.toISOString() ?? null, donatedAt: t.donatedAt?.toISOString() ?? null } : null;
}

export async function myDrives(viewerId: string): Promise<DriveView[]> {
  const rows = await base()
    .innerJoin(driveRegistrations, and(eq(driveRegistrations.driveId, bloodDrives.id), eq(driveRegistrations.donorId, viewerId)))
    .where(gt(bloodDrives.endsAt, new Date()))
    .orderBy(asc(bloodDrives.startsAt));
  return rows.map(toView);
}

/**
 * Check-in is idempotent: a scan replayed from the offline queue keeps the
 * first arrival time and never counts a donor twice.
 */
export async function checkIn(viewer: Viewer, input: z.output<typeof checkinInput>) {
  const drive = await getDrive({ id: input.driveId });
  if (!drive) throw new ApiError(404, "not_found");
  if (viewer.role !== "super_admin" && !viewer.orgs.some((o) => o.id === drive.orgId)) throw new ApiError(403, "forbidden");

  // Offline scans carry their own clock; keep it only when it is plausible.
  const claimed = input.at ? new Date(input.at) : new Date();
  const now = new Date();
  const at = claimed > now || now.getTime() - claimed.getTime() > 7 * 86_400_000 ? now : claimed;

  return db.transaction(async (tx) => {
    // A replayed offline scan with the same key returns the first result, never double-counts.
    if (input.idempotencyKey) {
      const [byKey] = await tx
        .select()
        .from(driveRegistrations)
        .where(and(eq(driveRegistrations.idempotencyKey, input.idempotencyKey), eq(driveRegistrations.driveId, input.driveId)))
        .for("update");
      if (byKey) {
        const [donor] = await tx
          .select({ name: profiles.fullName, bloodType: profiles.bloodType })
          .from(profiles)
          .where(eq(profiles.id, byKey.donorId));
        return { already: true, stage: input.stage, name: donor.name.split(/\s+/)[0], bloodType: donor.bloodType };
      }
    }
    const [ticket] = await tx
      .select()
      .from(driveRegistrations)
      .where(and(sql`starts_with(${driveRegistrations.qrToken}::text, ${input.token})`, eq(driveRegistrations.driveId, input.driveId)))
      .for("update");
    if (!ticket) throw new ApiError(404, "ticket_unknown");
    const donated = input.stage === "donated";
    const already = donated ? ticket.donatedAt !== null : ticket.checkedInAt !== null;
    if (!already) {
      await tx
        .update(driveRegistrations)
        .set({
          checkedInAt: ticket.checkedInAt ?? at,
          checkedInBy: ticket.checkedInBy ?? viewer.id,
          ...(input.idempotencyKey && { idempotencyKey: input.idempotencyKey }),
          ...(donated && { donatedAt: at }),
        })
        .where(eq(driveRegistrations.qrToken, ticket.qrToken));
      if (donated) await tx.execute(sql`select hz_apply_cooldown(${ticket.donorId}::uuid, ${at.toISOString()}::timestamptz)`);
    }
    const [donor] = await tx
      .select({ name: profiles.fullName, bloodType: profiles.bloodType })
      .from(profiles)
      .where(eq(profiles.id, ticket.donorId));
    return { already, stage: input.stage, name: donor.name.split(/\s+/)[0], bloodType: donor.bloodType };
  });
}

export async function driveProgress(driveId: string) {
  const [r] = await db
    .select({
      registered: sql<number>`count(*)::int`,
      arrived: sql<number>`count(${driveRegistrations.checkedInAt})::int`,
      donated: sql<number>`count(${driveRegistrations.donatedAt})::int`,
    })
    .from(driveRegistrations)
    .where(eq(driveRegistrations.driveId, driveId));
  return r;
}
