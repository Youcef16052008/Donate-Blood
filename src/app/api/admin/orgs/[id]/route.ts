import { z } from "zod";
import { uuidSchema } from "@/lib/validate";
import { requireSuperAdmin } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { decideOrg } from "@/server/orgs";

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const admin = await requireSuperAdmin();
  const id = uuidSchema.parse((await params).id);
  const { decision } = z.object({ decision: z.enum(["verified", "rejected", "suspended"]) }).parse(await readJson(req));
  await decideOrg(admin, id, decision);
  return { ok: true };
});
