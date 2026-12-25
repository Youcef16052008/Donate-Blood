/** Only paths inside this site: never follow a link to somewhere else after sign-in. */
export const safeNext = (v: unknown): string | null => (typeof v === "string" && /^\/(ar|fr)(\/[^/\\]|$)/.test(v) ? v : null);
