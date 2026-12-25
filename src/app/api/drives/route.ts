import { driveInput } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { createDrive, upcomingDrives } from "@/server/drives";
import { readJson, route } from "@/server/http";

export const GET = route(async (req) => {
  const wilaya = Number(req.nextUrl.searchParams.get("wilaya"));
  return { drives: await upcomingDrives({ wilayaId: wilaya || undefined }) };
});

export const POST = route(async (req) => ({
  id: await createDrive(await requireMember(), driveInput.parse(await readJson(req))),
}));
