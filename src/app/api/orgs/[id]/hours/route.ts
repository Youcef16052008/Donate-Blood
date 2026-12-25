import { hoursInput, uuidSchema } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { updateHours } from "@/server/orgs";

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  await updateHours(await requireMember(), id, hoursInput.parse(await readJson(req)));
  return { ok: true };
});
