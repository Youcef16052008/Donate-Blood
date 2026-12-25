"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { errorText } from "@/i18n/common";
import type { Locale } from "@/lib/locale";
import { codeOf, flushQueue } from "@/lib/offline";
import type { ViewerLite } from "@/lib/types";

type Tone = "ok" | "bad" | "info";
type App = {
  locale: Locale;
  viewer: ViewerLite | null;
  now: number;
  say: (text: string, tone?: Tone) => void;
  fail: (error: unknown) => void;
};
const AppContext = createContext<App | null>(null);

export function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error("useApp must be used inside <Providers>");
  return app;
}

/** Relative times start from the server's clock, then follow the visitor's. */
export const useNow = () => useApp().now;

export function Providers({
  locale,
  viewer,
  serverNow,
  children,
}: {
  locale: Locale;
  viewer: ViewerLite | null;
  serverNow: number;
  children: ReactNode;
}) {
  const [now, setNow] = useState(serverNow);
  const [toast, setToast] = useState<{ id: number; text: string; tone: Tone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = useCallback((text: string, tone: Tone = "ok") => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), text, tone });
    timer.current = setTimeout(() => setToast(null), 5200);
  }, []);
  const fail = useCallback((error: unknown) => say(errorText(locale, codeOf(error)), "bad"), [locale, say]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    let cancelled = false;
    void (async () => {
      try {
        await navigator.serviceWorker.register("/sw.js");
        const ready = await navigator.serviceWorker.ready;
        // Once the page is idle, keep the screens people need where there is no signal.
        setTimeout(() => {
          if (cancelled) return;
          const urls = ["", "/urgent", "/urgent/new", "/centres", "/eligibility", "/offline"].map((p) => `/${locale}${p}`);
          ready.active?.postMessage({ type: "warm", urls });
        }, 4000);
      } catch {
        // Blocked in some embedded browsers. The site works the same, online only.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  useEffect(() => {
    const flush = async () => {
      const n = await flushQueue();
      if (n > 0) say(locale === "ar" ? "عادت الشبكة. أُرسل كل ما كان محفوظًا." : "Réseau rétabli. Tout ce qui attendait est parti.");
    };
    void flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [locale, say]);

  const value = useMemo(() => ({ locale, viewer, now, say, fail }), [locale, viewer, now, say, fail]);
  return (
    <AppContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 xl:bottom-8">
        {toast && (
          <p
            key={toast.id}
            className={`pointer-events-auto max-w-md animate-rise rounded-2xl px-5 py-3 font-medium text-white shadow-lift ${
              toast.tone === "bad" ? "bg-crimson-deep" : toast.tone === "ok" ? "bg-teal-deep" : "bg-ink"
            }`}
          >
            {toast.text}
          </p>
        )}
      </div>
    </AppContext.Provider>
  );
}
