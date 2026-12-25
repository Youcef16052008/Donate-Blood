"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { common } from "@/i18n/common";
import { BLOOD_TYPES, canGive, COMPONENTS, showType, type BloodComponent, type BloodType } from "@/lib/blood";
import { distanceKm } from "@/lib/geo";
import { pick } from "@/lib/locale";
import { api, quietly, usePoll } from "@/lib/offline";
import { fmtTime } from "@/lib/time";
import type { CaseView, WilayaView } from "@/lib/types";
import { CaseRow } from "./case-row";
import { useApp } from "./providers";
import { Empty, WilayaSelect } from "./ui";

const copy = {
  ar: {
    mine: "زمرتي",
    any: "كل الزمر",
    all: "الكل",
    verified: "الموثّقة فقط",
    open: (n: number) =>
      n === 0
        ? "لا حالات مفتوحة"
        : n === 1
          ? "حالة واحدة مفتوحة"
          : n === 2
            ? "حالتان مفتوحتان"
            : n <= 10
              ? `${n} حالات مفتوحة`
              : `${n} حالة مفتوحة`,
    updated: "آخر تحديث",
    saved: "نسخة محفوظة",
    none: "لا أحد ينتظر هنا الآن",
    noneBody: "هذا خبر جيد. وسّع البحث إلى ولايات أخرى، أو فعّل التنبيهات لنخبرك عند أول حاجة.",
    nearTitle: (w: string) => `لا حالات في ${w} الآن. هؤلاء هم الأقرب إليك`,
    reset: "كل الولايات",
    alerts: "نبّهني عند الحاجة",
    from: {
      covered: "الحمد لله، تم توفير الدم لهذه الحالة، شكرًا لك. هؤلاء من الولاية نفسها أو من الولايات المجاورة ما زالوا بحاجة إليك.",
      closed: "الحمد لله، لم تعد هذه الحالة مفتوحة. هؤلاء من الولاية نفسها أو من الولايات المجاورة ما زالوا بحاجة إليك.",
    },
    filters: "تصفية الحالات",
  },
  fr: {
    mine: "Mon groupe",
    any: "Tous les groupes",
    all: "Tout",
    verified: "Vérifiés seulement",
    open: (n: number) => (n === 0 ? "Aucun cas ouvert" : `${n} cas ouvert${n > 1 ? "s" : ""}`),
    updated: "Mis à jour à",
    saved: "Copie enregistrée de",
    none: "Personne n'attend ici pour le moment",
    noneBody: "C'est une bonne nouvelle. Élargissez à d'autres wilayas, ou activez les alertes pour être prévenu au premier besoin.",
    nearTitle: (w: string) => `Aucun cas à ${w}. Voici les plus proches de vous`,
    reset: "Toutes les wilayas",
    alerts: "Me prévenir",
    from: {
      covered: "Alhamdulillah, ce cas est couvert, merci. Ces patients de la même wilaya ou des wilayas voisines ont encore besoin de vous.",
      closed: "Alhamdulillah, ce cas n'est plus ouvert. Ces patients de la même wilaya ou des wilayas voisines ont encore besoin de vous.",
    },
    filters: "Filtrer les cas",
  },
  en: {
    mine: "Mon groupe",
    any: "Tous les groupes",
    all: "Tout",
    verified: "Vérifiés seulement",
    open: (n: number) => (n === 0 ? "Aucun cas ouvert" : `${n} cas ouvert${n > 1 ? "s" : ""}`),
    updated: "Mis à jour à",
    saved: "Copie enregistrée de",
    none: "Personne n'attend ici pour le moment",
    noneBody: "C'est une bonne nouvelle. Élargissez à d'autres wilayas, ou activez les alertes pour être prévenu au premier besoin.",
    nearTitle: (w: string) => `Aucun cas à ${w}. Voici les plus proches de vous`,
    reset: "Toutes les wilayas",
    alerts: "Me prévenir",
    from: {
      covered: "Alhamdulillah, ce cas est couvert, merci. Ces patients de la même wilaya ou des wilayas voisines ont encore besoin de vous.",
      closed: "Alhamdulillah, ce cas n'est plus ouvert. Ces patients de la même wilaya ou des wilayas voisines ont encore besoin de vous.",
    },
    filters: "Filtrer les cas",
  }
};

type Filters = { wilaya: number | null; mine: BloodType | null; component: BloodComponent | null; verified: boolean };

const matches = (c: CaseView, f: Filters) =>
  (!f.wilaya || c.wilayaId === f.wilaya) &&
  (!f.component || c.component === f.component) &&
  (!f.verified || c.verification === "verified") &&
  (!f.mine || canGive(f.mine, c.bloodType, c.component));

