import { cookies } from "next/headers";
import { isLocale } from "@/lib/locale";
import { safeNext } from "@/lib/next-path";
import { ATTEMPT_COOKIE, consentUrl, googleEnabled, newAttempt } from "@/server/google";
import { ApiError, originOf, route } from "@/server/http";

export const GET = route(async (req) => {
  if (!googleEnabled()) throw new ApiError(404, "not_found");
  const q = req.nextUrl.searchParams;
  const lang = q.get("l");
  const attempt = newAttempt(originOf(req.headers), isLocale(lang) ? lang : "ar", safeNext(q.get("next")));
  (await cookies()).set(ATTEMPT_COOKIE, JSON.stringify(attempt), {
    httpOnly: true,
    sameSite: "lax",
    secure: attempt.redirectUri.startsWith("https://"),
    path: "/api/auth/google",
    maxAge: 600,
  });
  return new Response(null, { status: 302, headers: { Location: consentUrl(attempt), "Cache-Control": "no-store" } });
});
