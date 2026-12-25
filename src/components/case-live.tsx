"use client";

import { Check, FileText, Flag, HandHeart, MapPin, MessageCircle, Navigation, Phone, RefreshCw, ShieldCheck, ShieldX } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { common } from "@/i18n/common";
import { canGive, donorsFor, showType } from "@/lib/blood";
import { directionsUrl, RADAR_STEPS } from "@/lib/geo";
import { pick } from "@/lib/locale";
import { api, codeOf, sendOrQueue, shrinkImage, usePoll } from "@/lib/offline";
import { daysUntil, fmtDate, timeAgo, timeLeft } from "@/lib/time";
import type { CaseContext } from "@/server/cases";
import { showPhone } from "@/lib/phone";
import { BagRack, TypeMark } from "./bag";
import { ComponentTag, missingText, Plate } from "./case-row";
import { PlateletsInfo } from "./platelets-info";
import { DonorList } from "./donors";
import { useApp } from "./providers";
import { SecureDoc } from "./secure-doc";
import { PrideButton, ShareButton } from "./share";
import { Thread } from "./thread";
import { Dialog, Spinner, TrustBadge } from "./ui";

const copy = {
  ar: {
    posted: "نُشرت",
    expires: "تنتهي خلال",
    verifiedBy: "وثّقها",
    communityNote: "نشرها شخص من المجتمع ولم يؤكدها مستشفى أو نادٍ بعد. اختر «أنا في الطريق»، ثم اتصل بالعائلة قبل أن تتحرّك.",
    ofWhich: (a: number, b: number) =>
      [a && `وصل ${common.ar.bags(a)}`, b && `${common.ar.donors(b)} في الطريق أو في المركز`].filter(Boolean).join("، و"),
    accepts: "الزمر المناسبة",
    go: "أنا في الطريق",
    goBackup: "سأذهب احتياطًا",
    goLogin: "سجّل دخولك وانطلق",
    commit: "باختيارك هذا يرى المستشفى والعائلة أن كيسًا إضافيًا مغطّى. اختره فقط إن كنت ستذهب فعلًا.",
    backup: "عدد كافٍ من المتبرّعين في الطريق. يمكنك الذهاب احتياطًا إن تغيّب أحد.",
    onWay: "أنت في الطريق. شكرًا لك.",
    onWayBody: "أحضر بطاقة هويتك، واشرب ماءً، ولا تأتِ صائمًا.",
    arrivedTitle: "سجّلنا وصولك.",
    arrivedBody: "بعد التبرّع يؤكده المستشفى أو العائلة، فيمتلئ الكيس نهائيًا.",
    doneTitle: "اكتمل تبرّعك. شكرًا لك.",
    doneBody: "كيسك وصل. نوقف تنبيهاتك إلى أن يصبح جسمك جاهزًا من جديد.",
    call: "اتصل بالعائلة",
    message: "رسالة داخل التطبيق",
    arrive: "وصلت إلى المركز",
    drop: "لم أعد أستطيع الذهاب",
    dropped: "أُلغي. الكيس متاح لمتبرّع آخر.",
    demoPhone: "رقم تجريبي، لا يمكن الاتصال به.",
    queued: "أنت دون اتصال. سنسجّلك في الطريق فور عودة الشبكة.",
    incompatible: "زمرتك لا تناسب هذه الحالة، لكن مشاركتها قد توصلها إلى من يناسبها.",
    cooldown: (d: string, n: number) => `تبرّعت مؤخرًا. يمكنك التبرّع من جديد يوم ${d}، بعد ${n} يومًا.`,
    noType: "أضف زمرة دمك إلى حسابك لتتمكن من الرد.",
    addType: "أكمل حسابي",
    closedTitle: { fulfilled: "اكتملت هذه الحالة", expired: "انتهت مدة هذه الحالة", cancelled: "أُغلقت هذه الحالة", open: "" },
    closedBody: "شكرًا لكل من تحرّك. ما زال آخرون في الولاية نفسها بحاجة إليك.",
    others: "الحالات المفتوحة في هذه الولاية",
    radar: "رادار الدم",
    radarText: (n: number, km: number) =>
      n === 0 ? `لا متبرّع متوافقًا ومتاحًا ضمن ${km} كم حاليًا.` : `نبّه الرادار المتوافقين والمتاحين ضمن ${km} كم: ${common.ar.donors(n)}.`,
    radarNext: (km: number, left: string | null) => `إن لم تكتمل الأكياس يتّسع إلى ${km} كم${left ? ` بعد ${left}` : " خلال دقيقة"}.`,
    radarCommunity: "يبقى ضمن 15 كم إلى أن تُوثّق الحالة.",
    radarFull: "الأكياس مغطّاة، لا حاجة إلى توسيع النطاق.",
    directions: "الطريق إلى المستشفى",
    report: "أبلغ عن هذه الحالة",
    reportTitle: "ما المشكلة؟",
    reasons: ["الحالة غير حقيقية", "الرقم لا يجيب أو خاطئ", "لم تعد هناك حاجة", "طلب مال مقابل الدم"],
    reported: "وصل بلاغك. يراجعه فريقنا.",
    manage: "إدارة طلبك",
    renew: "ما زلنا بحاجة، جدّد 48 ساعة",
    renewed: "جُدّد الطلب 48 ساعة.",
    covered: "اكتفينا، شكرًا",
    cancel: "أغلق الطلب",
    closed: "أُغلق الطلب.",
    donors: "المتبرّعون القادمون",
    noDonors: "لا أحد في الطريق بعد. شارك البطاقة لتصل إلى عدد أكبر.",
    slipAdd: "أضف صورة وصفة الدم",
    slipHint: "تبقى خاصة. يراها فقط فريق موثوق ليوثّق حالتك.",
    slipOk: "وصلت الوصفة. ينظر فيها فريق موثوق في ولايتك.",
    team: "للفريق الموثوق",
    teamClose: "اكتملت، أغلق الحالة",
    slipNone: "لم تُرفق وصفة دم.",
    slipTitle: "وصفة الدم",
    verify: "وثّق الحالة",
    reject: "تعذّر التوثيق",
    verified: "وُثّقت الحالة. يتّسع الرادار الآن.",
    rejected: "أُبلغ صاحب الطلب.",
  },
  fr: {
    posted: "Publié",
    expires: "Expire dans",
    verifiedBy: "Vérifié par",
    communityNote:
      "Publié par un particulier, pas encore confirmé par un hôpital ou un club. Choisissez « Je suis en route », puis appelez la famille avant de partir.",
    ofWhich: (a: number, b: number) =>
      [a && `${common.fr.bags(a)} reçue${a > 1 ? "s" : ""}`, b && `${common.fr.donors(b)} en route ou au centre`]
        .filter(Boolean)
        .join(", "),
    accepts: "Groupes acceptés",
    go: "Je suis en route",
    goBackup: "J'y vais en renfort",
    goLogin: "Me connecter et y aller",
    commit: "L'hôpital et la famille verront une poche de plus couverte. Choisissez ceci seulement si vous y allez vraiment.",
    backup: "Assez de donneurs sont en route. Vous pouvez y aller en renfort si quelqu'un manque.",
    onWay: "Vous êtes en route. Merci.",
    onWayBody: "Prenez votre pièce d'identité, buvez de l'eau et ne venez pas à jeun.",
    arrivedTitle: "Votre arrivée est notée.",
    arrivedBody: "Après le don, l'hôpital ou la famille le confirme et la poche se remplit pour de bon.",
    doneTitle: "Votre don est fait. Merci.",
    doneBody: "Votre poche est arrivée. Vos alertes sont en pause le temps que votre corps récupère.",
    call: "Appeler la famille",
    message: "Message dans l'app",
    arrive: "Je suis au centre",
    drop: "Je ne peux plus venir",
    dropped: "Annulé. La poche est disponible pour un autre donneur.",
    demoPhone: "Numéro de démonstration, il ne peut pas être appelé.",
    queued: "Vous êtes hors ligne. Nous vous noterons en route dès le retour du réseau.",
    incompatible: "Votre groupe ne convient pas à ce cas, mais le partager peut atteindre la bonne personne.",
    cooldown: (d: string, n: number) => `Vous avez donné récemment. Prochain don possible le ${d}, dans ${n} jours.`,
    noType: "Ajoutez votre groupe sanguin à votre compte pour pouvoir répondre.",
    addType: "Compléter mon compte",
    closedTitle: { fulfilled: "Ce cas est couvert", expired: "Ce cas a expiré", cancelled: "Ce cas est clôturé", open: "" },
    closedBody: "Merci à tous ceux qui se sont mobilisés. D'autres patients de la wilaya attendent encore.",
    others: "Cas ouverts dans cette wilaya",
    radar: "Radar du sang",
    radarText: (n: number, km: number) =>
      n === 0
        ? `Aucun donneur compatible et disponible à moins de ${km} km.`
        : `${common.fr.donors(n)} compatible${n > 1 ? "s" : ""} et disponible${n > 1 ? "s" : ""} alerté${n > 1 ? "s" : ""} à moins de ${km} km.`,
    radarNext: (km: number, left: string | null) =>
      `S'il manque encore des poches, il s'élargit à ${km} km${left ? ` dans ${left}` : " d'ici une minute"}.`,
    radarCommunity: "Il reste à 15 km tant que le cas n'est pas vérifié.",
    radarFull: "Les poches sont couvertes, inutile d'élargir.",
    directions: "Itinéraire vers l'hôpital",
    report: "Signaler ce cas",
    reportTitle: "Quel est le problème ?",
    reasons: ["Ce cas n'est pas réel", "Le numéro est faux ou ne répond pas", "Le besoin n'existe plus", "On demande de l'argent"],
    reported: "Signalement reçu. Notre équipe l'examine.",
    manage: "Gérer votre demande",
    renew: "Toujours besoin, renouveler 48 h",
    renewed: "Demande renouvelée pour 48 h.",
    covered: "C'est couvert, merci",
    cancel: "Clôturer",
    closed: "Demande clôturée.",
    donors: "Donneurs attendus",
    noDonors: "Personne en route pour l'instant. Partagez la carte pour toucher plus de monde.",
    slipAdd: "Ajouter la photo du bon de sang",
    slipHint: "Elle reste privée. Seule une équipe vérifiée la voit pour confirmer votre cas.",
    slipOk: "Bon reçu. Une équipe vérifiée de votre wilaya l'examine.",
    team: "Pour l'équipe vérifiée",
    teamClose: "C'est couvert, clôturer",
    slipNone: "Aucun bon de sang joint.",
    slipTitle: "Bon de sang",
    verify: "Vérifier le cas",
    reject: "Impossible à vérifier",
    verified: "Cas vérifié. Le radar s'élargit.",
    rejected: "L'auteur est prévenu.",
  },
  en: {
    posted: "Publié",
    expires: "Expire dans",
    verifiedBy: "Vérifié par",
    communityNote:
      "Publié par un particulier, pas encore confirmé par un hôpital ou un club. Choisissez « Je suis en route », puis appelez la famille avant de partir.",
    ofWhich: (a: number, b: number) =>
      [a && `${common.fr.bags(a)} reçue${a > 1 ? "s" : ""}`, b && `${common.fr.donors(b)} en route ou au centre`]
        .filter(Boolean)
        .join(", "),
    accepts: "Groupes acceptés",
    go: "Je suis en route",
    goBackup: "J'y vais en renfort",
    goLogin: "Me connecter et y aller",
    commit: "L'hôpital et la famille verront une poche de plus couverte. Choisissez ceci seulement si vous y allez vraiment.",
    backup: "Assez de donneurs sont en route. Vous pouvez y aller en renfort si quelqu'un manque.",
    onWay: "Vous êtes en route. Merci.",
    onWayBody: "Prenez votre pièce d'identité, buvez de l'eau et ne venez pas à jeun.",
    arrivedTitle: "Votre arrivée est notée.",
    arrivedBody: "Après le don, l'hôpital ou la famille le confirme et la poche se remplit pour de bon.",
    doneTitle: "Votre don est fait. Merci.",
    doneBody: "Votre poche est arrivée. Vos alertes sont en pause le temps que votre corps récupère.",
    call: "Appeler la famille",
    message: "Message dans l'app",
    arrive: "Je suis au centre",
    drop: "Je ne peux plus venir",
    dropped: "Annulé. La poche est disponible pour un autre donneur.",
    demoPhone: "Numéro de démonstration, il ne peut pas être appelé.",
    queued: "Vous êtes hors ligne. Nous vous noterons en route dès le retour du réseau.",
    incompatible: "Votre groupe ne convient pas à ce cas, mais le partager peut atteindre la bonne personne.",
    cooldown: (d: string, n: number) => `Vous avez donné récemment. Prochain don possible le ${d}, dans ${n} jours.`,
    noType: "Ajoutez votre groupe sanguin à votre compte pour pouvoir répondre.",
    addType: "Compléter mon compte",
    closedTitle: { fulfilled: "Ce cas est couvert", expired: "Ce cas a expiré", cancelled: "Ce cas est clôturé", open: "" },
    closedBody: "Merci à tous ceux qui se sont mobilisés. D'autres patients de la wilaya attendent encore.",
    others: "Cas ouverts dans cette wilaya",
    radar: "Radar du sang",
    radarText: (n: number, km: number) =>
      n === 0
        ? `Aucun donneur compatible et disponible à moins de ${km} km.`
        : `${common.fr.donors(n)} compatible${n > 1 ? "s" : ""} et disponible${n > 1 ? "s" : ""} alerté${n > 1 ? "s" : ""} à moins de ${km} km.`,
    radarNext: (km: number, left: string | null) =>
      `S'il manque encore des poches, il s'élargit à ${km} km${left ? ` dans ${left}` : " d'ici une minute"}.`,
    radarCommunity: "Il reste à 15 km tant que le cas n'est pas vérifié.",
    radarFull: "Les poches sont couvertes, inutile d'élargir.",
    directions: "Itinéraire vers l'hôpital",
    report: "Signaler ce cas",
    reportTitle: "Quel est le problème ?",
    reasons: ["Ce cas n'est pas réel", "Le numéro est faux ou ne répond pas", "Le besoin n'existe plus", "On demande de l'argent"],
    reported: "Signalement reçu. Notre équipe l'examine.",
    manage: "Gérer votre demande",
    renew: "Toujours besoin, renouveler 48 h",
    renewed: "Demande renouvelée pour 48 h.",
    covered: "C'est couvert, merci",
    cancel: "Clôturer",
    closed: "Demande clôturée.",
    donors: "Donneurs attendus",
    noDonors: "Personne en route pour l'instant. Partagez la carte pour toucher plus de monde.",
    slipAdd: "Ajouter la photo du bon de sang",
    slipHint: "Elle reste privée. Seule une équipe vérifiée la voit pour confirmer votre cas.",
    slipOk: "Bon reçu. Une équipe vérifiée de votre wilaya l'examine.",
    team: "Pour l'équipe vérifiée",
    teamClose: "C'est couvert, clôturer",
    slipNone: "Aucun bon de sang joint.",
    slipTitle: "Bon de sang",
    verify: "Vérifier le cas",
    reject: "Impossible à vérifier",
    verified: "Cas vérifié. Le radar s'élargit.",
    rejected: "L'auteur est prévenu.",
  }
};

