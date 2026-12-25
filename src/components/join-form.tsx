"use client";

import { Camera, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { common } from "@/i18n/common";
import { pick } from "@/lib/locale";
import { api, shrinkImage } from "@/lib/offline";
import type { OrgType, WilayaView } from "@/lib/types";
import { useApp } from "./providers";
import { Field, Segmented, Spinner, WilayaSelect } from "./ui";

const copy = {
  ar: {
    type: "من أنتم؟",
    pick: "مؤسستكم في الدليل",
    pickHint: "اخترها من القائمة، فلا تتكرر في الدليل.",
    notListed: "غير موجودة في القائمة",
    choose: "اختر المؤسسة",
    nameAr: "الاسم بالعربية",
    nameFr: "الاسم بالفرنسية",
    address: "العنوان",
    phone: "هاتف عمومي",
    phoneHint: "اختياري. يظهر للجميع.",
    proofOrg: "الاعتماد أو رسالة من المؤسسة",
    proofHospital: "رسالة رسمية بختم المستشفى",
    proofHint: "وثيقة خاصة. يراها فريق التحقق فقط، برابط يعمل خمس دقائق.",
    add: "التقط صورة أو اختر ملفًا",
    note: "عرّفوا بنشاطكم في سطرين",
    callback: "رقم نتصل بكم عليه للتأكد",
    send: "أرسل الطلب",
    missing: "أكمل الحقول وأرفق الوثيقة.",
    sentTitle: "وصل طلبكم",
    sentBody: "نتصل بكم للتأكد، ثم نفتح لكم مكتب العمل. يصلكم تنبيه عند القبول.",
    home: "العودة إلى الرئيسية",
  },
  fr: {
    type: "Qui êtes-vous ?",
    pick: "Votre établissement dans l'annuaire",
    pickHint: "Choisissez-le dans la liste pour éviter un doublon.",
    notListed: "Il n'est pas dans la liste",
    choose: "Choisissez l'établissement",
    nameAr: "Nom en arabe",
    nameFr: "Nom en français",
    address: "Adresse",
    phone: "Téléphone public",
    phoneHint: "Facultatif. Visible par tous.",
    proofOrg: "Agrément ou lettre de l'institution",
    proofHospital: "Lettre officielle avec cachet de l'hôpital",
    proofHint: "Document privé. Seule l'équipe de vérification le voit, par un lien de cinq minutes.",
    add: "Prendre une photo ou choisir un fichier",
    note: "Présentez votre action en deux lignes",
    callback: "Numéro où vous rappeler pour confirmer",
    send: "Envoyer la demande",
    missing: "Complétez les champs et joignez le document.",
    sentTitle: "Demande reçue",
    sentBody: "Nous vous appelons pour confirmer, puis votre espace de travail s'ouvre. Vous recevrez une alerte.",
    home: "Retour à l'accueil",
  },
  en: {
    type: "Qui êtes-vous ?",
    pick: "Votre établissement dans l'annuaire",
    pickHint: "Choisissez-le dans la liste pour éviter un doublon.",
    notListed: "Il n'est pas dans la liste",
    choose: "Choisissez l'établissement",
    nameAr: "Nom en arabe",
    nameFr: "Nom en français",
    address: "Adresse",
    phone: "Téléphone public",
    phoneHint: "Facultatif. Visible par tous.",
    proofOrg: "Agrément ou lettre de l'institution",
    proofHospital: "Lettre officielle avec cachet de l'hôpital",
    proofHint: "Document privé. Seule l'équipe de vérification le voit, par un lien de cinq minutes.",
    add: "Prendre une photo ou choisir un fichier",
    note: "Présentez votre action en deux lignes",
    callback: "Numéro où vous rappeler pour confirmer",
    send: "Envoyer la demande",
    missing: "Complétez les champs et joignez le document.",
    sentTitle: "Demande reçue",
    sentBody: "Nous vous appelons pour confirmer, puis votre espace de travail s'ouvre. Vous recevrez une alerte.",
    home: "Retour à l'accueil",
  }
};

export function JoinForm({
  wilayas,
  hospitals,
  startWilaya,
  hasPhone,
}: {
  wilayas: WilayaView[];
  hospitals: { id: string; ar: string; fr: string; w: number }[];
  startWilaya: number | null;
  hasPhone: boolean;
}) {
  const { locale, say, fail } = useApp();
  const t = copy[locale];
  const [type, setType] = useState<OrgType>("youth_club");
  const [wilaya, setWilaya] = useState<number | null>(startWilaya);
  const [claim, setClaim] = useState("");
  const [f, setF] = useState({ nameAr: "", nameFr: "", address: "", publicPhone: "", callback: "", note: "" });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const hospital = type === "hospital_cts";
  const claimed = hospital ? hospitals.find((h) => h.id === claim) : undefined;
  const bind = (k: keyof typeof f) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !wilaya) return say(t.missing, "bad");
    setBusy(true);
    try {
      const form = new FormData();
      form.set("purpose", "org_proof");
      form.set("file", await shrinkImage(file));
      const { id } = await api<{ id: string }>("/api/files", { form });
      await api("/api/orgs", {
        body: {
          orgType: type,
          wilayaId: wilaya,
          claimOrgId: claimed?.id ?? null,
          nameAr: claimed?.ar ?? f.nameAr,
          nameFr: claimed?.fr ?? f.nameFr,
          address: claimed ? claimed.fr : f.address,
          publicPhone: f.publicPhone || null,
          note: [!hasPhone && f.callback, f.note].filter(Boolean).join("\n") || null,
          proofFileId: id,
        },
      });
      setSent(true);
      window.scrollTo({ top: 0 });
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="max-w-xl rounded-3xl bg-mint p-8">
        <h2 className="text-2xl">{t.sentTitle}</h2>
        <p className="mt-2 text-lg text-ink-2">{t.sentBody}</p>
        <Link href={`/${locale}`} className="btn btn-teal mt-6">
          {t.home}
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="grid max-w-2xl gap-7">
      <div>
        <p className="mb-2 font-semibold">{t.type}</p>
        <Segmented
          label={t.type}
          value={type}
          onChange={setType}
          options={(["youth_club", "association", "hospital_cts", "red_crescent", "mosque"] as const).map((v) => ({
            value: v,
            label: common[locale].orgType[v],
          }))}
        />
      </div>
      <Field label={common[locale].wilaya}>
        {(id) => (
          <WilayaSelect
            id={id}
            wilayas={wilayas}
            all={common[locale].chooseWilaya}
            required
            value={wilaya ?? ""}
            onChange={(e) => {
              setWilaya(Number(e.target.value) || null);
              setClaim("");
            }}
          />
        )}
      </Field>
      {hospital && (
        <Field label={t.pick} hint={t.pickHint}>
          {(id) => (
            <select id={id} className="control" value={claim} onChange={(e) => setClaim(e.target.value)} required>
              <option value="">{t.choose}</option>
              {hospitals
                .filter((h) => h.w === wilaya)
                .map((h) => (
                  <option key={h.id} value={h.id}>
                    {pick(locale, h.ar, h.fr)}
                  </option>
                ))}
              <option value="new">{t.notListed}</option>
            </select>
          )}
        </Field>
      )}
      {(!hospital || claim === "new") && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t.nameAr}>
              {(id) => <input id={id} dir="rtl" lang="ar" className="control" required minLength={3} maxLength={120} {...bind("nameAr")} />}
            </Field>
            <Field label={t.nameFr}>
              {(id) => <input id={id} dir="ltr" lang="fr" className="control" required minLength={3} maxLength={120} {...bind("nameFr")} />}
            </Field>
          </div>
          <Field label={t.address}>
            {(id) => <input id={id} dir="auto" className="control" required minLength={3} maxLength={200} {...bind("address")} />}
          </Field>
          <Field label={t.phone} hint={t.phoneHint}>
            {(id) => (
              <input id={id} type="tel" dir="ltr" className="control num max-w-xs rtl:text-end" maxLength={24} {...bind("publicPhone")} />
            )}
          </Field>
        </>
      )}
      <div>
        <p className="font-semibold">{hospital ? t.proofHospital : t.proofOrg}</p>
        <p className="mb-3 mt-1 flex items-start gap-2 text-[15px] text-ink-2">
          <Lock className="mt-1 size-4 shrink-0 text-teal" aria-hidden="true" />
          {t.proofHint}
        </p>
        <label className="btn btn-soft cursor-pointer">
          <Camera className="size-5" aria-hidden="true" />
          <span className="max-w-64 truncate" dir="auto">
            {file?.name ?? t.add}
          </span>
          <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      </div>
      <Field label={t.note}>{(id) => <textarea id={id} dir="auto" rows={3} maxLength={500} className="control" {...bind("note")} />}</Field>
      {!hasPhone && (
        <Field label={t.callback}>
          {(id) => (
            <input
              id={id}
              type="tel"
              dir="ltr"
              className="control num max-w-xs rtl:text-end"
              required
              minLength={9}
              maxLength={24}
              placeholder="0550 12 34 56"
              {...bind("callback")}
            />
          )}
        </Field>
      )}
      <button type="submit" className="btn btn-primary btn-lg justify-self-start" disabled={busy}>
        {busy && <Spinner />}
        {t.send}
      </button>
    </form>
  );
}
