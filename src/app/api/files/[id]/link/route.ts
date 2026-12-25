import { uuidSchema } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { signedFileLink } from "@/server/files";
import { route } from "@/server/http";

export const POST = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) =>
  signedFileLink(await requireMember(), uuidSchema.parse((await params).id)),
);
