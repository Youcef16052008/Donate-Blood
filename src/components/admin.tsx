"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { common } from "@/i18n/common";
import { BLOOD_TYPES, showType, type BloodType } from "@/lib/blood";
import { pick } from "@/lib/locale";
import { api } from "@/lib/offline";
import { showPhone } from "@/lib/phone";
import type { Season } from "@/lib/season";
import { timeAgo } from "@/lib/time";
import type { WilayaView } from "@/lib/types";
import type { PendingOrg, VerifiedOrg } from "@/server/orgs";
import type { AuditRow, ReportRow } from "@/server/stats";
import { Plate } from "./case-row";
import { useApp } from "./providers";
import { SecureDoc } from "./secure-doc";
import { Dialog, Empty, Field, Segmented, Spinner, WilayaSelect } from "./ui";

const copy = {
  ar: {
    tabs: { orgs: "طلبات الانضمام", reports: "البلاغات", broadcast: "نداء وطني", settings: "الإعدادات", audit: "سجل التدقيق" },
    areas: "أقسام الإدارة",
    kpi: {
      median: "الوقت الوسيط من نشر الحالة إلى وصول أول متبرّع",
      min: "د",
      ready: "متبرّع جاهز الآن",
      of: "من",
      donors: "مسجّلين",
      open: "حالة مفتوحة",
      verified: "منها موثّقة",
      done: "حالة اكتملت في 30 يومًا",
      covered: "ولاية فيها فريق موثوق",
    },
    proof: "وثيقة الإثبات",
    approve: "اقبل",
    refuse: "ارفض",
    approved: "قُبل الفريق وفُتح له مكتب العمل.",
    refused: "رُفض الطلب وأُبلغ صاحبه.",
    noOrgs: "لا طلبات تنتظر",
    teams: "الفرق الموثوقة",
    revoke: "اسحب الشارة",
    revokeAsk: "سحب شارة التوثيق؟",
    revokeBody: "يفقد أعضاء الفريق مكتب العمل فورًا، ولا يستطيعون توثيق الحالات ولا نشر الحملات.",
    revokeYes: "نعم، اسحبها",
    revoked: "سُحبت الشارة.",
    claim: "مؤسسة موجودة في الدليل",
    applicant: "مقدّم الطلب",
    noReports: "لا بلاغات مفتوحة",
    keep: "الحالة سليمة",
    drop: "أزل الحالة",
    settled: "عولج البلاغ.",
    view: "افتح الحالة",
    msgAr: "النص بالعربية",
    msgFr: "النص بالفرنسية",
    who: "إلى من؟",
    allTypes: "كل الزمر",
    duration: "مدة العرض",
    h24: "يوم",
    h72: "3 أيام",
    h168: "أسبوع",
    send: "أطلق النداء",
    sent: (n: number) => `أُطلق النداء. عدد المتبرّعين الذين وصلهم: ${n}.`,
    stop: "أوقف النداء المعروض",
    stopped: "أُوقف النداء.",
    bLead: "يظهر النداء أعلى كل الصفحات ويصل إشعارًا إلى المتبرّعين الجاهزين المعنيين.",
    season: "وضع الموسم",
    seasonLead: "تلقائي: يتبع التقويم الهجري في رمضان، والصيف من 15 جوان إلى 15 سبتمبر. اختر وضعًا لمعاينته.",
    auto: "تلقائي",
    normal: "عادي",
    ramadan: "رمضان",
    summer: "صيف",
    seasonNow: "الوضع الحالي",
    saved: "حُفظ.",
    purge: "احذف بيانات العرض",
    purgeLead: "يحذف الأشخاص والحالات والنوادي والمخزون النموذجي قبل الإطلاق. دليل المستشفيات والبلديات يبقى.",
    purgeAsk: "حذف كل البيانات النموذجية؟",
    purgeYes: "نعم، احذفها",
    purged: "حُذفت بيانات العرض.",
    auditLead: "لا يمكن تعديل هذا السجل ولا حذفه، حتى من قاعدة البيانات.",
    when: "متى",
    actor: "من",
    action: "الإجراء",
  },
  fr: {
    tabs: { orgs: "Adhésions", reports: "Signalements", broadcast: "Appel national", settings: "Réglages", audit: "Journal d'audit" },
    areas: "Rubriques d'administration",
    kpi: {
      median: "Temps médian entre la publication et l'arrivée du premier donneur",
      min: "min",
      ready: "donneurs disponibles",
      of: "sur",
      donors: "inscrits",
      open: "cas ouverts",
      verified: "vérifiés",
      done: "cas couverts en 30 jours",
      covered: "wilayas avec une équipe vérifiée",
    },
    proof: "Justificatif",
    approve: "Accepter",
    refuse: "Refuser",
    approved: "Équipe acceptée, son espace est ouvert.",
    refused: "Demande refusée, l'auteur est prévenu.",
    noOrgs: "Aucune demande en attente",
    teams: "Équipes vérifiées",
    revoke: "Retirer le badge",
    revokeAsk: "Retirer le badge vérifié ?",
    revokeBody: "Ses membres perdent aussitôt leur espace de travail : plus de vérification de cas ni de publication de collecte.",
    revokeYes: "Oui, le retirer",
    revoked: "Badge retiré.",
    claim: "Établissement déjà dans l'annuaire",
    applicant: "Demandeur",
    noReports: "Aucun signalement ouvert",
    keep: "Cas correct",
    drop: "Retirer le cas",
    settled: "Signalement traité.",
    view: "Ouvrir le cas",
    msgAr: "Texte en arabe",
    msgFr: "Texte en français",
    who: "Pour qui ?",
    allTypes: "Tous les groupes",
    duration: "Durée d'affichage",
    h24: "1 jour",
    h72: "3 jours",
    h168: "1 semaine",
    send: "Lancer l'appel",
    sent: (n: number) => `Appel lancé. ${common.fr.donors(n)} prévenu${n > 1 ? "s" : ""}.`,
    stop: "Arrêter l'appel affiché",
    stopped: "Appel arrêté.",
    bLead: "L'appel s'affiche en haut de toutes les pages et notifie les donneurs disponibles concernés.",
    season: "Mode saison",
    seasonLead:
      "Automatique : suit le calendrier hégirien pour le Ramadan, et l'été du 15 juin au 15 septembre. Choisissez un mode pour le prévisualiser.",
    auto: "Automatique",
    normal: "Normal",
    ramadan: "Ramadan",
    summer: "Été",
    seasonNow: "Mode actuel",
    saved: "Enregistré.",
    purge: "Supprimer les données de démonstration",
    purgeLead: "Efface les personnes, cas, clubs et stocks fictifs avant le lancement. L'annuaire des hôpitaux et les communes restent.",
    purgeAsk: "Supprimer toutes les données fictives ?",
    purgeYes: "Oui, supprimer",
    purged: "Données de démonstration supprimées.",
    auditLead: "Ce journal ne peut être ni modifié ni effacé, même depuis la base de données.",
    when: "Quand",
    actor: "Qui",
    action: "Action",
  },
  en: {
    tabs: { orgs: "Adhésions", reports: "Signalements", broadcast: "Appel national", settings: "Réglages", audit: "Journal d'audit" },
    areas: "Rubriques d'administration",
    kpi: {
      median: "Temps médian entre la publication et l'arrivée du premier donneur",
      min: "min",
      ready: "donneurs disponibles",
      of: "sur",
      donors: "inscrits",
      open: "cas ouverts",
      verified: "vérifiés",
      done: "cas couverts en 30 jours",
      covered: "wilayas avec une équipe vérifiée",
    },
    proof: "Justificatif",
    approve: "Accepter",
    refuse: "Refuser",
    approved: "Équipe acceptée, son espace est ouvert.",
    refused: "Demande refusée, l'auteur est prévenu.",
    noOrgs: "Aucune demande en attente",
    teams: "Équipes vérifiées",
    revoke: "Retirer le badge",
    revokeAsk: "Retirer le badge vérifié ?",
    revokeBody: "Ses membres perdent aussitôt leur espace de travail : plus de vérification de cas ni de publication de collecte.",
    revokeYes: "Oui, le retirer",
    revoked: "Badge retiré.",
    claim: "Établissement déjà dans l'annuaire",
    applicant: "Demandeur",
    noReports: "Aucun signalement ouvert",
    keep: "Cas correct",
    drop: "Retirer le cas",
    settled: "Signalement traité.",
    view: "Ouvrir le cas",
    msgAr: "Texte en arabe",
    msgFr: "Texte en français",
    who: "Pour qui ?",
    allTypes: "Tous les groupes",
    duration: "Durée d'affichage",
    h24: "1 jour",
    h72: "3 jours",
    h168: "1 semaine",
    send: "Lancer l'appel",
    sent: (n: number) => `Appel lancé. ${common.fr.donors(n)} prévenu${n > 1 ? "s" : ""}.`,
    stop: "Arrêter l'appel affiché",
    stopped: "Appel arrêté.",
    bLead: "L'appel s'affiche en haut de toutes les pages et notifie les donneurs disponibles concernés.",
    season: "Mode saison",
    seasonLead:
      "Automatique : suit le calendrier hégirien pour le Ramadan, et l'été du 15 juin au 15 septembre. Choisissez un mode pour le prévisualiser.",
    auto: "Automatique",
    normal: "Normal",
    ramadan: "Ramadan",
    summer: "Été",
    seasonNow: "Mode actuel",
    saved: "Enregistré.",
    purge: "Supprimer les données de démonstration",
    purgeLead: "Efface les personnes, cas, clubs et stocks fictifs avant le lancement. L'annuaire des hôpitaux et les communes restent.",
    purgeAsk: "Supprimer toutes les données fictives ?",
    purgeYes: "Oui, supprimer",
    purged: "Données de démonstration supprimées.",
    auditLead: "Ce journal ne peut être ni modifié ni effacé, même depuis la base de données.",
    when: "Quand",
    actor: "Qui",
    action: "Action",
  }
};

