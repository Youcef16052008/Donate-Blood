import { orgInput } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { applyForOrg } from "@/server/orgs";

export const POST = route(async (req) => ({
  id: await applyForOrg(await requireMember(), orgInput.parse(await readJson(req))),
}));
