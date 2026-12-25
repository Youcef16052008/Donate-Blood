import type { Metadata } from "next";
import { and, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Account } from "@/components/account";
import { db } from "@/db";
import { casePledges } from "@/db/schema";
import { isLocale } from "@/lib/locale";
import { pageViewer } from "@/server/auth";
import { getCase, myCases } from "@/server/cases";
import { myDrives } from "@/server/drives";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).locale === "fr" ? "Mon compte" : "حسابي" };
}

export default async function MePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const me = await pageViewer(locale, `/${locale}/me`);
  const [cases, drives, pledges] = await Promise.all([
    myCases(me.id),
    myDrives(me.id),
    db
      .select({ caseId: casePledges.caseId })
      .from(casePledges)
      .where(and(eq(casePledges.donorId, me.id), inArray(casePledges.status, ["on_the_way", "arrived"]))),
  ]);
  const heading = (await Promise.all(pledges.map((p) => getCase(p.caseId)))).find((c) => c?.status === "open") ?? null;
  return (
    <div className="wrap pt-8 lg:pt-12">
      <Account me={me} current={heading} cases={cases} drives={drives} />
    </div>
  );
}
