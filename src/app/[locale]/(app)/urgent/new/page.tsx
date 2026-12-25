import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RequestForm } from "@/components/request-form";
import { isLocale } from "@/lib/locale";
import { showPhone } from "@/lib/phone";
import { getViewer, hospitalOrgs } from "@/server/auth";
import { listCentres } from "@/server/orgs";
import { listWilayas } from "@/server/stats";

const copy = {
  ar: { title: "أطلب دمًا لمريض", lead: "املأ ما تعرفه الآن. يعمل النموذج حتى دون إنترنت، وننشره فور عودة الشبكة." },
  fr: {
    title: "Demander du sang pour un patient",
    lead: "Remplissez ce que vous savez. Le formulaire marche même sans internet : la demande part dès le retour du réseau.",
  },
  en: {
    title: "Demander du sang pour un patient",
    lead: "Remplissez ce que vous savez. Le formulaire marche même sans internet : la demande part dès le retour du réseau.",
  }
};

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, description: copy[locale].lead } : {};
}

export default async function NewCasePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [viewer, wilayas, centres] = await Promise.all([getViewer(), listWilayas(), listCentres()]);
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="text-4xl sm:text-5xl">{copy[locale].title}</h1>
      <p className="mb-10 mt-3 max-w-2xl text-lg text-ink-2">{copy[locale].lead}</p>
      <RequestForm
        wilayas={wilayas}
        hospitals={centres.map((c) => ({ id: c.id, ar: c.nameAr, fr: c.nameFr, w: c.wilayaId }))}
        myHospitals={viewer ? hospitalOrgs(viewer).map((o) => o.id) : []}
        phone={viewer?.phone ? showPhone(viewer.phone) : ""}
      />
    </div>
  );
}
