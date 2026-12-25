"use client";

import { useEffect, useState } from "react";
import { common } from "@/i18n/common";
import type { BloodType } from "@/lib/blood";
import { pick } from "@/lib/locale";
import { api } from "@/lib/offline";
import type { WilayaView } from "@/lib/types";
import { useApp } from "./providers";
import { Field, Segmented, Spinner, Toggle, TypePicker, WilayaSelect } from "./ui";

const copy = {
  ar: {
    name: "الاسم الكامل",
    nameHint: "المستشفى والعائلة يريان اسمك الأول فقط، وبعد أن تؤكد أنك في الطريق.",
    typeHint: "لا تعرفها؟ اتركها فارغة. يحدّدها المركز عند أول تبرّع.",
    sex: "الجنس",
    m: "رجل",
    f: "امرأة",
    sexHint: "يحدّد مدة الراحة بين تبرّعين: 90 يومًا للرجال و120 للنساء.",
    commune: "البلدية",
    communeHint: "لتنبيهك فقط بالحالات القريبة. لا نتتبع موقعك.",
    any: "اختر البلدية",
    platelets: "أقبل التبرّع بالصفائح أيضًا",
    plateletsHint: "يستغرق نحو ساعة ونصف، وهو ضروري لمرضى السرطان والأطفال.",
    consent: "أوافق على حفظ زمرة دمي ومواعيد تبرّعي لاستعمالها في التنبيهات فقط. يمكنني تنزيل بياناتي أو حذفها في أي وقت.",
    law: "وفق القانون 18-07 المتعلق بحماية المعطيات الشخصية.",
    done: "احفظ وابدأ",
    saved: "حُفظ حسابك.",
  },
  fr: {
    name: "Nom complet",
    nameHint: "L'hôpital et la famille voient seulement votre prénom, une fois que vous êtes en route.",
    typeHint: "Vous ne savez pas ? Laissez vide, le centre le déterminera à votre premier don.",
    sex: "Sexe",
    m: "Homme",
    f: "Femme",
    sexHint: "Fixe le repos entre deux dons : 90 jours pour les hommes, 120 pour les femmes.",
    commune: "Commune",
    communeHint: "Pour ne vous alerter que des cas proches. Nous ne suivons pas votre position.",
    any: "Choisissez la commune",
    platelets: "J'accepte aussi de donner des plaquettes",
    plateletsHint: "Environ une heure et demie. Indispensable en oncologie et en pédiatrie.",
    consent:
      "J'accepte que mon groupe sanguin et mes dates de don soient conservés, uniquement pour les alertes. Je peux télécharger ou supprimer mes données à tout moment.",
    law: "Conformément à la loi 18-07 sur la protection des données personnelles.",
    done: "Enregistrer et commencer",
    saved: "Votre compte est enregistré.",
  },
  en: {
    name: "Nom complet",
    nameHint: "L'hôpital et la famille voient seulement votre prénom, une fois que vous êtes en route.",
    typeHint: "Vous ne savez pas ? Laissez vide, le centre le déterminera à votre premier don.",
    sex: "Sexe",
    m: "Homme",
    f: "Femme",
    sexHint: "Fixe le repos entre deux dons : 90 jours pour les hommes, 120 pour les femmes.",
    commune: "Commune",
    communeHint: "Pour ne vous alerter que des cas proches. Nous ne suivons pas votre position.",
    any: "Choisissez la commune",
    platelets: "J'accepte aussi de donner des plaquettes",
    plateletsHint: "Environ une heure et demie. Indispensable en oncologie et en pédiatrie.",
    consent:
      "J'accepte que mon groupe sanguin et mes dates de don soient conservés, uniquement pour les alertes. Je peux télécharger ou supprimer mes données à tout moment.",
    law: "Conformément à la loi 18-07 sur la protection des données personnelles.",
    done: "Enregistrer et commencer",
    saved: "Votre compte est enregistré.",
  }
};

