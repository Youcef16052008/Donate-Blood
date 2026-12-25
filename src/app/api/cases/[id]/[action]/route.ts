import { z } from "zod";
import type { Viewer } from "@/lib/types";
import { uuidSchema } from "@/lib/validate";
import { getViewer, requireMember } from "@/server/auth";
import {
  arrive,
  attachSlip,
  cancelPledge,
  caseContext,
  closeCase,
  pledge,
  renewCase,
  reportCase,
  revealContact,
  verifyCase,
} from "@/server/cases";
import { ApiError, route } from "@/server/http";

type Action = (viewer: Viewer, id: string, body: unknown) => Promise<object | void>;

const actions: Record<string, Action> = {
  pledge: (v, id, body) =>
    pledge(v, id, z.object({ idempotencyKey: uuidSchema.optional() }).parse(body).idempotencyKey),
  unpledge: (v, id) => cancelPledge(v, id),
  arrive: (v, id) => arrive(v, id),
  contact: (v, id) => revealContact(v, id),
  renew: (v, id) => renewCase(v, id),
  close: (v, id, body) => closeCase(v, id, z.object({ outcome: z.enum(["fulfilled", "cancelled"]) }).parse(body).outcome),
  verify: (v, id, body) => verifyCase(v, id, z.object({ decision: z.enum(["verified", "rejected"]) }).parse(body).decision),
  report: (v, id, body) => reportCase(v, id, z.object({ reason: z.string().trim().min(3).max(300) }).parse(body).reason),
  slip: (v, id, body) => attachSlip(v, id, z.object({ fileId: uuidSchema }).parse(body).fileId),
};

export const POST = route<{ params: Promise<{ id: string; action: string }> }>(async (req, { params }) => {
  const { id: rawId, action } = await params;
  const id = uuidSchema.parse(rawId);
  if (!Object.hasOwn(actions, action)) throw new ApiError(404, "not_found");
  const viewer = await requireMember();
  const result = await actions[action](viewer, id, await req.json().catch(() => ({})));
  return result ?? { context: await caseContext(await getViewer(), id) };
});
