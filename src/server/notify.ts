import { eq, inArray } from "drizzle-orm";
import { sendNotification } from "web-push";
import { db } from "@/db";
import { alerts, profiles, pushSubscriptions, type AlertPayload } from "@/db/schema";
import { alertText } from "@/i18n/common";
import { isLocale } from "@/lib/locale";
import { getVapid } from "./settings";

type AlertKind = (typeof alerts.$inferInsert)["kind"];

/** Sends to every device of these people. Dead subscriptions are removed as we find them. */
export async function pushTo(userIds: string[], kind: AlertKind, payload: AlertPayload, caseId?: string | null) {
  if (!userIds.length) return;
  const devices = await db
    .select({
      id: pushSubscriptions.id,
      endpoint: pushSubscriptions.endpoint,
      p256dh: pushSubscriptions.p256dh,
      auth: pushSubscriptions.auth,
      locale: profiles.locale,
    })
    .from(pushSubscriptions)
    .innerJoin(profiles, eq(profiles.id, pushSubscriptions.userId))
    .where(inArray(pushSubscriptions.userId, userIds));
  if (!devices.length) return;

  const vapidDetails = { subject: process.env.VAPID_SUBJECT ?? "mailto:contact@hayatdz.org", ...(await getVapid()) };
  await Promise.allSettled(
    devices.map(async (d) => {
      const locale = isLocale(d.locale) ? d.locale : "ar";
      const body = JSON.stringify({
        ...alertText(locale, kind, payload),
        url: caseId ? `/${locale}/urgent/${caseId}` : `/${locale}/alerts`,
        tag: caseId ? `case-${caseId}` : kind,
        dir: locale === "ar" ? "rtl" : "ltr",
        lang: locale,
      });
      try {
        await sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, body, {
          vapidDetails,
          TTL: 60 * 60 * 6,
          urgency: kind === "case_match" ? "high" : "normal",
        });
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, d.id));
      }
    }),
  );
}

/** Writes to the in-app inbox, then pushes without holding up the request. */
export async function notify(userIds: string[], kind: AlertKind, payload: AlertPayload = {}, caseId?: string | null) {
  const unique = [...new Set(userIds)];
  if (!unique.length) return;
  await db
    .insert(alerts)
    .values(unique.map((userId) => ({ userId, kind, payload, caseId: caseId ?? null })))
    .onConflictDoNothing();
  void pushTo(unique, kind, payload, caseId).catch((e) => console.error("[push]", e));
}
