import { wilayaSchema } from "@/lib/validate";
import { route } from "@/server/http";
import { listCommunes } from "@/server/stats";

export const GET = route(async (req) =>
  Response.json(
    { communes: await listCommunes(wilayaSchema.parse(req.nextUrl.searchParams.get("wilaya"))) },
    { headers: { "Cache-Control": "public, max-age=86400" } },
  ),
);
