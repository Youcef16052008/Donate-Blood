import { uuidSchema } from "@/lib/validate";
import { getViewer } from "@/server/auth";
import { caseContext } from "@/server/cases";
import { ApiError, route } from "@/server/http";

export const GET = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  const context = await caseContext(await getViewer(), id);
  if (!context) throw new ApiError(404, "not_found");
  return context;
});
