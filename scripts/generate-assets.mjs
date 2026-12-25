/**
 * Generates the static PWA icons and warm vector artwork shipped in public/.
 * Run: node scripts/generate-assets.mjs
 * Requires sharp (bundled with Next.js) and @resvg/resvg-js.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';
const CRIMSON = "#C93756";
const CRIMSON_DEEP = "#A62643";
const ROSE = "#FDF1F3";
const ROSE_2 = "#F8DDE3";
const TEAL = "#0F766E";
const TEAL_DEEP = "#0B4F4A";
const MINT = "#E8F4F2";
const MINT_2 = "#C4E2DD";
const INK = "#2A1419";
const SKIN = "#E8B28E";
const SKIN_2 = "#D99A74";

const wrap = (w, h, body, bg = "#fff") =>
  `<svg ${SVG_NS} width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;

const bagBody = "M17 55v6M31 55v6M10 6h28a8 8 0 0 1 8 8v28a12 12 0 0 1-12 12H14A12 12 0 0 1 2 42V14a8 8 0 0 1 8-8Z";
const glyph =
  "M500 97V267Q500 303 479 331Q458 358 418 374Q378 390 321 390Q279 390 237 380Q195 371 164 357L98 504Q149 536 206 552Q263 568 322 568Q389 568 449 547Q509 527 555 489Q601 450 627 394Q653 338 653 267V97ZM359 -385Q298 -385 241 -368Q185 -350 139 -316Q94 -281 68 -231Q42 -181 42 -116Q42 -61 64 -9Q86 43 130 85Q175 127 241 153Q307 178 396 178V0Q334 0 289 -17Q244 -33 219 -59Q195 -85 195 -114Q195 -139 214 -160Q233 -181 270 -194Q307 -207 359 -207Q386 -207 412 -204Q438 -201 461 -195L516 -354Q478 -370 439 -377Q399 -385 359 -385ZM396 0V178H691L659 0Z";
const logo = (x, y, w, body = CRIMSON, ink = "#fff") =>
  `<g transform="translate(${x} ${y}) scale(${w / 48})"><path d="M17 55v6M31 55v6" fill="none" stroke="${body}" stroke-width="4.5" stroke-linecap="round"/><path d="${bagBody}" fill="${body}"/><g transform="translate(13.4 36.5) scale(.0285 -.0285)" fill="${ink}"><path d="${glyph}"/></g></g>`;

const person = (x, y, s, { skin = SKIN, shirt = CRIMSON, hair = INK, flip = false } = {}) => `
  <g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
    <path d="M-44 210c0-58 20-96 58-96s58 38 58 96" fill="${shirt}"/>
    <rect x="-16" y="96" width="32" height="34" rx="12" fill="${skin}"/>
    <circle cx="0" cy="58" r="52" fill="${skin}"/>
    <path d="M-52 54c-4-42 20-66 54-66 34 0 55 22 52 60-10-18-24-28-52-28-28 0-42 12-54 34Z" fill="${hair}"/>
    <circle cx="-18" cy="60" r="4" fill="${INK}"/><circle cx="18" cy="60" r="4" fill="${INK}"/>
    <path d="M-16 82q16 14 32 0" fill="none" stroke="${CRIMSON_DEEP}" stroke-width="4" stroke-linecap="round"/>
  </g>`;

async function save(name, svg, format = "png") {
  const out = path.join(root, "public", name);
  await mkdir(path.dirname(out), { recursive: true });
  let pipe = sharp(Buffer.from(svg));
  if (format === "webp") pipe = pipe.webp({ quality: 88, effort: 5 });
  else pipe = pipe.png({ compressionLevel: 9 });
  await pipe.toFile(out);
  console.log("wrote", name);
}

/* --------------------------------- icons --------------------------------- */

