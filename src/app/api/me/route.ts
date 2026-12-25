import { eq } from "drizzle-orm";
import { db } from "@/db";
import { communes, profiles, wilayas } from "@/db/schema";
import { COOLDOWN_DAYS } from "@/lib/blood";
import { profileInput, profilePatch } from "@/lib/validate";
import { audit } from "@/server/audit";
import { destroySession, requireViewer } from "@/server/auth";
import { ApiError, readJson, route } from "@/server/http";

const CONSENT_VERSION = "2026-1";
const nextEligible = (last: Date, sex: "M" | "F" | null) => new Date(last.getTime() + COOLDOWN_DAYS[sex ?? "M"] * 86_400_000);

/** Creates or edits the profile. The first save requires explicit consent (Law 18-07). */
export const PUT = route(async (req) => {
  const viewer = await requireViewer();
  const input = profileInput.parse(await readJson(req));
  if (!viewer.consentAcceptedAt && !input.consent) throw new ApiError(400, "invalid");

  const [place] = input.communeId
    ? await db.select().from(communes).where(eq(communes.id, input.communeId))
    : await db.select().from(wilayas).where(eq(wilayas.id, input.wilayaId));
  if (!place || ("wilayaId" in place && place.wilayaId !== input.wilayaId)) throw new ApiError(400, "invalid");

  const last = viewer.lastDonationAt ? new Date(viewer.lastDonationAt) : null;
  await db
    .update(profiles)
    .set({
      fullName: input.fullName,
      bloodType: input.bloodType ?? null,
      sex: input.sex ?? null,
      wilayaId: input.wilayaId,
      communeId: input.communeId ?? null,
      lat: place.lat,
      lng: place.lng,
      givesPlatelets: input.givesPlatelets,
      ...(last && { nextEligibleAt: nextEligible(last, input.sex ?? null) }),
      ...(!viewer.consentAcceptedAt && { consentAcceptedAt: new Date(), consentVersion: CONSENT_VERSION }),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, viewer.id));
  if (!viewer.consentAcceptedAt) await audit(viewer.id, "consent.accept", "profiles", viewer.id, { version: CONSENT_VERSION });
  return { ok: true };
});

export const PATCH = route(async (req) => {
  const viewer = await requireViewer();
  const input = profilePatch.parse(await readJson(req));
  const last = input.lastDonationAt ? new Date(`${input.lastDonationAt}T09:00:00Z`) : null;
  if (last && last > new Date()) throw new ApiError(400, "invalid");
  await db
    .update(profiles)
    .set({
      ...(input.isDonorActive !== undefined && { isDonorActive: input.isDonorActive }),
      ...(input.givesPlatelets !== undefined && { givesPlatelets: input.givesPlatelets }),
      ...(input.locale && { locale: input.locale }),
      ...(input.lastDonationAt !== undefined && {
        lastDonationAt: last,
        nextEligibleAt: last ? nextEligible(last, viewer.sex) : null,
      }),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, viewer.id));
  return { ok: true };
});

/** Right to erasure. The audit trail keeps the action, not the person. */
export const DELETE = route(async () => {
  const viewer = await requireViewer();
  if (viewer.isDemo) throw new ApiError(403, "demo_locked");
  await destroySession();
  await db.delete(profiles).where(eq(profiles.id, viewer.id));
  await audit(null, "account.delete", "profiles", null);
  return { ok: true };
});
