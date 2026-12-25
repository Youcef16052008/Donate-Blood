"use client";

import { BellRing, Download, LogOut, Pencil, Smartphone, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { common } from "@/i18n/common";
import { COOLDOWN_DAYS, patientsFor, showType } from "@/lib/blood";
import { api } from "@/lib/offline";
import { daysUntil, fmtDate } from "@/lib/time";
import type { CaseView, DriveView, Viewer } from "@/lib/types";
import { Bag, TypeMark } from "./bag";
import { CaseRow } from "./case-row";
import { DriveCard } from "./drive-card";
import { useApp } from "./providers";
import { Dialog, Spinner, Toggle } from "./ui";

const copy = {
  ar: {
    noType: "لم تحدّد زمرة دمك",
    edit: "عدّل حسابي",
    ready: "أنت جاهز للتبرّع",
    readyBody: "دمك يناسب مرضى زمرهم:",
    rest: (n: number) => `ترتاح ${n} يومًا بعد`,
    restBody: (d: string) => `أوقفنا التنبيهات العاجلة. يمكنك التبرّع من جديد يوم ${d}.`,
    alerts: "التنبيهات",
    active: "نبّهني بالحالات القريبة المتوافقة",
    activeHint: "ضمن 15 كم أولًا، ثم أبعد إن بقي نقص.",
    platelets: "أقبل التبرّع بالصفائح",
    plateletsHint: "نحو ساعة ونصف. ضروري لمرضى السرطان والأطفال.",
    install: "ثبّت حياة DZ على هاتفك",
    push: "فعّل الإشعارات على هذا الهاتف",
    pushOn: "الإشعارات مفعّلة على هذا الهاتف",
    pushDenied: "الإشعارات محظورة في إعدادات المتصفح لهذا الموقع.",
    pushIos: "على آيفون: أضف حياة DZ إلى الشاشة الرئيسية أولًا، ثم افتحه من هناك.",
    pushNo: "هذا المتصفح لا يدعم الإشعارات. ستجد تنبيهاتك داخل التطبيق.",
    last: "تبرّعت خارج المنصة؟",
    lastHint: "سجّل التاريخ لنحسب موعدك القادم.",
    save: "سجّل",
    saved: "حُفظ.",
    onWay: "حالة أنت في الطريق إليها",
    cases: "طلباتي",
    drives: "تذاكري",
    desk: "مكتب العمل",
    admin: "الإدارة",
    data: "بياناتي",
    download: "نزّل كل بياناتي",
    remove: "احذف حسابي",
    removeTitle: "حذف الحساب نهائيًا؟",
    removeBody: "تُحذف طلباتك ورسائلك وتذاكرك وتاريخ تبرّعك. لا يمكن التراجع عن ذلك.",
    removeYes: "نعم، احذف كل شيء",
    logout: "خروج",
  },
  fr: {
    noType: "Groupe sanguin non renseigné",
    edit: "Modifier mon compte",
    ready: "Vous pouvez donner",
    readyBody: "Votre sang convient aux patients :",
    rest: (n: number) => `Encore ${n} jours de repos`,
    restBody: (d: string) => `Les alertes urgentes sont en pause. Prochain don possible le ${d}.`,
    alerts: "Alertes",
    active: "Me prévenir des cas proches et compatibles",
    activeHint: "À moins de 15 km d'abord, puis plus loin s'il manque des poches.",
    platelets: "J'accepte de donner des plaquettes",
    plateletsHint: "Environ une heure et demie. Indispensable en oncologie et en pédiatrie.",
    install: "Installer HayatDZ sur ce téléphone",
    push: "Activer les notifications sur ce téléphone",
    pushOn: "Notifications actives sur ce téléphone",
    pushDenied: "Les notifications sont bloquées dans les réglages du navigateur pour ce site.",
    pushIos: "Sur iPhone : ajoutez d'abord HayatDZ à l'écran d'accueil, puis ouvrez-le depuis là.",
    pushNo: "Ce navigateur ne gère pas les notifications. Vos alertes restent visibles dans l'app.",
    last: "Vous avez donné ailleurs ?",
    lastHint: "Notez la date pour calculer votre prochain don.",
    save: "Noter",
    saved: "Enregistré.",
    onWay: "Vous êtes en route vers ce cas",
    cases: "Mes demandes",
    drives: "Mes billets",
    desk: "Espace équipe",
    admin: "Administration",
    data: "Mes données",
    download: "Télécharger mes données",
    remove: "Supprimer mon compte",
    removeTitle: "Supprimer définitivement le compte ?",
    removeBody: "Vos demandes, messages, billets et dates de don seront effacés. C'est irréversible.",
    removeYes: "Oui, tout supprimer",
    logout: "Déconnexion",
  },
  en: {
    noType: "Groupe sanguin non renseigné",
    edit: "Modifier mon compte",
    ready: "Vous pouvez donner",
    readyBody: "Votre sang convient aux patients :",
    rest: (n: number) => `Encore ${n} jours de repos`,
    restBody: (d: string) => `Les alertes urgentes sont en pause. Prochain don possible le ${d}.`,
    alerts: "Alertes",
    active: "Me prévenir des cas proches et compatibles",
    activeHint: "À moins de 15 km d'abord, puis plus loin s'il manque des poches.",
    platelets: "J'accepte de donner des plaquettes",
    plateletsHint: "Environ une heure et demie. Indispensable en oncologie et en pédiatrie.",
    install: "Installer HayatDZ sur ce téléphone",
    push: "Activer les notifications sur ce téléphone",
    pushOn: "Notifications actives sur ce téléphone",
    pushDenied: "Les notifications sont bloquées dans les réglages du navigateur pour ce site.",
    pushIos: "Sur iPhone : ajoutez d'abord HayatDZ à l'écran d'accueil, puis ouvrez-le depuis là.",
    pushNo: "Ce navigateur ne gère pas les notifications. Vos alertes restent visibles dans l'app.",
    last: "Vous avez donné ailleurs ?",
    lastHint: "Notez la date pour calculer votre prochain don.",
    save: "Noter",
    saved: "Enregistré.",
    onWay: "Vous êtes en route vers ce cas",
    cases: "Mes demandes",
    drives: "Mes billets",
    desk: "Espace équipe",
    admin: "Administration",
    data: "Mes données",
    download: "Télécharger mes données",
    remove: "Supprimer mon compte",
    removeTitle: "Supprimer définitivement le compte ?",
    removeBody: "Vos demandes, messages, billets et dates de don seront effacés. C'est irréversible.",
    removeYes: "Oui, tout supprimer",
    logout: "Déconnexion",
  }
};

const toKey = (base64: string) => {
  const raw = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

type InstallPrompt = Event & { prompt: () => Promise<void> };

function InstallButton() {
  const { locale } = useApp();
  const [offer, setOffer] = useState<InstallPrompt | null>(null);
  useEffect(() => {
    const keep = (e: Event) => {
      e.preventDefault();
      setOffer(e as InstallPrompt);
    };
    const done = () => setOffer(null);
    window.addEventListener("beforeinstallprompt", keep);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", keep);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (!offer) return null;
  return (
    <button type="button" className="btn btn-soft justify-self-start" onClick={() => void offer.prompt()}>
      <Smartphone className="size-5" aria-hidden="true" />
      {copy[locale].install}
    </button>
  );
}

function PushSwitch() {
  const { locale, fail } = useApp();
  const t = copy[locale];
  const [state, setState] = useState<"checking" | "off" | "on" | "denied" | "ios" | "none">("checking");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setState(/iphone|ipad/i.test(navigator.userAgent) ? "ios" : "none");
      }
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      setState((await reg?.pushManager.getSubscription()) ? "on" : "off");
    })().catch(() => setState("none"));
  }, []);

  async function enable() {
    setBusy(true);
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("denied");
      const [{ publicKey }, reg] = await Promise.all([api<{ publicKey: string }>("/api/push"), navigator.serviceWorker.ready]);
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) });
      await api("/api/push", { body: sub.toJSON() });
      setState("on");
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking") return null;
  if (state === "off") {
    return (
      <button type="button" className="btn btn-teal justify-self-start" onClick={() => void enable()} disabled={busy}>
        {busy ? <Spinner /> : <BellRing className="size-5" aria-hidden="true" />}
        {t.push}
      </button>
    );
  }
  return (
    <p className={state === "on" ? "flex items-center gap-2 font-semibold text-teal" : "text-ink-2"}>
      {state === "on" && <BellRing className="size-5" aria-hidden="true" />}
      {{ on: t.pushOn, denied: t.pushDenied, ios: t.pushIos, none: t.pushNo }[state]}
    </p>
  );
}

