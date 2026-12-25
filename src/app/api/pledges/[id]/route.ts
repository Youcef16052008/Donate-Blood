import { z } from "zod";
import { uuidSchema } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { settlePledge } from "@/server/cases";
import { readJson, route } from "@/server/http";

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  const { outcome } = z.object({ outcome: z.enum(["completed", "cancelled"]) }).parse(await readJson(req));
  await settlePledge(await requireMember(), id, outcome);
  return { ok: true };
});
