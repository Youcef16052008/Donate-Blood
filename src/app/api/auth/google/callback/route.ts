import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createSession } from "@/server/auth";
import { ATTEMPT_COOKIE, googleEnabled, identify, type Attempt } from "@/server/google";
import { ApiError, route } from "@/server/http";
import { safeEqual } from "@/server/settings";

export const GET = route(async (req) => {
  if (!googleEnabled()) throw new ApiError(404, "not_found");
  const go = (path: string) => new Response(null, { status: 302, headers: { Location: path, "Cache-Control": "no-store" } });

  const jar = await cookies();
  const saved = jar.get(ATTEMPT_COOKIE)?.value;
  jar.set(ATTEMPT_COOKIE, "", { path: "/api/auth/google", maxAge: 0 });
  const attempt = saved ? (JSON.parse(saved) as Attempt) : null;
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") ?? "";
  if (!attempt || !code || !safeEqual(state, attempt.state)) return go(`/${attempt?.locale ?? "ar"}/login?error=google`);

  const person = await identify(code, attempt).catch(() => null);
  if (!person) return go(`/${attempt.locale}/login?error=google`);
  await db
    .insert(profiles)
    .values({ googleSub: person.sub, fullName: person.name?.slice(0, 80) ?? "", locale: attempt.locale })
    .onConflictDoNothing();
  const [profile] = await db.select().from(profiles).where(eq(profiles.googleSub, person.sub));
  await createSession(profile.id);
  return go(
    profile.consentAcceptedAt
      ? (attempt.next ?? `/${attempt.locale}/me`)
      : `/${attempt.locale}/welcome${attempt.next ? `?next=${encodeURIComponent(attempt.next)}` : ""}`,
  );
});
