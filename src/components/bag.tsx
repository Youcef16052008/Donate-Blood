import { showType, type StockLevel } from "@/lib/blood";

const BODY = "M10 6h28a8 8 0 0 1 8 8v28a12 12 0 0 1-12 12H14A12 12 0 0 1 2 42V14a8 8 0 0 1 8-8Z";
const PORTS = "M17 55v6M31 55v6";
const SLOT = "M19 13.5h10";

type BagState = "need" | "way" | "done";

export function Bag({ state, level, fill, width = 24 }: { state?: BagState; level?: StockLevel; fill?: number; width?: number }) {
  return (
    <svg
      viewBox="0 0 48 64"
      width={width}
      height={(width * 64) / 48}
      className="bag"
      data-state={fill === undefined ? state : "done"}
      data-level={level}
      aria-hidden="true"
    >
      <path className="bag-ports" d={PORTS} />
      <path className="bag-body" d={BODY} />
      <path
        className="bag-fill"
        d={BODY}
        style={fill === undefined ? undefined : { clipPath: `inset(${Math.round((1 - fill) * 100)}% 0 0 0)` }}
      />
      <path className="bag-slot" d={SLOT} style={fill !== undefined && fill < 0.85 ? { stroke: "var(--color-crimson)" } : undefined} />
    </svg>
  );
}

/** One bag per bag needed: full = donated, half = donor on the way, empty = still missing. */
export function BagRack({
  needed,
  pledged,
  completed,
  width = 24,
  label,
}: {
  needed: number;
  pledged: number;
  completed: number;
  width?: number;
  label?: string;
}) {
  const size = needed > 16 ? width * 0.62 : needed > 9 ? width * 0.8 : width;
  return (
    // The sentence next to the rack says the same thing, so it stays silent unless a label is given.
    <div
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className="flex flex-wrap items-end"
      style={{ gap: Math.max(3, size / 6) }}
    >
      {Array.from({ length: needed }, (_, i) => (
        <Bag key={i} width={size} state={i < completed ? "done" : i < pledged ? "way" : "need"} />
      ))}
    </div>
  );
}

/** The blood type, printed on a bag. Solid = verified by a hospital or club. Outlined = community post. */
export function TypeMark({ type, solid = true, width = 60 }: { type: string; solid?: boolean; width?: number }) {
  const long = type.length > 2;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width, height: (width * 64) / 48 }}>
      <svg viewBox="0 0 48 64" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <path d={PORTS} fill="none" stroke="var(--color-crimson)" strokeWidth="4" strokeLinecap="round" />
        <path
          d={BODY}
          fill={solid ? "var(--color-crimson)" : "var(--color-rose)"}
          stroke="var(--color-crimson)"
          strokeWidth={solid ? 0 : 1.8}
        />
        <path d={SLOT} stroke={solid ? "#fff" : "var(--color-crimson)"} strokeOpacity=".75" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <bdi
        dir="ltr"
        className={`num relative font-bold leading-none ${solid ? "text-white" : "text-crimson"}`}
        style={{ fontSize: width * (long ? 0.33 : 0.43), marginTop: width * 0.02 }}
      >
        {showType(type)}
      </bdi>
    </span>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 64" className={className} aria-hidden="true">
      <path d={PORTS} fill="none" stroke="var(--color-teal)" strokeWidth="4.5" strokeLinecap="round" />
      <path d={BODY} fill="var(--color-crimson)" />
      <path d={SLOT} stroke="#fff" strokeOpacity=".8" strokeWidth="2.4" strokeLinecap="round" />
      <g transform="translate(13.4 36.5) scale(.0285 -.0285)" fill="#fff">
        <path d="M500 97V267Q500 303 479 331Q458 358 418 374Q378 390 321 390Q279 390 237 380Q195 371 164 357L98 504Q149 536 206 552Q263 568 322 568Q389 568 449 547Q509 527 555 489Q601 450 627 394Q653 338 653 267V97ZM359 -385Q298 -385 241 -368Q185 -350 139 -316Q94 -281 68 -231Q42 -181 42 -116Q42 -61 64 -9Q86 43 130 85Q175 127 241 153Q307 178 396 178V0Q334 0 289 -17Q244 -33 219 -59Q195 -85 195 -114Q195 -139 214 -160Q233 -181 270 -194Q307 -207 359 -207Q386 -207 412 -204Q438 -201 461 -195L516 -354Q478 -370 439 -377Q399 -385 359 -385ZM396 0V178H691L659 0Z" />
      </g>
    </svg>
  );
}
