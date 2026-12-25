import { randomInt } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { otpCodes } from "@/db/schema";
import { phoneSchema } from "@/lib/validate";
import { ApiError, ipHash, readJson, route } from "@/server/http";
import { sign } from "@/server/settings";
import { sendSms } from "@/server/sms";

export const POST = route(async (req) => {
  const { phone } = z.object({ phone: phoneSchema }).parse(await readJson(req));
  const ip = ipHash(req);
  const recent = (minutes: number) => gt(otpCodes.createdAt, new Date(Date.now() - minutes * 60_000));
  const count = sql<number>`count(*)::int`;
  const [[byPhone], [byIp]] = await Promise.all([
    db
      .select({ n: count })
      .from(otpCodes)
      .where(and(eq(otpCodes.phone, phone), recent(10))),
    db
      .select({ n: count })
      .from(otpCodes)
      .where(and(eq(otpCodes.ipHash, ip), recent(60))),
  ]);
  if (byPhone.n >= 3 || byIp.n >= 20) throw new ApiError(429, "otp_rate");

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.insert(otpCodes).values({
    phone,
    codeHash: await sign(`otp.${phone}.${code}`),
    ipHash: ip,
    expiresAt: new Date(Date.now() + 5 * 60_000),
  });
  const sent = await sendSms(phone, `HayatDZ: ${code} هو رمز الدخول. Votre code de connexion. لا تشاركه مع أحد.`);
  // Only the dev-only mock provider exposes the code on screen.
  return { sent: true, ...(sent.preview ? { demoCode: code } : {}) };
});
