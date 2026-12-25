import { z } from "zod";
import { requireMember } from "@/server/auth";
import { storeFile } from "@/server/files";
import { ApiError, route } from "@/server/http";

export const POST = route(async (req) => {
  const viewer = await requireMember();
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "invalid");
  const purpose = z.enum(["bon_de_sang", "org_proof"]).parse(form.get("purpose"));
  return { id: await storeFile(viewer.id, purpose, file) };
});
