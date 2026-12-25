import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { otpCodes, profiles } from "@/db/schema";
import { normalizePhone } from "@/lib/phone";
import { phoneSchema } from "@/lib/validate";
import { createSession } from "@/server/auth";
import { ApiError, readJson, route } from "@/server/http";
import { safeEqual, sign } from "@/server/settings";

const MAX_ATTEMPTS = 5;

export const POST = route(async (req) => {
  const { phone, code } = z.object({ phone: phoneSchema, code: z.string().regex(/^\d{6}$/, "otp_wrong") }).parse(await readJson(req));

  const [otp] = await db
    .select()
    .from(otpCodes)
    .where(and(eq(otpCodes.phone, phone), isNull(otpCodes.consumedAt), gt(otpCodes.expiresAt, new Date())))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);
  if (!otp || otp.attempts >= MAX_ATTEMPTS) throw new ApiError(410, "otp_expired");
  if (!safeEqual(otp.codeHash, await sign(`otp.${phone}.${code}`))) {
    await db
      .update(otpCodes)
      .set({ attempts: sql`${otpCodes.attempts} + 1` })
      .where(eq(otpCodes.id, otp.id));
    throw new ApiError(401, "otp_wrong");
  }
  const [used] = await db
    .update(otpCodes)
    .set({ consumedAt: new Date() })
    .where(and(eq(otpCodes.id, otp.id), isNull(otpCodes.consumedAt)))
    .returning({ id: otpCodes.id });
  if (!used) throw new ApiError(410, "otp_expired");

  await db.insert(profiles).values({ phone }).onConflictDoNothing();
  const [profile] = await db.select().from(profiles).where(eq(profiles.phone, phone));

  // The first administrator is named by the deployment, never through the app.
  const adminPhone = process.env.ADMIN_PHONE && normalizePhone(process.env.ADMIN_PHONE);
  if (adminPhone === phone && profile.role !== "super_admin") {
    await db.update(profiles).set({ role: "super_admin" }).where(eq(profiles.id, profile.id));
  }
  await createSession(profile.id);
  return { onboarded: Boolean(profile.consentAcceptedAt) };
});
