import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { generateVAPIDKeys } from "web-push";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { seasonOf, type Season } from "@/lib/season";

/**
 * Demo mode is strictly opt-in and never allowed in production: sample data,
 * on-screen OTP previews and one-tap sample accounts require both
 * ENABLE_DEMO_AUTH=true and NODE_ENV !== "production".
 */
export const isDemoMode = () => process.env.ENABLE_DEMO_AUTH === "true" && process.env.NODE_ENV !== "production";

export async function getSetting<T>(key: string): Promise<T | null> {
  const [row] = await db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, key));
  return (row?.value as T | undefined) ?? null;
}

/** Passing null clears the setting. */
export async function setSetting(key: string, value: unknown) {
  if (value === null) {
    await db.delete(appSettings).where(eq(appSettings.key, key));
    return;
  }
  await db
    .insert(appSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: new Date() } });
}

/** Creates the value once, even if two processes boot at the same time. */
async function settingOnce<T>(key: string, create: () => T): Promise<T> {
  const existing = await getSetting<T>(key);
  if (existing !== null) return existing;
  await db.insert(appSettings).values({ key, value: create() }).onConflictDoNothing();
  return (await getSetting<T>(key)) as T;
}

let secret: Promise<string> | undefined;
export function getSecret() {
  secret ??= process.env.SESSION_SECRET
    ? Promise.resolve(process.env.SESSION_SECRET)
    : settingOnce("session_secret", () => randomBytes(32).toString("hex"));
  return secret;
}

export async function sign(message: string) {
  return createHmac("sha256", await getSecret())
    .update(message)
    .digest("base64url");
}
export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

type Vapid = { publicKey: string; privateKey: string };
let vapid: Promise<Vapid> | undefined;
export function getVapid(): Promise<Vapid> {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = process.env;
  vapid ??= publicKey && privateKey ? Promise.resolve({ publicKey, privateKey }) : settingOnce("vapid_keys", () => generateVAPIDKeys());
  return vapid;
}

export async function currentSeason(now = new Date()): Promise<{ season: Season; override: Season | null }> {
  const override = await getSetting<Season>("season_override");
  return { season: override ?? seasonOf(now), override };
}
