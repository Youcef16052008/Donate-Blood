import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { bloodDrives, casePledges, driveRegistrations, organizations, profiles, urgentCases, wilayas } from "@/db/schema";
import { isLocale } from "@/lib/locale";
import { uuidSchema } from "@/lib/validate";
import { ApiError, originOf, route } from "@/server/http";
import { prideStory, render } from "@/server/story";

type Params = { params: Promise<{ pledgeOrCheckinId: string }> };

/**
 * 9:16 post-donation pride card, unlocked only after a verified completion.
 * Strictly zero PII: no phone, no full name, no patient or hospital details.
 */
export const GET = route<Params>(async (req, { params }) => {
  const id = uuidSchema.parse((await params).pledgeOrCheckinId);
  const l = isLocale(req.nextUrl.searchParams.get("l")) ? (req.nextUrl.searchParams.get("l") as "ar" | "fr") : "ar";
  const origin = originOf(req.headers);
  const optIn = req.nextUrl.searchParams.get("initial") === "1";

  const [pledge] = await db
    .select({
      wilayaId: urgentCases.wilayaId,
      wilayaAr: wilayas.nameAr,
      wilayaFr: wilayas.nameFr,
      orgAr: organizations.nameAr,
      orgFr: organizations.nameFr,
      fullName: profiles.fullName,
    })
    .from(casePledges)
    .innerJoin(urgentCases, eq(urgentCases.id, casePledges.caseId))
    .innerJoin(wilayas, eq(wilayas.id, urgentCases.wilayaId))
    .leftJoin(organizations, eq(organizations.id, urgentCases.verifiedByOrg))
    .innerJoin(profiles, eq(profiles.id, casePledges.donorId))
    .where(and(eq(casePledges.id, id), eq(casePledges.status, "completed")));
  if (pledge) {
    const png = render(`pride.pledge.${id}.${l}.${optIn}.${origin}`, () =>
      prideStory(
        {
          wilayaId: pledge.wilayaId,
          wilayaAr: pledge.wilayaAr,
          wilayaFr: pledge.wilayaFr,
          orgAr: pledge.orgAr,
          orgFr: pledge.orgFr,
          initial: optIn ? pledge.fullName.trim()[0] : undefined,
        },
        l,
        `${origin}/${l}`,
      ),
    );
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=60" } });
  }

  const [checkin] = await db
    .select({
      wilayaId: bloodDrives.wilayaId,
      wilayaAr: wilayas.nameAr,
      wilayaFr: wilayas.nameFr,
      orgAr: organizations.nameAr,
      orgFr: organizations.nameFr,
      fullName: profiles.fullName,
    })
    .from(driveRegistrations)
    .innerJoin(bloodDrives, eq(bloodDrives.id, driveRegistrations.driveId))
    .innerJoin(organizations, eq(organizations.id, bloodDrives.organizationId))
    .innerJoin(wilayas, eq(wilayas.id, bloodDrives.wilayaId))
    .innerJoin(profiles, eq(profiles.id, driveRegistrations.donorId))
    .where(and(eq(driveRegistrations.qrToken, id), isNotNull(driveRegistrations.donatedAt)));
  if (checkin) {
    const png = render(`pride.checkin.${id}.${l}.${optIn}.${origin}`, () =>
      prideStory(
        {
          wilayaId: checkin.wilayaId,
          wilayaAr: checkin.wilayaAr,
          wilayaFr: checkin.wilayaFr,
          orgAr: checkin.orgAr,
          orgFr: checkin.orgFr,
          initial: optIn ? checkin.fullName.trim()[0] : undefined,
        },
        l,
        `${origin}/${l}`,
      ),
    );
    return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=60" } });
  }

  throw new ApiError(404, "not_found");
});
