"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * Warm hero video when available and allowed; otherwise a crisp vector/poster.
 * Honours prefers-reduced-motion and Save-Data, and falls back on load error.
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

  if (mode === "video" && !failed) {
    return (
      <video
        autoPlay
        muted
        loop
        playsInline
        poster="/art/hero.webp"
        aria-label={alt}
        onError={() => setFailed(true)}
        className="mx-auto w-full max-w-[21rem] rounded-[2rem] object-cover shadow-lift sm:max-w-md lg:order-last lg:max-w-none"
      >
        <source src="/media/hero-hope.mp4" type="video/mp4" />
      </video>
    );
  }

  return (
    <Image
      src="/art/hero.webp"
      alt={alt}
      width={1411}
      height={952}
      priority
      sizes="(min-width: 1024px) 600px, 92vw"
      className="mx-auto w-full max-w-[21rem] rounded-[2rem] sm:max-w-md lg:order-last lg:max-w-none"
    />
  );
}
