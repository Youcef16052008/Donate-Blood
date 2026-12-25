import { stockInput, uuidSchema } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { updateStock } from "@/server/orgs";

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  await updateStock(await requireMember(), id, stockInput.parse(await readJson(req)).levels);
  return { ok: true };
});
