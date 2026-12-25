import "@fontsource-variable/alexandria";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "../globals.css";

import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Providers } from "@/components/providers";
import { Header, SyncBar, TabBar } from "@/components/shell";
import { dirOf, isLocale, pick } from "@/lib/locale";
import { getViewer, toLite } from "@/server/auth";
import { originOf } from "@/server/http";
import { getSetting, isDemoMode } from "@/server/settings";
import { activeBroadcast } from "@/server/stats";

const copy = {
  ar: {
    title: "حياة DZ | التبرّع بالدم في 69 ولاية",
    description: "اعرف من يحتاج زمرة دمك الآن في ولايتك، وأقرب مركز نقل دم إليك، وتابع كل حالة إلى أن تكتمل أكياسها.",
    skip: "انتقل إلى المحتوى",
    demo: "نسخة تجريبية: الحالات والمخزون والنوادي أمثلة غير حقيقية.",
    demoTry: "جرّب بحساب جاهز",
    respond: "من يحتاجني؟",
  },
  fr: {
    title: "HayatDZ | Le don de sang dans les 69 wilayas",
    description:
      "Voyez qui a besoin de votre groupe sanguin maintenant, trouvez le centre le plus proche et suivez chaque cas jusqu'à la dernière poche.",
    skip: "Aller au contenu",
    demo: "Version de démonstration : cas, stocks et clubs sont des exemples fictifs.",
    demoTry: "Essayer un compte prêt",
    respond: "Qui a besoin de moi ?",
  },
};

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export const viewport: Viewport = { themeColor: "#C93756", viewportFit: "cover" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = copy[locale];
  return {
    metadataBase: new URL(originOf(await headers())),
    title: { default: t.title, template: locale === "ar" ? "%s | حياة DZ" : "%s | HayatDZ" },
    description: t.description,
    applicationName: "HayatDZ",
    manifest: `/${locale}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: locale === "ar" ? "حياة DZ" : "HayatDZ", statusBarStyle: "default" },
    formatDetection: { telephone: false },
    openGraph: {
      type: "website",
      siteName: "HayatDZ",
      locale: locale === "ar" ? "ar_DZ" : "fr_DZ",
      title: t.title,
      description: t.description,
      images: [`/api/story/site/home?l=${locale}&format=og`],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const viewer = await getViewer();
  const [broadcast, removed] = await Promise.all([activeBroadcast(viewer), getSetting("demo_removed")]);

  return (
    <html lang={locale} dir={dirOf(locale)}>
      <body className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] antialiased xl:pb-0">
        <Providers locale={locale} viewer={toLite(viewer)} serverNow={new Date().getTime()}>
          <a href="#content" className="btn btn-teal sr-only start-4 top-3 z-50 focus:not-sr-only focus:fixed focus:px-5 focus:py-3">
            {t.skip}
          </a>
          {isDemoMode() && !removed && (
            <p className="bg-teal-deep px-4 py-2 text-center text-[13px] leading-snug text-white sm:text-sm">
              {t.demo}{" "}
              <Link href={`/${locale}/login`} className="whitespace-nowrap font-semibold underline underline-offset-4">
                {t.demoTry}
              </Link>
            </p>
          )}
          <Header />
          <SyncBar />
          {broadcast && (
            <div role="alert" className="bg-crimson text-white">
              <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
                <p className="font-semibold">{pick(locale, broadcast.ar, broadcast.fr)}</p>
                <Link
                  href={`/${locale}/urgent${broadcast.wilayaId ? `?wilaya=${broadcast.wilayaId}` : ""}`}
                  className="font-bold underline underline-offset-4"
                >
                  {t.respond}
                </Link>
              </div>
            </div>
          )}
          <main id="content" className="flex-1">
            {children}
          </main>
          <Footer locale={locale} />
          <TabBar />
        </Providers>
      </body>
    </html>
  );
}
