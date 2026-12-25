"use client";

import { Camera, Lock, Minus, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { common, errorText } from "@/i18n/common";
import { COMPONENTS, type BloodComponent, type BloodType } from "@/lib/blood";
import { pick } from "@/lib/locale";
import { codeOf, quietly, sendOrQueue, shrinkImage } from "@/lib/offline";
import { normalizePhone } from "@/lib/phone";
import type { CaseView, WilayaView } from "@/lib/types";
import { BagRack, TypeMark } from "./bag";
import { ComponentTag, Plate } from "./case-row";
import { useApp } from "./providers";
import { Field, Segmented, Spinner, TrustBadge, TypePicker, WilayaSelect } from "./ui";

const copy = {
  ar: {
    type: "زمرة دم المريض",
    component: "ماذا طلب الطبيب؟",
    platelets: "الصفائح تُطلب غالبًا لمرضى السرطان والأطفال، ويستغرق التبرّع بها نحو ساعة ونصف.",
    bags: "عدد الأكياس",
    more: "زد كيسًا",
    less: "أنقص كيسًا",
    hospital: "المستشفى",
    choose: "اختر المستشفى",
    other: "مستشفى آخر، أكتب اسمه",
    otherLabel: "اسم المستشفى",
    note: "تفاصيل تساعد المتبرّع",
    noteHint: "المصلحة، الطابق، أفضل وقت. لا تكتب اسم المريض ولا رقم هاتف.",
    notePh: "مثال: مصلحة الجراحة، الطابق الثاني، قبل السابعة مساءً",
    phone: "رقم هاتف العائلة",
    phoneHint: "لا يظهر في المنشور. نعطيه فقط لمن يؤكد أنه في الطريق وللفريق الذي يوثّق الحالة.",
    slip: "صورة وصفة الدم",
    slipHint: "تبقى خاصة. يفتحها فريق موثوق في ولايتك برابط يعمل خمس دقائق، ليضع شارة التوثيق.",
    slipAdd: "التقط صورة أو اختر ملفًا",
    slipDrop: "أزل الملف",
    consent: "أوافق على نشر زمرة الدم والمستشفى وعدد الأكياس، وأؤكد أن الطلب حقيقي.",
    send: "انشر الطلب",
    posted: "نُشر الطلب. نبّهنا المتبرّعين القريبين.",
    restored: "أعدنا ما كتبته سابقًا.",
    savedLogin: "حفظنا ما كتبته. سجّل دخولك وستجده كما تركته.",
    preview: "هكذا سيظهر الطلب",
    missing: { type: "اختر زمرة الدم.", hospital: "اختر المستشفى أو اكتب اسمه.", consent: "أكّد موافقتك للنشر." },
    asHospital: "تنشر باسم مؤسستك، فتظهر الحالة موثّقة فورًا.",
    expires: "ينتهي الطلب تلقائيًا بعد 48 ساعة ما لم تجدّده.",
  },
  fr: {
    type: "Groupe sanguin du patient",
    component: "Que demande le médecin ?",
    platelets: "Les plaquettes servent surtout en oncologie et en pédiatrie. Le don dure environ une heure et demie.",
    bags: "Nombre de poches",
    more: "Une poche de plus",
    less: "Une poche de moins",
    hospital: "Hôpital",
    choose: "Choisissez l'hôpital",
    other: "Autre hôpital, je l'écris",
    otherLabel: "Nom de l'hôpital",
    note: "Précisions utiles au donneur",
    noteHint: "Service, étage, meilleur moment. Pas de nom de patient ni de téléphone.",
    notePh: "Exemple : chirurgie, 2e étage, avant 19 h",
    phone: "Téléphone de la famille",
    phoneHint: "Jamais affiché. Donné seulement aux donneurs en route et à l'équipe qui vérifie le cas.",
    slip: "Photo du bon de sang",
    slipHint: "Elle reste privée. Une équipe vérifiée de votre wilaya l'ouvre avec un lien de cinq minutes pour valider le cas.",
    slipAdd: "Prendre une photo ou choisir un fichier",
    slipDrop: "Retirer le fichier",
    consent: "J'accepte la publication du groupe, de l'hôpital et du nombre de poches, et je confirme que la demande est réelle.",
    send: "Publier la demande",
    posted: "Demande publiée. Les donneurs proches sont alertés.",
    restored: "Nous avons retrouvé votre brouillon.",
    savedLogin: "Votre brouillon est gardé. Connectez-vous et vous le retrouverez tel quel.",
    preview: "Votre demande telle qu'elle apparaîtra",
    missing: {
      type: "Choisissez un groupe sanguin.",
      hospital: "Choisissez l'hôpital ou écrivez son nom.",
      consent: "Confirmez votre accord pour publier.",
    },
    asHospital: "Vous publiez au nom de votre établissement : le cas sera vérifié d'office.",
    expires: "La demande expire après 48 heures, sauf si vous la renouvelez.",
  },
  en: {
    type: "Groupe sanguin du patient",
    component: "Que demande le médecin ?",
    platelets: "Les plaquettes servent surtout en oncologie et en pédiatrie. Le don dure environ une heure et demie.",
    bags: "Nombre de poches",
    more: "Une poche de plus",
    less: "Une poche de moins",
    hospital: "Hôpital",
    choose: "Choisissez l'hôpital",
    other: "Autre hôpital, je l'écris",
    otherLabel: "Nom de l'hôpital",
    note: "Précisions utiles au donneur",
    noteHint: "Service, étage, meilleur moment. Pas de nom de patient ni de téléphone.",
    notePh: "Exemple : chirurgie, 2e étage, avant 19 h",
    phone: "Téléphone de la famille",
    phoneHint: "Jamais affiché. Donné seulement aux donneurs en route et à l'équipe qui vérifie le cas.",
    slip: "Photo du bon de sang",
    slipHint: "Elle reste privée. Une équipe vérifiée de votre wilaya l'ouvre avec un lien de cinq minutes pour valider le cas.",
    slipAdd: "Prendre une photo ou choisir un fichier",
    slipDrop: "Retirer le fichier",
    consent: "J'accepte la publication du groupe, de l'hôpital et du nombre de poches, et je confirme que la demande est réelle.",
    send: "Publier la demande",
    posted: "Demande publiée. Les donneurs proches sont alertés.",
    restored: "Nous avons retrouvé votre brouillon.",
    savedLogin: "Votre brouillon est gardé. Connectez-vous et vous le retrouverez tel quel.",
    preview: "Votre demande telle qu'elle apparaîtra",
    missing: {
      type: "Choisissez un groupe sanguin.",
      hospital: "Choisissez l'hôpital ou écrivez son nom.",
      consent: "Confirmez votre accord pour publier.",
    },
    asHospital: "Vous publiez au nom de votre établissement : le cas sera vérifié d'office.",
    expires: "La demande expire après 48 heures, sauf si vous la renouvelez.",
  }
};

type Draft = {
  key: string;
  type: BloodType | null;
  component: BloodComponent;
  bags: number;
  wilaya: number | null;
  hospital: string;
  other: string;
  note: string;
  phone: string;
};
const blank = (wilaya: number | null): Draft => ({
  key: crypto.randomUUID(),
  type: null,
  component: "whole_blood",
  bags: 2,
  wilaya,
  hospital: "",
  other: "",
  note: "",
  phone: "",
});

export function RequestForm({
  wilayas,
  hospitals,
  myHospitals,
  phone,
}: {
  wilayas: WilayaView[];
  hospitals: { id: string; ar: string; fr: string; w: number }[];
  myHospitals: string[];
  phone: string;
}) {
  const { locale, viewer, say, fail } = useApp();
  const t = copy[locale];
  const router = useRouter();
  const [d, setD] = useState<Draft>(() => ({ ...blank(viewer?.wilayaId ?? null), key: "", phone, hospital: myHospitals[0] ?? "" }));
  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const loaded = useRef(false);
  const set = (patch: Partial<Draft>) => setD((old) => ({ ...old, ...patch }));

  // A draft survives a lost network, a phone call or the detour through sign-in.
  useEffect(() => {
    void (async () => {
      const saved = (await quietly((db) => db.kv.get("draft-case"), undefined))?.value as { d: Draft; file: File | null } | undefined;
      if (saved?.d) {
        setD((now) => ({ ...saved.d, phone: saved.d.phone || now.phone }));
        setFile(saved.file);
        say(copy[locale].restored, "info");
      } else setD((now) => ({ ...now, key: crypto.randomUUID() }));
      loaded.current = true;
    })();
  }, [locale, say]);
  useEffect(() => {
    if (!loaded.current || !(d.type || d.note || d.other || file)) return;
    const id = setTimeout(() => void quietly((db) => db.kv.put({ key: "draft-case", value: { d, file } }), undefined), 400);
    return () => clearTimeout(id);
  }, [d, file]);

  const here = useMemo(() => hospitals.filter((h) => h.w === d.wilaya), [hospitals, d.wilaya]);
  const chosen = hospitals.find((h) => h.id === d.hospital);
  const byOwn = myHospitals.includes(d.hospital);
  const wilaya = wilayas.find((w) => w.id === d.wilaya);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const wrong: Record<string, string> = {};
    if (!d.type) wrong.type = t.missing.type;
    if (!d.wilaya || (!chosen && d.other.trim().length < 3)) wrong.hospital = t.missing.hospital;
    if (!normalizePhone(d.phone)) wrong.phone = errorText(locale, "phone_invalid");
    if (!consent) wrong.consent = t.missing.consent;
    setErrors(wrong);
    if (Object.keys(wrong).length) {
      document.getElementById(`f-${Object.keys(wrong)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!viewer?.onboarded) {
      await quietly((db) => db.kv.put({ key: "draft-case", value: { d, file } }), undefined);
      say(t.savedLogin, "info");
      router.push(`/${locale}/${viewer ? "welcome" : "login"}?next=${encodeURIComponent(`/${locale}/urgent/new`)}`);
      return;
    }
    setBusy(true);
    try {
      const r = await sendOrQueue<{ case: CaseView }>({
        key: d.key,
        kind: "case",
        url: "/api/cases",
        body: {
          idempotencyKey: d.key,
          bloodType: d.type,
          component: d.component,
          bagsNeeded: d.bags,
          wilayaId: d.wilaya,
          organizationId: chosen?.id ?? null,
          placeName: chosen ? null : d.other.trim(),
          note: d.note.trim() || null,
          contactPhone: d.phone,
        },
        file: file ? { blob: file, name: file.name, purpose: "bon_de_sang", field: "slipFileId" } : undefined,
      });
      await quietly((db) => db.kv.delete("draft-case"), undefined);
      say(r.queued ? common[locale].queued : t.posted, r.queued ? "info" : "ok");
      router.push(r.data ? `/${locale}/urgent/${r.data.case.id}` : `/${locale}/urgent`);
    } catch (error) {
      if (codeOf(error) === "unauthorized") router.push(`/${locale}/login?next=${encodeURIComponent(`/${locale}/urgent/new`)}`);
      fail(error);
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <form onSubmit={submit} noValidate className="grid gap-8">
        <div id="f-type">
          <p className="mb-2 font-semibold">{t.type}</p>
          <TypePicker label={t.type} value={d.type} onChange={(type) => set({ type })} />
          {errors.type && <p className="mt-1.5 text-sm font-medium text-crimson-deep">{errors.type}</p>}
        </div>

        <div>
          <p className="mb-2 font-semibold">{t.component}</p>
          <Segmented
            label={t.component}
            value={d.component}
            onChange={(component) => set({ component })}
            options={COMPONENTS.map((c) => ({ value: c, label: common[locale].component[c] }))}
          />
          {d.component === "platelets" && <p className="mt-2 text-sm text-ink-2">{t.platelets}</p>}
        </div>

        <div>
          <p className="mb-2 font-semibold">{t.bags}</p>
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-1 rounded-2xl bg-rose p-1.5">
              <button
                type="button"
                className="grid size-12 place-items-center rounded-xl text-crimson hover:bg-rose-2 disabled:opacity-40"
                aria-label={t.less}
                disabled={d.bags <= 1}
                onClick={() => set({ bags: d.bags - 1 })}
              >
                <Minus className="size-5" />
              </button>
              <output className="num w-12 text-center text-2xl font-bold">{d.bags}</output>
              <button
                type="button"
                className="grid size-12 place-items-center rounded-xl text-crimson hover:bg-rose-2 disabled:opacity-40"
                aria-label={t.more}
                disabled={d.bags >= 30}
                onClick={() => set({ bags: d.bags + 1 })}
              >
                <Plus className="size-5" />
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <BagRack needed={d.bags} pledged={0} completed={0} width={26} />
            </div>
          </div>
        </div>

        <div id="f-hospital" className="grid gap-4 sm:grid-cols-[13rem_1fr]">
          <Field label={common[locale].wilaya}>
            {(id) => (
              <WilayaSelect
                id={id}
                wilayas={wilayas}
                all={common[locale].chooseWilaya}
                value={d.wilaya ?? ""}
                onChange={(e) => set({ wilaya: Number(e.target.value) || null, hospital: "" })}
              />
            )}
          </Field>
          <Field label={t.hospital} error={errors.hospital} hint={byOwn ? t.asHospital : undefined}>
            {(id) => (
              <select
                id={id}
                className="control"
                value={d.hospital}
                onChange={(e) => set({ hospital: e.target.value })}
                disabled={!d.wilaya}
              >
                <option value="">{t.choose}</option>
                {here.map((h) => (
                  <option key={h.id} value={h.id}>
                    {pick(locale, h.ar, h.fr)}
                  </option>
                ))}
                <option value="other">{t.other}</option>
              </select>
            )}
          </Field>
          {d.hospital === "other" && (
            <div className="sm:col-span-2">
              <Field label={t.otherLabel}>
                {(id) => (
                  <input id={id} className="control" value={d.other} maxLength={120} onChange={(e) => set({ other: e.target.value })} />
                )}
              </Field>
            </div>
          )}
        </div>

        <Field label={t.note} hint={t.noteHint}>
          {(id) => (
            <textarea
              id={id}
              dir="auto"
              rows={3}
              maxLength={300}
              className="control"
              placeholder={t.notePh}
              value={d.note}
              onChange={(e) => set({ note: e.target.value })}
            />
          )}
        </Field>

        <div id="f-phone">
          <Field label={t.phone} hint={t.phoneHint} error={errors.phone}>
            {(id) => (
              <input
                id={id}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                className="control num max-w-xs rtl:text-end"
                placeholder="0550 12 34 56"
                value={d.phone}
                onChange={(e) => set({ phone: e.target.value })}
              />
            )}
          </Field>
        </div>

        <div>
          <p className="font-semibold">{t.slip}</p>
          <p className="mb-3 mt-1 flex items-start gap-2 text-[15px] text-ink-2">
            <Lock className="mt-1 size-4 shrink-0 text-teal" aria-hidden="true" />
            {t.slipHint}
          </p>
          {file ? (
            <p className="flex items-center justify-between gap-3 rounded-2xl bg-mint px-5 py-3">
              <span className="truncate font-medium" dir="ltr">
                {file.name}
              </span>
              <button
                type="button"
                className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-mint-2"
                aria-label={t.slipDrop}
                onClick={() => setFile(null)}
              >
                <X className="size-5" />
              </button>
            </p>
          ) : (
            <label className="btn btn-soft w-full cursor-pointer sm:w-auto">
              <Camera className="size-5" aria-hidden="true" />
              {t.slipAdd}
              <input
                type="file"
                accept="image/*,application/pdf"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setFile(await shrinkImage(f));
                }}
              />
            </label>
          )}
        </div>

        <div id="f-consent">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1.5 size-5 shrink-0 accent-teal"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>{t.consent}</span>
          </label>
          {errors.consent && <p className="mt-1.5 text-sm font-medium text-crimson-deep">{errors.consent}</p>}
        </div>

        <div>
          <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto sm:min-w-64" disabled={busy}>
            {busy && <Spinner />}
            {t.send}
          </button>
          <p className="mt-3 text-sm text-ink-3">{t.expires}</p>
        </div>
      </form>

      <aside className="max-lg:hidden lg:sticky lg:top-28 lg:self-start">
        <p className="mb-3 text-sm font-semibold text-ink-3">{t.preview}</p>
        <div className="rounded-3xl bg-rose p-6">
          <div className="flex gap-4">
            <TypeMark type={d.type ?? "؟"} solid={byOwn} width={64} />
            <div className="min-w-0">
              <p className="font-semibold leading-snug">{chosen ? pick(locale, chosen.ar, chosen.fr) : d.other || t.hospital}</p>
              {wilaya && <Plate id={wilaya.id} name={pick(locale, wilaya.ar, wilaya.fr)} className="mt-1.5 text-[15px] text-ink-2" />}
              <div className="mt-1.5 flex flex-wrap gap-2">
                <TrustBadge verified={byOwn} />
                <ComponentTag component={d.component} />
              </div>
            </div>
          </div>
          <div className="mt-5">
            <BagRack needed={d.bags} pledged={0} completed={0} width={26} />
          </div>
          {d.note && (
            <p dir="auto" className="mt-4 whitespace-pre-wrap break-words text-ink-2">
              {d.note}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
