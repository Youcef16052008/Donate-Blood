import type { NextRequest } from "next/server";
import { isLocale } from "@/lib/locale";
import { getCaseByCode } from "@/server/cases";
import { getDrive } from "@/server/drives";

/**
 * Smart QR. A story shared last week still helps: if the case is already
 * covered, the scan lands on people of the same wilaya who still need blood.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase().slice(0, 12);
  const lang = req.nextUrl.searchParams.get("l") ?? req.cookies.get("hz_lang")?.value;
  const locale = isLocale(lang) ? lang : "ar";
  const go = (path: string) => new Response(null, { status: 307, headers: { Location: `/${locale}${path}`, "Cache-Control": "no-store" } });

  const found = await getCaseByCode(code);
  if (found) {
    return found.status === "open"
      ? go(`/urgent/${found.id}`)
      : go(`/urgent?wilaya=${found.wilayaId}&from=${found.status === "fulfilled" ? "covered" : "closed"}`);
  }
  const drive = await getDrive({ code });
  if (drive) return go(new Date(drive.endsAt) > new Date() ? `/drives/${drive.id}` : `/drives?wilaya=${drive.wilayaId}`);
  return go("/urgent");
}
