import { uuidSchema } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { leaveDrive, myTicket, registerForDrive } from "@/server/drives";
import { route } from "@/server/http";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (_req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  const viewer = await requireMember();
  await registerForDrive(viewer, id);
  return { ticket: await myTicket(viewer.id, id) };
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  await leaveDrive(await requireMember(), id);
  return { ticket: null };
});
