import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Admin } from "@/components/admin";
import { isLocale } from "@/lib/locale";
import { pageViewer } from "@/server/auth";
import { pendingOrgs, verifiedOrgs } from "@/server/orgs";
import { currentSeason, getSetting } from "@/server/settings";
import { auditTrail, kpis, listWilayas, openReports } from "@/server/stats";

const title = { ar: "الإدارة", fr: "Administration", en: "Admin" };
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: title[locale] } : {};
}

export default async function AdminPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const viewer = await pageViewer(locale, `/${locale}/admin`);
  // Everyone else gets the same answer as for a page that does not exist.
  if (viewer.role !== "super_admin") notFound();
  const [kpi, orgs, teams, reports, trail, wilayas, season, anchor] = await Promise.all([
    kpis(),
    pendingOrgs(),
    verifiedOrgs(),
    openReports(),
    auditTrail(),
    listWilayas(),
    currentSeason(),
    getSetting("demo_anchor"),
  ]);
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="mb-8 text-4xl sm:text-5xl">{title[locale]}</h1>
      <Admin
        kpi={kpi}
        orgs={orgs}
        teams={teams}
        reports={reports}
        trail={trail}
        wilayas={wilayas}
        season={season}
        hasDemo={Boolean(anchor)}
      />
    </div>
  );
}