export type ProfileValues = {
  fullName: string;
  bloodType: BloodType | null;
  sex: "M" | "F" | null;
  wilayaId: number | null;
  communeId: number | null;
  givesPlatelets: boolean;
};

export function ProfileForm({
  wilayas,
  initial,
  firstTime,
  next,
}: {
  wilayas: WilayaView[];
  initial: ProfileValues;
  firstTime: boolean;
  next: string;
}) {
  const { locale, say, fail } = useApp();
  const t = copy[locale];
  const [v, setV] = useState(initial);
  const [communes, setCommunes] = useState<{ id: number; ar: string; fr: string }[]>([]);
  const [consent, setConsent] = useState(!firstTime);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<ProfileValues>) => setV((old) => ({ ...old, ...patch }));

  useEffect(() => {
    if (!v.wilayaId) return;
    let live = true;
    api<{ communes: { id: number; ar: string; fr: string }[] }>(`/api/communes?wilaya=${v.wilayaId}`)
      .then((r) => live && setCommunes(r.communes))
      .catch(() => live && setCommunes([]));
    return () => {
      live = false;
    };
  }, [v.wilayaId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/me", { method: "PUT", body: { ...v, consent: consent || undefined } });
      say(t.saved);
      window.location.assign(next);
    } catch (error) {
      fail(error);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid max-w-2xl gap-7">
      <Field label={t.name} hint={t.nameHint}>
        {(id) => (
          <input
            id={id}
            className="control"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            dir="auto"
            value={v.fullName}
            onChange={(e) => set({ fullName: e.target.value })}
          />
        )}
      </Field>
      <div>
        <p className="mb-2 font-semibold">{common[locale].bloodType}</p>
        <TypePicker label={common[locale].bloodType} value={v.bloodType} onChange={(bloodType) => set({ bloodType })} optional />
        <p className="mt-1.5 text-sm text-ink-3">{t.typeHint}</p>
      </div>
      <div>
        <p className="mb-2 font-semibold">{t.sex}</p>
        <Segmented
          label={t.sex}
          value={v.sex ?? ""}
          onChange={(s) => set({ sex: s as "M" | "F" })}
          options={[
            { value: "M", label: t.m },
            { value: "F", label: t.f },
          ]}
        />
        <p className="mt-1.5 text-sm text-ink-3">{t.sexHint}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={common[locale].wilaya}>
          {(id) => (
            <WilayaSelect
              id={id}
              wilayas={wilayas}
              all={common[locale].chooseWilaya}
              required
              value={v.wilayaId ?? ""}
              onChange={(e) => set({ wilayaId: Number(e.target.value) || null, communeId: null })}
            />
          )}
        </Field>
        <Field label={t.commune} hint={t.communeHint}>
          {(id) => (
            <select
              id={id}
              className="control"
              value={v.communeId ?? ""}
              disabled={!communes.length}
              onChange={(e) => set({ communeId: Number(e.target.value) || null })}
            >
              <option value="">{t.any}</option>
              {communes.map((c) => (
                <option key={c.id} value={c.id}>
                  {pick(locale, c.ar, c.fr)}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      {v.bloodType && (
        <Toggle
          label={t.platelets}
          hint={t.plateletsHint}
          checked={v.givesPlatelets}
          onChange={(givesPlatelets) => set({ givesPlatelets })}
        />
      )}
      {firstTime && (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-mint p-5">
          <input
            type="checkbox"
            required
            className="mt-1.5 size-5 shrink-0 accent-teal"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>
            {t.consent}
            <span className="mt-1 block text-sm text-ink-2">{t.law}</span>
          </span>
        </label>
      )}
      <button type="submit" className="btn btn-primary btn-lg justify-self-start" disabled={busy}>
        {busy && <Spinner />}
        {firstTime ? t.done : common[locale].save}
      </button>
    </form>
  );
}
