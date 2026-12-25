"use client";

import Link from "next/link";
import { useEffect } from "react";
import { alertText } from "@/i18n/common";
import { api } from "@/lib/offline";
import { timeAgo } from "@/lib/time";
import type { AlertView } from "@/lib/types";
import { useApp } from "./providers";
import { Empty } from "./ui";

const copy = {
  ar: { none: "لا تنبيهات بعد", body: "ينبّهك الرادار عندما يحتاج أحد قريب منك إلى زمرتك.", cta: "الحالات المفتوحة الآن", fresh: "جديد" },
  fr: {
    none: "Aucune alerte",
    body: "Le radar vous prévient quand quelqu'un près de vous a besoin de votre groupe.",
    cta: "Cas ouverts maintenant",
    fresh: "Nouveau",
  },
  en: {
    none: "Aucune alerte",
    body: "Le radar vous prévient quand quelqu'un près de vous a besoin de votre groupe.",
    cta: "Cas ouverts maintenant",
    fresh: "Nouveau",
  }
};

export function Inbox({ alerts }: { alerts: AlertView[] }) {
  const { locale, now } = useApp();
  const t = copy[locale];
  useEffect(() => {
    if (alerts.some((a) => !a.readAt)) void api("/api/alerts", { method: "POST", body: {} }).catch(() => {});
  }, [alerts]);

  if (!alerts.length) {
    return (
      <Empty title={t.none} body={t.body}>
        <Link href={`/${locale}/urgent`} className="btn btn-primary">
          {t.cta}
        </Link>
      </Empty>
    );
  }
  return (
    <ul className="max-w-3xl divide-y divide-line border-t-2 border-ink">
      {alerts.map((a) => {
        const { title, body } = alertText(locale, a.kind, a.payload);
        const href = a.caseId ? `/${locale}/urgent/${a.caseId}` : a.kind === "org_approved" ? `/${locale}/desk` : `/${locale}/urgent`;
        return (
          <li key={a.id}>
            <Link href={href} className="group flex items-start gap-4 py-4">
              <span
                className={`mt-2.5 size-2.5 shrink-0 rounded-full ${a.readAt ? "bg-line" : "bg-crimson"}`}
                aria-label={a.readAt ? undefined : t.fresh}
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className={`text-lg group-hover:text-crimson ${a.readAt ? "font-medium" : "font-bold"}`}>{title}</span>
                  <span className="text-sm text-ink-3">{timeAgo(a.createdAt, now, locale)}</span>
                </span>
                <span className="block text-ink-2" dir="auto">
                  {body}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
