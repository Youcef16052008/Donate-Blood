"use client";

import { Clock, LocateFixed, Navigation, Phone, ShieldCheck } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { common } from "@/i18n/common";
import { BLOOD_TYPES, showType, type StockLevel } from "@/lib/blood";
import { directionsUrl, distanceKm, pad2, type LatLng } from "@/lib/geo";
import { hasHours, isOpen, rangesFor } from "@/lib/hours";
import { pick, type Locale } from "@/lib/locale";
import { api, quietly, usePoll } from "@/lib/offline";
import { showPhone } from "@/lib/phone";
import type { Season } from "@/lib/season";
import { timeAgo } from "@/lib/time";
import type { CentreView, WilayaView } from "@/lib/types";
import { Bag } from "./bag";
import { WilayaBoard, type Tile } from "./board";
import { useApp } from "./providers";
import { Segmented, Spinner, WilayaSelect } from "./ui";

const copy = {
  ar: {
    near: "الأقرب إليّ",
    nearTitle: "الأقرب إليك",
    locating: "نحدّد موقعك",
    denied: "لم نتمكن من تحديد موقعك. اختر ولايتك من القائمة.",
    kinds: { all: "الكل", cts: "مراكز نقل الدم", hospital: "المستشفيات" },
    count: (n: number) => (n === 1 ? "مكان واحد" : n === 2 ? "مكانان" : n <= 10 ? `${n} أماكن` : `${n} مكانًا`),
    none: (w: string) => `لم نُدرج بعد مركزًا في ${w}. هذه أقرب المراكز إليها.`,
    openNow: "مفتوح الآن",
    closedNow: "مغلق الآن",
    always: "مفتوح ليلًا ونهارًا",
    unknown: "المواعيد غير مؤكدة. اتصل قبل أن تتنقّل.",
    ramadan: "توقيت رمضان",
    unverified: "من الدليل العام، لم يؤكده المركز بعد",
    updated: "حُدّث المخزون",
    route: "الطريق",
    call: "اتصل",
    noStock: "لا بيانات مخزون من هذا المركز بعد.",
    stockTitle: "مخزون الدم",
    tile: { crimson: "نقص حرج", honey: "مخزون منخفض", teal: "مخزون مستقر", none: "لا بيانات مخزون بعد" },
  },
  fr: {
    near: "Près de moi",
    nearTitle: "Les plus proches de vous",
    locating: "Localisation",
    denied: "Position introuvable. Choisissez votre wilaya dans la liste.",
    kinds: { all: "Tout", cts: "Centres de transfusion", hospital: "Hôpitaux" },
    count: (n: number) => `${n} lieu${n > 1 ? "x" : ""}`,
    none: (w: string) => `Aucun centre référencé à ${w} pour l'instant. Voici les plus proches.`,
    openNow: "Ouvert maintenant",
    closedNow: "Fermé maintenant",
    always: "Ouvert jour et nuit",
    unknown: "Horaires non confirmés. Appelez avant de vous déplacer.",
    ramadan: "Horaires du Ramadan",
    unverified: "Annuaire public, pas encore confirmé par le centre",
    updated: "Stock mis à jour",
    route: "Itinéraire",
    call: "Appeler",
    noStock: "Pas encore de données de stock pour ce centre.",
    stockTitle: "Stock de sang",
    tile: { crimson: "Pénurie critique", honey: "Stock faible", teal: "Stock stable", none: "Pas encore de données" },
  },
  en: {
    near: "Près de moi",
    nearTitle: "Les plus proches de vous",
    locating: "Localisation",
    denied: "Position introuvable. Choisissez votre wilaya dans la liste.",
    kinds: { all: "Tout", cts: "Centres de transfusion", hospital: "Hôpitaux" },
    count: (n: number) => `${n} lieu${n > 1 ? "x" : ""}`,
    none: (w: string) => `Aucun centre référencé à ${w} pour l'instant. Voici les plus proches.`,
    openNow: "Ouvert maintenant",
    closedNow: "Fermé maintenant",
    always: "Ouvert jour et nuit",
    unknown: "Horaires non confirmés. Appelez avant de vous déplacer.",
    ramadan: "Horaires du Ramadan",
    unverified: "Annuaire public, pas encore confirmé par le centre",
    updated: "Stock mis à jour",
    route: "Itinéraire",
    call: "Appeler",
    noStock: "Pas encore de données de stock pour ce centre.",
    stockTitle: "Stock de sang",
    tile: { crimson: "Pénurie critique", honey: "Stock faible", teal: "Stock stable", none: "Pas encore de données" },
  }
};

