"use client";

import { Plus, ScanLine, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { common } from "@/i18n/common";
import { BLOOD_TYPES, showType, type BloodType, type StockLevel } from "@/lib/blood";
import type { OpeningHours } from "@/lib/hours";
import { pick } from "@/lib/locale";
import { api, usePoll } from "@/lib/offline";
import { fmtDate, timeAgo } from "@/lib/time";
import type { CentreView, DriveView, ViewerOrg } from "@/lib/types";
import type { DeskItem } from "@/server/cases";
import { Bag } from "./bag";
import { CaseRow } from "./case-row";
import { DonorList } from "./donors";
import { useApp } from "./providers";
import { SecureDoc } from "./secure-doc";
import { Dialog, Empty, Field, Segmented, Spinner, Toggle } from "./ui";

const copy = {
  ar: {
    tabs: { queue: "الحالات", stock: "المخزون", drives: "الحملات" },
    areas: "أقسام مكتب العمل",
    waiting: "تنتظر توثيقكم",
    waitingNone: "لا شيء ينتظر",
    waitingNoneBody: "كل حالات ولايتكم موثّقة. نخبركم عند وصول حالة جديدة.",
    active: "موثّقة ومفتوحة",
    slip: "وصفة الدم",
    noSlip: "دون وصفة. اتصل بالعائلة قبل التوثيق.",
    verify: "وثّق",
    open: "افتح الحالة",
    verified: "وُثّقت الحالة. يتّسع الرادار الآن.",
    donors: "المتبرّعون القادمون",
    stockLead: "المس زمرة لتغيّر مستواها. يُحفظ فورًا ويراه الجميع.",
    stockSaved: "حُفظ المخزون.",
    updated: "آخر تحديث",
    alert: "أطلق نداءً عاجلًا",
    hours: "المواعيد",
    hoursSaved: "حُفظت المواعيد.",
    always: "مفتوح ليلًا ونهارًا",
    week: "من الأحد إلى الخميس",
    weekend: "الجمعة والسبت",
    ramadanDay: "رمضان، نهارًا",
    ramadanNight: "رمضان، بعد التراويح",
    from: "من",
    to: "إلى",
    newDrive: "انشر حملة",
    drivesNone: "لا حملات قادمة",
    drivesNoneBody: "انشر حملتك ليحجز المتبرّعون أماكنهم.",
    scan: "امسح التذاكر",
    joined: (n: number, of: number) => `${n} من ${of}`,
    titleAr: "العنوان بالعربية",
    titleFr: "العنوان بالفرنسية",
    place: "المكان بالتفصيل",
    date: "التاريخ",
    start: "البداية",
    end: "النهاية",
    target: "عدد المتبرّعين المستهدف",
    by: "باسم",
    publish: "انشر الحملة",
    published: "نُشرت الحملة.",
  },
  fr: {
    tabs: { queue: "Cas", stock: "Stock", drives: "Collectes" },
    areas: "Rubriques de l'espace équipe",
    waiting: "À vérifier",
    waitingNone: "Rien en attente",
    waitingNoneBody: "Tous les cas de votre wilaya sont vérifiés. Nous vous préviendrons du prochain.",
    active: "Vérifiés et ouverts",
    slip: "Bon de sang",
    noSlip: "Sans bon. Appelez la famille avant de valider.",
    verify: "Vérifier",
    open: "Ouvrir le cas",
    verified: "Cas vérifié. Le radar s'élargit.",
    donors: "Donneurs attendus",
    stockLead: "Touchez un groupe pour changer son niveau. C'est enregistré et visible aussitôt.",
    stockSaved: "Stock enregistré.",
    updated: "Mis à jour",
    alert: "Lancer un appel urgent",
    hours: "Horaires",
    hoursSaved: "Horaires enregistrés.",
    always: "Ouvert jour et nuit",
    week: "Du dimanche au jeudi",
    weekend: "Vendredi et samedi",
    ramadanDay: "Ramadan, en journée",
    ramadanNight: "Ramadan, après les Tarawih",
    from: "De",
    to: "À",
    newDrive: "Publier une collecte",
    drivesNone: "Aucune collecte prévue",
    drivesNoneBody: "Publiez-la pour que les donneurs réservent leur place.",
    scan: "Scanner les billets",
    joined: (n: number, of: number) => `${n} sur ${of}`,
    titleAr: "Titre en arabe",
    titleFr: "Titre en français",
    place: "Lieu précis",
    date: "Date",
    start: "Début",
    end: "Fin",
    target: "Objectif de donneurs",
    by: "Au nom de",
    publish: "Publier la collecte",
    published: "Collecte publiée.",
  },
  en: {
    tabs: { queue: "Cas", stock: "Stock", drives: "Collectes" },
    areas: "Rubriques de l'espace équipe",
    waiting: "À vérifier",
    waitingNone: "Rien en attente",
    waitingNoneBody: "Tous les cas de votre wilaya sont vérifiés. Nous vous préviendrons du prochain.",
    active: "Vérifiés et ouverts",
    slip: "Bon de sang",
    noSlip: "Sans bon. Appelez la famille avant de valider.",
    verify: "Vérifier",
    open: "Ouvrir le cas",
    verified: "Cas vérifié. Le radar s'élargit.",
    donors: "Donneurs attendus",
    stockLead: "Touchez un groupe pour changer son niveau. C'est enregistré et visible aussitôt.",
    stockSaved: "Stock enregistré.",
    updated: "Mis à jour",
    alert: "Lancer un appel urgent",
    hours: "Horaires",
    hoursSaved: "Horaires enregistrés.",
    always: "Ouvert jour et nuit",
    week: "Du dimanche au jeudi",
    weekend: "Vendredi et samedi",
    ramadanDay: "Ramadan, en journée",
    ramadanNight: "Ramadan, après les Tarawih",
    from: "De",
    to: "À",
    newDrive: "Publier une collecte",
    drivesNone: "Aucune collecte prévue",
    drivesNoneBody: "Publiez-la pour que les donneurs réservent leur place.",
    scan: "Scanner les billets",
    joined: (n: number, of: number) => `${n} sur ${of}`,
    titleAr: "Titre en arabe",
    titleFr: "Titre en français",
    place: "Lieu précis",
    date: "Date",
    start: "Début",
    end: "Fin",
    target: "Objectif de donneurs",
    by: "Au nom de",
    publish: "Publier la collecte",
    published: "Collecte publiée.",
  }
};

const NEXT: Record<StockLevel, StockLevel> = { critical: "low", low: "stable", stable: "critical" };

function StockEditor({ centre }: { centre: CentreView }) {
  const { locale, now, say, fail } = useApp();
  const t = copy[locale];
  const [stock, setStock] = useState(centre.stock);
  const [at, setAt] = useState(centre.stockUpdatedAt);
  const pending = useRef<Partial<Record<BloodType, StockLevel>>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Several quick taps become one save.
  function cycle(type: BloodType) {
    const level = stock[type] ? NEXT[stock[type]] : "stable";
    setStock({ ...stock, [type]: level });
    pending.current[type] = level;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const levels = pending.current;
      pending.current = {};
      try {
        await api(`/api/orgs/${centre.id}/stock`, { body: { levels } });
        setAt(new Date().toISOString());
        say(t.stockSaved);
      } catch (error) {
        setStock(centre.stock);
        fail(error);
      }
    }, 900);
  }

  return (
    <div>
      <p className="text-ink-2">{t.stockLead}</p>
      <div dir="ltr" className="mt-5 grid grid-cols-4 gap-2.5 sm:grid-cols-8">
        {BLOOD_TYPES.map((b) => {
          const level = stock[b];
          return (
            <button
              key={b}
              type="button"
              onClick={() => cycle(b)}
              className="flex flex-col items-center gap-2 rounded-2xl bg-rose px-1 py-4 transition-colors hover:bg-rose-2"
            >
              {level ? <Bag level={level} width={40} /> : <span className="h-[53px] w-10 rounded-lg bg-line" />}
              <span className="num text-lg font-bold">{showType(b)}</span>
              <span className="text-[13px] leading-tight text-ink-2" lang={locale}>
                {level ? common[locale].stock[level] : "?"}
              </span>
            </button>
          );
        })}
      </div>
      {at && (
        <p className="mt-3 text-sm text-ink-3">
          {t.updated} {timeAgo(at, now, locale)}
        </p>
      )}
    </div>
  );
}