type Kpis = {
  donors: number;
  ready: number;
  open_cases: number;
  verified_share: number | null;
  median_minutes: number | null;
  fulfilled_30d: number;
  wilayas_covered: number;
};

export function Admin({
  kpi,
  orgs,
  teams,
  reports,
  trail,
  wilayas,
  season,
  hasDemo,
}: {
  kpi: Kpis;
  orgs: PendingOrg[];
  teams: VerifiedOrg[];
  reports: ReportRow[];
  trail: AuditRow[];
  wilayas: WilayaView[];
  season: { season: Season; override: Season | null };
  hasDemo: boolean;
}) {
  const { locale, now, say, fail } = useApp();
  const t = copy[locale];
  const router = useRouter();
  type Tab = keyof typeof t.tabs;
  const [tab, setTab] = useState<Tab>("orgs");
  const [busy, setBusy] = useState<string | null>(null);
  const [purging, setPurging] = useState(false);
  const [revoking, setRevoking] = useState<VerifiedOrg | null>(null);
  const [b, setB] = useState({ messageAr: "", messageFr: "", bloodType: "", wilayaId: "", hours: "24" });

  async function run<T>(key: string, url: string, body: unknown, done: string | ((r: T) => string), method = "POST") {
    setBusy(key);
    try {
      const r = await api<T>(url, { method, body });
      say(typeof done === "string" ? done : done(r));
      router.refresh();
      return true;
    } catch (error) {
      fail(error);
      return false;
    } finally {
      setBusy(null);
    }
  }

  const facts: [string, string][] = [
    [`${kpi.ready}`, `${t.kpi.ready}، ${t.kpi.of} ${kpi.donors} ${t.kpi.donors}`],
    [`${kpi.open_cases}`, `${t.kpi.open}، ${kpi.verified_share ?? 0}% ${t.kpi.verified}`],
    [`${kpi.fulfilled_30d}`, t.kpi.done],
    [`${kpi.wilayas_covered}/69`, t.kpi.covered],
  ];

  return (
    <div>
      <div className="grid gap-x-10 gap-y-6 rounded-3xl bg-mint p-6 sm:p-8 lg:grid-cols-[1.1fr_2fr]">
        <div className="lg:border-e lg:border-mint-2 lg:pe-8">
          <p className="num text-5xl font-bold text-teal-deep">
            {kpi.median_minutes ?? "–"} <span className="text-2xl">{t.kpi.min}</span>
          </p>
          <p className="mt-2 text-ink-2">{t.kpi.median}</p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
          {facts.map(([value, label]) => (
            <div key={label}>
              <p className="num text-2xl font-bold" dir="ltr" style={{ textAlign: locale === "ar" ? "right" : "left" }}>
                {value}
              </p>
              <p className="text-[15px] leading-snug text-ink-2">{label.replace("،", locale === "ar" ? "،" : ",")}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <Segmented
          label={t.areas}
          value={tab}
          onChange={setTab}
          options={(Object.keys(t.tabs) as Tab[]).map((k) => {
            const n = k === "orgs" ? orgs.length : k === "reports" ? reports.length : 0;
            return { value: k, label: n ? `${t.tabs[k]} (${n})` : t.tabs[k] };
          })}
        />
      </div>

      <div className="mt-8">
        {tab === "orgs" &&
          (orgs.length ? (
            <ul className="divide-y divide-line border-t-2 border-ink">
              {orgs.map((o) => (
                <li key={o.id} className="grid gap-x-10 gap-y-4 py-6 lg:grid-cols-[1fr_auto]">
                  <div>
                    <h2 className="font-sans text-xl font-semibold">{pick(locale, o.nameAr, o.nameFr)}</h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-ink-2">
                      <span>{common[locale].orgType[o.type]}</span>
                      <Plate id={o.wilayaId} name={pick(locale, o.wilayaAr, o.wilayaFr)} />
                      <span>{timeAgo(o.createdAt, now, locale)}</span>
                      {o.claim && <span className="font-medium text-teal">{t.claim}</span>}
                    </p>
                    {o.note && (
                      <p dir="auto" className="mt-3 max-w-2xl">
                        {o.note}
                      </p>
                    )}
                    <p className="mt-2 text-[15px] text-ink-2">
                      {t.applicant}: <span className="font-medium text-ink">{o.applicant}</span>
                      {o.applicantPhone && (
                        <bdi dir="ltr" className="num ms-3">
                          {showPhone(o.applicantPhone)}
                        </bdi>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 self-start">
                    {o.proofFileId && <SecureDoc fileId={o.proofFileId} label={t.proof} />}
                    <button
                      type="button"
                      className="btn btn-teal"
                      disabled={busy === o.id}
                      onClick={() => void run(o.id, `/api/admin/orgs/${o.id}`, { decision: "verified" }, t.approved)}
                    >
                      {t.approve}
                    </button>
                    <button
                      type="button"
                      className="btn btn-line"
                      disabled={busy === o.id}
                      onClick={() => void run(o.id, `/api/admin/orgs/${o.id}`, { decision: "rejected" }, t.refused)}
                    >
                      {t.refuse}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={t.noOrgs} />
          ))}
        {tab === "orgs" && teams.length > 0 && (
          <section className="mt-14">
            <h2 className="border-b-2 border-ink pb-2 text-2xl">{t.teams}</h2>
            <ul className="divide-y divide-line">
              {teams.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5">
                  <div>
                    <p className="font-semibold">{pick(locale, o.nameAr, o.nameFr)}</p>
                    <p className="flex flex-wrap gap-x-5 text-[15px] text-ink-2">
                      <Plate id={o.wilayaId} name={pick(locale, o.wilayaAr, o.wilayaFr)} />
                      <span>{common[locale].orgType[o.type]}</span>
                    </p>
                  </div>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => setRevoking(o)}>
                    {t.revoke}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Dialog open={revoking !== null} onClose={() => setRevoking(null)} title={t.revokeAsk}>
          <p className="font-semibold">{revoking && pick(locale, revoking.nameAr, revoking.nameFr)}</p>
          <p className="mt-1 text-ink-2">{t.revokeBody}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy === "revoke"}
              onClick={async () => {
                if (await run("revoke", `/api/admin/orgs/${revoking!.id}`, { decision: "suspended" }, t.revoked)) setRevoking(null);
              }}
            >
              {t.revokeYes}
            </button>
            <button type="button" className="btn btn-line" onClick={() => setRevoking(null)}>
              {common[locale].cancel}
            </button>
          </div>
        </Dialog>

        {tab === "reports" &&
          (reports.length ? (
            <ul className="divide-y divide-line border-t-2 border-ink">
              {reports.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-5">
                  <div>
                    <p className="text-lg font-semibold">{r.reason}</p>
                    <p className="flex flex-wrap gap-x-4 text-ink-2">
                      <bdi dir="ltr" className="num font-bold text-crimson">
                        {showType(r.bloodType)}
                      </bdi>
                      <span>{pick(locale, r.wilayaAr, r.wilayaFr)}</span>
                      <span>{timeAgo(r.createdAt, now, locale)}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <Link href={`/${locale}/urgent/${r.caseId}`} className="btn btn-line btn-sm">
                      {t.view}
                    </Link>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => void run(r.id, `/api/admin/reports/${r.id}`, { decision: "dismissed" }, t.settled)}
                    >
                      {t.keep}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => void run(r.id, `/api/admin/reports/${r.id}`, { decision: "removed" }, t.settled)}
                    >
                      {t.drop}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={t.noReports} />
          ))}

        {tab === "broadcast" && (
          <form
            className="grid max-w-2xl gap-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run<{ reach: number }>(
                "broadcast",
                "/api/admin/broadcasts",
                {
                  messageAr: b.messageAr,
                  messageFr: b.messageFr,
                  bloodType: b.bloodType || null,
                  wilayaId: b.wilayaId ? Number(b.wilayaId) : null,
                  hours: Number(b.hours),
                },
                (r) => t.sent(r.reach),
              );
              if (ok) setB({ ...b, messageAr: "", messageFr: "" });
            }}
          >
            <p className="text-lg text-ink-2">{t.bLead}</p>
            <Field label={t.msgAr}>
              {(id) => (
                <textarea
                  id={id}
                  dir="rtl"
                  lang="ar"
                  rows={2}
                  className="control"
                  required
                  minLength={5}
                  maxLength={240}
                  value={b.messageAr}
                  onChange={(e) => setB({ ...b, messageAr: e.target.value })}
                />
              )}
            </Field>
            <Field label={t.msgFr}>
              {(id) => (
                <textarea
                  id={id}
                  dir="ltr"
                  lang="fr"
                  rows={2}
                  className="control"
                  required
                  minLength={5}
                  maxLength={240}
                  value={b.messageFr}
                  onChange={(e) => setB({ ...b, messageFr: e.target.value })}
                />
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t.who}>
                {(id) => (
                  <select
                    id={id}
                    className="control"
                    value={b.bloodType}
                    onChange={(e) => setB({ ...b, bloodType: e.target.value as BloodType | "" })}
                  >
                    <option value="">{t.allTypes}</option>
                    {BLOOD_TYPES.map((x) => (
                      <option key={x} value={x}>{`\u2066${showType(x)}\u2069`}</option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label={common[locale].wilaya}>
                {(id) => (
                  <WilayaSelect
                    id={id}
                    wilayas={wilayas}
                    all={common[locale].allWilayas}
                    value={b.wilayaId}
                    onChange={(e) => setB({ ...b, wilayaId: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <div>
              <p className="mb-2 font-semibold">{t.duration}</p>
              <Segmented
                label={t.duration}
                value={b.hours}
                onChange={(hours) => setB({ ...b, hours })}
                options={[
                  { value: "24", label: t.h24 },
                  { value: "72", label: t.h72 },
                  { value: "168", label: t.h168 },
                ]}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="btn btn-primary btn-lg" disabled={busy === "broadcast"}>
                {busy === "broadcast" && <Spinner />}
                {t.send}
              </button>
              <button
                type="button"
                className="btn btn-line btn-lg"
                onClick={() => void run("stop", "/api/admin/broadcasts", {}, t.stopped, "DELETE")}
              >
                {t.stop}
              </button>
            </div>
          </form>
        )}

        {tab === "settings" && (
          <div className="grid max-w-3xl gap-12">
            <section>
              <h2 className="text-2xl">{t.season}</h2>
              <p className="mb-4 mt-1 text-ink-2">{t.seasonLead}</p>
              <Segmented
                label={t.season}
                value={season.override ?? "auto"}
                onChange={(v) => void run("season", "/api/admin/season", { season: v === "auto" ? null : v }, t.saved)}
                options={[
                  { value: "auto", label: t.auto },
                  { value: "normal", label: t.normal },
                  { value: "ramadan", label: t.ramadan },
                  { value: "summer", label: t.summer },
                ]}
              />
              <p className="mt-3 text-ink-2">
                {t.seasonNow}: <strong>{t[season.season]}</strong>
              </p>
            </section>
            {hasDemo && (
              <section className="rounded-3xl bg-rose p-6 sm:p-8">
                <h2 className="text-2xl">{t.purge}</h2>
                <p className="mt-1 text-ink-2">{t.purgeLead}</p>
                <button type="button" className="btn btn-primary mt-5" onClick={() => setPurging(true)}>
                  {t.purge}
                </button>
                <Dialog open={purging} onClose={() => setPurging(false)} title={t.purgeAsk}>
                  <p className="text-ink-2">{t.purgeLead}</p>
                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy === "purge"}
                      onClick={async () => {
                        if (await run("purge", "/api/admin/purge", {}, t.purged)) setPurging(false);
                      }}
                    >
                      {busy === "purge" && <Spinner />}
                      {t.purgeYes}
                    </button>
                    <button type="button" className="btn btn-line" onClick={() => setPurging(false)}>
                      {common[locale].cancel}
                    </button>
                  </div>
                </Dialog>
              </section>
            )}
          </div>
        )}

        {tab === "audit" && (
          <div>
            <p className="mb-5 text-lg text-ink-2">{t.auditLead}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] border-t-2 border-ink">
                <thead className="text-sm text-ink-3">
                  <tr>
                    <th scope="col" className="py-3 text-start font-medium">
                      {t.when}
                    </th>
                    <th scope="col" className="py-3 text-start font-medium">
                      {t.actor}
                    </th>
                    <th scope="col" className="py-3 text-start font-medium">
                      {t.action}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {trail.map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap py-2.5 pe-6 text-ink-2">{timeAgo(r.createdAt, now, locale)}</td>
                      <td className="py-2.5 pe-6">{r.actor ?? "–"}</td>
                      <td className="py-2.5">
                        <bdi dir="ltr">
                          <code className="text-[15px]">{r.action}</code>
                          <span className="ms-3 text-sm text-ink-3">{r.targetId?.slice(0, 8)}</span>
                        </bdi>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
