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
    title: "???? DZ | ??????? ????? ?? 69 ?????",
    description: "???? ?? ????? ???? ??? ???? ?? ??????? ????? ???? ??? ?? ????? ????? ?? ???? ??? ?? ????? ???????.",
    skip: "????? ??? ???????",
    demo: "???? ???????: ??????? ???????? ???????? ????? ??? ??????.",
    demoTry: "???? ????? ????",
    respond: "?? ????????",
  },
  fr: {
    title: "HayatDZ | Le don de sang dans les 69 wilayas",
    description:
      "Voyez qui a besoin de votre groupe sanguin maintenant, trouvez le centre le plus proche et suivez chaque cas jusqu'? la derni?re poche.",
    skip: "Aller au contenu",
    demo: "Version de d?monstration : cas, stocks et clubs sont des exemples fictifs.",
    demoTry: "Essayer un compte pr?t",
    respond: "Qui a besoin de moi ?",
  },
  en: {
    title: "HayatDZ | Blood donation across 69 wilayas",
    description:
      "See who needs your blood type now, find the nearest blood center, and follow each case until every bag is covered.",
    skip: "Skip to content",
    demo: "Demo version: cases, stock levels, and clubs are sample data.",
    demoTry: "Try a ready account",
    respond: "Who needs me?",
  },
} as const;

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = copy[locale];
  const ogLocale = locale === "ar" ? "ar_DZ" : locale === "fr" ? "fr_DZ" : "en_US";
  return {
    metadataBase: new URL(originOf(await headers())),
    title: { default: t.title, template: locale === "ar" ? "%s | ???? DZ" : "%s | HayatDZ" },
    description: t.description,
    applicationName: "HayatDZ",
    manifest: `/${locale}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: locale === "ar" ? "???? DZ" : "HayatDZ", statusBarStyle: "default" },
    formatDetection: { telephone: false },
    openGraph: {
      type: "website",
      siteName: "HayatDZ",
      locale: ogLocale,
      title: t.title,
      description: t.description,
      images: [`/api/story/site/home?l=${locale}&format=og`],
    },
    twitter: { card: "summary_large_image" },
  };
}

const themeBoot = `(()=>{try{var s=localStorage.getItem('hayatdz-theme');var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#0b1120':'#ffffff');}catch(e){}})();`;

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const viewer = await getViewer();
  const [broadcast, removed] = await Promise.all([activeBroadcast(viewer), getSetting("demo_removed")]);

  return (
    <html lang={locale} dir={dirOf(locale)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <meta name="theme-color" content="#ffffff" />
      </head>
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
