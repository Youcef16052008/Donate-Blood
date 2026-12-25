import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Inbox } from "@/components/inbox";
import { isLocale } from "@/lib/locale";
import { pageViewer } from "@/server/auth";
import { inbox } from "@/server/stats";

const title = { ar: "التنبيهات", fr: "Alertes", en: "Alerts" };
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: title[locale] } : {};
}

export default async function AlertsPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const viewer = await pageViewer(locale, `/${locale}/alerts`);
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="mb-8 text-4xl sm:text-5xl">{title[locale]}</h1>
      <Inbox alerts={await inbox(viewer.id)} />
    </div>
  );
}
