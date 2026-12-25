import { isLocale } from "@/lib/locale";
import { uuidSchema } from "@/lib/validate";
import { getCase } from "@/server/cases";
import { getDrive } from "@/server/drives";
import { ApiError, originOf, route } from "@/server/http";
import { caseStory, driveStory, render, siteCard } from "@/server/story";

export const GET = route<{ params: Promise<{ kind: string; id: string }> }>(async (req, { params }) => {
  const { kind, id } = await params;
  const q = req.nextUrl.searchParams;
  const lang = q.get("l");
  const l = isLocale(lang) ? lang : "ar";
  const og = q.get("format") === "og";
  const origin = originOf(req.headers);
  const key = `${kind}.${id}.${l}.${og}.${origin}`;

  let png: Uint8Array;
  if (kind === "site") png = render(key, () => siteCard(l));
  else if (kind === "case") {
    const c = await getCase(uuidSchema.parse(id));
    if (!c) throw new ApiError(404, "not_found");
    png = render(`${key}.${c.bagsPledged}.${c.bagsCompleted}.${c.status}.${c.verification}`, () =>
      caseStory(c, l, `${origin}/q/${c.code}?l=${l}`, og),
    );
  } else if (kind === "drive") {
    const d = await getDrive({ id: uuidSchema.parse(id) });
    if (!d) throw new ApiError(404, "not_found");
    png = render(`${key}.${d.startsAt}`, () => driveStory(d, l, `${origin}/q/${d.code}?l=${l}`, og));
  } else throw new ApiError(404, "not_found");

  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=60, stale-while-revalidate=600" },
  });
});
