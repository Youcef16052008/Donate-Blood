"use client";

import { Building2, HeartHandshake, Hospital, Shield, Users } from "lucide-react";
import { useState } from "react";
import { errorText } from "@/i18n/common";
import { api } from "@/lib/offline";
import { normalizePhone, showPhone } from "@/lib/phone";
import { useApp } from "./providers";
import { Field, Spinner } from "./ui";

const copy = {
  ar: {
    phone: "رقم هاتفك",
    hint: "نرسل إليك رمزًا من ستة أرقام. لا يظهر رقمك لأي عائلة أو متبرّع.",
    send: "أرسل الرمز",
    code: "الرمز",
    sentTo: "أرسلنا الرمز إلى",
    enter: "دخول",
    change: "غيّر الرقم",
    again: "أرسل رمزًا جديدًا",
    google: "المتابعة بحساب Google",
    googleFailed: "تعذّر الدخول بحساب Google. أعد المحاولة أو استعمل رقم هاتفك.",
    smsOff: "الدخول بالرسائل القصيرة غير مفعّل حاليًا. استعمل حساب Google للمتابعة بأمان.",
    noAuth: "خدمة الدخول غير مهيّأة حاليًا. يرجى المحاولة لاحقًا.",
    demoCode: "النسخة التجريبية لا ترسل رسائل قصيرة. رمزك هو",
    demoTitle: "حسابات جاهزة للتجربة",
    demoBody: "ادخل بلمسة واحدة لترى المنصة كما يراها كل دور.",
    personas: {
      donor: ["متبرّع في وهران", "O+، متاح، ولديه تنبيهات وتذكرة حملة"],
      family: ["عائلة نشرت طلبًا", "متبرّع في الطريق ورسائل، والطلب ينتظر التوثيق"],
      hospital: ["منسّق مركز نقل الدم", "يوثّق الحالات، ويؤكد التبرّعات، ويحدّث المخزون"],
      club: ["مشرفة نادٍ جامعي", "توثّق حالات ولايتها، وتنشر الحملات، وتمسح التذاكر"],
      admin: ["إدارة المنصة", "تقبل الفرق، وتراجع البلاغات، وتطلق النداءات"],
    },
  },
  fr: {
    phone: "Votre numéro",
    hint: "Nous vous envoyons un code à six chiffres. Ni les familles ni les donneurs ne voient votre numéro.",
    send: "Envoyer le code",
    code: "Code",
    sentTo: "Code envoyé au",
    enter: "Se connecter",
    change: "Changer de numéro",
    again: "Envoyer un nouveau code",
    google: "Continuer avec Google",
    googleFailed: "La connexion Google n'a pas abouti. Réessayez ou utilisez votre numéro.",
    smsOff: "La connexion par SMS n'est pas encore activée. Utilisez Google pour continuer en toute sécurité.",
    noAuth: "La connexion n'est pas configurée pour le moment. Veuillez réessayer plus tard.",
    demoCode: "La démonstration n'envoie pas de SMS. Votre code est",
    demoTitle: "Comptes prêts à essayer",
    demoBody: "Entrez d'un geste et voyez la plateforme comme chaque rôle la voit.",
    personas: {
      donor: ["Donneur à Oran", "O+, disponible, avec des alertes et un billet de collecte"],
      family: ["Famille qui a publié une demande", "Un donneur en route, des messages, un cas à vérifier"],
      hospital: ["Coordinateur du CTS", "Vérifie les cas, confirme les dons, met à jour le stock"],
      club: ["Responsable d'un club universitaire", "Vérifie les cas de sa wilaya, publie des collectes, scanne les billets"],
      admin: ["Équipe HayatDZ", "Valide les équipes, traite les signalements, lance les appels"],
    },
  },
  en: {
    phone: "Your phone number",
    hint: "We'll send you a six-digit code. Neither families nor donors see your number.",
    send: "Send code",
    code: "Code",
    sentTo: "Code sent to",
    enter: "Sign in",
    change: "Change number",
    again: "Send a new code",
    google: "Continue with Google",
    googleFailed: "Google sign-in didn't work. Try again or use your phone number.",
    smsOff: "SMS sign-in isn't active yet. Use Google to continue safely.",
    noAuth: "Sign-in isn't configured right now. Please try again later.",
    demoCode: "This demo doesn't send SMS. Your code is",
    demoTitle: "Ready-to-try accounts",
    demoBody: "Sign in with one tap and see the platform as each role sees it.",
    personas: {
      donor: ["Donor in Oran", "O+, available, with alerts and a drive ticket"],
      family: ["Family who posted a request", "A donor on the way, messages, and a case waiting for verification"],
      hospital: ["CTS coordinator", "Verifies cases, confirms donations, updates stock"],
      club: ["University club manager", "Verifies local cases, publishes drives, scans tickets"],
      admin: ["HayatDZ team", "Approves teams, handles reports, launches alerts"],
    },
  },
};
const ICONS = { donor: HeartHandshake, family: Users, hospital: Hospital, club: Building2, admin: Shield };
type Persona = keyof typeof ICONS;

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function Login({ next, demo, google, sms, failed }: { next: string | null; demo: boolean; google: boolean; sms: boolean; failed: boolean }) {
  const { locale, fail } = useApp();
  const t = copy[locale];
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  // A full navigation, so every cached page is rebuilt for the new account.
  const enter = (path: string) => {
    navigator.serviceWorker?.controller?.postMessage({ type: "forget" });
    window.location.assign(path);
  };

  async function requestCode() {
    if (!normalizePhone(phone)) return setError(errorText(locale, "phone_invalid"));
    setError("");
    setBusy("send");
    try {
      const r = await api<{ demoCode?: string }>("/api/auth/otp", { body: { phone } });
      setDemoCode(r.demoCode ?? null);
      setCode("");
      setStep("code");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function verify() {
    setBusy("verify");
    try {
      const r = await api<{ onboarded: boolean }>("/api/auth/verify", { body: { phone, code } });
      enter(r.onboarded ? (next ?? `/${locale}/me`) : `/${locale}/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}`);
    } catch (e) {
      fail(e);
      setBusy(null);
    }
  }

  async function asPersona(persona: Persona) {
    setBusy(persona);
    try {
      await api("/api/auth/demo", { body: { persona } });
      const home = { donor: "/urgent", family: "/me", hospital: "/desk", club: "/desk", admin: "/admin" }[persona];
      enter(next ?? `/${locale}${home}`);
    } catch (e) {
      fail(e);
      setBusy(null);
    }
  }

  const otpUnavailable = !sms;
  return (
    <div className="grid gap-x-20 gap-y-14 lg:grid-cols-2">
      <form
        className="grid max-w-md content-start gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void (step === "phone" ? requestCode() : verify());
        }}
      >
        {step === "phone" ? (
          <>
            {google && (
              <a
                href={`/api/auth/google?l=${locale}${next ? `&next=${encodeURIComponent(next)}` : ""}`}
                target="_top"
                className={`btn btn-lg ${otpUnavailable ? "btn-primary" : "btn-line"}`}
              >
                <GoogleMark />
                {t.google}
              </a>
            )}
            {failed && <p className="font-medium text-crimson-deep">{t.googleFailed}</p>}
            {otpUnavailable ? (
              <p className="rounded-2xl bg-mint px-5 py-4 text-sm text-ink-2">
                {google ? t.smsOff : t.noAuth}
              </p>
            ) : (
              <>
                <Field label={t.phone} hint={t.hint} error={error}>
                  {(id) => (
                    <input
                      id={id}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      dir="ltr"
                      autoFocus={!google}
                      className="control num !min-h-14 text-xl rtl:text-end"
                      placeholder="0550 12 34 56"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  )}
                </Field>
                <button type="submit" className="btn btn-primary btn-lg" disabled={busy === "send"}>
                  {busy === "send" && <Spinner />}
                  {t.send}
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <p>
              {t.sentTo}{" "}
              <bdi dir="ltr" className="num font-bold">
                {showPhone(normalizePhone(phone)!)}
              </bdi>
            </p>
            {demoCode && (
              <p className="rounded-2xl bg-honey-soft px-5 py-4 text-honey-ink">
                {t.demoCode}{" "}
                <bdi dir="ltr" className="num text-xl font-bold tracking-widest">
                  {demoCode}
                </bdi>
              </p>
            )}
            <Field label={t.code}>
              {(id) => (
                <input
                  id={id}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  dir="ltr"
                  autoFocus
                  className="control num !min-h-14 text-center text-2xl font-bold tracking-[0.4em]"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                />
              )}
            </Field>
            <button type="submit" className="btn btn-primary btn-lg" disabled={busy === "verify" || code.length !== 6}>
              {busy === "verify" && <Spinner />}
              {t.enter}
            </button>
            <div className="flex flex-wrap gap-x-6">
              <button type="button" className="link py-2" onClick={() => setStep("phone")}>
                {t.change}
              </button>
              <button type="button" className="link py-2" onClick={() => void requestCode()} disabled={busy === "send"}>
                {t.again}
              </button>
            </div>
          </>
        )}
      </form>

      {demo && (
        <section className="rounded-3xl bg-mint p-5 sm:p-8">
          <h2 className="text-xl">{t.demoTitle}</h2>
          <p className="mt-1 text-ink-2">{t.demoBody}</p>
          <ul className="mt-5 grid gap-2">
            {(Object.keys(ICONS) as Persona[]).map((p) => {
              const Icon = ICONS[p];
              return (
                <li key={p}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-4 rounded-2xl bg-white px-4 py-3 text-start transition-colors hover:bg-mint-2 disabled:opacity-60"
                    disabled={busy !== null}
                    onClick={() => void asPersona(p)}
                  >
                    {busy === p ? (
                      <Spinner className="size-6 shrink-0 text-teal" />
                    ) : (
                      <Icon className="size-6 shrink-0 text-teal" aria-hidden="true" />
                    )}
                    <span>
                      <span className="block font-semibold">{t.personas[p][0]}</span>
                      <span className="block text-sm text-ink-2">{t.personas[p][1]}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
