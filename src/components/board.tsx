"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BOARD, pad2 } from "@/lib/geo";
import { pick } from "@/lib/locale";
import type { WilayaView } from "@/lib/types";
import { useApp } from "./providers";

export type Tile = { tone: "crimson" | "honey" | "teal" | "none"; text: string };

const TONE = {
  crimson: "bg-crimson text-white hover:bg-crimson-deep",
  honey: "bg-honey text-ink hover:brightness-95",
  teal: "bg-teal text-white hover:bg-teal-deep",
  none: "bg-mint text-teal hover:bg-mint-2 dark:bg-[rgba(15,118,110,0.12)]",
};

const copy = {
  ar: { label: "خريطة ولايات الجزائر 69", hint: "اختر ولاية لرؤية التفاصيل", search: "ابحث عن ولايتك (الاسم أو الرقم)…", clear: "مسح" },
  fr: { label: "Carte des 69 wilayas", hint: "Touchez une wilaya pour voir le détail", search: "Rechercher votre wilaya (nom ou numéro)…", clear: "Effacer" },
  en: { label: "Map of 69 wilayas", hint: "Tap a wilaya to see details", search: "Search your wilaya (name or number)…", clear: "Clear" },
};

/** Algeria as 69 equal tiles, so El Meniaa is as easy to reach as Alger. */
export function WilayaBoard({
  wilayas,
  tiles,
  legend,
  selected,
  onSelect,
  hrefBase,
}: {
  wilayas: WilayaView[];
  tiles: Record<number, Tile>;
  legend: { tone: Tile["tone"]; label: string }[];
  selected?: number | null;
  onSelect?: (id: number) => void;
  hrefBase?: string;
}) {
  const { locale } = useApp();
  const [active, setActive] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const names = useMemo(() => new Map(wilayas.map((w) => [w.id, pick(locale, w.ar, w.fr)])), [wilayas, locale]);
  const shown = active ?? selected ?? null;
  const query = q.trim().toLowerCase();
  const match = (id: number) => {
    if (!query) return true;
    const name = (names.get(id) || "").toLowerCase();
    return String(id).includes(query) || pad2(id).includes(query) || name.includes(query);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="wilaya-search">{copy[locale].search}</label>
        <input
          id="wilaya-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={copy[locale].search}
          className="control max-w-sm !min-h-11"
        />
        {q && (
          <button type="button" className="btn btn-line btn-sm" onClick={() => setQ("")}>{copy[locale].clear}</button>
        )}
      </div>
      <div
        dir="ltr"
        role="group"
        aria-label={copy[locale].label}
        className="grid grid-cols-12 gap-[3px] rounded-2xl border border-line bg-white/70 p-2 sm:gap-1 sm:p-3 dark:bg-transparent"
        onPointerLeave={() => setActive(null)}
      >
        {BOARD.flat().map((id, i) => {
          if (!id) return <span key={`gap-${i}`} aria-hidden="true" className="aspect-square" />;
          const tile = tiles[id] ?? { tone: "none" as const, text: "" };
          const isMatch = match(id);
          const props = {
            "aria-label": `${pad2(id)} ${names.get(id)}. ${tile.text}`,
            onPointerEnter: () => setActive(id),
            onFocus: () => setActive(id),
            className: `num grid aspect-square place-items-center rounded-md text-[11px] font-bold leading-none transition-all duration-200 sm:rounded-lg sm:text-[13px] ${TONE[tile.tone]} ${selected === id ? "shadow-[0_0_0_2px_#fff,0_0_0_4.5px_var(--color-ink)] dark:shadow-[0_0_0_2px_#0b1120,0_0_0_4.5px_#94a3b8]" : ""} ${isMatch ? "opacity-100" : "opacity-25"}`,
          };
          return hrefBase ? (
            <Link key={id} href={`${hrefBase}${id}`} prefetch={false} {...props}>
              {id}
            </Link>
          ) : (
            <button key={id} type="button" aria-pressed={selected === id} onClick={() => onSelect?.(id)} {...props}>
              {id}
            </button>
          );
        })}
      </div>
      <div className="mt-4 min-h-7 rounded-xl bg-rose/50 px-4 py-3 text-sm sm:text-base">
        {shown ? (
          <p className="font-semibold">
            <bdi className="num">{pad2(shown)}</bdi> {names.get(shown)}
            <span className="ms-2 font-normal text-ink-2">
              {locale === "ar" ? "— " : "— "}
              {tiles[shown]?.text}
            </span>
          </p>
        ) : (
          <p className="font-normal text-ink-3">{copy[locale].hint}</p>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
        {legend.map((l) => (
          <li key={l.label} className="flex items-center gap-2">
            <span className={`size-3.5 rounded ${TONE[l.tone].split(" ")[0]}`} aria-hidden="true" />
            {l.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
