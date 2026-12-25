"use client";

import { Camera, Check, CloudOff, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "@/i18n/common";
import { showType } from "@/lib/blood";
import { codeOf, sendOrQueue } from "@/lib/offline";
import { useApp } from "./providers";
import { Segmented } from "./ui";

const copy = {
  ar: {
    stage: "ماذا تسجّل؟",
    arrived: "الوصول",
    donated: "أتمّ التبرّع",
    start: "شغّل الكاميرا",
    stop: "أوقف الكاميرا",
    denied: "لا يمكن استعمال الكاميرا. اسمح بها في المتصفح، أو اكتب الرمز.",
    manual: "أو اكتب الرمز المكتوب تحت المربّع",
    go: "سجّل",
    recent: "آخر المسجّلين",
    none: "وجّه الكاميرا نحو رمز المتبرّع. إن انقطعت الشبكة نحفظ المسح ونرسله لاحقًا.",
    ok: "سُجّل",
    again: "مسجّل من قبل",
    saved: "محفوظ، يُرسل عند عودة الشبكة",
    counts: (a: number, d: number, r: number) => `${a} وصلوا، ${d} تبرّعوا، من أصل ${r} مسجّلين`,
  },
  fr: {
    stage: "Que notez-vous ?",
    arrived: "Arrivée",
    donated: "Don terminé",
    start: "Démarrer la caméra",
    stop: "Arrêter la caméra",
    denied: "Caméra indisponible. Autorisez-la dans le navigateur, ou tapez le code.",
    manual: "Ou tapez le code écrit sous le carré",
    go: "Valider",
    recent: "Derniers enregistrés",
    none: "Pointez la caméra vers le code du donneur. Sans réseau, le scan est gardé puis envoyé plus tard.",
    ok: "Enregistré",
    again: "Déjà enregistré",
    saved: "Gardé, envoyé au retour du réseau",
    counts: (a: number, d: number, r: number) => `${a} arrivés, ${d} dons, sur ${r} inscrits`,
  },
  en: {
    stage: "Que notez-vous ?",
    arrived: "Arrivée",
    donated: "Don terminé",
    start: "Démarrer la caméra",
    stop: "Arrêter la caméra",
    denied: "Caméra indisponible. Autorisez-la dans le navigateur, ou tapez le code.",
    manual: "Ou tapez le code écrit sous le carré",
    go: "Valider",
    recent: "Derniers enregistrés",
    none: "Pointez la caméra vers le code du donneur. Sans réseau, le scan est gardé puis envoyé plus tard.",
    ok: "Enregistré",
    again: "Déjà enregistré",
    saved: "Gardé, envoyé au retour du réseau",
    counts: (a: number, d: number, r: number) => `${a} arrivés, ${d} dons, sur ${r} inscrits`,
  }
};

type Progress = { registered: number; arrived: number; donated: number };
type Entry = { key: string; tone: "ok" | "again" | "saved" | "bad"; title: string; detail?: string };
type Result = { already: boolean; name: string; bloodType: string | null; progress: Progress };

export function Scanner({ driveId, initial }: { driveId: string; initial: Progress }) {
  const { locale } = useApp();
  const t = copy[locale];
  const [stage, setStage] = useState<"arrived" | "donated">("arrived");
  const [on, setOn] = useState(false);
  const [denied, setDenied] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [progress, setProgress] = useState(initial);
  const [manual, setManual] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const recent = useRef(new Map<string, number>());

  const submit = useCallback(
    async (token: string) => {
      const id = `${stage}:${token.toLowerCase()}`;
      // The camera sees the same code many times a second.
      if (Date.now() - (recent.current.get(id) ?? 0) < 6000) return;
      recent.current.set(id, Date.now());
      navigator.vibrate?.(60);
      const add = (e: Omit<Entry, "key">) => setEntries((list) => [{ ...e, key: `${id}-${Date.now()}` }, ...list].slice(0, 12));
      try {
        const r = await sendOrQueue<Result>({
          key: `checkin-${driveId}-${id}`,
          kind: "checkin",
          url: "/api/checkins",
          body: { driveId, token, stage, at: new Date().toISOString(), idempotencyKey: crypto.randomUUID() },
        });
        if (r.queued) return add({ tone: "saved", title: token.slice(0, 8).toUpperCase(), detail: t.saved });
        const d = r.data!;
        setProgress(d.progress);
        add({
          tone: d.already ? "again" : "ok",
          title: d.name + (d.bloodType ? `  \u2066${showType(d.bloodType)}\u2069` : ""),
          detail: d.already ? t.again : t.ok,
        });
      } catch (error) {
        add({ tone: "bad", title: token.slice(0, 8).toUpperCase(), detail: errorText(locale, codeOf(error)) });
      }
    },
    [stage, driveId, t, locale],
  );
  const latest = useRef(submit);
  useEffect(() => {
    latest.current = submit;
  }, [submit]);

  useEffect(() => {
    if (!on) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    void (async () => {
      try {
        const { default: jsQR } = await import("jsqr");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const el = video.current;
        if (stopped || !el) return stream.getTracks().forEach((x) => x.stop());
        el.srcObject = stream;
        await el.play();
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        const look = () => {
          if (stopped) return;
          if (el.videoWidth) {
            const scale = Math.min(1, 640 / el.videoWidth);
            canvas.width = el.videoWidth * scale;
            canvas.height = el.videoHeight * scale;
            ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
            const hit = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, {
              inversionAttempts: "dontInvert",
            });
            const token = hit?.data.match(/^HZ1:([0-9a-f-]{36})$/i)?.[1];
            if (token) void latest.current(token);
          }
          setTimeout(look, 160);
        };
        look();
      } catch {
        setDenied(true);
        setOn(false);
      }
    })();
    return () => {
      stopped = true;
      stream?.getTracks().forEach((x) => x.stop());
    };
  }, [on]);

  const icon = { ok: Check, again: Check, saved: CloudOff, bad: X };
  return (
    <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[26rem_minmax(0,1fr)]">
      <div className="grid content-start gap-5">
        <div>
          <p className="mb-2 font-semibold">{t.stage}</p>
          <Segmented
            label={t.stage}
            value={stage}
            onChange={setStage}
            options={[
              { value: "arrived", label: t.arrived },
              { value: "donated", label: t.donated },
            ]}
          />
        </div>
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-ink">
          <video ref={video} playsInline muted className={`size-full object-cover ${on ? "" : "hidden"}`} />
          {on ? (
            <span className="pointer-events-none absolute inset-[18%] rounded-3xl border-4 border-white/90" aria-hidden="true" />
          ) : (
            <div className="absolute inset-0 grid place-items-center p-8 text-center text-white">
              <div>
                {denied && <p className="mb-4">{t.denied}</p>}
                <button
                  type="button"
                  className="btn btn-lg bg-white text-ink hover:bg-rose"
                  onClick={() => {
                    setDenied(false);
                    setOn(true);
                  }}
                >
                  <Camera className="size-6" aria-hidden="true" />
                  {t.start}
                </button>
              </div>
            </div>
          )}
        </div>
        {on && (
          <button type="button" className="btn btn-line" onClick={() => setOn(false)}>
            {t.stop}
          </button>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manual.length >= 8) void submit(manual.trim());
            setManual("");
          }}
        >
          <label htmlFor="code" className="mb-1.5 block font-semibold">
            {t.manual}
          </label>
          <div className="flex gap-2">
            <input
              id="code"
              dir="ltr"
              className="control num uppercase tracking-widest"
              minLength={8}
              maxLength={36}
              placeholder="A1B2C3D4"
              autoComplete="off"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
            />
            <button type="submit" className="btn btn-teal shrink-0">
              {t.go}
            </button>
          </div>
        </form>
      </div>
      <section>
        <p className="font-display text-xl font-bold" aria-live="polite">
          {t.counts(progress.arrived, progress.donated, progress.registered)}
        </p>
        <h2 className="mt-7 border-b-2 border-ink pb-2 text-xl">{t.recent}</h2>
        {entries.length ? (
          <ul className="divide-y divide-line" aria-live="polite">
            {entries.map((e) => {
              const Icon = icon[e.tone];
              const colour = { ok: "bg-teal", again: "bg-ink-3", saved: "bg-honey", bad: "bg-crimson" }[e.tone];
              return (
                <li key={e.key} className="flex animate-rise items-center gap-4 py-4">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full text-white ${colour}`}>
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-lg font-semibold">{e.title}</span>
                    <span className="text-ink-2">{e.detail}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-6 text-ink-2">{t.none}</p>
        )}
      </section>
    </div>
  );
}
