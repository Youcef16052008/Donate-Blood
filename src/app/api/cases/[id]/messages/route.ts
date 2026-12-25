import { z } from "zod";
import { uuidSchema } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { listMessages, sendMessage } from "@/server/cases";
import { readJson, route } from "@/server/http";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  const donor = uuidSchema.nullish().parse(req.nextUrl.searchParams.get("donor"));
  return { messages: await listMessages(await requireMember(), id, donor) };
});

export const POST = route<Ctx>(async (req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  const input = z
    .object({ body: z.string().trim().min(1).max(500), idempotencyKey: uuidSchema, donorId: uuidSchema.nullish() })
    .parse(await readJson(req));
  const viewer = await requireMember();
  await sendMessage(viewer, id, input);
  return { messages: await listMessages(viewer, id, input.donorId) };
});