function Radar({ ctx }: { ctx: CaseContext }) {
  const { locale, now } = useApp();
  const t = copy[locale];
  const { view: c } = ctx;
  const radius = c.radarRadiusKm;
  const next = RADAR_STEPS.find((s) => s > radius);
  const reach = RADAR_STEPS.findIndex((s) => s === radius) + 1;
  const r = (i: number) => 13 + i * 13.5;
  return (
    <section className="flex flex-col gap-5 rounded-3xl bg-rose p-5 sm:flex-row sm:items-center sm:p-7">
      <svg viewBox="0 0 200 200" className="mx-auto w-44 shrink-0 sm:mx-0" aria-hidden="true">
        {RADAR_STEPS.map((step, i) => (
          <circle
            key={step}
            cx="100"
            cy="100"
            r={r(i + 1)}
            fill={i < reach ? "var(--color-crimson)" : "none"}
            fillOpacity=".09"
            stroke={i < reach ? "var(--color-crimson)" : "#dcb9c1"}
            strokeWidth={i < reach ? 1.6 : 1.2}
            strokeDasharray={i < reach ? undefined : "2 5"}
          />
        ))}
        {reach > 0 && c.status === "open" && (
          <circle className="radar-ring" cx="100" cy="100" r={r(reach)} fill="none" stroke="var(--color-crimson)" strokeWidth="2.5" />
        )}
        <circle cx="100" cy="100" r="10" fill="var(--color-crimson)" />
        {RADAR_STEPS.map((step, i) => (
          <text
            key={step}
            x="100"
            y={100 - r(i + 1) + 4}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill={i < reach ? "var(--color-crimson-deep)" : "#8f7b80"}
            stroke="var(--color-rose)"
            strokeWidth="4"
            paintOrder="stroke"
            className="num"
          >
            {step}
          </text>
        ))}
      </svg>
      <div>
        <h2 className="text-lg">{t.radar}</h2>
        <p className="mt-1.5 text-[1.05rem]">{t.radarText(c.radarNotified, radius || 15)}</p>
        <p className="mt-1 text-ink-2">
          {c.verification !== "verified"
            ? t.radarCommunity
            : c.bagsPledged >= c.bagsNeeded
              ? t.radarFull
              : next && c.radarNextAt && t.radarNext(next, timeLeft(c.radarNextAt, now, locale))}
        </p>
      </div>
    </section>
  );
}