function HoursEditor({ centre }: { centre: CentreView }) {
  const { locale, say, fail } = useApp();
  const t = copy[locale];
  const [h, setH] = useState<OpeningHours>(centre.hours);
  const [busy, setBusy] = useState(false);
  type Slot = { key: "weekdays" | "weekend" | "ramadan"; i: number; label: string };
  const slots: Slot[] = [
    { key: "weekdays", i: 0, label: t.week },
    { key: "weekend", i: 0, label: t.weekend },
    { key: "ramadan", i: 0, label: t.ramadanDay },
    { key: "ramadan", i: 1, label: t.ramadanNight },
  ];
  const edit = (s: Slot, side: 0 | 1, value: string) => {
    const list = [...(h[s.key] ?? [])];
    while (list.length <= s.i) list.push(["", ""]);
    list[s.i] = side ? [list[s.i][0], value] : [value, list[s.i][1]];
    setH({ ...h, [s.key]: list });
  };
  async function save() {
    setBusy(true);
    try {
      const clean = (r?: [string, string][]) => r?.filter(([a, b]) => a && b);
      await api(`/api/orgs/${centre.id}/hours`, {
        body: { always: h.always, weekdays: clean(h.weekdays), weekend: clean(h.weekend), ramadan: clean(h.ramadan) },
      });
      say(t.hoursSaved);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="mt-6 border-t border-line pt-4">
      <summary className="py-1 font-semibold text-teal">{t.hours}</summary>
      <div className="mt-4 grid max-w-xl gap-4">
        <Toggle label={t.always} checked={Boolean(h.always)} onChange={(always) => setH({ ...h, always })} />
        {!h.always &&
          slots.map((s) => (
            <fieldset key={s.label} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_8rem_8rem]">
              <legend className="contents">
                <span className="col-span-2 self-center font-medium sm:col-span-1">{s.label}</span>
              </legend>
              {([0, 1] as const).map((side) => (
                <label key={side} className="text-sm text-ink-3">
                  {side ? t.to : t.from}
                  <input
                    type="time"
                    className="control"
                    value={h[s.key]?.[s.i]?.[side] ?? ""}
                    onChange={(e) => edit(s, side, e.target.value)}
                  />
                </label>
              ))}
            </fieldset>
          ))}
        <button type="button" className="btn btn-teal justify-self-start" onClick={() => void save()} disabled={busy}>
          {busy && <Spinner />}
          {common[locale].save}
        </button>
      </div>
    </details>
  );
}