export function Account({ me, current, cases, drives }: { me: Viewer; current: CaseView | null; cases: CaseView[]; drives: DriveView[] }) {
  const { locale, now, viewer, say, fail } = useApp();
  const t = copy[locale];
  const router = useRouter();
  const [active, setActive] = useState(me.isDonorActive);
  const [platelets, setPlatelets] = useState(me.givesPlatelets);
  const [last, setLast] = useState("");
  const [confirm, setConfirm] = useState(false);
  const resting = me.nextEligibleAt && new Date(me.nextEligibleAt).getTime() > now ? me.nextEligibleAt : null;
  const days = resting ? daysUntil(resting, now) : 0;

  async function patch(body: Record<string, unknown>) {
    try {
      await api("/api/me", { method: "PATCH", body });
      say(t.saved);
      router.refresh();
    } catch (error) {
      fail(error);
    }
  }
  async function leave(erase: boolean) {
    try {
      await (erase ? api("/api/me", { method: "DELETE", body: {} }) : api("/api/auth/logout", { method: "POST", body: {} }));
      navigator.serviceWorker?.controller?.postMessage({ type: "forget" });
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload drops every personal page from memory
      window.location.assign(`/${locale}`);
    } catch (error) {
      fail(error);
    }
  }

  const heading = "mb-2 border-b-2 border-ink pb-2 text-xl";
  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[23rem_minmax(0,1fr)]">
      <div className="grid content-start gap-8">
        <section className="rounded-3xl bg-rose p-6">
          <div className="flex items-center gap-5">
            {me.bloodType ? <TypeMark type={me.bloodType} width={78} /> : <Bag fill={0} width={78} />}
            <div className="min-w-0">
              <h1 className="text-2xl" dir="auto">
                {me.fullName}
              </h1>
              <p className="text-ink-2">{me.bloodType ? common[locale].role[me.role] : t.noType}</p>
              <Link
                href={`/${locale}/welcome`}
                className="mt-1 inline-flex items-center gap-1.5 font-semibold text-crimson hover:text-crimson-deep"
              >
                <Pencil className="size-4" aria-hidden="true" />
                {t.edit}
              </Link>
            </div>
          </div>
          {me.bloodType && (
            <div className="mt-6 border-t border-rose-2 pt-5">
              {resting ? (
                <div className="flex gap-4">
                  <Bag fill={1 - Math.min(1, days / COOLDOWN_DAYS[me.sex ?? "M"])} width={40} />
                  <div>
                    <p className="font-display text-lg font-bold">{t.rest(days)}</p>
                    <p className="text-ink-2">{t.restBody(fmtDate(resting, locale, { weekday: true }))}</p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-display text-lg font-bold text-teal">{t.ready}</p>
                  <p className="mt-1 text-ink-2">
                    {t.readyBody}{" "}
                    <bdi dir="ltr" className="num font-bold text-ink">
                      {patientsFor(me.bloodType).map(showType).join("  ")}
                    </bdi>
                  </p>
                </>
              )}
            </div>
          )}
        </section>
        {viewer?.hasDesk && (
          <div className="grid gap-2.5 sm:hidden">
            <Link href={`/${locale}/desk`} className="btn btn-teal">
              {t.desk}
            </Link>
            {me.role === "super_admin" && (
              <Link href={`/${locale}/admin`} className="btn btn-soft">
                {t.admin}
              </Link>
            )}
          </div>
        )}
        {me.bloodType && (
          <section>
            <h2 className={heading}>{t.alerts}</h2>
            <div className="grid gap-5 pt-3">
              <Toggle
                label={t.active}
                hint={t.activeHint}
                checked={active}
                onChange={(v) => {
                  setActive(v);
                  void patch({ isDonorActive: v });
                }}
              />
              <Toggle
                label={t.platelets}
                hint={t.plateletsHint}
                checked={platelets}
                onChange={(v) => {
                  setPlatelets(v);
                  void patch({ givesPlatelets: v });
                }}
              />
              <PushSwitch />
              <InstallButton />
              <form
                className="border-t border-line pt-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void patch({ lastDonationAt: last });
                }}
              >
                <label htmlFor="last" className="font-semibold">
                  {t.last}
                </label>
                <p className="text-sm text-ink-3">{t.lastHint}</p>
                <div className="mt-2 flex gap-2">
                  <input
                    id="last"
                    type="date"
                    className="control"
                    required
                    max={new Date(now).toISOString().slice(0, 10)}
                    value={last}
                    onChange={(e) => setLast(e.target.value)}
                  />
                  <button type="submit" className="btn btn-soft shrink-0">
                    {t.save}
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}
      </div>

      <div className="grid content-start gap-12">
        {current && (
          <section>
            <h2 className={heading}>{t.onWay}</h2>
            <ul>
              <CaseRow c={current} />
            </ul>
          </section>
        )}
        {cases.length > 0 && (
          <section>
            <h2 className={heading}>{t.cases}</h2>
            <ul className="divide-y divide-line">
              {cases.map((c) => (
                <CaseRow key={c.id} c={c} />
              ))}
            </ul>
          </section>
        )}
        {drives.length > 0 && (
          <section>
            <h2 className={heading}>{t.drives}</h2>
            <ul className="divide-y divide-line">
              {drives.map((d) => (
                <DriveCard key={d.id} d={d} locale={locale} />
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 className={heading}>{t.data}</h2>
          <div className="flex flex-wrap gap-2.5 pt-3">
            <a href="/api/me/export" className="btn btn-line" download>
              <Download className="size-5" aria-hidden="true" />
              {t.download}
            </a>
            <button type="button" className="btn btn-line" onClick={() => void leave(false)}>
              <LogOut className="size-5 rtl:-scale-x-100" aria-hidden="true" />
              {t.logout}
            </button>
            <button type="button" className="btn text-crimson hover:bg-rose" onClick={() => setConfirm(true)}>
              <Trash2 className="size-5" aria-hidden="true" />
              {t.remove}
            </button>
          </div>
        </section>
      </div>
      <Dialog open={confirm} onClose={() => setConfirm(false)} title={t.removeTitle}>
        <p className="text-ink-2">{t.removeBody}</p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-primary" onClick={() => void leave(true)}>
            {t.removeYes}
          </button>
          <button type="button" className="btn btn-line" onClick={() => setConfirm(false)}>
            {common[locale].cancel}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
