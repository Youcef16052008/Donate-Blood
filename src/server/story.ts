import path from "node:path";
import { Resvg, type ResvgRenderOptions } from "@resvg/resvg-js";
import QRCode from "qrcode";
import { common } from "@/i18n/common";
import { showType } from "@/lib/blood";
import { pad2 } from "@/lib/geo";
import { pick, type Locale } from "@/lib/locale";
import { fmtDate, fmtTime } from "@/lib/time";
import type { CaseView, DriveView } from "@/lib/types";

/**
 * Story cards (9:16) and link previews (1200x630). Drawn as SVG and rendered
 * by resvg, which shapes Arabic correctly; Satori does not.
 */
const font = (file: string) => path.join(process.cwd(), "assets", "fonts", file);
const options: ResvgRenderOptions = {
  font: {
    fontFiles: [font("Alexandria-Bold.ttf"), font("IBMPlexSansArabic-SemiBold.ttf")],
    loadSystemFonts: false,
    defaultFontFamily: "IBM Plex Sans Arabic",
  },
};
type Face = "display" | "text";
const FACE: Record<Face, string> = {
  display: 'font-family="Alexandria" font-weight="700"',
  text: 'font-family="IBM Plex Sans Arabic" font-weight="600"',
};
const CRIMSON = "#C93756";
const TEAL = "#0F766E";
const TEAL_DEEP = "#0B4F4A";
const DEEP = TEAL_DEEP;
const BODY = "M10 6h28a8 8 0 0 1 8 8v28a12 12 0 0 1-12 12H14A12 12 0 0 1 2 42V14a8 8 0 0 1 8-8Z";
const GLYPH =
  "M500 97V267Q500 303 479 331Q458 358 418 374Q378 390 321 390Q279 390 237 380Q195 371 164 357L98 504Q149 536 206 552Q263 568 322 568Q389 568 449 547Q509 527 555 489Q601 450 627 394Q653 338 653 267V97ZM359 -385Q298 -385 241 -368Q185 -350 139 -316Q94 -281 68 -231Q42 -181 42 -116Q42 -61 64 -9Q86 43 130 85Q175 127 241 153Q307 178 396 178V0Q334 0 289 -17Q244 -33 219 -59Q195 -85 195 -114Q195 -139 214 -160Q233 -181 270 -194Q307 -207 359 -207Q386 -207 412 -204Q438 -201 461 -195L516 -354Q478 -370 439 -377Q399 -385 359 -385ZM396 0V178H691L659 0Z";

/** SVG text has no direction here, so Arabic lines carry their own right-to-left embedding. */
const rtl = (s: string) => (/[\u0600-\u06ff]/.test(s) ? `\u202b${s}\u202c` : s);
const esc = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const svg = (w: number, h: number, bg: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;

function width(text: string, size: number, face: Face) {
  const probe = `<svg xmlns="http://www.w3.org/2000/svg" width="9000" height="400"><text x="4500" y="200" text-anchor="middle" font-size="${size}" ${FACE[face]}>${esc(text)}</text></svg>`;
  return new Resvg(probe, options).getBBox()?.width ?? 0;
}

/** Breaks into lines that fit, shrinking the type only when wrapping is not enough. */
function wrap(text: string, size: number, face: Face, max: number, maxLines: number): { lines: string[]; size: number } {
  const words = text.split(/\s+/);
  for (let s = size; ; s -= 4) {
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && width(next, s, face) > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    if ((lines.length <= maxLines && lines.every((l) => width(l, s, face) <= max)) || s <= size * 0.55) {
      return { lines: lines.slice(0, maxLines), size: s };
    }
  }
}

function text(
  content: string,
  x: number,
  y: number,
  size: number,
  o: { face?: Face; fill?: string; anchor?: string; max?: number; lines?: number; gap?: number } = {},
) {
  const face = o.face ?? "display";
  const fit = o.max ? wrap(content, size, face, o.max, o.lines ?? 1) : { lines: [content], size };
  const step = fit.size * (o.gap ?? 1.38);
  const out = fit.lines
    .map(
      (l, i) =>
        `<text x="${x}" y="${y + i * step}" text-anchor="${o.anchor ?? "middle"}" font-size="${fit.size}" fill="${o.fill ?? "#fff"}" ${FACE[face]}>${esc(rtl(l))}</text>`,
    )
    .join("");
  return { out, bottom: y + (fit.lines.length - 1) * step };
}

function bag(x: number, y: number, w: number, o: { fill: string; stroke: string; level?: number; slot?: string }) {
  const id = `b${Math.round(x)}-${Math.round(y)}`;
  const top = 6 + (1 - (o.level ?? 1)) * 48;
  return `<g transform="translate(${x} ${y}) scale(${w / 48})">
    <clipPath id="${id}"><rect x="-2" y="${top}" width="52" height="60"/></clipPath>
    <path d="M17 55v6M31 55v6" fill="none" stroke="${o.stroke}" stroke-width="4" stroke-linecap="round"/>
    <path d="${BODY}" fill="none" stroke="${o.stroke}" stroke-width="2.4"/>
    <path d="${BODY}" fill="${o.fill}" clip-path="url(#${id})"/>
    <path d="M19 13.5h10" stroke="${o.slot ?? o.stroke}" stroke-width="2.4" stroke-linecap="round"/></g>`;
}

const logo = (x: number, y: number, w: number, body: string, ink: string) =>
  `<g transform="translate(${x} ${y}) scale(${w / 48})"><path d="M17 55v6M31 55v6" fill="none" stroke="${body}" stroke-width="4.5" stroke-linecap="round"/><path d="${BODY}" fill="${body}"/><g transform="translate(13.4 36.5) scale(.0285 -.0285)" fill="${ink}"><path d="${GLYPH}"/></g></g>`;

function qr(url: string, x: number, y: number, size: number) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
  const cell = size / modules.size;
  let d = "";
  for (let r = 0; r < modules.size; r++) {
    for (let c = 0; c < modules.size; c++) if (modules.get(r, c)) d += `M${c} ${r}h1v1h-1z`;
  }
  return `<path transform="translate(${x} ${y}) scale(${cell})" d="${d}" fill="#2A1419" shape-rendering="crispEdges"/>`;
}

