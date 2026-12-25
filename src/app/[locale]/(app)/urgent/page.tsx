import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Feed } from "@/components/feed";
import { isBloodType, isComponent } from "@/lib/blood";
import { isLocale } from "@/lib/locale";
import { listCases } from "@/server/cases";
import { listWilayas } from "@/server/stats";

const copy = {
  ar: { title: "الحالات العاجلة", lead: "الكيس الممتلئ تبرّع وصل، ونصف الممتلئ متبرّع في الطريق، والفارغ ما زال ينتظرك." },
  fr: { title: "Cas urgents", lead: "Poche pleine : don reçu. À moitié pleine : donneur en route. Vide : elle vous attend encore." },
  en: { title: "Cas urgents", lead: "Poche pleine : don reçu. À moitié pleine : donneur en route. Vide : elle vous attend encore." }
};

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, description: copy[locale].lead } : {};
}

export default async function UrgentPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const q = await searchParams;
  const [cases, wilayas] = await Promise.all([listCases(), listWilayas()]);
  const wilaya = Number(q.wilaya);
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="text-4xl sm:text-5xl">{copy[locale].title}</h1>
      <p className="mb-8 mt-3 max-w-2xl text-lg text-ink-2">{copy[locale].lead}</p>
      <Feed
        key={`${q.wilaya}-${q.for}-${q.from}`}
        initial={cases}
        wilayas={wilayas}
        from={q.from === "covered" || q.from === "closed" ? q.from : null}
        serverNow={new Date().toISOString()}
        initialFilters={{
          wilaya: wilaya >= 1 && wilaya <= 69 ? wilaya : null,
          mine: isBloodType(q.for) ? q.for : null,
          component: isComponent(q.component) ? q.component : null,
          verified: q.verified === "1",
        }}
      />
    </div>
  );
}
