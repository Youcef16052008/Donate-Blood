"use client";

import { Copy, Download, MessageCircle, Share2 } from "lucide-react";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import { useApp } from "./providers";
import { Dialog, Segmented, Spinner } from "./ui";

const copy = {
  ar: {
    share: "شارك",
    title: "بطاقة جاهزة للقصص",
    body: "مقاسها 9:16 لإنستغرام وواتساب وتيك توك. إن اكتملت الحالة لاحقًا، يوجّه الرمز من يمسحه إلى من لا يزال بحاجة في الولاية نفسها.",
    send: "شارك الصورة",
    whatsapp: "أرسل الرابط عبر واتساب",
    download: "نزّل الصورة",
    copy: "انسخ الرابط",
    copied: "نُسخ الرابط",
    language: "لغة البطاقة",
    alt: "بطاقة للمشاركة",
    pride: "بطاقة الشكر بعد التبرّع",
    prideBody: "بطاقة 9:16 بلا أي معلومات شخصية. شاركها لتُلهم غيرك في ولايتك.",
    prideCta: "شارك بطاقتي",
    initial: "إظهار الحرف الأول من اسمي فقط (اختياري)",
  },
  fr: {
    share: "Partager",
    title: "Carte prête pour vos stories",
    body: "Format 9:16 pour Instagram, WhatsApp et TikTok. Si le cas est couvert entre-temps, le code mène vers ceux qui attendent encore dans la même wilaya.",
    send: "Partager l'image",
    whatsapp: "Envoyer le lien sur WhatsApp",
    download: "Télécharger l'image",
    copy: "Copier le lien",
    copied: "Lien copié",
    language: "Langue de la carte",
    alt: "Carte à partager",
    pride: "Votre carte de remerciement",
    prideBody: "Format 9:16, sans aucune donnée personnelle. Partagez-la pour inspirer d'autres donneurs.",
    prideCta: "Partager ma carte",
    initial: "Afficher l'initiale de mon prénom (facultatif)",
  },
  en: {
    share: "Partager",
    title: "Carte prête pour vos stories",
    body: "Format 9:16 pour Instagram, WhatsApp et TikTok. Si le cas est couvert entre-temps, le code mène vers ceux qui attendent encore dans la même wilaya.",
    send: "Partager l'image",
    whatsapp: "Envoyer le lien sur WhatsApp",
    download: "Télécharger l'image",
    copy: "Copier le lien",
    copied: "Lien copié",
    language: "Langue de la carte",
    alt: "Carte à partager",
    pride: "Votre carte de remerciement",
    prideBody: "Format 9:16, sans aucune donnée personnelle. Partagez-la pour inspirer d'autres donneurs.",
    prideCta: "Partager ma carte",
    initial: "Afficher l'initiale de mon prénom (facultatif)",
  }
};

export function ShareButton({
  kind,
  id,
  code,
  text,
  className = "btn btn-line",
}: {
  kind: "case" | "drive";
  id: string;
  code: string;
  text: Record<Locale, string>;
  className?: string;
}) {
  const { locale, say } = useApp();
  const t = copy[locale];
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Locale>(locale);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const image = `/api/story/${kind}/${id}?l=${lang}`;
  const link = () => `${window.location.origin}/q/${code}?l=${lang}`;

  async function shareImage() {
    setBusy(true);
    try {
      const blob = await (await fetch(image)).blob();
      const file = new File([blob], `hayatdz-${code}.png`, { type: "image/png" });
      const data = { files: [file], text: `${text[lang]}\n${link()}` };
      if (navigator.canShare?.(data)) await navigator.share(data);
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch {
      // The person closed the share sheet.
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Share2 className="size-5" aria-hidden="true" />
        {t.share}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.title} wide>
        <div className="grid gap-6 sm:grid-cols-[15rem_1fr]">
          <div className="relative mx-auto aspect-[9/16] w-full max-w-[15rem] overflow-hidden rounded-2xl bg-rose">
            {!ready && <Spinner className="absolute inset-0 m-auto size-7 text-crimson" />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={image} src={image} alt={t.alt} className="size-full object-cover" onLoad={() => setReady(true)} />
          </div>
          <div>
            <p className="text-ink-2">{t.body}</p>
            <div className="mt-5">
              <Segmented
                label={t.language}
                value={lang}
                onChange={(l) => {
                  setReady(false);
                  setLang(l);
                }}
                options={[
                  { value: "ar", label: "عربي" },
                  { value: "fr", label: "Français" },
                ]}
              />
            </div>
            <div className="mt-5 grid gap-2.5">
              <button type="button" className="btn btn-primary" onClick={() => void shareImage()} disabled={busy}>
                {busy ? <Spinner /> : <Share2 className="size-5" />}
                {t.send}
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${text[lang]}\n${link()}`)}`, "_blank", "noopener")}
              >
                <MessageCircle className="size-5" />
                {t.whatsapp}
              </button>
              <a className="btn btn-line" href={image} download={`hayatdz-${code}.png`}>
                <Download className="size-5" />
                {t.download}
              </a>
              <button
                type="button"
                className="btn btn-line"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(link())
                    .then(() => say(t.copied))
                    .catch(() => window.prompt(t.copy, link()))
                }
              >
                <Copy className="size-5" />
                {t.copy}
              </button>
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}

/** Unlocked after a completed donation; renders zero PII unless the donor opts into an initial. */
export function PrideButton({ pledgeId, className = "btn btn-teal w-full" }: { pledgeId: string; className?: string }) {
  const { locale, say } = useApp();
  const t = copy[locale];
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Locale>(locale);
  const [optIn, setOptIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const image = `/api/story/pride/${pledgeId}?l=${lang}${optIn ? "&initial=1" : ""}`;

  async function shareImage() {
    setBusy(true);
    try {
      const blob = await (await fetch(image)).blob();
      const file = new File([blob], "hayatdz-pride.png", { type: "image/png" });
      const data = { files: [file], text: `${window.location.origin}/${lang}` };
      if (navigator.canShare?.(data)) await navigator.share(data);
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch {
      // Share sheet dismissed.
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Share2 className="size-5" aria-hidden="true" />
        {t.prideCta}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.pride} wide>
        <div className="grid gap-6 sm:grid-cols-[15rem_1fr]">
          <div className="relative mx-auto aspect-[9/16] w-full max-w-[15rem] overflow-hidden rounded-2xl bg-mint">
            {!ready && <Spinner className="absolute inset-0 m-auto size-7 text-teal" />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={image} src={image} alt={t.alt} className="size-full object-cover" onLoad={() => setReady(true)} />
          </div>
          <div>
            <p className="text-ink-2">{t.prideBody}</p>
            <label className="mt-4 flex items-center gap-3 text-sm font-medium">
              <input type="checkbox" className="size-5 accent-teal" checked={optIn} onChange={(e) => { setReady(false); setOptIn(e.target.checked); }} />
              {t.initial}
            </label>
            <div className="mt-5">
              <Segmented
                label={t.language}
                value={lang}
                onChange={(l) => { setReady(false); setLang(l); }}
                options={[{ value: "ar", label: "عربي" }, { value: "fr", label: "Français" }]}
              />
            </div>
            <button type="button" className="btn btn-primary mt-5 w-full" onClick={() => void shareImage()} disabled={busy}>
              {busy ? <Spinner /> : <Share2 className="size-5" />}
              {t.prideCta}
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
