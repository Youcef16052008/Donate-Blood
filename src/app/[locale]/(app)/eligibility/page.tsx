import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Quiz } from "@/components/quiz";
import { isLocale } from "@/lib/locale";

const copy = {
  ar: { title: "هل يمكنني التبرّع بالدم؟", lead: "خمسة أسئلة، 30 ثانية. إجاباتك تبقى على هاتفك ولا تُرسل إلى أحد." },
  fr: { title: "Puis-je donner mon sang ?", lead: "Cinq questions, 30 secondes. Vos réponses restent sur votre téléphone." },
  en: { title: "Puis-je donner mon sang ?", lead: "Cinq questions, 30 secondes. Vos réponses restent sur votre téléphone." }
};
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, description: copy[locale].lead } : {};
}

export default async function EligibilityPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <div className="wrap min-h-[68vh] pt-8 lg:pt-12">
      <h1 className="text-xl font-semibold text-ink-2 sm:text-2xl">{copy[locale].title}</h1>
      <p className="mb-10 mt-1 text-ink-3 lg:mb-16">{copy[locale].lead}</p>
      <Quiz />
    </div>
  );
}
