import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JoinForm } from "@/components/join-form";
import { isLocale } from "@/lib/locale";
import { pageViewer } from "@/server/auth";
import { listCentres } from "@/server/orgs";
import { listWilayas } from "@/server/stats";

const copy = {
  ar: {
    title: "انضموا كفريق موثوق",
    lead: "النوادي والجمعيات والمستشفيات هي من يجعل كل حالة موثوقة. نراجع كل طلب يدويًا قبل فتح الصلاحيات.",
  },
  fr: {
    title: "Devenir une équipe vérifiée",
    lead: "Clubs, associations et hôpitaux donnent sa crédibilité à chaque cas. Nous examinons chaque demande à la main avant d'ouvrir les accès.",
  },
  en: {
    title: "Devenir une équipe vérifiée",
    lead: "Clubs, associations et hôpitaux donnent sa crédibilité à chaque cas. Nous examinons chaque demande à la main avant d'ouvrir les accès.",
  }
};
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, description: copy[locale].lead } : {};
}

export default async function JoinPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const viewer = await pageViewer(locale, `/${locale}/join`);
  const [wilayas, centres] = await Promise.all([listWilayas(), listCentres()]);
  return (
    <div className="wrap pt-8 lg:pt-14">
      <h1 className="text-4xl sm:text-5xl">{copy[locale].title}</h1>
      <p className="mb-10 mt-3 max-w-2xl text-lg text-ink-2">{copy[locale].lead}</p>
      <JoinForm
        wilayas={wilayas}
        startWilaya={viewer.wilayaId}
        hasPhone={viewer.phone !== null}
        hospitals={centres.filter((c) => !c.verified).map((c) => ({ id: c.id, ar: c.nameAr, fr: c.nameFr, w: c.wilayaId }))}
      />
    </div>
  );
}
