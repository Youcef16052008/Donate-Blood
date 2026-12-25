import Link from "next/link";
import { notFound } from "next/navigation";
import { Bag } from "@/components/bag";
import { isLocale } from "@/lib/locale";

const copy = {
  ar: {
    title: "لا شبكة الآن",
    body: "هذه الصفحة لم تُحفظ على هاتفك. لكن هذه تعمل دون إنترنت:",
    links: [
      ["/urgent", "آخر الحالات العاجلة المحفوظة"],
      ["/centres", "دليل المراكز في 69 ولاية"],
      ["/eligibility", "هل يمكنني التبرّع؟"],
      ["/urgent/new", "اكتب طلبًا، نرسله عند عودة الشبكة"],
    ],
  },
  fr: {
    title: "Pas de réseau",
    body: "Cette page n'est pas enregistrée sur votre téléphone. Celles-ci marchent sans internet :",
    links: [
      ["/urgent", "Derniers cas urgents enregistrés"],
      ["/centres", "Annuaire des centres des 69 wilayas"],
      ["/eligibility", "Puis-je donner ?"],
      ["/urgent/new", "Écrire une demande, envoyée au retour du réseau"],
    ],
  },
  en: {
    title: "Pas de réseau",
    body: "Cette page n'est pas enregistrée sur votre téléphone. Celles-ci marchent sans internet :",
    links: [
      ["/urgent", "Derniers cas urgents enregistrés"],
      ["/centres", "Annuaire des centres des 69 wilayas"],
      ["/eligibility", "Puis-je donner ?"],
      ["/urgent/new", "Écrire une demande, envoyée au retour du réseau"],
    ],
  }
};

export default async function OfflinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  return (
    <div className="wrap max-w-2xl pt-12">
      <Bag fill={0.12} width={64} />
      <h1 className="mt-6 text-4xl">{t.title}</h1>
      <p className="mt-3 text-lg text-ink-2">{t.body}</p>
      <ul className="mt-6 divide-y divide-line border-y border-line text-lg">
        {t.links.map(([href, label]) => (
          <li key={href}>
            <Link href={`/${locale}${href}`} className="block py-4 font-semibold text-teal hover:text-teal-deep">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
