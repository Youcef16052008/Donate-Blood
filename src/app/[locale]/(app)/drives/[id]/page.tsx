import { Clock, MapPin, Navigation, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bag } from "@/components/bag";
import { ShareButton } from "@/components/share";
import { Ticket } from "@/components/ticket";
import { common } from "@/i18n/common";
import { directionsUrl } from "@/lib/geo";
import { isLocale, pick } from "@/lib/locale";
import { fmtDate, fmtTime } from "@/lib/time";
import { uuidSchema } from "@/lib/validate";
import { getViewer } from "@/server/auth";
import { getDrive, myTicket } from "@/server/drives";

const copy = {
  ar: {
    back: "كل الحملات",
    by: "تنظّمها",
    from: "من",
    to: "إلى",
    joined: (n: string, of: number) => `سجّل ${n} حتى الآن. الهدف ${of}.`,
    first: (of: number) => `كن أول المسجّلين. الهدف ${of}.`,
    route: "الطريق",
    prepare: "قبل أن تأتي",
    tips: ["نم جيدًا، وكُل وجبة خفيفة، واشرب ماءً", "أحضر بطاقة هويتك", "ارتدِ كمًّا يسهل رفعه"],
    check: "لست متأكدًا؟ خمسة أسئلة تكفي",
  },
  fr: {
    back: "Toutes les collectes",
    by: "Organisée par",
    from: "de",
    to: "à",
    joined: (n: string, of: number) => `Déjà ${n}. Objectif : ${of}.`,
    first: (of: number) => `Soyez le premier inscrit. Objectif : ${of}.`,
    route: "Itinéraire",
    prepare: "Avant de venir",
    tips: ["Dormez bien, mangez léger, buvez de l'eau", "Prenez votre pièce d'identité", "Portez une manche facile à relever"],
    check: "Un doute ? Cinq questions suffisent",
  },
  en: {
    back: "Toutes les collectes",
    by: "Organisée par",
    from: "de",
    to: "à",
    joined: (n: string, of: number) => `Déjà ${n}. Objectif : ${of}.`,
    first: (of: number) => `Soyez le premier inscrit. Objectif : ${of}.`,
    route: "Itinéraire",
    prepare: "Avant de venir",
    tips: ["Dormez bien, mangez léger, buvez de l'eau", "Prenez votre pièce d'identité", "Portez une manche facile à relever"],
    check: "Un doute ? Cinq questions suffisent",
  }
};
type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale) || !uuidSchema.safeParse(id).success) return {};
  const d = await getDrive({ id });
  if (!d) return {};
  const title = pick(locale, d.titleAr, d.titleFr);
  const description = `${pick(locale, d.orgAr, d.orgFr)}. ${fmtDate(d.startsAt, locale, { weekday: true })}, ${fmtTime(d.startsAt)}.`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: `/api/story/drive/${d.id}?l=${locale}&format=og`, width: 1200, height: 630 }] },
  };
}

export default async function DrivePage({ params }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !uuidSchema.safeParse(id).success) notFound();
  const [viewer, d] = await Promise.all([getViewer(), getDrive({ id })]);
  if (!d) notFound();
  const t = copy[locale];
  const over = new Date(d.endsAt) <= new Date();
  const ticket = viewer ? await myTicket(viewer.id, d.id) : null;
  return (
    <div className="wrap pt-6 lg:pt-10">
      <Link href={`/${locale}/drives`} className="link mb-7 inline-block">
        {t.back}
      </Link>
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <h1 className="text-3xl sm:text-5xl">{pick(locale, d.titleAr, d.titleFr)}</h1>
          <p className="mt-4 flex items-start gap-2 text-lg text-teal-deep">
            <ShieldCheck className="mt-1.5 size-5 shrink-0" aria-hidden="true" />
            <span>
              {t.by} <strong>{pick(locale, d.orgAr, d.orgFr)}</strong>
            </span>
          </p>
          <div className="mt-8 grid gap-6 border-y border-line py-7 text-lg sm:grid-cols-2">
            <div className="flex gap-3">
              <Clock className="mt-1.5 size-5 shrink-0 text-crimson" aria-hidden="true" />
              <div>
                <p className="font-semibold">{fmtDate(d.startsAt, locale, { weekday: true })}</p>
                <p className="text-ink-2">
                  {t.from} <bdi>{fmtTime(d.startsAt)}</bdi> {t.to} <bdi>{fmtTime(d.endsAt)}</bdi>
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <MapPin className="mt-1.5 size-5 shrink-0 text-crimson" aria-hidden="true" />
              <div>
                <p className="font-semibold">{d.address || pick(locale, d.wilayaAr, d.wilayaFr)}</p>
                <p className="text-ink-2">{pick(locale, d.wilayaAr, d.wilayaFr)}</p>
              </div>
            </div>
          </div>
          <div className="mt-8 flex items-center gap-5">
            <Bag fill={Math.min(1, d.registered / d.target)} width={60} />
            <p className="text-lg font-medium">
              {d.registered ? t.joined(common[locale].donors(d.registered), d.target) : t.first(d.target)}
            </p>
          </div>
          <h2 className="mt-12 text-2xl">{t.prepare}</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {t.tips.map((tip) => (
              <li key={tip} className="py-3">
                {tip}
              </li>
            ))}
          </ul>
          <Link href={`/${locale}/eligibility`} className="link mt-5 inline-block">
            {t.check}
          </Link>
        </div>
        <aside className="grid content-start gap-3 max-lg:row-start-1 lg:sticky lg:top-28 lg:self-start">
          <Ticket driveId={d.id} initial={ticket} over={over} />
          <div className="grid grid-cols-2 gap-2.5">
            <a href={directionsUrl(d)} target="_blank" rel="noopener noreferrer" className="btn btn-line">
              <Navigation className="size-5" aria-hidden="true" />
              {t.route}
            </a>
            <ShareButton
              kind="drive"
              id={d.id}
              code={d.code}
              text={{
                ar: `${d.titleAr}، ${d.wilayaAr}، ${fmtDate(d.startsAt, "ar", { weekday: true })}.`,
                fr: `${d.titleFr}, ${d.wilayaFr}, ${fmtDate(d.startsAt, "fr", { weekday: true })}.`,
                en: `${d.titleFr}, ${d.wilayaFr}, ${fmtDate(d.startsAt, "en", { weekday: true })}.`,
              }}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