export function Feed({
  initial,
  initialFilters,
  wilayas,
  from,
  serverNow,
}: {
  initial: CaseView[];
  initialFilters: Filters;
  wilayas: WilayaView[];
  from: "covered" | "closed" | null;
  serverNow: string;
}) {
  const { locale, now } = useApp();
  const t = copy[locale];
  const [all, setAll] = useState(initial);
  const [f, setF] = useState(initialFilters);
  const [syncedAt, setSyncedAt] = useState(serverNow);
  const [stale, setStale] = useState(false);
  const first = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const { cases } = await api<{ cases: CaseView[] }>("/api/cases");
      setAll(cases);
      setSyncedAt(new Date().toISOString());
      setStale(false);
      await quietly(async (db) => {
        await db.transaction("rw", db.cases, db.kv, async () => {
          await db.cases.clear();
          await db.cases.bulkPut(cases);
          await db.kv.put({ key: "cases_at", value: new Date().toISOString() });
        });
      }, undefined);
    } catch {
      const saved = await quietly((db) => db.cases.toArray(), [] as CaseView[]);
      const at = await quietly((db) => db.kv.get("cases_at"), undefined);
      if (saved.length) setAll(saved.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      if (at) setSyncedAt(at.value as string);
      setStale(true);
    }
  }, []);
  usePoll(refresh, 12_000);

  // Keeps the address shareable without asking the server again.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const q = new URLSearchParams();
    if (f.wilaya) q.set("wilaya", String(f.wilaya));
    if (f.mine) q.set("for", f.mine);
    if (f.component) q.set("component", f.component);
    if (f.verified) q.set("verified", "1");
    window.history.replaceState(null, "", `${window.location.pathname}${q.size ? `?${q}` : ""}`);
  }, [f]);

  const open = useMemo(() => all.filter((c) => new Date(c.expiresAt).getTime() > now), [all, now]);
  const shown = useMemo(() => open.filter((c) => matches(c, f)), [open, f]);
  const here = wilayas.find((w) => w.id === f.wilaya);
  const nearby = useMemo(() => {
    if (shown.length || !here) return [];
    return open
      .filter((c) => matches(c, { ...f, wilaya: null }))
      .map((c) => ({ c, km: Math.round(distanceKm(here, c)) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 8);
  }, [open, shown, here, f]);

  return (
    <div>
      {from && (
        <p role="status" className="mb-6 rounded-2xl border border-mint-2 bg-mint px-5 py-4 text-lg font-semibold text-teal-deep">
          <span aria-hidden="true" className="me-2">✦</span>
          {t.from[from]}
        </p>
      )}
      <div role="group" aria-label={t.filters} className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="grid grid-cols-2 gap-3 lg:w-[27rem]">
          <label>
            <span className="mb-1.5 block text-sm font-semibold">{common[locale].wilaya}</span>
            <WilayaSelect
              wilayas={wilayas}
              all={common[locale].allWilayas}
              value={f.wilaya ?? ""}
              onChange={(e) => setF({ ...f, wilaya: Number(e.target.value) || null })}
            />
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-semibold">{t.mine}</span>
            <select className="control" value={f.mine ?? ""} onChange={(e) => setF({ ...f, mine: (e.target.value as BloodType) || null })}>
              <option value="">{t.any}</option>
              {BLOOD_TYPES.map((b) => (
                <option key={b} value={b}>
                  {`\u2066${showType(b)}\u2069`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:flex-wrap lg:overflow-visible">
          <button type="button" className="chip shrink-0" aria-pressed={!f.component} onClick={() => setF({ ...f, component: null })}>
            {t.all}
          </button>
          {COMPONENTS.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip min-h-11 shrink-0 ${c === "platelets" ? "bg-mint text-teal-deep ring-1 ring-inset ring-honey" : ""}`}
              aria-pressed={f.component === c}
              onClick={() => setF({ ...f, component: f.component === c ? null : c })}
            >
              {c === "platelets" && <span aria-hidden="true" className="size-2 rounded-full bg-honey" />}
              {common[locale].component[c]}
            </button>
          ))}
          <button type="button" className="chip shrink-0" aria-pressed={f.verified} onClick={() => setF({ ...f, verified: !f.verified })}>
            {t.verified}
          </button>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b-2 border-ink pb-3">
        <h2 className="text-xl" aria-live="polite">
          {nearby.length && here ? t.nearTitle(pick(locale, here.ar, here.fr)) : t.open(shown.length)}
        </h2>
        <p className={`text-sm ${stale ? "font-semibold text-honey-ink" : "text-ink-3"}`} suppressHydrationWarning>
          {stale ? t.saved : t.updated} <bdi>{fmtTime(syncedAt)}</bdi>
        </p>
      </div>

      {shown.length > 0 && (
        <ul className="divide-y divide-line">
          {shown.map((c) => (
            <CaseRow key={c.id} c={c} />
          ))}
        </ul>
      )}
      {!shown.length && nearby.length > 0 && (
        <ul className="divide-y divide-line">
          {nearby.map(({ c, km }) => (
            <CaseRow key={c.id} c={c} km={km} />
          ))}
        </ul>
      )}
      {!shown.length && !nearby.length && (
        <div className="mt-8">
          <Empty title={t.none} body={t.noneBody}>
            {f.wilaya && (
              <button type="button" className="btn btn-teal" onClick={() => setF({ ...f, wilaya: null })}>
                {t.reset}
              </button>
            )}
            <Link href={`/${locale}/me`} className="btn btn-line bg-white">
              {t.alerts}
            </Link>
          </Empty>
        </div>
      )}
    </div>
  );
}
