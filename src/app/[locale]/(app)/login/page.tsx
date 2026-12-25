import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Login } from "@/components/login";
import { isLocale } from "@/lib/locale";
import { safeNext } from "@/lib/next-path";
import { getViewer } from "@/server/auth";
import { googleEnabled } from "@/server/google";
import { getSetting, isDemoMode } from "@/server/settings";
import { smsAvailable } from "@/server/sms";

const copy = {
  ar: { title: "دخول", lead: "حساب واحد للتبرّع ولطلب الدم. رقم هاتفك يكفي، بلا كلمة سر." },
  fr: { title: "Connexion", lead: "Un seul compte pour donner et pour demander. Votre numéro suffit, sans mot de passe." },
  en: { title: "Sign in", lead: "One account to give blood and to ask for help. Your phone number is enough — no password." },
};
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: copy[locale].title } : {};
}

export default async function LoginPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { next, error } = await searchParams;
  const safe = safeNext(next);
  const [viewer, removed] = await Promise.all([getViewer(), getSetting("demo_removed")]);
  if (viewer && safe) redirect(safe);
  return (
    <div className="wrap pt-8 lg:pt-14">
      <h1 className="text-4xl sm:text-5xl">{copy[locale].title}</h1>
      <p className="mb-9 mt-3 max-w-xl text-lg text-ink-2">{copy[locale].lead}</p>
      <Login
        next={safe}
        demo={isDemoMode() && !removed}
        google={googleEnabled()}
        sms={smsAvailable()}
        failed={error === "google"}
      />
    </div>
  );
}
