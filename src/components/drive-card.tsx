import { MapPin } from "lucide-react";
import Link from "next/link";
import { pick, type Locale } from "@/lib/locale";
import { dayNumber, fmtTime, monthName, weekdayName } from "@/lib/time";
import type { DriveView } from "@/lib/types";

const copy = {
  ar: { joined: (n: number, of: number) => `${n} من ${of} مسجّلون`, from: "من", to: "إلى", comma: "،" },
  fr: { joined: (n: number, of: number) => `${n} inscrits sur ${of}`, from: "de", to: "à", comma: "," },
  en: { joined: (n: number, of: number) => `${n} inscrits sur ${of}`, from: "de", to: "à", comma: "," }
};

export function DriveCard({ d, locale }: { d: DriveView; locale: Locale }) {
  const t = copy[locale];
  const share = Math.min(100, Math.round((d.registered / d.target) * 100));
  return (
    <li className="group relative grid grid-cols-[4.9rem_minmax(0,1fr)] gap-x-5 py-5">
      <div className="self-start rounded-2xl bg-mint px-1 py-3 text-center text-teal-deep">
        <p className="num text-3xl font-bold leading-none">{dayNumber(d.startsAt)}</p>
        <p className="mt-1.5 text-sm font-semibold leading-tight">{monthName(d.startsAt, locale)}</p>
      </div>
      <div className="min-w-0">
        <h3 className="font-sans text-[1.08rem] font-semibold !leading-snug">
          <Link href={`/${locale}/drives/${d.id}`} className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-teal">
            {pick(locale, d.titleAr, d.titleFr)}
          </Link>
        </h3>
        <p className="mt-0.5 text-ink-2">{pick(locale, d.orgAr, d.orgFr)}</p>
        <p className="mt-1 flex flex-wrap gap-x-4 text-[15px] text-ink-2">
          <span>
            {weekdayName(d.startsAt, locale)}
            {t.comma} {t.from} <bdi>{fmtTime(d.startsAt)}</bdi> {t.to} <bdi>{fmtTime(d.endsAt)}</bdi>
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-4" aria-hidden="true" />
            {pick(locale, d.wilayaAr, d.wilayaFr)}
          </span>
        </p>
        <div className="mt-3 flex items-center gap-3">
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-mint" aria-hidden="true">
            <span className="block h-full rounded-full bg-teal-soft" style={{ width: `${share}%` }} />
          </span>
          <span className="shrink-0 text-sm font-medium text-ink-2">{t.joined(d.registered, d.target)}</span>
        </div>
      </div>
    </li>
  );
}
