import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Centres } from "@/components/centres";
import { isLocale } from "@/lib/locale";
import { getViewer } from "@/server/auth";
import { listCentres } from "@/server/orgs";
import { currentSeason } from "@/server/settings";
import { listWilayas } from "@/server/stats";

const copy = {
  ar: { title: "مراكز الدم والمستشفيات", lead: "أين تتبرّع في كل ولاية، ومتى، وما الذي ينقص. لون كل مربّع هو حال مخزونه." },
  fr: {
    title: "Centres de sang et hôpitaux",
    lead: "Où donner dans chaque wilaya, quand, et ce qui manque. La couleur d'une case indique son stock.",
  },
  en: {
    title: "Centres de sang et hôpitaux",
    lead: "Où donner dans chaque wilaya, quand, et ce qui manque. La couleur d'une case indique son stock.",
  }
};
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, description: copy[locale].lead } : {};
}

export default async function CentresPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [viewer, centres, wilayas, { season }, q] = await Promise.all([
    getViewer(),
    listCentres(),
    listWilayas(),
    currentSeason(),
    searchParams,
  ]);
  const asked = Number(q.wilaya);
  const start = asked >= 1 && asked <= 69 ? asked : (viewer?.wilayaId ?? 31);
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="text-4xl sm:text-5xl">{copy[locale].title}</h1>
      <p className="mb-9 mt-3 max-w-2xl text-lg text-ink-2">{copy[locale].lead}</p>
      <Centres initial={centres} wilayas={wilayas} season={season} start={start} />
    </div>
  );
}
