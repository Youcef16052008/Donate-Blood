import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { communes, organizations, wilayas } from "@/db/schema";
import type { FacilityKind } from "@/lib/types";
import centres from "./data/centres.json";
import communeRows from "./data/communes.json";
import wilayaRows from "./data/wilayas.json";
import { DATABASE_LOGIC } from "./logic";

const LOCK = 690_001;

/**
 * Makes any empty PostgreSQL database usable: tables, triggers, the 69
 * wilayas, 1,541 communes and the hospital directory. Safe to run on every
 * boot and from several processes at once.
 */
export async function ensureDatabase(opts: { demo: boolean }) {
  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock($1)", [LOCK]);
    const { rows } = await client.query<{ t: string | null }>("select to_regclass('public.app_settings')::text as t");
    if (!rows[0].t) {
      const dir = path.join(process.cwd(), "drizzle");
      const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
      for (const file of files) {
        const text = await readFile(path.join(dir, file), "utf8");
        for (const statement of text.split("--> statement-breakpoint")) {
          if (statement.trim()) await client.query(statement);
        }
      }
    }
    await client.query(DATABASE_LOGIC);
    await seedReference();
    if (opts.demo) await (await import("./demo")).seedDemo();
  } finally {
    await client.query("select pg_advisory_unlock($1)", [LOCK]).catch(() => {});
    client.release();
  }
}

async function seedReference() {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(communes);
  if (n > 0) return;

  await db
    .insert(wilayas)
    .values(
      (wilayaRows as [number, string, string, number, number][]).map(([id, nameAr, nameFr, lat, lng]) => ({
        id,
        nameAr,
        nameFr,
        lat,
        lng,
      })),
    )
    .onConflictDoNothing();
  const rows = communeRows as [number, string, string, number, number][];
  for (let i = 0; i < rows.length; i += 400) {
    await db
      .insert(communes)
      .values(rows.slice(i, i + 400).map(([wilayaId, nameAr, nameFr, lat, lng]) => ({ wilayaId, nameAr, nameFr, lat, lng })));
  }

  const [{ listed }] = await db
    .select({ listed: sql<number>`count(*)::int` })
    .from(organizations)
    .where(eq(organizations.source, "osm"));
  if (listed > 0) return;
  const known = await db.select().from(communes);
  await db.insert(organizations).values(
    centres.map((c) => {
      const commune = known.find((k) => k.wilayaId === c.w && k.nameFr === c.c);
      return {
        nameAr: c.ar,
        nameFr: c.fr,
        orgType: "hospital_cts" as const,
        facilityKind: c.k as FacilityKind,
        wilayaId: c.w,
        communeId: commune?.id ?? null,
        lat: c.lat,
        lng: c.lng,
        publicPhone: c.p,
        source: "osm",
      };
    }),
  );
}
