import type { Locale } from "./locale";

/**
 * Algeria is UTC+1 all year. Shifting once and reading UTC fields gives the
 * same output on the server and in every browser, so nothing re-renders.
 */
export const algiers = (d: Date) => new Date(d.getTime() + 3_600_000);

// Month and day names as used in Algeria (جانفي, not يناير).
const MONTHS = {
  ar: ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
} as const;
const DAYS = {
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  fr: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
} as const;

const two = (n: number) => String(n).padStart(2, "0");
const asDate = (d: Date | string) => (typeof d === "string" ? new Date(d) : d);

export function fmtDate(value: Date | string, locale: Locale, opts: { weekday?: boolean; year?: boolean } = {}) {
  const d = algiers(asDate(value));
  const base = `${d.getUTCDate()} ${MONTHS[locale][d.getUTCMonth()]}${opts.year ? ` ${d.getUTCFullYear()}` : ""}`;
  return opts.weekday ? `${DAYS[locale][d.getUTCDay()]} ${base}` : base;
}

export function fmtTime(value: Date | string) {
  const d = algiers(asDate(value));
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
}

export const dayNumber = (value: Date | string) => algiers(asDate(value)).getUTCDate();
export const monthName = (value: Date | string, locale: Locale) => MONTHS[locale][algiers(asDate(value)).getUTCMonth()];
export const weekdayName = (value: Date | string, locale: Locale) => DAYS[locale][algiers(asDate(value)).getUTCDay()];

function span(ms: number, locale: Locale) {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return locale === "ar" ? `${min} د` : `${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return locale === "ar" ? `${h} سا` : `${h} h`;
  const days = Math.round(h / 24);
  if (locale === "fr") return `${days} j`;
  if (locale === "en") return `${days} d`;
  return days === 2 ? "يومين" : days <= 10 ? `${days} أيام` : `${days} يومًا`;
}

export function timeAgo(value: Date | string, now: number, locale: Locale) {
  const ms = now - asDate(value).getTime();
  if (ms < 60_000) return locale === "ar" ? "الآن" : locale === "en" ? "just now" : "à l'instant";
  if (locale === "ar") return `منذ ${span(ms, locale)}`;
  if (locale === "en") return `${span(ms, locale)} ago`;
  return `il y a ${span(ms, locale)}`;
}

export function timeLeft(value: Date | string, now: number, locale: Locale) {
  const ms = asDate(value).getTime() - now;
  if (ms <= 0) return null;
  return span(ms, locale);
}

export const daysUntil = (value: Date | string, now: number) => Math.max(0, Math.ceil((asDate(value).getTime() - now) / 86_400_000));
