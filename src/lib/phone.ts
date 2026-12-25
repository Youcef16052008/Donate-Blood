/** Accepts 0550 12 34 56, +213550123456 or 00213550123456. Returns E.164, or null. */
export function normalizePhone(raw: string): string | null {
  const digits = raw
    .replace(/[^\d+]/g, "")
    .replace(/^\+/, "")
    .replace(/^00/, "");
  const national = digits.startsWith("213") ? digits.slice(3).replace(/^0/, "") : digits.replace(/^0/, "");
  return /^[567]\d{8}$/.test(national) ? `+213${national}` : null;
}

/** 0550 12 34 56 for mobiles, 041 41 22 38 for landlines. */
export function showPhone(e164: string) {
  const n = `0${e164.replace(/^\+213/, "").replace(/^0/, "")}`;
  return n.length === 10
    ? n.replace(/(\d{4})(\d{2})(\d{2})(\d{2})/, "$1 $2 $3 $4")
    : n.replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, "$1 $2 $3 $4");
}
