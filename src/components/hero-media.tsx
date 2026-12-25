"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * Warm hero visual: real documentary photo when available, with optional video.
 * Honours prefers-reduced-motion and Save-Data, and falls back gracefully.
 */
export function HeroMedia({ alt }: { alt: string }) {
  const [mode, setMode] = useState<"image" | "video">("image");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduced || saveData) return;
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => setMode("video");
    probe.onerror = () => setFailed(true);
    probe.src = "/media/hero-hope.mp4";
    return () => {
      probe.onloadedmetadata = null;
      probe.onerror = null;
    };
  }, []);

  return (
    <div className="group relative mx-auto w-full max-w-[21rem] overflow-hidden rounded-[2rem] border border-line/60 bg-slate-100 shadow-lift sm:max-w-md lg:order-last lg:max-w-none dark:bg-slate-900">
      {mode === "video" && !failed ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          poster="/images/hero-donor-cts.jpg"
          aria-label={alt}
          onError={() => setFailed(true)}
          className="h-[420px] w-full object-cover sm:h-[520px] lg:h-[640px]"
        >
          <source src="/media/hero-hope.mp4" type="video/mp4" />
        </video>
      ) : (
        <Image
          src="/images/hero-donor-cts.jpg"
          alt={alt}
          width={1536}
          height={1024}
          priority
          sizes="(min-width: 1024px) 600px, 92vw"
          className="h-[420px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02] sm:h-[520px] lg:h-[640px]"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/15 bg-white/10 p-4 text-white backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-5">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-rose-500/20 px-2.5 py-1 text-xs font-semibold text-rose-100">
          ❤️ CTS / Don de sang
        </span>
        <p className="text-base font-bold leading-snug sm:text-lg">تبرعك بالدم.. شريان حياة لغيرك</p>
        <p className="mt-1 text-xs text-slate-100/90 sm:text-sm">مركز حقن الدم (CTS) — كل تبرع يمكن أن ينقذ حياة.</p>
      </div>
    </div>
  );
}
