import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DriveCard } from "@/components/drive-card";
import { Empty } from "@/components/ui";
import { isLocale } from "@/lib/locale";
import { upcomingDrives } from "@/server/drives";

const copy = {
  ar: {
    title: "حملات التبرّع",
    lead: "احجز مكانك، واحتفظ بالرمز على هاتفك، ولا تنتظر في الطابور.",
    none: "لا حملات معلنة حاليًا",
    noneBody: "تنشر النوادي والجمعيات المعتمدة حملاتها هنا. هل تنظّمون واحدة؟",
    join: "سجّلوا فريقكم",
    host: "تنظّمون حملة؟",
    hostBody: "الفرق المعتمدة تنشر حملاتها وتسجّل الحضور بمسح الرموز، حتى دون شبكة.",
    alt: "متطوعون من نادٍ جامعي يستقبلون المتبرّعين أمام خيمة وشاحنة تبرّع",
  },
  fr: {
    title: "Collectes de sang",
    lead: "Réservez votre place, gardez le code sur votre téléphone, évitez la file.",
    none: "Aucune collecte annoncée",
    noneBody: "Les clubs et associations vérifiés publient leurs collectes ici. Vous en organisez une ?",
    join: "Inscrire notre équipe",
    host: "Vous organisez une collecte ?",
    hostBody: "Les équipes vérifiées publient leurs collectes et enregistrent les arrivées en scannant les codes, même sans réseau.",
    alt: "Des bénévoles d'un club universitaire accueillent les donneurs devant une tente et un camion de collecte",
  },
  en: {
    title: "Collectes de sang",
    lead: "Réservez votre place, gardez le code sur votre téléphone, évitez la file.",
    none: "Aucune collecte annoncée",
    noneBody: "Les clubs et associations vérifiés publient leurs collectes ici. Vous en organisez une ?",
    join: "Inscrire notre équipe",
    host: "Vous organisez une collecte ?",
    hostBody: "Les équipes vérifiées publient leurs collectes et enregistrent les arrivées en scannant les codes, même sans réseau.",
    alt: "Des bénévoles d'un club universitaire accueillent les donneurs devant une tente et un camion de collecte",
  }
};
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, description: copy[locale].lead } : {};
}

export default async function DrivesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const wilaya = Number((await searchParams).wilaya) || undefined;
  const local = await upcomingDrives({ wilayaId: wilaya });
  const drives = local.length ? local : await upcomingDrives();
  return (
    <div className="wrap grid gap-x-16 gap-y-10 pt-8 lg:grid-cols-[minmax(0,1.3fr)_1fr] lg:pt-12">
      <div>
        <h1 className="text-4xl sm:text-5xl">{t.title}</h1>
        <p className="mt-3 text-lg text-ink-2">{t.lead}</p>
        {drives.length ? (
          <ul className="mt-7 divide-y divide-line border-t-2 border-ink">
            {drives.map((d) => (
              <DriveCard key={d.id} d={d} locale={locale} />
            ))}
          </ul>
        ) : (
          <div className="mt-8">
            <Empty title={t.none} body={t.noneBody}>
              <Link href={`/${locale}/join`} className="btn btn-teal">
                {t.join}
              </Link>
            </Empty>
          </div>
        )}
      </div>
      <aside className="lg:pt-6">
        <Image
          src="/art/drive.webp"
          alt={t.alt}
          width={1500}
          height={992}
          priority
          sizes="(min-width: 1024px) 460px, 92vw"
          className="w-full"
        />
        <h2 className="mt-7 text-2xl">{t.host}</h2>
        <p className="mt-2 text-ink-2">{t.hostBody}</p>
        <Link href={`/${locale}/join`} className="btn btn-soft mt-5">
          {t.join}
        </Link>
      </aside>
    </div>
  );
}
