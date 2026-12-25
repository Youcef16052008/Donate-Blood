import { checkinInput } from "@/lib/validate";
import { requireMember } from "@/server/auth";
import { checkIn, driveProgress } from "@/server/drives";
import { readJson, route } from "@/server/http";

export const POST = route(async (req) => {
  const input = checkinInput.parse(await readJson(req));
  const result = await checkIn(await requireMember(), input);
  return { ...result, progress: await driveProgress(input.driveId) };
});
