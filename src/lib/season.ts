import { algiers } from "./time";

export const SEASONS = ["normal", "ramadan", "summer"] as const;
export type Season = (typeof SEASONS)[number];

const hijriMonth = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", timeZone: "UTC" });

/** Ramadan is Hijri month 9. Summer covers the yearly shortage, 15 June to 15 September. */
export function seasonOf(date: Date): Season {
  const local = algiers(date);
  if (Number.parseInt(hijriMonth.format(local), 10) === 9) return "ramadan";
  const md = (local.getUTCMonth() + 1) * 100 + local.getUTCDate();
  return md >= 615 && md <= 915 ? "summer" : "normal";
}