const iconBody = (size, maskable = false) => {
  const pad = maskable ? size * 0.2 : size * 0.12;
  const w = size - pad * 2;
  return wrap(
    size,
    size,
    `<rect x="${pad * 0.5}" y="${pad * 0.5}" width="${size - pad}" height="${size - pad}" rx="${maskable ? size * 0.12 : size * 0.24}" fill="${CRIMSON}"/>
     <circle cx="${size * 0.78}" cy="${size * 0.22}" r="${size * 0.12}" fill="${TEAL}" opacity=".95"/>
     ${logo(size / 2 - w * 0.36, size / 2 - w * 0.42, w * 0.72, "#fff", CRIMSON)}`,
    "#fff",
  );
};

/* ---------------------------------- art ---------------------------------- */

const heroSvg = (w = 1411, h = 952) =>
  wrap(
    w,
    h,
    `<defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${ROSE}"/><stop offset="1" stop-color="${MINT}"/></linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>
    <circle cx="210" cy="190" r="150" fill="#fff" opacity=".55"/>
    <circle cx="1210" cy="780" r="210" fill="${MINT_2}" opacity=".6"/>
    <path d="M0 760q350-90 700 0t711-20v212H0Z" fill="#fff" opacity=".75"/>
    <!-- donor chair -->
    <rect x="330" y="430" width="340" height="260" rx="60" fill="${TEAL}" opacity=".16"/>
    <rect x="360" y="610" width="300" height="80" rx="40" fill="${TEAL_DEEP}"/>
    <rect x="400" y="700" width="28" height="120" rx="14" fill="${INK}" opacity=".7"/>
    <rect x="610" y="700" width="28" height="120" rx="14" fill="${INK}" opacity=".7"/>
    ${person(520, 330, 1.45, { shirt: CRIMSON })}
    <!-- donor extended arm -->
    <path d="M600 520q110-10 190-20" fill="none" stroke="${SKIN}" stroke-width="42" stroke-linecap="round"/>
    <circle cx="800" cy="500" r="22" fill="${SKIN}"/>
    <!-- nurse -->
    ${person(1010, 320, 1.38, { skin: SKIN_2, shirt: TEAL, hair: "#3B2429", flip: true })}
    <path d="M930 520q-70 10-110 0" fill="none" stroke="${SKIN_2}" stroke-width="40" stroke-linecap="round"/>
    <circle cx="815" cy="520" r="20" fill="${SKIN_2}"/>
    <!-- clipboard -->
    <rect x="840" y="505" width="96" height="120" rx="14" fill="#fff" stroke="${TEAL}" stroke-width="6" transform="rotate(8 888 565)"/>
    <path d="M865 545h48M865 570h40M865 595h44" stroke="${TEAL}" stroke-width="5" stroke-linecap="round" transform="rotate(8 888 565)"/>
    <!-- floating blood bag & heart -->
    <g transform="translate(180 260) rotate(-10)">
      <path d="M35 100v18M75 100v18" stroke="${CRIMSON}" stroke-width="7" stroke-linecap="round"/>
      <path d="${bagBody}" fill="#fff" stroke="${CRIMSON}" stroke-width="5"/>
      <path d="M7 48h42v44a12 12 0 0 1-12 12H19A12 12 0 0 1 7 92Z" fill="${CRIMSON}"/>
    </g>
    <path d="M1180 250c0-24 34-34 46-12 12-22 46-12 46 12 0 30-46 58-46 58s-46-28-46-58Z" fill="${CRIMSON}" opacity=".9"/>
    <circle cx="180" cy="620" r="11" fill="${TEAL}" opacity=".45"/>
    <circle cx="1220" cy="420" r="8" fill="${CRIMSON}" opacity=".45"/>
  `,
  "#fff",
);

