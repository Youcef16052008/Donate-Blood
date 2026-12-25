"use client";

import { Check, MessageCircle, UserX } from "lucide-react";
import { useState } from "react";
import { common } from "@/i18n/common";
import { showType } from "@/lib/blood";
import { api } from "@/lib/offline";
import { timeAgo } from "@/lib/time";
import type { PledgeView } from "@/lib/types";
import { useApp } from "./providers";
import { Thread } from "./thread";

const copy = {
  ar: {
    gave: "تبرّع",
    absent: "لم يأتِ",
    message: "رسالة",
    thanks: "سُجّل التبرّع. أوقفنا تنبيهات المتبرّع إلى أن يصبح جاهزًا.",
    freed: "تحرّر الكيس لمتبرّع آخر.",
  },
  fr: {
    gave: "A donné",
    absent: "Pas venu",
    message: "Message",
    thanks: "Don enregistré. Les alertes du donneur sont en pause.",
    freed: "La poche est de nouveau disponible.",
  },
  en: {
    gave: "A donné",
    absent: "Pas venu",
    message: "Message",
    thanks: "Don enregistré. Les alertes du donneur sont en pause.",
    freed: "La poche est de nouveau disponible.",
  }
};

/** Who is coming, first names only. Confirming here is what fills a bag for good. */
export function DonorList({
  caseId,
  pledges,
  onChange,
  chat,
}: {
  caseId: string;
  pledges: PledgeView[];
  onChange: () => void;
  chat?: boolean;
}) {
  const { locale, now, say, fail } = useApp();
  const t = copy[locale];
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function settle(p: PledgeView, outcome: "completed" | "cancelled") {
    setBusy(p.id);
    try {
      await api(`/api/pledges/${p.id}`, { body: { outcome } });
      say(outcome === "completed" ? t.thanks : t.freed);
      onChange();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(null);
    }
  }

  return (
    <ul className="divide-y divide-line">
      {pledges.map((p) => (
        <li key={p.id} className="py-3.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="me-auto">
              <span className="font-semibold">{p.donorName}</span>
              {p.donorType && (
                <bdi dir="ltr" className="num ms-2 font-bold text-crimson">
                  {showType(p.donorType)}
                </bdi>
              )}
              <span className="block text-sm text-ink-2">
                {common[locale].pledge[p.status]}
                <span className="ms-3 text-ink-3">{timeAgo(p.updatedAt, now, locale)}</span>
              </span>
            </p>
            {chat && (
              <button
                type="button"
                className="btn btn-line btn-sm"
                aria-expanded={open === p.id}
                onClick={() => setOpen(open === p.id ? null : p.id)}
              >
                <MessageCircle className="size-[18px]" />
                {t.message}
              </button>
            )}
            {(p.status === "on_the_way" || p.status === "arrived") && (
              <>
                <button type="button" className="btn btn-teal btn-sm" disabled={busy === p.id} onClick={() => void settle(p, "completed")}>
                  <Check className="size-[18px]" />
                  {t.gave}
                </button>
                <button type="button" className="btn btn-line btn-sm" disabled={busy === p.id} onClick={() => void settle(p, "cancelled")}>
                  <UserX className="size-[18px]" />
                  {t.absent}
                </button>
              </>
            )}
          </div>
          {open === p.id && (
            <div className="mt-3">
              <Thread caseId={caseId} donorId={p.donorId} owner />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
