import type { Season } from "./season";
import { algiers } from "./time";

/** ["21:00", "00:30"] runs past midnight. */
export type TimeRange = [string, string];

export type OpeningHours = {
  always?: boolean;
  weekdays?: TimeRange[]; // Sunday to Thursday
  weekend?: TimeRange[]; // Friday and Saturday
  ramadan?: TimeRange[]; // replaces both during Ramadan
};

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};

export const hasHours = (h: OpeningHours | null | undefined) =>
  Boolean(h && (h.always || h.weekdays?.length || h.weekend?.length || h.ramadan?.length));

export function rangesFor(h: OpeningHours, season: Season, date: Date): TimeRange[] {
  if (season === "ramadan" && h.ramadan?.length) return h.ramadan;
  const day = algiers(date).getUTCDay();
  return (day === 5 || day === 6 ? h.weekend : h.weekdays) ?? [];
}

/** null means the centre has not confirmed its hours. */
export function isOpen(h: OpeningHours | null | undefined, season: Season, date: Date): boolean | null {
  if (!h || !hasHours(h)) return null;
  if (h.always) return true;
  const local = algiers(date);
  const now = local.getUTCHours() * 60 + local.getUTCMinutes();
  const within = (ranges: TimeRange[], offset: number) =>
    ranges.some(([from, to]) => {
      const start = minutes(from);
      const end = minutes(to) <= start ? minutes(to) + 1440 : minutes(to);
      return now + offset >= start && now + offset < end;
    });
  const yesterday = new Date(date.getTime() - 86_400_000);
  return within(rangesFor(h, season, date), 0) || within(rangesFor(h, season, yesterday), 1440);
}
