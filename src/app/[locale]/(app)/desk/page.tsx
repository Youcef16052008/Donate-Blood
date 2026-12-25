import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Desk } from "@/components/desk";
import { Empty } from "@/components/ui";
import { isLocale, pick } from "@/lib/locale";
import { hospitalOrgs, pageViewer } from "@/server/auth";
import { deskQueue } from "@/server/cases";
import { upcomingDrives } from "@/server/drives";
import { listCentres } from "@/server/orgs";

const copy = {
  ar: {
    title: "مكتب العمل",
    none: "هذا المكان للفرق الموثوقة",
    noneBody: "سجّل ناديك أو جمعيتك أو مؤسستك الصحية لتوثّق الحالات وتنشر الحملات.",
    join: "سجّلوا فريقكم",
  },
  fr: {
    title: "Espace équipe",
    none: "Réservé aux équipes vérifiées",
    noneBody: "Inscrivez votre club, association ou établissement pour vérifier les cas et publier des collectes.",
    join: "Inscrire notre équipe",
  },
  en: {
    title: "Espace équipe",
    none: "Réservé aux équipes vérifiées",
    noneBody: "Inscrivez votre club, association ou établissement pour vérifier les cas et publier des collectes.",
    join: "Inscrire notre équipe",
  }
};
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title } : {};
}

export default async function DeskPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = copy[locale];
  const viewer = await pageViewer(locale, `/${locale}/desk`);
  const boss = viewer.role === "super_admin";
  if (!viewer.orgs.length && !boss) {
    return (
      <div className="wrap pt-12">
        <Empty title={t.none} body={t.noneBody}>
          <Link href={`/${locale}/join`} className="btn btn-teal">
            {t.join}
          </Link>
        </Empty>
      </div>
    );
  }
  const mine = new Set(hospitalOrgs(viewer).map((o) => o.id));
  const [queue, centres, drives] = await Promise.all([
    deskQueue(viewer),
    mine.size ? listCentres().then((all) => all.filter((c) => mine.has(c.id))) : [],
    upcomingDrives({ orgIds: boss ? undefined : viewer.orgs.map((o) => o.id) }),
  ]);
  return (
    <div className="wrap pt-8 lg:pt-12">
      <h1 className="text-4xl sm:text-5xl">{t.title}</h1>
      <p className="mb-8 mt-2 text-lg text-ink-2">
        {viewer.orgs.map((o) => pick(locale, o.nameAr, o.nameFr)).join(locale === "ar" ? "، " : ", ")}
      </p>
      <Desk orgs={viewer.orgs} queue={queue} centres={centres} drives={drives} start={String((await searchParams).tab ?? "")} />
    </div>
  );
}
