import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { broadcasts, profiles } from "@/db/schema";
import { broadcastInput } from "@/lib/validate";
import { audit } from "@/server/audit";
import { requireSuperAdmin } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { notify } from "@/server/notify";

export const POST = route(async (req) => {
  const admin = await requireSuperAdmin();
  const input = broadcastInput.parse(await readJson(req));
  const [row] = await db
    .insert(broadcasts)
    .values({
      messageAr: input.messageAr,
      messageFr: input.messageFr,
      bloodType: input.bloodType ?? null,
      wilayaId: input.wilayaId ?? null,
      createdBy: admin.id,
      expiresAt: new Date(Date.now() + input.hours * 3_600_000),
    })
    .returning({ id: broadcasts.id });
  const people = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        eq(profiles.isDonorActive, true),
        sql`${profiles.consentAcceptedAt} is not null`,
        sql`(${profiles.nextEligibleAt} is null or ${profiles.nextEligibleAt} <= now())`,
        input.bloodType ? eq(profiles.bloodType, input.bloodType) : undefined,
        input.wilayaId ? eq(profiles.wilayaId, input.wilayaId) : undefined,
      ),
    );
  const ids = people.map((p) => p.id);
  for (let i = 0; i < ids.length; i += 1000) {
    await notify(ids.slice(i, i + 1000), "broadcast", { textAr: input.messageAr, textFr: input.messageFr });
  }
  await audit(admin.id, "broadcast.send", "broadcasts", row.id, { reach: ids.length });
  return { reach: ids.length };
});

/** Takes down whatever banner is showing now. */
export const DELETE = route(async () => {
  const admin = await requireSuperAdmin();
  await db
    .update(broadcasts)
    .set({ expiresAt: new Date() })
    .where(sql`${broadcasts.expiresAt} > now()`);
  await audit(admin.id, "broadcast.stop", "broadcasts", null);
  return { ok: true };
});