export function CaseLive({ initial }: { initial: CaseContext }) {
  const { locale, viewer, now, say, fail } = useApp();
  const t = copy[locale];
  const [ctx, setCtx] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [phone, setPhone] = useState<{ phone: string; demo: boolean } | null>(null);
  const [chat, setChat] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [queued, setQueued] = useState(false);
  const { view: c, myPledge, isOwner, canVerify } = ctx;
  const url = `/api/cases/${c.id}`;
  const place = pick(locale, c.placeAr, c.placeFr);
  const covered = c.bagsPledged >= c.bagsNeeded;
  const open = c.status === "open";
  const left = timeLeft(c.expiresAt, now, locale);

  const refresh = useCallback(async () => {
    try {
      setCtx(await api<CaseContext>(url));
    } catch {
      // Offline: what is on screen stays.
    }
  }, [url]);
  usePoll(refresh, 8000);

  async function act(action: string, body: Record<string, unknown> = {}, done?: string) {
    setBusy(action);
    try {
      const r = await api<{ context?: CaseContext }>(`${url}/${action}`, { body });
      if (r.context) setCtx(r.context);
      if (done) say(done);
      return true;
    } catch (error) {
      fail(error);
      if (codeOf(error) === "case_closed") void refresh();
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function goNow() {
    setBusy("pledge");
    try {
      const r = await sendOrQueue<{ context: CaseContext }>({
        key: `pledge-${c.id}`,
        kind: "pledge",
        url: `${url}/pledge`,
        body: { idempotencyKey: crypto.randomUUID() },
      });
      if (r.queued) {
        setQueued(true);
        say(t.queued, "info");
      } else if (r.data?.context) setCtx(r.data.context);
    } catch (error) {
      fail(error);
      void refresh();
    } finally {
      setBusy(null);
    }
  }

  async function call() {
    if (phone) return;
    setBusy("contact");
    try {
      setPhone(await api<{ phone: string; demo: boolean }>(`${url}/contact`, { method: "POST", body: {} }));
    } catch (error) {
      fail(error);
    } finally {
      setBusy(null);
    }
  }

  async function addSlip(file: File | undefined) {
    if (!file) return;
    setBusy("slip");
    try {
      const form = new FormData();
      form.set("purpose", "bon_de_sang");
      form.set("file", await shrinkImage(file));
      const { id } = await api<{ id: string }>("/api/files", { form });
      const r = await api<{ context: CaseContext }>(`${url}/slip`, { body: { fileId: id } });
      setCtx(r.context);
      say(t.slipOk);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(null);
    }
  }

  const here = `/${locale}/urgent/${c.id}`;
  const rest = viewer?.nextEligibleAt && new Date(viewer.nextEligibleAt).getTime() > now ? viewer.nextEligibleAt : null;
  const fits = viewer?.bloodType ? canGive(viewer.bloodType, c.bloodType, c.component) : null;

  const callButton = phone ? (
    phone.demo ? (
      <p className="rounded-xl bg-white px-4 py-2 text-center">
        <bdi dir="ltr" className="num block text-xl font-bold">
          {showPhone(phone.phone)}
        </bdi>
        <span className="text-sm text-ink-2">{t.demoPhone}</span>
      </p>
    ) : (
      <a href={`tel:${phone.phone}`} className="btn btn-teal">
        <Phone className="size-5" />
        <bdi dir="ltr" className="num text-lg">
          {showPhone(phone.phone)}
        </bdi>
      </a>
    )
  ) : (
    <button type="button" className="btn btn-teal" onClick={() => void call()} disabled={busy === "contact"}>
      {busy === "contact" ? <Spinner /> : <Phone className="size-5" />}
      {t.call}
    </button>
  );

  function panel() {
    if (!open && !isOwner) {
      return (
        <div className="rounded-3xl bg-mint p-6">
          <h2 className="text-xl">{t.closedTitle[c.status]}</h2>
          <p className="mt-2 text-ink-2">{t.closedBody}</p>
          <Link href={`/${locale}/urgent?wilaya=${c.wilayaId}`} className="btn btn-primary mt-5 w-full">
            {t.others}
          </Link>
        </div>
      );
    }
    if (isOwner) {
      return (
        <div className="rounded-3xl bg-mint p-6">
          <h2 className="text-xl">{open ? t.manage : t.closedTitle[c.status]}</h2>
          <div className="mt-4 grid gap-2.5">
            {(open || c.status === "expired") && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy === "renew"}
                onClick={() => void act("renew", {}, t.renewed)}
              >
                <RefreshCw className="size-5" />
                {t.renew}
              </button>
            )}
            {open && (
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" className="btn btn-teal" onClick={() => void act("close", { outcome: "fulfilled" }, t.closed)}>
                  {t.covered}
                </button>
                <button
                  type="button"
                  className="btn bg-white hover:bg-mint-2"
                  onClick={() => void act("close", { outcome: "cancelled" }, t.closed)}
                >
                  {t.cancel}
                </button>
              </div>
            )}
            {open && c.verification !== "verified" && (
              <label className="btn cursor-pointer bg-white hover:bg-mint-2">
                {busy === "slip" ? <Spinner /> : <FileText className="size-5" />}
                {t.slipAdd}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="sr-only"
                  onChange={(e) => void addSlip(e.target.files?.[0])}
                />
              </label>
            )}
          </div>
          {open && c.verification !== "verified" && <p className="mt-3 text-sm text-ink-2">{ctx.slipId ? t.slipOk : t.slipHint}</p>}
        </div>
      );
    }
    if (myPledge) {
      const state = myPledge.status;
      return (
        <div className="rounded-3xl bg-mint p-6">
          <h2 className="text-xl">{state === "completed" ? t.doneTitle : state === "arrived" ? t.arrivedTitle : t.onWay}</h2>
          <p className="mt-2 text-ink-2">{state === "completed" ? t.doneBody : state === "arrived" ? t.arrivedBody : t.onWayBody}</p>
          {state === "completed" && <PrideButton pledgeId={myPledge.id} className="btn btn-teal mt-5 w-full" />}
          {state !== "completed" && (
            <div className="mt-5 grid gap-2.5">
              {state === "on_the_way" && (
                <button type="button" className="btn btn-primary btn-lg" disabled={busy === "arrive"} onClick={() => void act("arrive")}>
                  <MapPin className="size-5" />
                  {t.arrive}
                </button>
              )}
              {callButton}
              <button type="button" className="btn bg-white text-teal hover:bg-mint-2" aria-expanded={chat} onClick={() => setChat(!chat)}>
                <MessageCircle className="size-5" />
                {t.message}
              </button>
              {chat && <Thread caseId={c.id} />}
              <button
                type="button"
                className="py-2 font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
                onClick={() => void act("unpledge", {}, t.dropped)}
              >
                {t.drop}
              </button>
            </div>
          )}
        </div>
      );
    }
    if (queued) return <p className="rounded-3xl bg-honey-soft p-6 font-medium text-honey-ink">{t.queued}</p>;
    if (viewer && !viewer.bloodType) {
      return (
        <div className="rounded-3xl bg-mint p-6">
          <p className="font-medium">{t.noType}</p>
          <Link href={`/${locale}/welcome?next=${encodeURIComponent(here)}`} className="btn btn-primary mt-4 w-full">
            {t.addType}
          </Link>
        </div>
      );
    }
    if (fits === false) return <p className="rounded-3xl bg-rose p-6">{t.incompatible}</p>;
    if (rest)
      return (
        <p className="rounded-3xl bg-honey-soft p-6 text-honey-ink">
          {t.cooldown(fmtDate(rest, locale, { weekday: true }), daysUntil(rest, now))}
        </p>
      );
    return (
      <div className="rounded-3xl bg-mint p-6">
        <p className="mb-4 text-ink-2">{covered ? t.backup : t.commit}</p>
        {viewer ? (
          <button type="button" className="btn btn-primary btn-lg w-full" disabled={busy === "pledge"} onClick={() => void goNow()}>
            {busy === "pledge" ? <Spinner /> : <HandHeart className="size-6" />}
            {covered ? t.goBackup : t.go}
          </button>
        ) : (
          <Link href={`/${locale}/login?next=${encodeURIComponent(here)}`} className="btn btn-primary btn-lg w-full">
            <HandHeart className="size-6" />
            {t.goLogin}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_23.5rem]">
      <div className="min-w-0">
        <div className="flex items-start gap-5 sm:gap-8">
          <TypeMark type={c.bloodType} solid={c.verification === "verified"} width={96} />
          <div className="min-w-0 pt-1">
            <h1 className="text-[1.6rem] sm:text-4xl">{place}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-ink-2">
              <Plate id={c.wilayaId} name={pick(locale, c.wilayaAr, c.wilayaFr)} />
              <ComponentTag component={c.component} />
              <TrustBadge verified={c.verification === "verified"} />
            </p>
            {c.component === "platelets" && <PlateletsInfo />}
          </div>
        </div>

        <div className="mt-8">
          <BagRack needed={c.bagsNeeded} pledged={c.bagsPledged} completed={c.bagsCompleted} width={50} label={missingText(locale, c)} />
          <p aria-live="polite" className={`mt-4 font-display text-2xl font-bold sm:text-3xl ${covered ? "text-teal" : "text-crimson"}`}>
            {missingText(locale, c)}
          </p>
          {c.bagsPledged > 0 && <p className="mt-1 text-ink-2">{t.ofWhich(c.bagsCompleted, c.bagsPledged - c.bagsCompleted)}</p>}
        </div>

        {c.note && (
          <blockquote dir="auto" className="mt-7 border-s-4 border-crimson ps-5 text-lg">
            {c.note}
          </blockquote>
        )}
      </div>

      <aside className="grid content-start gap-4 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        {panel()}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
          <a href={directionsUrl(c)} target="_blank" rel="noopener noreferrer" className="btn btn-line">
            <Navigation className="size-5" />
            {t.directions}
          </a>
          <ShareButton
            kind="case"
            id={c.id}
            code={c.code}
            text={{
              ar: `مطلوب متبرّعون بالدم ${showType(c.bloodType)} في ${c.placeAr}، ${c.wilayaAr}.`,
              fr: `Recherche donneurs ${showType(c.bloodType)} : ${c.placeFr}, ${c.wilayaFr}.`,
              en: `Blood donors needed (${showType(c.bloodType)}) in ${c.placeFr || c.placeAr}, ${c.wilayaFr || c.wilayaAr}.`,
            }}
          />
        </div>
        {viewer && !isOwner && open && (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 py-2 text-[15px] text-ink-3 hover:text-ink"
            onClick={() => setReporting(true)}
          >
            <Flag className="size-4" aria-hidden="true" />
            {t.report}
          </button>
        )}
      </aside>

      <div className="min-w-0">
        <dl className="grid gap-x-10 gap-y-4 border-t border-line pt-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-ink-3">{t.accepts}</dt>
            <dd dir="ltr" className="num mt-1 flex flex-wrap gap-x-3 text-lg font-bold rtl:justify-end">
              {donorsFor(c.bloodType, c.component).map((b) => (
                <span key={b}>{showType(b)}</span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-3">{t.posted}</dt>
            <dd className="mt-1 font-semibold">
              {timeAgo(c.createdAt, now, locale)}
              {open && left && <span className="ms-4 font-normal text-ink-2">{`${t.expires} ${left}`}</span>}
            </dd>
          </div>
        </dl>
        <div className="border-b border-line py-5">
          {c.verification === "verified" ? (
            <p className="flex items-start gap-2 text-teal-deep">
              <ShieldCheck className="mt-1 size-5 shrink-0" aria-hidden="true" />
              <span>
                {t.verifiedBy} <strong>{pick(locale, c.verifiedByAr, c.verifiedByFr) || common[locale].brand}</strong>
              </span>
            </p>
          ) : (
            <p className="text-ink-2">{t.communityNote}</p>
          )}
        </div>
        {open && (
          <div className="mt-8">
            <Radar ctx={ctx} />
          </div>
        )}

        {canVerify && (
          <section className="mt-8 rounded-3xl border-2 border-teal p-5 sm:p-7">
            <h2 className="text-xl">{t.team}</h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {ctx.slipId ? <SecureDoc fileId={ctx.slipId} label={t.slipTitle} /> : <p className="self-center text-ink-2">{t.slipNone}</p>}
              {!isOwner && callButton}
              {open && c.verification !== "verified" && (
                <>
                  <button
                    type="button"
                    className="btn btn-teal"
                    disabled={busy === "verify"}
                    onClick={() => void act("verify", { decision: "verified" }, t.verified)}
                  >
                    <ShieldCheck className="size-5" />
                    {t.verify}
                  </button>
                  {c.verification !== "rejected" && (
                    <button
                      type="button"
                      className="btn btn-line"
                      disabled={busy === "verify"}
                      onClick={() => void act("verify", { decision: "rejected" }, t.rejected)}
                    >
                      <ShieldX className="size-5" />
                      {t.reject}
                    </button>
                  )}
                </>
              )}
              {open && (
                <button
                  type="button"
                  className="btn btn-line"
                  disabled={busy === "close"}
                  onClick={() => void act("close", { outcome: "fulfilled" }, t.closed)}
                >
                  <Check className="size-5" />
                  {t.teamClose}
                </button>
              )}
            </div>
          </section>
        )}

        {(isOwner || canVerify) && (
          <section className="mt-8">
            <h2 className="text-xl">{t.donors}</h2>
            {ctx.pledges.length ? (
              <DonorList caseId={c.id} pledges={ctx.pledges} onChange={() => void refresh()} chat={isOwner} />
            ) : (
              <p className="mt-2 text-ink-2">{t.noDonors}</p>
            )}
          </section>
        )}
      </div>

      <Dialog open={reporting} onClose={() => setReporting(false)} title={t.reportTitle}>
        <div className="grid gap-2.5">
          {t.reasons.map((reason) => (
            <button
              key={reason}
              type="button"
              className="btn btn-line justify-start"
              onClick={async () => {
                if (await act("report", { reason }, t.reported)) setReporting(false);
              }}
            >
              {reason}
            </button>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
