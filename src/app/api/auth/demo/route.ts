import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { PERSONAS } from "@/db/demo";
import { profiles } from "@/db/schema";
import { createSession } from "@/server/auth";
import { ApiError, readJson, route } from "@/server/http";
import { isDemoMode } from "@/server/settings";

export const POST = route(async (req) => {
  if (!isDemoMode()) throw new ApiError(403, "forbidden");
  const { persona } = z.object({ persona: z.enum(["donor", "family", "club", "hospital", "admin"]) }).parse(await readJson(req));
  const [profile] = await db.select().from(profiles).where(eq(profiles.phone, PERSONAS[persona]));
  if (!profile?.isDemo) throw new ApiError(404, "not_found");
  await createSession(profile.id);
  return { ok: true };
});