export function StockGauge({ stock, locale }: { stock: CentreView["stock"]; locale: Locale }) {
  return (
    <ul dir="ltr" className="grid grid-cols-8 gap-1">
      {BLOOD_TYPES.map((b) => {
        const level = stock[b];
        return (
          <li
            key={b}
            className="flex flex-col items-center gap-1.5"
            aria-label={`${showType(b)}: ${level ? common[locale].stock[level] : "?"}`}
          >
            {level ? <Bag level={level} width={27} /> : <span className="h-9 w-[27px] rounded-md bg-line" />}
            <span className="num text-[13px] font-bold">{showType(b)}</span>
          </li>
        );
      })}
    </ul>
  );
}

function CentreCard({ c, km, season }: { c: CentreView; km?: number; season: Season }) {
  const { locale, now } = useApp();
  const t = copy[locale];
  const date = new Date(now);
  const open = isOpen(c.hours, season, date);
  const ranges = rangesFor(c.hours, season, date);
  const hasStock = Object.keys(c.stock).length > 0;
  return (
    <li className="py-7">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-72">
          <h3 className="font-sans text-lg font-semibold !leading-snug">{pick(locale, c.nameAr, c.nameFr)}</h3>
          <p className="mt-1 flex flex-wrap gap-x-4 text-ink-2">
            <span>{common[locale].facility[c.kind]}</span>
            {c.communeFr && <span>{pick(locale, c.communeAr, c.communeFr)}</span>}
            {km !== undefined && <span className="font-semibold text-ink">{common[locale].km(Math.max(1, Math.round(km)))}</span>}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
            {open === null ? (
              <span className="text-ink-3">{t.unknown}</span>
            ) : (
              <>
                <span className={`font-semibold ${open ? "text-teal" : "text-ink-2"}`}>
                  {c.hours.always ? t.always : open ? t.openNow : t.closedNow}
                </span>
                {!c.hours.always && hasHours(c.hours) && (
                  <span className="inline-flex items-center gap-1.5 text-ink-2">
                    <Clock className="size-4" aria-hidden="true" />
                    <bdi dir="ltr">{ranges.map(([a, b]) => `${a}–${b}`).join("  ")}</bdi>
                    {season === "ramadan" && <span className="font-medium text-teal">{t.ramadan}</span>}
                  </span>
                )}
              </>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <a href={directionsUrl(c)} target="_blank" rel="noopener noreferrer" className="btn btn-soft btn-sm">
            <Navigation className="size-[18px]" aria-hidden="true" />
            {t.route}
          </a>
          {c.phone && (
            <a href={`tel:${c.phone}`} className="btn btn-line btn-sm" aria-label={`${t.call} ${showPhone(c.phone)}`}>
              <Phone className="size-[18px]" aria-hidden="true" />
              <bdi dir="ltr" className="num max-sm:sr-only">
                {showPhone(c.phone)}
              </bdi>
              <span className="sm:hidden">{t.call}</span>
            </a>
          )}
        </div>
      </div>
      {c.verified ? (
        <div className="mt-5 max-w-lg">
          {hasStock ? <StockGauge stock={c.stock} locale={locale} /> : <p className="text-ink-3">{t.noStock}</p>}
          <p className="mt-3 flex flex-wrap items-center gap-x-4 text-sm text-ink-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-teal">
              <ShieldCheck className="size-4" aria-hidden="true" />
              {common[locale].verified}
            </span>
            {c.stockUpdatedAt && (
              <span>
                {t.updated} {timeAgo(c.stockUpdatedAt, now, locale)}
              </span>
            )}
          </p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-ink-3">{t.unverified}</p>
      )}
    </li>
  );
}

const severity = (stock: CentreView["stock"][]): Tile["tone"] => {
  const levels = stock.flatMap((s) => Object.values(s) as StockLevel[]);
  if (!levels.length) return "none";
  const share = (l: StockLevel) => levels.filter((x) => x === l).length / levels.length;
  if (share("critical") >= 0.25) return "crimson";
  return share("critical") + share("low") >= 0.4 ? "honey" : "teal";
};

export function Centres({
  initial,
  wilayas,
  season,
  start,
}: {
  initial: CentreView[];
  wilayas: WilayaView[];
  season: Season;
  start: number;
}) {
  const { locale, say } = useApp();
  const t = copy[locale];
  const [centres, setCentres] = useState(initial);
  const [selected, setSelected] = useState(start);
  const [me, setMe] = useState<LatLng | null>(null);
  const [finding, setFinding] = useState(false);
  const [kind, setKind] = useState<"all" | "cts" | "hospital">("all");

  const refresh = useCallback(async () => {
    try {
      const r = await api<{ centres: CentreView[] }>("/api/centres");
      setCentres(r.centres);
      await quietly((db) => db.centres.bulkPut(r.centres), undefined);
    } catch {
      const saved = await quietly((db) => db.centres.toArray(), [] as CentreView[]);
      if (saved.length) setCentres(saved);
    }
  }, []);
  usePoll(refresh, 60_000);

  const wilaya = wilayas.find((w) => w.id === selected)!;
  const name = pick(locale, wilaya.ar, wilaya.fr);
  const fits = useCallback((c: CentreView) => kind === "all" || (kind === "cts") === (c.kind === "cts"), [kind]);
  const { list, fallback } = useMemo(() => {
    const byDistance = (from: LatLng) =>
      centres
        .filter(fits)
        .map((c) => ({ c, km: distanceKm(from, c) }))
        .sort((a, b) => a.km - b.km);
    if (me) return { list: byDistance(me).slice(0, 12), fallback: false };
    const local = centres.filter((c) => c.wilayaId === selected && fits(c)).map((c) => ({ c, km: undefined }));
    return local.length ? { list: local, fallback: false } : { list: byDistance(wilaya).slice(0, 4), fallback: true };
  }, [centres, me, selected, fits, wilaya]);

  const tiles = useMemo(
    () =>
      Object.fromEntries(
        wilayas.map((w) => {
          const tone = severity(centres.filter((c) => c.wilayaId === w.id).map((c) => c.stock));
          return [w.id, { tone, text: t.tile[tone] }];
        }),
      ),
    [centres, wilayas, t],
  );

  function locate() {
    if (!navigator.geolocation) return say(t.denied, "bad");
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setMe({ lat: p.coords.latitude, lng: p.coords.longitude });
        setFinding(false);
      },
      () => {
        setFinding(false);
        say(t.denied, "bad");
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[25rem_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="mb-5 flex gap-2">
          <WilayaSelect
            wilayas={wilayas}
            aria-label={common[locale].wilaya}
            value={selected}
            onChange={(e) => {
              setSelected(Number(e.target.value));
              setMe(null);
            }}
          />
          <button type="button" className="btn btn-soft shrink-0 whitespace-nowrap" onClick={locate} disabled={finding}>
            {finding ? <Spinner /> : <LocateFixed className="size-5" aria-hidden="true" />}
            {finding ? t.locating : t.near}
          </button>
        </div>
        <WilayaBoard
          wilayas={wilayas}
          tiles={tiles}
          selected={me ? null : selected}
          onSelect={(id) => {
            setSelected(id);
            setMe(null);
            if (window.innerWidth < 1024) document.getElementById("centre-list")?.scrollIntoView({ behavior: "smooth" });
          }}
          legend={(["crimson", "honey", "teal", "none"] as const).map((tone) => ({ tone, label: t.tile[tone] }))}
        />
      </div>
      <div id="centre-list" className="scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b-2 border-ink pb-3">
          <h2 className="text-2xl">
            {me ? (
              t.nearTitle
            ) : (
              <>
                <bdi className="num">{pad2(selected)}</bdi> {name}
              </>
            )}
            {!fallback && <span className="ms-3 font-sans text-base font-normal text-ink-3">{t.count(list.length)}</span>}
          </h2>
          <Segmented
            label={t.stockTitle}
            value={kind}
            onChange={setKind}
            options={(["all", "cts", "hospital"] as const).map((k) => ({ value: k, label: t.kinds[k] }))}
          />
        </div>
        {fallback && <p className="mt-5 rounded-2xl bg-mint px-5 py-4 font-medium text-teal-deep">{t.none(name)}</p>}
        <ul className="divide-y divide-line">
          {list.map(({ c, km }) => (
            <CentreCard key={c.id} c={c} km={km} season={season} />
          ))}
        </ul>
      </div>
    </div>
  );
}
