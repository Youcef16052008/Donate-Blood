"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useMemo, useState } from "react";
import { api } from "@/lib/offline";
import { PrideButton } from "./share";
import { useApp } from "./providers";
import { Spinner } from "./ui";

const copy = {
  ar: {
    join: "سأكون هناك",
    login: "سجّل دخولك واحجز مكانك",
    ticket: "تذكرتك",
    show: "أظهر هذا الرمز للمتطوع عند الوصول. يعمل حتى دون إنترنت.",
    leave: "ألغِ تسجيلي",
    joined: "حُجز مكانك.",
    left: "أُلغي تسجيلك.",
    in: "سُجّل حضورك.",
    done: "تبرّعت في هذه الحملة. شكرًا لك.",
    over: "انتهت هذه الحملة. شكرًا لكل من حضر.",
    all: "الحملات القادمة",
  },
  fr: {
    join: "J'y serai",
    login: "Me connecter et réserver",
    ticket: "Votre billet",
    show: "Montrez ce code au bénévole en arrivant. Il marche même sans internet.",
    leave: "Annuler mon inscription",
    joined: "Votre place est réservée.",
    left: "Inscription annulée.",
    in: "Votre arrivée est enregistrée.",
    done: "Vous avez donné lors de cette collecte. Merci.",
    over: "Cette collecte est terminée. Merci à tous les participants.",
    all: "Prochaines collectes",
  },
  en: {
    join: "J'y serai",
    login: "Me connecter et réserver",
    ticket: "Votre billet",
    show: "Montrez ce code au bénévole en arrivant. Il marche même sans internet.",
    leave: "Annuler mon inscription",
    joined: "Votre place est réservée.",
    left: "Inscription annulée.",
    in: "Votre arrivée est enregistrée.",
    done: "Vous avez donné lors de cette collecte. Merci.",
    over: "Cette collecte est terminée. Merci à tous les participants.",
    all: "Prochaines collectes",
  }
};
type TicketView = { token: string; checkedInAt: string | null; donatedAt: string | null } | null;

export function QrImage({ value, size = 220 }: { value: string; size?: number }) {
  const { d, n } = useMemo(() => {
    const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
    let path = "";
    for (let r = 0; r < modules.size; r++) for (let c = 0; c < modules.size; c++) if (modules.get(r, c)) path += `M${c} ${r}h1v1h-1z`;
    return { d: path, n: modules.size };
  }, [value]);
  return (
    <svg
      viewBox={`-2 -2 ${n + 4} ${n + 4}`}
      width={size}
      height={size}
      className="rounded-2xl bg-white"
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR"
    >
      <path d={d} fill="var(--color-ink)" />
    </svg>
  );
}

export function Ticket({ driveId, initial, over }: { driveId: string; initial: TicketView; over: boolean }) {
  const { locale, viewer, say, fail } = useApp();
  const t = copy[locale];
  const router = useRouter();
  const [ticket, setTicket] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function change(method: "POST" | "DELETE") {
    setBusy(true);
    try {
      const r = await api<{ ticket: TicketView }>(`/api/drives/${driveId}/ticket`, { method, body: {} });
      setTicket(r.ticket);
      say(method === "POST" ? t.joined : t.left);
      router.refresh();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  if (ticket) {
    return (
      <div className="rounded-3xl bg-mint p-6 text-center">
        <h2 className="text-xl">{t.ticket}</h2>
        {ticket.donatedAt ? (
          <>
            <p className="mt-3 font-medium text-teal-deep">{t.done}</p>
            <div className="mt-4">
              <PrideButton pledgeId={ticket.token} />
            </div>
          </>
        ) : (
          <>
            <div className="mt-4 flex justify-center">
              <QrImage value={`HZ1:${ticket.token}`} />
            </div>
            <p className="mt-3 text-ink-2">{ticket.checkedInAt ? t.in : t.show}</p>
            <p dir="ltr" className="num mt-1 text-sm text-ink-3">
              {ticket.token.slice(0, 8).toUpperCase()}
            </p>
            {!ticket.checkedInAt && !over && (
              <button
                type="button"
                className="mt-3 py-2 font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
                disabled={busy}
                onClick={() => void change("DELETE")}
              >
                {t.leave}
              </button>
            )}
          </>
        )}
      </div>
    );
  }
  if (over) {
    return (
      <div className="rounded-3xl bg-mint p-6">
        <p>{t.over}</p>
        <Link href={`/${locale}/drives`} className="btn btn-teal mt-4 w-full">
          {t.all}
        </Link>
      </div>
    );
  }
  return viewer?.onboarded ? (
    <button type="button" className="btn btn-primary btn-lg w-full" disabled={busy} onClick={() => void change("POST")}>
      {busy && <Spinner />}
      {t.join}
    </button>
  ) : (
    <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/drives/${driveId}`)}`} className="btn btn-primary btn-lg w-full">
      {t.login}
    </Link>
  );
}