function DriveForm({ orgs, onDone }: { orgs: ViewerOrg[]; onDone: () => void }) {
  const { locale, say, fail, now } = useApp();
  const t = copy[locale];
  const [f, setF] = useState({
    organizationId: orgs[0].id,
    titleAr: "",
    titleFr: "",
    address: "",
    date: "",
    start: "09:00",
    end: "16:00",
    targetDonors: "50",
  });
  const [busy, setBusy] = useState(false);
  const bind = (k: keyof typeof f) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }),
  });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      // Algeria is always UTC+1.
      const at = (time: string) => `${f.date}T${time}:00+01:00`;
      await api("/api/drives", {
        body: {
          organizationId: f.organizationId,
          titleAr: f.titleAr,
          titleFr: f.titleFr,
          address: f.address,
          startsAt: at(f.start),
          endsAt: at(f.end),
          targetDonors: Number(f.targetDonors),
        },
      });
      say(t.published);
      onDone();
    } catch (error) {
      fail(error);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-4">
      {orgs.length > 1 && (
        <Field label={t.by}>
          {(id) => (
            <select id={id} className="control" {...bind("organizationId")}>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {pick(locale, o.nameAr, o.nameFr)}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      <Field label={t.titleAr}>
        {(id) => <input id={id} className="control" dir="rtl" lang="ar" required minLength={3} maxLength={120} {...bind("titleAr")} />}
      </Field>
      <Field label={t.titleFr}>
        {(id) => <input id={id} className="control" dir="ltr" lang="fr" required minLength={3} maxLength={120} {...bind("titleFr")} />}
      </Field>
      <Field label={t.place}>
        {(id) => <input id={id} className="control" dir="auto" required minLength={3} maxLength={200} {...bind("address")} />}
      </Field>
      <Field label={t.date}>
        {(id) => (
          <input id={id} type="date" className="control" required min={new Date(now).toISOString().slice(0, 10)} {...bind("date")} />
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.start}>{(id) => <input id={id} type="time" className="control" required {...bind("start")} />}</Field>
        <Field label={t.end}>{(id) => <input id={id} type="time" className="control" required {...bind("end")} />}</Field>
      </div>
      <Field label={t.target}>
        {(id) => <input id={id} type="number" min={1} max={5000} className="control" required {...bind("targetDonors")} />}
      </Field>
      <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
        {busy && <Spinner />}
        {t.publish}
      </button>
    </form>
  );
}

export function Desk({
  orgs,
  queue,
  centres,
  drives,
  start,
}: {
  orgs: ViewerOrg[];
  queue: DeskItem[];
  centres: CentreView[];
  drives: DriveView[];
  start: string;
}) {
  const { locale, say, fail } = useApp();
  const t = copy[locale];
  const router = useRouter();
  type Tab = keyof typeof t.tabs;
  const [tab, setTab] = useState<Tab>(start === "drives" || (start === "stock" && centres.length) ? start : "queue");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const refresh = useCallback(() => router.refresh(), [router]);
  usePoll(refresh, 20_000);
  const waiting = queue.filter((q) => q.view.verification !== "verified");
  const active = queue.filter((q) => q.view.verification === "verified");

  async function verify(id: string) {
    setBusy(id);
    try {
      await api(`/api/cases/${id}/verify`, { body: { decision: "verified" } });
      say(t.verified);
      router.refresh();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(null);
    }
  }

  const heading = "border-b-2 border-ink pb-2 text-2xl";
  return (
    <div>
      <Segmented
        label={t.areas}
        value={tab}
        onChange={(next) => {
          setTab(next);
          // A nurse can bookmark /desk?tab=stock and land straight on the gauges.
          window.history.replaceState(null, "", `?tab=${next}`);
        }}
        options={(["queue", ...(centres.length ? ["stock" as const] : []), "drives"] as Tab[]).map((k) => ({
          value: k,
          label: k === "queue" && waiting.length ? `${t.tabs.queue} (${waiting.length})` : t.tabs[k],
        }))}
      />

      {tab === "queue" && (
        <div className="mt-8 grid gap-14">
          <section>
            <h2 className={heading}>{t.waiting}</h2>
            {waiting.length ? (
              <ul className="divide-y divide-line">
                {waiting.map(({ view, slipId }) => (
                  <li key={view.id} className="pb-6">
                    <ul>
                      <CaseRow c={view} />
                    </ul>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {slipId ? (
                        <SecureDoc fileId={slipId} label={t.slip} className="btn btn-soft btn-sm" />
                      ) : (
                        <p className="text-[15px] text-honey-ink">{t.noSlip}</p>
                      )}
                      <button
                        type="button"
                        className="btn btn-teal btn-sm"
                        disabled={busy === view.id}
                        onClick={() => void verify(view.id)}
                      >
                        <ShieldCheck className="size-[18px]" aria-hidden="true" />
                        {t.verify}
                      </button>
                      <Link href={`/${locale}/urgent/${view.id}`} className="btn btn-line btn-sm">
                        {t.open}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5">
                <Empty title={t.waitingNone} body={t.waitingNoneBody} />
              </div>
            )}
          </section>
          {active.length > 0 && (
            <section>
              <h2 className={heading}>{t.active}</h2>
              <ul className="divide-y divide-line">
                {active.map(({ view, pledges }) => (
                  <li key={view.id}>
                    <ul>
                      <CaseRow c={view} />
                    </ul>
                    {pledges.length > 0 && (
                      <details className="mb-5 rounded-2xl bg-mint px-5 py-3">
                        <summary className="font-semibold text-teal-deep">
                          {t.donors} ({pledges.length})
                        </summary>
                        <DonorList caseId={view.id} pledges={pledges} onChange={() => router.refresh()} />
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {tab === "stock" && (
        <div className="mt-8 grid gap-14">
          {centres.map((c) => (
            <section key={c.id}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-3">
                <h2 className="text-2xl">{pick(locale, c.nameAr, c.nameFr)}</h2>
                <Link href={`/${locale}/urgent/new`} className="btn btn-primary btn-sm">
                  {t.alert}
                </Link>
              </div>
              <StockEditor centre={c} />
              <HoursEditor centre={c} />
            </section>
          ))}
        </div>
      )}

      {tab === "drives" && (
        <div className="mt-8">
          {orgs.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
              <Plus className="size-5" aria-hidden="true" />
              {t.newDrive}
            </button>
          )}
          {drives.length ? (
            <ul className="mt-6 divide-y divide-line border-t-2 border-ink">
              {drives.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5">
                  <div>
                    <Link href={`/${locale}/drives/${d.id}`} className="text-lg font-semibold hover:text-teal">
                      {pick(locale, d.titleAr, d.titleFr)}
                    </Link>
                    <p className="flex flex-wrap gap-x-4 text-ink-2">
                      <span>{fmtDate(d.startsAt, locale, { weekday: true })}</span>
                      <span>{t.joined(d.registered, d.target)}</span>
                    </p>
                  </div>
                  <Link href={`/${locale}/desk/scan/${d.id}`} className="btn btn-teal btn-sm">
                    <ScanLine className="size-[18px]" aria-hidden="true" />
                    {t.scan}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-6">
              <Empty title={t.drivesNone} body={t.drivesNoneBody} />
            </div>
          )}
          <Dialog open={creating} onClose={() => setCreating(false)} title={t.newDrive}>
            <DriveForm
              orgs={orgs}
              onDone={() => {
                setCreating(false);
                router.refresh();
              }}
            />
          </Dialog>
        </div>
      )}
    </div>
  );
}
