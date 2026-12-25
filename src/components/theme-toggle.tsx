"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore, useState } from "react";

type Mode = "light" | "dark";

function readMode(): Mode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function apply(mode: Mode) {
  document.documentElement.classList.toggle("dark", mode === "dark");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", mode === "dark" ? "#0b1120" : "#ffffff");
}

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

export function ThemeToggle({ label }: { label: string }) {
  const mounted = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [mode, setMode] = useState<Mode>(() => readMode());

  function toggle() {
    const next: Mode = (mounted ? mode : readMode()) === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("hayatdz-theme", next);
    } catch {
      // ignore storage failures
    }
    apply(next);
    setMode(next);
  }

  const dark = mounted ? mode === "dark" : false;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-pressed={dark}
      title={label}
      className="relative grid size-11 place-items-center overflow-hidden rounded-xl text-ink-2 transition-colors duration-200 hover:bg-rose hover:text-ink"
    >
      <Sun
        className={`size-[20px] transition-all duration-300 ${dark ? "-translate-y-6 rotate-90 opacity-0" : "translate-y-0 rotate-0 opacity-100"}`}
        aria-hidden="true"
      />
      <Moon
        className={`absolute size-[20px] transition-all duration-300 ${dark ? "translate-y-0 rotate-0 opacity-100" : "translate-y-6 -rotate-90 opacity-0"}`}
        aria-hidden="true"
      />
    </button>
  );
}
