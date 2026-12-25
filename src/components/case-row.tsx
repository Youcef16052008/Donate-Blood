"use client";

import Link from "next/link";
import { common } from "@/i18n/common";
import { canGive, showType } from "@/lib/blood";
import { pad2 } from "@/lib/geo";
import { pick, type Locale } from "@/lib/locale";
import { timeAgo } from "@/lib/time";
import type { CaseView } from "@/lib/types";
import { BagRack, TypeMark } from "./bag";
import { useApp } from "./providers";
import { TrustBadge } from "./ui";

const copy = {
  ar: { of: "من", missing: "ينقص", covered: "كل الأكياس مغطّاة", match: "زمرتك متوافقة", away: "يبعد" },
  fr: { of: "sur", missing: "Il manque", covered: "Toutes les poches sont couvertes", match: "Votre groupe convient", away: "à" },
  en: { of: "sur", missing: "Il manque", covered: "Toutes les poches sont couvertes", match: "Votre groupe convient", away: "à" }
};

/** The one sentence that matters: how many bags are still missing. */
export function missingText(locale: Locale, c: Pick<CaseView, "bagsNeeded" | "bagsPledged">) {
  const t = copy[locale];
  const missing = Math.max(0, c.bagsNeeded - c.bagsPledged);
  return missing ? `${t.missing} ${common[locale].bags(missing)} ${t.of} ${c.bagsNeeded}` : t.covered;
}

export function Plate({ id, name, className = "" }: { id: number; name: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="num rounded-[5px] bg-ink px-1.5 py-0.5 text-xs font-bold leading-none text-white">{pad2(id)}</span>
      {name}
    </span>
  );
}

export function ComponentTag({ component }: { component: CaseView["component"] }) {
  const { locale } = useApp();
  if (component === "whole_blood") return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-semibold ${
        component === "platelets" ? "bg-mint text-teal-deep ring-1 ring-inset ring-honey" : "bg-honey-soft text-honey-ink"
      }`}
    >
      {component === "platelets" && <span aria-hidden="true" className="size-2 rounded-full bg-honey" />}
      {common[locale].component[component]}
    </span>
  );
}

export function CaseRow({ c, km }: { c: CaseView; km?: number }) {
  const { locale, viewer, now } = useApp();
  const t = copy[locale];
  const covered = c.bagsPledged >= c.bagsNeeded;
  const match = viewer?.bloodType && canGive(viewer.bloodType, c.bloodType, c.component);
  return (
    <li className="group relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3.5 py-5 sm:gap-x-6 md:grid-cols-[auto_minmax(0,1fr)_15.5rem] md:items-center">
      <TypeMark type={c.bloodType} solid={c.verification === "verified"} width={58} />
      <div className="min-w-0">
        <h3 className="font-sans text-[1.08rem] font-semibold !leading-snug">
          <Link
            href={`/${locale}/urgent/${c.id}`}
            aria-label={`${showType(c.bloodType)}, ${pick(locale, c.placeAr, c.placeFr)}, ${missingText(locale, c)}`}
            className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-crimson"
          >
            {pick(locale, c.placeAr, c.placeFr)}
          </Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-ink-2">
          <Plate id={c.wilayaId} name={pick(locale, c.wilayaAr, c.wilayaFr)} />
          <span>{timeAgo(c.createdAt, now, locale)}</span>
          {km !== undefined && km > 0 && <span>{`${t.away} ${common[locale].km(km)}`}</span>}
          <ComponentTag component={c.component} />
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          <TrustBadge verified={c.verification === "verified"} by={pick(locale, c.verifiedByAr, c.verifiedByFr)} />
          {match && <span className="text-sm font-semibold text-crimson">{t.match}</span>}
        </p>
      </div>
      <div className="col-span-2 md:col-span-1">
        <BagRack needed={c.bagsNeeded} pledged={c.bagsPledged} completed={c.bagsCompleted} width={25} />
        <p className={`mt-2 font-semibold ${covered ? "text-teal" : "text-crimson"}`}>{missingText(locale, c)}</p>
      </div>
    </li>
  );
}