const ramadanSvg = (w = 1700, h = 1124) =>
  wrap(
    w,
    h,
    `<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#063B45"/><stop offset="1" stop-color="#0B4F4A"/></linearGradient></defs>
     <rect width="${w}" height="${h}" fill="url(#n)"/>
     <circle cx="1360" cy="210" r="76" fill="#FDE7B2"/>
     <circle cx="1395" cy="190" r="68" fill="#063B45"/>
     <g fill="#FDE7B2" opacity=".85"><circle cx="240" cy="140" r="4"/><circle cx="520" cy="90" r="3"/><circle cx="900" cy="150" r="5"/><circle cx="1120" cy="80" r="3"/><circle cx="1560" cy="120" r="4"/></g>
     <rect x="180" y="360" width="1340" height="620" rx="44" fill="#F6F1EA"/>
     <rect x="180" y="360" width="1340" height="90" rx="44" fill="${CRIMSON}"/>
     <rect x="660" y="540" width="380" height="440" rx="190" fill="${MINT_2}"/>
     <rect x="705" y="585" width="290" height="395" rx="145" fill="#fff"/>
     ${logo(830, 640, 88, CRIMSON, "#fff")}
     <rect x="250" y="560" width="170" height="80" rx="18" fill="#FDE7B2" opacity=".9"/>
     <path d="M335 560v-40" stroke="#FDE7B2" stroke-width="6"/>
     <rect x="1280" y="560" width="170" height="80" rx="18" fill="#FDE7B2" opacity=".9"/>
     <path d="M1365 560v-40" stroke="#FDE7B2" stroke-width="6"/>
     ${person(430, 690, 1.05, { shirt: CRIMSON })}
     ${person(1260, 690, 1.05, { shirt: TEAL, skin: SKIN_2, flip: true })}
     <rect x="0" y="980" width="${w}" height="144" fill="#063B45"/>
  `,
);

const readySvg = (w = 786, h = 924) =>
  wrap(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="${MINT}"/>
     <circle cx="393" cy="400" r="290" fill="#fff" opacity=".7"/>
     ${person(393, 300, 1.65, { shirt: TEAL, skin: SKIN_2 })}
     <!-- juice glass -->
     <path d="M520 660h90l-12 130a20 20 0 0 1-20 18h-26a20 20 0 0 1-20-18Z" fill="#fff" stroke="${CRIMSON}" stroke-width="6"/>
     <path d="M528 700h74l-8 85h-58Z" fill="#F4A65B"/>
     <ellipse cx="565" cy="820" rx="65" ry="14" fill="${ROSE_2}"/>
     <ellipse cx="220" cy="820" rx="52" ry="16" fill="#C88A45"/><ellipse cx="270" cy="830" rx="46" ry="14" fill="#B77736"/>
     <path d="M120 180c0-24 34-34 46-12 12-22 46-12 46 12 0 30-46 58-46 58s-46-28-46-58Z" fill="${CRIMSON}" opacity=".85"/>
  `,
);

const driveSvg = (w = 1500, h = 992) =>
  wrap(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="${ROSE}"/>
     <circle cx="1250" cy="180" r="160" fill="${MINT_2}" opacity=".6"/>
     <rect x="0" y="750" width="${w}" height="242" fill="${MINT}"/>
     <!-- tent -->
     <path d="M320 430 750 220l430 210Z" fill="${CRIMSON}"/>
     <path d="M360 430h780v320H360Z" fill="#fff"/>
     <path d="M360 430h780v42H360Z" fill="${TEAL}"/>
     ${logo(700, 490, 100, CRIMSON, "#fff")}
     <!-- van / collection bus -->
     <rect x="1020" y="560" width="360" height="190" rx="28" fill="${TEAL}"/>
     <rect x="1100" y="510" width="210" height="90" rx="22" fill="#fff" opacity=".9"/>
     <circle cx="1100" cy="760" r="42" fill="${INK}"/><circle cx="1310" cy="760" r="42" fill="${INK}"/>
     ${person(480, 530, 1.0, { shirt: TEAL })}
     ${person(880, 530, 1.0, { skin: SKIN_2, shirt: CRIMSON, flip: true })}
     <path d="M120 180c0-24 34-34 46-12 12-22 46-12 46 12 0 30-46 58-46 58s-46-28-46-58Z" fill="${CRIMSON}" opacity=".7"/>
  `,
);

