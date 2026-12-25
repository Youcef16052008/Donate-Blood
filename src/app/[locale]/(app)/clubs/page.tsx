import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bag } from "@/components/bag";
import { common } from "@/i18n/common";
import { isLocale, pick } from "@/lib/locale";
import { leaderboard } from "@/server/stats";

const copy = {
  ar: {
    title: "النوادي الأكثر أثرًا",
    lead: "يُحسب الترتيب من التذاكر الممسوحة في الحملات والحالات الموثّقة خلال آخر 30 يومًا.",
    donated: "تبرّعات",
    welcomed: "متبرّعون استُقبلوا",
    verified: "حالات موثّقة",
    team: "الفريق",
    join: "أضيفوا ناديكم إلى الترتيب",
    cta: "سجّلوا فريقكم",
  },
  fr: {
    title: "Les clubs qui comptent",
    lead: "Le classement se calcule à partir des billets scannés en collecte et des cas vérifiés sur les 30 derniers jours.",
    donated: "Dons",
    welcomed: "Donneurs accueillis",
    verified: "Cas vérifiés",
    team: "Équipe",
    join: "Ajoutez votre club au classement",
    cta: "Inscrire notre équipe",
  },
  en: {
    title: "Les clubs qui comptent",
    lead: "Le classement se calcule à partir des billets scannés en collecte et des cas vérifiés sur les 30 derniers jours.",
    donated: "Dons",
    welcomed: "Donneurs accueillis",
    verified: "Cas vérifiés",
    team: "Équipe",
    join: "Ajoutez votre club au classement",
    cta: "Inscrire notre équipe",
  }
};
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, description: copy[locale].lead } : {};
}

export default async function ClubsPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const clubs = await leaderboard();
  const top = Math.max(1, ...clubs.map((c) => c.donated));
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="text-4xl sm:text-5xl">{t.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-2">{t.lead}</p>
      {clubs.length > 0 && (
        <table className="mt-9 w-full border-t-2 border-ink text-start">
          <thead className="text-sm text-ink-3">
            <tr>
              <th scope="col" className="py-3 text-start font-medium" colSpan={2}>
                {t.team}
              </th>
              <th scope="col" className="px-2 py-3 text-end font-medium">
                {t.donated}
              </th>
              <th scope="col" className="px-2 py-3 text-end font-medium max-md:hidden">
                {t.welcomed}
              </th>
              <th scope="col" className="py-3 ps-2 text-end font-medium max-md:hidden">
                {t.verified}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {clubs.map((c, i) => (
              <tr key={c.id}>
                <td className="w-16 py-4 pe-4 align-middle">
                  <span className="relative inline-grid place-items-center">
                    <Bag fill={c.donated / top} width={42} />
                    <span className={`num absolute text-lg font-bold ${c.donated / top > 0.55 ? "text-white" : "text-crimson"}`}>
                      {i + 1}
                    </span>
                  </span>
                </td>
                <td className="py-4">
                  <p className="font-semibold leading-snug">{pick(locale, c.name_ar, c.name_fr)}</p>
                  <p className="text-[15px] text-ink-2">{common[locale].orgType[c.org_type]}</p>
                </td>
                <td className="num px-2 py-4 text-end text-2xl font-bold">{c.donated}</td>
                <td className="num px-2 py-4 text-end text-lg max-md:hidden">{c.welcomed}</td>
                <td className="num py-4 ps-2 text-end text-lg max-md:hidden">{c.verified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-mint p-7 sm:p-10">
        <h2 className="text-2xl">{t.join}</h2>
        <Link href={`/${locale}/join`} className="btn btn-teal btn-lg">
          {t.cta}
        </Link>
      </div>
    </div>
  );
}
