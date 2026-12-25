import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseLive } from "@/components/case-live";
import { common } from "@/i18n/common";
import { showType } from "@/lib/blood";
import { isLocale, pick } from "@/lib/locale";
import { uuidSchema } from "@/lib/validate";
import { getViewer } from "@/server/auth";
import { caseContext, getCase } from "@/server/cases";

const copy = {
  ar: {
    back: "كل الحالات المفتوحة",
    title: (t: string, p: string) => `مطلوب دم ${t}، ${p}`,
    text: (bags: string, w: string) => `${bags} مطلوبة في ${w}. إن كانت زمرتك مناسبة، افتح الصفحة وقل «أنا في الطريق».`,
  },
  fr: {
    back: "Tous les cas ouverts",
    title: (t: string, p: string) => `Sang ${t} demandé, ${p}`,
    text: (bags: string, w: string) => `${bags} à trouver à ${w}. Si votre groupe convient, ouvrez la page et dites « Je suis en route ».`,
  },
  en: {
    back: "Tous les cas ouverts",
    title: (t: string, p: string) => `Sang ${t} demandé, ${p}`,
    text: (bags: string, w: string) => `${bags} à trouver à ${w}. Si votre groupe convient, ouvrez la page et dites « Je suis en route ».`,
  }
};

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale) || !uuidSchema.safeParse(id).success) return {};
  const c = await getCase(id);
  if (!c) return {};
  const t = copy[locale];
  const title = t.title(showType(c.bloodType), pick(locale, c.placeAr, c.placeFr));
  const description = t.text(common[locale].bags(c.bagsNeeded), pick(locale, c.wilayaAr, c.wilayaFr));
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { title, description, images: [{ url: `/api/story/case/${c.id}?l=${locale}&format=og`, width: 1200, height: 630 }] },
  };
}

export default async function CasePage({ params }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !uuidSchema.safeParse(id).success) notFound();
  const context = await caseContext(await getViewer(), id);
  if (!context) notFound();
  return (
    <div className="wrap pt-6 lg:pt-10">
      <Link href={`/${locale}/urgent`} className="link mb-7 inline-block">
        {copy[locale].back}
      </Link>
      <CaseLive initial={context} />
    </div>
  );
}
