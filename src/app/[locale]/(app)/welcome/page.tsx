import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProfileForm } from "@/components/profile-form";
import { isLocale } from "@/lib/locale";
import { safeNext } from "@/lib/next-path";
import { getViewer } from "@/server/auth";
import { listWilayas } from "@/server/stats";

const copy = {
  ar: { first: "أهلًا بك", lead: "أربع معلومات تكفي لنصلك بمن يحتاج زمرتك تحديدًا.", edit: "تعديل حسابي" },
  fr: {
    first: "Bienvenue",
    lead: "Quatre informations suffisent pour vous relier à ceux qui ont besoin de votre groupe.",
    edit: "Modifier mon compte",
  },
  en: {
    first: "Bienvenue",
    lead: "Quatre informations suffisent pour vous relier à ceux qui ont besoin de votre groupe.",
    edit: "Modifier mon compte",
  }
};
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].first } : {};
}

export default async function WelcomePage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const viewer = await getViewer();
  if (!viewer) redirect(`/${locale}/login`);
  const { next } = await searchParams;
  const safe = safeNext(next) ?? `/${locale}/me`;
  const first = !viewer.consentAcceptedAt;
  const t = copy[locale];
  return (
    <div className="wrap pt-8 lg:pt-14">
      <h1 className="text-4xl sm:text-5xl">{first ? t.first : t.edit}</h1>
      <p className="mb-9 mt-3 max-w-xl text-lg text-ink-2">{t.lead}</p>
      <ProfileForm
        wilayas={await listWilayas()}
        firstTime={first}
        next={safe}
        initial={{
          fullName: viewer.fullName,
          bloodType: viewer.bloodType,
          sex: viewer.sex,
          wilayaId: viewer.wilayaId,
          communeId: viewer.communeId,
          givesPlatelets: viewer.givesPlatelets,
        }}
      />
    </div>
  );
}
