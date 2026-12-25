export const LOCALES = ["ar", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);
export const dirOf = (l: Locale) => (l === "ar" ? "rtl" : "ltr");
export const otherLocale = (l: Locale): Locale => (l === "ar" ? "fr" : "ar");

/** Picks the right language from bilingual database rows, falling back to the other. */
export const pick = (l: Locale, ar?: string | null, fr?: string | null) => (l === "ar" ? ar || fr : fr || ar) ?? "";

/** Arabic has four plural shapes that matter here; French has two. */
export function arPlural(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}
export const frPlural = (n: number, one: string, many: string) => `${n} ${n < 2 ? one : many}`;
