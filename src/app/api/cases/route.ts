import { isBloodType, isComponent } from "@/lib/blood";
import { caseInput } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { createCase, listCases } from "@/server/cases";
import { readJson, route } from "@/server/http";

export const GET = route(async (req) => {
  const q = req.nextUrl.searchParams;
  const wilaya = Number(q.get("wilaya"));
  const type = q.get("type");
  const component = q.get("component");
  const mine = q.get("for");
  return {
    cases: await listCases({
      wilayaId: wilaya >= 1 && wilaya <= 69 ? wilaya : undefined,
      bloodType: isBloodType(type) ? type : undefined,
      component: isComponent(component) ? component : undefined,
      compatibleWith: isBloodType(mine) ? mine : undefined,
      verified: q.get("verified") === "1",
    }),
  };
});

export const POST = route(async (req) => {
  const viewer = await requireMember();
  return { case: await createCase(viewer, caseInput.parse(await readJson(req))) };
});
