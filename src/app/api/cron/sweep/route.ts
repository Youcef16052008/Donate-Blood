import { ApiError, route } from "@/server/http";
import { isDemoMode, safeEqual } from "@/server/settings";
import { sweep } from "@/server/sweep";

/** For hosts without a long-running process: call this every few minutes. */
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization") ?? "";
  if (secret ? !safeEqual(given, `Bearer ${secret}`) : !isDemoMode()) throw new ApiError(403, "forbidden");
  return sweep();
});
