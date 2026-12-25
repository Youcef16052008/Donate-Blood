import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { QuickCheckIn } from "@/components/quick-checkin";
import { isLocale, pick } from "@/lib/locale";
import { fmtDate } from "@/lib/time";
import { getViewer } from "@/server/auth";
import { findDriveByTicketToken } from "@/server/drives";

const copy = {
  ar: {
    title: "تسجيل حضور المتبرّع",
    privateTitle: "تذكرة حملة تبرّع بالدم",
    privateBody: "هذا الرمز يخص تذكرة متبرّع. لا تُعرض أي معلومات شخصية إلا لفريق الحملة الموثوق بعد تسجيل الدخول.",
    signIn: "دخول فريق الحملة",
    notStaff: "هذا الحساب ليس ضمن فريق هذه الحملة.",
    noTicket: "لم نجد حملة بهذا الرمز.",
    back: "كل الحملات",
  },
  fr: {
    title: "Enregistrer un donneur",
    privateTitle: "Billet de collecte de sang",
    privateBody:
      "Ce code correspond au billet d'un donneur. Aucune donnée personnelle n'est affichée hors de l'équipe vérifiée de la collecte.",
    signIn: "Connexion de l'équipe",
    notStaff: "Ce compte ne fait pas partie de l'équipe de cette collecte.",
    noTicket: "Aucune collecte ne correspond à ce code.",
    back: "Toutes les collectes",
  },
  en: {
    title: "Enregistrer un donneur",
    privateTitle: "Billet de collecte de sang",
    privateBody:
      "Ce code correspond au billet d'un donneur. Aucune donnée personnelle n'est affichée hors de l'équipe vérifiée de la collecte.",
    signIn: "Connexion de l'équipe",
    notStaff: "Ce compte ne fait pas partie de l'équipe de cette collecte.",
    noTicket: "Aucune collecte ne correspond à ce code.",
    back: "Toutes les collectes",
  }
};

type Props = { params: Promise<{ locale: string; token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title, robots: { index: false } } : {};
}

export default async function CheckInPage({ params }: Props) {
  const { locale: raw, token } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const t = copy[locale];
  const next = `/${locale}/checkin/${token}`;
  const viewer = await getViewer();
  const drive = await findDriveByTicketToken(token);
  if (!drive) {
    return (
      <div className="wrap max-w-xl pt-12">
        <h1 className="text-3xl">{t.noTicket}</h1>
        <Link href={`/${locale}/drives`} className="link mt-5 inline-block">
          {t.back}
        </Link>
      </div>
    );
  }
  if (!viewer) redirect(`/${locale}/login?next=${encodeURIComponent(next)}`);

  const staff = viewer.role === "super_admin" || viewer.orgs.some((o) => o.id === drive.orgId);
  const eventInfo = (
    <div className="rounded-3xl bg-rose p-6">
      <h1 className="text-2xl">{staff ? t.title : t.privateTitle}</h1>
      <p className="mt-2 font-semibold">{pick(locale, drive.titleAr, drive.titleFr)}</p>
      <p className="mt-1 text-ink-2">
        {pick(locale, drive.wilayaAr, drive.wilayaFr)} · {fmtDate(drive.startsAt, locale, { weekday: true })}
      </p>
      <p className="mt-1 text-ink-2">{pick(locale, drive.orgAr, drive.orgFr)}</p>
    </div>
  );

  return (
    <div className="wrap max-w-xl pt-10">
      {eventInfo}
      {staff ? (
        <div className="mt-6">
          <QuickCheckIn driveId={drive.id} token={token.replace(/^HZ1:/i, "").toLowerCase()} />
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
          <p className="text-ink-2">{t.privateBody}</p>
          <p className="font-medium text-crimson-deep">{t.notStaff}</p>
          <Link href={`/${locale}/login?next=${encodeURIComponent(next)}`} className="btn btn-teal w-full">
            {t.signIn}
          </Link>
        </div>
      )}
    </div>
  );
}
