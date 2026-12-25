"use client";

import { CheckCircle2, HandHeart, MapPin } from "lucide-react";
import { useState } from "react";
import { api, codeOf, sendOrQueue } from "@/lib/offline";
import { useApp } from "./providers";
import { Spinner } from "./ui";

type Result = { already: boolean; stage: string; name: string; bloodType: string | null; progress?: { arrived: number; donated: number; registered: number } };

const copy = {
  ar: {
    arrived: "تسجيل الحضور",
    donated: "تأكيد التبرّع",
    confirmArrived: "أكّد الوصول بلمسة",
    confirmDonated: "أكّد التبرّع بلمسة",
    welcome: "أهلًا",
    already: "سُجّل هذا الإجراء مسبقًا.",
    saved: "حُفظ الإجراء على الهاتف وسيُرسل عند عودة الشبكة.",
    error: "تعذّر تسجيل الرمز. تحقق من الاتصال أو من صلاحيتك.",
  },
  fr: {
    arrived: "Enregistrer l'arrivée",
    donated: "Confirmer le don",
    confirmArrived: "Confirmer l'arrivée en un geste",
    confirmDonated: "Confirmer le don en un geste",
    welcome: "Bienvenue",
    already: "Cette étape était déjà enregistrée.",
    saved: "Action enregistrée sur le téléphone, envoyée dès le retour du réseau.",
    error: "Impossible d'enregistrer ce code. Vérifiez le réseau ou vos droits.",
  },
  en: {
    arrived: "Enregistrer l'arrivée",
    donated: "Confirmer le don",
    confirmArrived: "Confirmer l'arrivée en un geste",
    confirmDonated: "Confirmer le don en un geste",
    welcome: "Bienvenue",
    already: "Cette étape était déjà enregistrée.",
    saved: "Action enregistrée sur le téléphone, envoyée dès le retour du réseau.",
    error: "Impossible d'enregistrer ce code. Vérifiez le réseau ou vos droits.",
  }
};

/** One-tap staff confirmation after scanning a donor's QR with the native camera. */
export function QuickCheckIn({ driveId, token }: { driveId: string; token: string }) {
  const { locale, say, fail } = useApp();
  const t = copy[locale];
  const [stage, setStage] = useState<"arrived" | "donated">("arrived");
  const [result, setResult] = useState<Result | null>(null);
  const [queued, setQueued] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      const body = { driveId, token, stage, idempotencyKey: crypto.randomUUID() };
      const r = await sendOrQueue<Result>({ key: `checkin-${token}-${stage}`, kind: "checkin", url: "/api/checkins", body });
      if (r.queued) {
        setQueued(true);
        say(t.saved, "info");
      } else if (r.data) {
        setResult(r.data);
        say(r.data.already ? t.already : `${t.welcome} ${r.data.name}`, r.data.already ? "info" : "ok");
      }
    } catch (error) {
      fail(codeOf(error) === "ticket_unknown" ? t.error : error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl bg-mint p-6 sm:p-8">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="chip" aria-pressed={stage === "arrived"} onClick={() => setStage("arrived")}>
          <MapPin className="size-4" aria-hidden="true" />
          {t.arrived}
        </button>
        <button type="button" className="chip" aria-pressed={stage === "donated"} onClick={() => setStage("donated")}>
          <HandHeart className="size-4" aria-hidden="true" />
          {t.donated}
        </button>
      </div>
      <button type="button" className="btn btn-primary btn-lg mt-5 w-full" disabled={busy} onClick={() => void confirm()}>
        {busy ? <Spinner /> : <CheckCircle2 className="size-6" />}
        {stage === "arrived" ? t.confirmArrived : t.confirmDonated}
      </button>
      {queued && <p className="mt-3 text-sm font-medium text-teal-deep">{t.saved}</p>}
      {result && (
        <div className="mt-5 rounded-2xl bg-white p-4">
          <p className="text-lg font-bold text-teal-deep">
            {t.welcome} {result.name} {result.bloodType ? `(${result.bloodType})` : ""}
          </p>
          {result.already && <p className="mt-1 text-sm text-ink-2">{t.already}</p>}
          {result.progress && (
            <p className="mt-2 text-sm text-ink-2">
              {result.progress.arrived} / {result.progress.donated} / {result.progress.registered}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