function rack(c: CaseView, cx: number, y: number, maxWidth: number, w: number) {
  const perRow = Math.min(c.bagsNeeded, 10);
  const size = Math.min(w, maxWidth / (perRow * 1.18));
  const rows = Math.ceil(c.bagsNeeded / perRow);
  let out = "";
  for (let i = 0; i < c.bagsNeeded; i++) {
    const row = Math.floor(i / perRow);
    const inRow = row === rows - 1 ? c.bagsNeeded - row * perRow : perRow;
    const x = cx - (inRow * size * 1.18 - size * 0.18) / 2 + (i % perRow) * size * 1.18;
    const done = i < c.bagsCompleted;
    const way = !done && i < c.bagsPledged;
    out += bag(x, y + row * size * 1.5, size, {
      fill: "#fff",
      stroke: "#fff",
      level: done ? 1 : way ? 0.45 : 0,
      slot: done ? CRIMSON : "#fff",
    });
  }
  return { out, bottom: y + rows * size * 1.5 };
}

const words = {
  ar: {
    need: "مطلوب متبرّعون الآن",
    missing: (n: string, of: number) => `ينقص ${n} من ${of}`,
    covered: "اكتملت الأكياس، شكرًا لكم",
    scan: "امسح الرمز وقل: أنا في الطريق",
    scanDrive: "امسح الرمز لتحجز مكانك",
    verified: "حالة موثّقة",
    community: "نداء من المجتمع",
    drive: "حملة تبرّع بالدم",
    tagline: "كن الأمل الذي ينتظره أحدهم",
    site: "من يحتاج زمرة دمك الآن، في 69 ولاية",
  },
  fr: {
    need: "On cherche des donneurs",
    missing: (n: string, of: number) => `Il manque ${n} sur ${of}`,
    covered: "Toutes les poches sont couvertes, merci",
    scan: "Scannez et dites : je suis en route",
    scanDrive: "Scannez pour réserver votre place",
    verified: "Cas vérifié",
    community: "Appel de la communauté",
    drive: "Collecte de sang",
    tagline: "Soyez l'espoir que quelqu'un attend",
    site: "Qui a besoin de votre groupe, dans les 69 wilayas",
  },
  en: {
    need: "Donors needed now",
    missing: (n: string, of: number) => `${n} of ${of} bags still needed`,
    covered: "All bags are covered, thank you",
    scan: "Scan and say: I'm on my way",
    scanDrive: "Scan to save your spot",
    verified: "Verified case",
    community: "Community request",
    drive: "Blood drive",
    tagline: "Be the hope someone is waiting for",
    site: "Who needs your blood type across 69 wilayas",
  },
};

