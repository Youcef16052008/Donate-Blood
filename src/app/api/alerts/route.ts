import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { getViewer, requireViewer } from "@/server/auth";
import { route } from "@/server/http";
import { inbox } from "@/server/stats";

export const GET = route(async (req) => {
  if (req.nextUrl.searchParams.has("count")) return { unread: (await getViewer())?.unread ?? 0 };
  return { alerts: await inbox((await requireViewer()).id) };
});

/** Marks everything as read. */
export const POST = route(async () => {
  const { id } = await requireViewer();
  await db
    .update(alerts)
    .set({ readAt: new Date() })
    .where(and(eq(alerts.userId, id), isNull(alerts.readAt)));
  return { ok: true };
});
