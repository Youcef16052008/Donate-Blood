import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Scanner } from "@/components/scanner";
import { isLocale, pick } from "@/lib/locale";
import { uuidSchema } from "@/lib/validate";
import { pageViewer } from "@/server/auth";
import { driveProgress, getDrive } from "@/server/drives";

const copy = { ar: { title: "مسح التذاكر", back: "مكتب العمل" }, fr: { title: "Scanner les billets", back: "Espace équipe" }, en: { title: "Scan tickets", back: "Team desk" } };
type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title } : {};
}

export default async function ScanPage({ params }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !uuidSchema.safeParse(id).success) notFound();
  const viewer = await pageViewer(locale, `/${locale}/desk/scan/${id}`);
  const drive = await getDrive({ id });
  if (!drive || (viewer.role !== "super_admin" && !viewer.orgs.some((o) => o.id === drive.orgId))) notFound();
  return (
    <div className="wrap pt-6 lg:pt-10">
      <Link href={`/${locale}/desk`} className="link mb-5 inline-block">
        {copy[locale].back}
      </Link>
      <h1 className="text-3xl sm:text-4xl">{copy[locale].title}</h1>
      <p className="mb-8 mt-1 text-lg text-ink-2">{pick(locale, drive.titleAr, drive.titleFr)}</p>
      <Scanner driveId={drive.id} initial={await driveProgress(drive.id)} />
    </div>
  );
}