function pill(label: string, cx: number, y: number, ink: string) {
  const w = width(label, 38, "text") + 76;
  return `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="76" rx="38" fill="#fff"/><text x="${cx}" y="${y + 51}" text-anchor="middle" font-size="38" fill="${ink}" ${FACE.text}>${esc(rtl(label))}</text>`;
}

function footerPanel(url: string, label: string) {
  const shown = url.replace(/^https?:\/\//, "").replace(/\?.*$/, "");
  return `<rect x="90" y="1420" width="900" height="330" rx="44" fill="#fff"/>${qr(url, 130, 1455, 260)}
    ${text(label, 700, 1560, 50, { fill: "#2A1419", max: 500, lines: 2 }).out}
    ${text(shown, 700, 1700, 28, { face: "text", fill: "#5C454B", max: 520 }).out}`;
}

export function caseStory(c: CaseView, l: Locale, url: string, og: boolean) {
  const t = words[l];
  const verified = c.verification === "verified";
  const type = showType(c.bloodType);
  const missing = Math.max(0, c.bagsNeeded - c.bagsPledged);
  const count = c.status === "fulfilled" || !missing ? t.covered : t.missing(common[l].bags(missing), c.bagsNeeded);
  const place = pick(l, c.placeAr, c.placeFr);
  const wilaya = `${pick(l, c.wilayaAr, c.wilayaFr)} ${pad2(c.wilayaId)}`;
  const what = c.component === "whole_blood" ? t.need : `${t.need}: ${common[l].component[c.component]}`;

  if (og) {
    const r = l === "ar" ? 1130 : 520;
    const anchor = "start";
    const align = { anchor: l === "ar" ? "end" : anchor, max: 610 };
    const bx = l === "ar" ? 80 : 90;
    const x = l === "ar" ? r : 500;
    const h = text(what, x, 170, 56, { ...align, lines: 2 });
    const p = text(place, x, h.bottom + 84, 42, { ...align, face: "text", lines: 2 });
    return svg(
      1200,
      630,
      CRIMSON,
      `${bag(bx, 75, 340, { fill: "#fff", stroke: "#fff", slot: CRIMSON })}
      ${text(type, bx + 170, 325, type.length > 2 ? 118 : 150, { fill: CRIMSON }).out}${h.out}${p.out}
      ${text(wilaya, x, p.bottom + 66, 38, { ...align, face: "text" }).out}
      ${text(count, x, 545, 48, align).out}`,
    );
  }

  const head = text(what, 540, 1000, 66, { max: 920, lines: 2 });
  const p = text(place, 540, head.bottom + 78, 44, { face: "text", max: 900, lines: 2 });
  const w = text(wilaya, 540, p.bottom + 62, 40, { face: "text" });
  const bags = c.bagsNeeded <= 10 ? rack(c, 540, w.bottom + 36, 900, 74) : { out: "", bottom: w.bottom };
  return svg(
    1080,
    1920,
    CRIMSON,
    `${logo(490, 100, 100, "#fff", CRIMSON)}
    ${bag(300, 275, 480, { fill: "#fff", stroke: "#fff", slot: CRIMSON })}
    ${text(type, 540, 630, type.length > 2 ? 172 : 220, { fill: CRIMSON }).out}
    ${pill(verified ? t.verified : t.community, 540, 690, verified ? TEAL : "#5C454B")}
    ${head.out}${p.out}${w.out}${bags.out}
    ${footerPanel(url, t.scan)}
    ${text(count, 540, 1840, 46, { max: 900 }).out}`,
  );
}

export function driveStory(d: DriveView, l: Locale, url: string, og: boolean) {
  const t = words[l];
  const title = pick(l, d.titleAr, d.titleFr);
  const when = `${fmtDate(d.startsAt, l, { weekday: true })}`;
  const hours = `${fmtTime(d.startsAt)} - ${fmtTime(d.endsAt)}`;
  const org = pick(l, d.orgAr, d.orgFr);
  const three = (y: number, w: number) =>
    [0, 1, 2]
      .map((i) =>
        bag(540 - w * 1.85 + i * w * 1.35, y, w, { fill: "#fff", stroke: "#fff", level: [1, 1, 0.5][i], slot: i < 2 ? TEAL : "#fff" }),
      )
      .join("");
  if (og) {
    const a = text(title, 600, 230, 62, { max: 1040, lines: 2 });
    const b = text(when, 600, a.bottom + 96, 46, { face: "text", max: 1000 });
    return svg(
      1200,
      630,
      TEAL,
      `${text(t.drive, 600, 120, 38, { face: "text", fill: "#C4E2DD" }).out}${a.out}${b.out}${text(org, 600, b.bottom + 70, 36, { face: "text", max: 1000 }).out}`,
    );
  }
  const a = text(title, 540, 760, 74, { max: 920, lines: 3 });
  const b = text(when, 540, a.bottom + 120, 56, { max: 920 });
  const h = text(hours, 540, b.bottom + 80, 52, { face: "text" });
  const o = text(org, 540, h.bottom + 96, 42, { face: "text", max: 900, lines: 2 });
  return svg(
    1080,
    1920,
    TEAL,
    `${logo(490, 110, 100, "#fff", TEAL)}${three(330, 170)}
    ${text(t.drive, 540, 660, 42, { face: "text", fill: "#C4E2DD" }).out}${a.out}${b.out}${h.out}${o.out}
    ${text(pick(l, d.wilayaAr, d.wilayaFr), 540, o.bottom + 60, 40, { face: "text" }).out}${footerPanel(url, t.scanDrive)}`,
  );
}

export type PrideCard = {
  wilayaAr: string;
  wilayaFr: string;
  wilayaId: number;
  orgAr?: string | null;
  orgFr?: string | null;
  initial?: string;
  donatedAt?: string;
};

/** Post-donation pride card: zero PII, no phone, no legal name unless explicitly opted in. */
export function prideStory(p: PrideCard, l: Locale, url: string) {
  const wilaya = `${pick(l, p.wilayaAr, p.wilayaFr)} ${pad2(p.wilayaId)}`;
  const t = l === "ar" ? "ساعدتُ في إنقاذ أرواح في" : "I just helped save lives in";
  const sub = l === "ar" ? "تبرّع بالدم · حياة DZ" : "Blood donation · HayatDZ";
  const team = pick(l, p.orgAr ?? null, p.orgFr ?? null);
  const headline = text(`${t} ${wilaya}`, 540, 960, 64, { max: 920, lines: 3 });
  const who = p.initial ? text(p.initial, 540, 630, 190, { fill: TEAL }).out : "";
  const badge = team
    ? `<rect x="170" y="${headline.bottom + 70}" width="740" height="90" rx="45" fill="${TEAL_DEEP}"/>
       ${text(team, 540, headline.bottom + 132, 40, { face: "text", max: 660 }).out}`
    : "";
  return svg(
    1080,
    1920,
    TEAL,
    `${logo(490, 100, 100, "#fff", TEAL)}
     ${bag(340, 270, 400, { fill: "#fff", stroke: "#fff", slot: TEAL })}
     ${who}
     ${text(sub, 540, 790, 42, { face: "text", fill: "#C4E2DD" }).out}
     ${headline.out}
     ${badge}
     ${text(l === "ar" ? "شارك لتُلهم غيرك" : "Share to inspire someone else", 540, 1360, 46, { max: 860 }).out}
     ${footerPanel(url, l === "ar" ? "انضم إلينا" : "Join HayatDZ")}`,
  );
}

export function siteCard(l: Locale) {
  const t = words[l];
  const row = [1, 0.55, 0.05]
    .map((level, i) => bag(420 + i * 130, 70, 100, { fill: "#fff", stroke: "#fff", level, slot: i === 0 ? CRIMSON : "#fff" }))
    .join("");
  const a = text(t.tagline, 600, 330, 74, { max: 1060, lines: 2 });
  return svg(
    1200,
    630,
    CRIMSON,
    `${row}${a.out}${text(t.site, 600, a.bottom + 88, 38, { face: "text", max: 1040 }).out}
    <rect y="600" width="1200" height="30" fill="${DEEP}"/>`,
  );
}

const cache = new Map<string, Uint8Array>();
/** Rendering takes a moment; popular cards are kept in memory until their numbers change. */
export function render(key: string, draw: () => string): Uint8Array {
  const hit = cache.get(key);
  if (hit) return hit;
  const png = new Uint8Array(new Resvg(draw(), options).render().asPng());
  cache.set(key, png);
  if (cache.size > 80) cache.delete(cache.keys().next().value!);
  return png;
}