/* Animated lightweight vector fallback for the hero video. */
const heroHopeSvg = (w = 1411, h = 952) =>
  heroSvg(w, h).replace(
    "</svg>",
    `<style>
      .pulse{transform-origin:200px 300px;animation:p 3.4s ease-in-out infinite}
      @keyframes p{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.08);opacity:1}}
      @media (prefers-reduced-motion: reduce){.pulse{animation:none}}
    </style>
    <circle class="pulse" cx="200" cy="300" r="14" fill="${CRIMSON}" opacity=".5"/></svg>`,
  );

await save("icons/icon-192.png", iconBody(192));
await save("icons/icon-512.png", iconBody(512));
await save("icons/maskable-512.png", iconBody(512, true));
await save("icons/badge-96.png", wrap(96, 96, logo(24, 18, 48, "#fff", CRIMSON), CRIMSON));
await save("icons/apple-touch-icon.png", iconBody(180));
/* Specimen documents used only by ENABLE_DEMO_AUTH=true demo seeding. */
const specimen = (titleAr, titleFr, lines) =>
  wrap(
    640,
    900,
    `<rect x="24" y="24" width="592" height="852" rx="20" fill="#fff" stroke="#D9CFD2" stroke-width="4"/>
     <rect x="24" y="24" width="592" height="110" rx="20" fill="${TEAL}"/>
     <text x="320" y="78" text-anchor="middle" font-size="30" font-family="sans-serif" fill="#fff" font-weight="bold">${titleFr}</text>
     <text x="320" y="116" text-anchor="middle" font-size="28" font-family="sans-serif" fill="#C4E2DD">${titleAr}</text>
     ${lines.map((l, i) => `<line x1="80" y1="${210 + i * 90}" x2="560" y2="${210 + i * 90}" stroke="#E3D9DC" stroke-width="3"/><text x="80" y="${195 + i * 90}" font-size="24" font-family="sans-serif" fill="#5C454B">${l}</text>`).join("")}
     <g transform="translate(320 470) rotate(-22)"><text x="0" y="0" text-anchor="middle" font-size="72" font-family="sans-serif" font-weight="bold" fill="${CRIMSON}" opacity=".28">SPECIMEN</text></g>
     <text x="320" y="820" text-anchor="middle" font-size="20" font-family="sans-serif" fill="#7A656A">HayatDZ — démonstration uniquement / للعرض فقط</text>`,
  );

await mkdir(path.join(root, "assets"), { recursive: true });
await sharp(Buffer.from(specimen("وصفة دم تجريبية", "BON DE SANG — SPÉCIMEN", ["Groupe : O− / A+", "C : 3 poches / 3 أكياس", "Hôpital / مستشفى", "Date / التاريخ"])))
  .png()
  .toFile(path.join(root, "assets", "specimen-bon.png"));
await sharp(Buffer.from(specimen("وثيقة اعتماد تجريبية", "AGRÉMENT — SPÉCIMEN", ["Association / جمعية", "Wilaya 31 — Oran", "Numéro / رقم", "Validité / الصلاحية"])))
  .png()
  .toFile(path.join(root, "assets", "specimen-agrement.png"));
console.log("wrote assets/specimen-bon.png, assets/specimen-agrement.png");

await save("art/hero.webp", heroSvg(), "webp");
await save("art/ramadan.webp", ramadanSvg(), "webp");
await save("art/ready.webp", readySvg(), "webp");
await save("art/drive.webp", driveSvg(), "webp");
await writeFile(path.join(root, "public", "art", "hero-hope.svg"), heroHopeSvg(), "utf8");
console.log("assets done");
