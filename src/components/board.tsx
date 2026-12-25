"use client";

import Link from "next/link";
import { useState } from "react";
import { BOARD, pad2 } from "@/lib/geo";
import { pick } from "@/lib/locale";
import type { WilayaView } from "@/lib/types";
import { useApp } from "./providers";

export type Tile = { tone: "crimson" | "honey" | "teal" | "none"; text: string };

const TONE = {
  crimson: "bg-crimson text-white hover:bg-crimson-deep",
  honey: "bg-honey text-ink hover:brightness-95",
  teal: "bg-teal text-white hover:bg-teal-deep",
  none: "bg-mint text-teal hover:bg-mint-2",
};

const copy = {
  ar: { label: "خريطة الولايات الـ69", hint: "المس ولاية لرؤية التفاصيل" },
  fr: { label: "Carte des 69 wilayas", hint: "Touchez une wilaya pour voir le détail" },
  en: { label: "Carte des 69 wilayas", hint: "Touchez une wilaya pour voir le détail" }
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
  const names = new Map(wilayas.map((w) => [w.id, pick(locale, w.ar, w.fr)]));
  const shown = active ?? selected ?? null;

  return (
    <div>
      <div
        dir="ltr"
        role="group"
        aria-label={copy[locale].label}
        className="grid grid-cols-12 gap-[3px] sm:gap-1"
        onPointerLeave={() => setActive(null)}
      >
        {BOARD.flat().map((id, i) => {
          if (!id) return <span key={`gap-${i}`} aria-hidden="true" />;
          const tile = tiles[id] ?? { tone: "none" as const, text: "" };
          const props = {
            "aria-label": `${pad2(id)} ${names.get(id)}. ${tile.text}`,
            onPointerEnter: () => setActive(id),
            onFocus: () => setActive(id),
            className: `num grid aspect-square place-items-center rounded-md text-[12px] font-bold leading-none transition-[background-color,box-shadow] sm:rounded-lg sm:text-[13px] ${TONE[tile.tone]} ${
              selected === id ? "shadow-[0_0_0_2px_#fff,0_0_0_4.5px_var(--color-ink)]" : ""
            }`,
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
      <p className="mt-4 min-h-7 font-semibold">
        {shown ? (
          <>
            <bdi className="num">{pad2(shown)}</bdi> {names.get(shown)}
            <span className="font-normal text-ink-2">
              {locale === "ar" ? "، " : ", "}
              {tiles[shown]?.text}
            </span>
          </>
        ) : (
          <span className="font-normal text-ink-3">{copy[locale].hint}</span>
        )}
      </p>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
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
