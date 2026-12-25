import { randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { alerts, organizationMembers, organizations, profiles, sessions } from "@/db/schema";
import type { Locale } from "@/lib/locale";
import type { Viewer, ViewerLite } from "@/lib/types";
import { ApiError } from "./http";
import { isDemoMode, sha256 } from "./settings";

const COOKIE = "hz_session";
const MAX_AGE = 60 * 60 * 24 * 60;

async function cookieOptions() {
  const h = await headers();
  // Some hosts forward no protocol header, but the browser always names its origin on a POST.
  const https = h.get("x-forwarded-proto")?.split(",")[0] === "https" || Boolean(h.get("origin")?.startsWith("https://"));
  // The demo may be shown inside an embedded preview, which needs a partitioned
  // cross-site cookie. A real deployment always uses SameSite=Lax.
  return isDemoMode() && https
    ? ({ httpOnly: true, path: "/", secure: true, sameSite: "none", partitioned: true } as const)
    : ({ httpOnly: true, path: "/", secure: https, sameSite: "lax" } as const);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({
    tokenHash: sha256(token),
    userId,
    expiresAt: new Date(Date.now() + MAX_AGE * 1000),
  });
  (await cookies()).set(COOKIE, token, { ...(await cookieOptions()), maxAge: MAX_AGE });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  jar.set(COOKIE, "", { ...(await cookieOptions()), maxAge: 0 });
}

const iso = (d: Date | null) => d?.toISOString() ?? null;

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ p: profiles })
    .from(sessions)
    .innerJoin(profiles, eq(profiles.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())));
  if (!row) return null;
  const { p } = row;

  const [orgs, [unread]] = await Promise.all([
    db
      .select({
        id: organizations.id,
        nameAr: organizations.nameAr,
        nameFr: organizations.nameFr,
        type: organizations.orgType,
        wilayaId: organizations.wilayaId,
        lat: organizations.lat,
        lng: organizations.lng,
      })
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizations.id, organizationMembers.orgId))
      .where(
        and(eq(organizationMembers.userId, p.id), eq(organizationMembers.isActive, true), eq(organizations.verificationStatus, "verified")),
      ),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(alerts)
      .where(and(eq(alerts.userId, p.id), isNull(alerts.readAt))),
  ]);

  return {
    id: p.id,
    fullName: p.fullName,
    phone: p.phone,
    role: p.role,
    bloodType: p.bloodType,
    sex: p.sex,
    wilayaId: p.wilayaId,
    communeId: p.communeId,
    lat: p.lat,
    lng: p.lng,
    givesPlatelets: p.givesPlatelets,
    isDonorActive: p.isDonorActive,
    lastDonationAt: iso(p.lastDonationAt),
    nextEligibleAt: iso(p.nextEligibleAt),
    consentAcceptedAt: iso(p.consentAcceptedAt),
    isDemo: p.isDemo,
    orgs,
    unread: unread?.n ?? 0,
  };
});

export function toLite(v: Viewer | null): ViewerLite | null {
  if (!v) return null;
  return {
    id: v.id,
    fullName: v.fullName,
    role: v.role,
    bloodType: v.bloodType,
    wilayaId: v.wilayaId,
    nextEligibleAt: v.nextEligibleAt,
    unread: v.unread,
    givesPlatelets: v.givesPlatelets,
    onboarded: Boolean(v.consentAcceptedAt),
    hasDesk: v.orgs.length > 0 || v.role === "super_admin",
  };
}

/* ------------------------------- API guards ------------------------------- */

export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new ApiError(401, "unauthorized");
  return viewer;
}

/** Consent and a completed profile come before any health-related action. */
export async function requireMember(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (!viewer.consentAcceptedAt) throw new ApiError(409, "profile_missing");
  return viewer;
}

export async function requireSuperAdmin(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (viewer.role !== "super_admin") throw new ApiError(403, "forbidden");
  return viewer;
}

/* ------------------------------- page guards ------------------------------ */

export async function pageViewer(locale: Locale, next: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/${locale}/login?next=${encodeURIComponent(next)}`);
  if (!viewer.consentAcceptedAt) redirect(`/${locale}/welcome?next=${encodeURIComponent(next)}`);
  return viewer;
}

/* -------------------------------- permissions ------------------------------ */

export const hospitalOrgs = (v: Viewer) => v.orgs.filter((o) => o.type === "hospital_cts");

/** Verified organizations look after the cases of their own wilaya. */
export const canVerifyIn = (v: Viewer | null, wilayaId: number) =>
  Boolean(v && (v.role === "super_admin" || v.orgs.some((o) => o.wilayaId === wilayaId)));
