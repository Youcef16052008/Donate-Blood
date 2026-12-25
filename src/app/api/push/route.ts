import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { requireMember, requireViewer } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { getVapid } from "@/server/settings";

export const GET = route(async () => ({ publicKey: (await getVapid()).publicKey }));

export const POST = route(async (req) => {
  const viewer = await requireMember();
  const sub = z
    .object({ endpoint: z.url().startsWith("https://"), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) })
    .parse(await readJson(req));
  const row = { userId: viewer.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth };
  await db.insert(pushSubscriptions).values(row).onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: row });
  return { ok: true };
});

export const DELETE = route(async (req) => {
  const viewer = await requireViewer();
  const { endpoint } = z.object({ endpoint: z.string() }).parse(await readJson(req));
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, viewer.id)));
  return { ok: true };
});
