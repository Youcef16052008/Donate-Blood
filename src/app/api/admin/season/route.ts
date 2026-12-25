import { z } from "zod";
import { SEASONS } from "@/lib/season";
import { audit } from "@/server/audit";
import { requireSuperAdmin } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { setSetting } from "@/server/settings";

export const POST = route(async (req) => {
  const admin = await requireSuperAdmin();
  const { season } = z.object({ season: z.enum(SEASONS).nullable() }).parse(await readJson(req));
  await setSetting("season_override", season);
  await audit(admin.id, "season.set", "app_settings", "season_override", { season });
  return { ok: true };
});
