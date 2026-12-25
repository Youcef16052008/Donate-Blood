import { sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureReady } from "@/server/boot";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasDb = Boolean(process.env.DATABASE_URL);
  try {
    await ensureReady();
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, db: hasDb });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[health]", error);
    const safe = message
      .replace(/postgresql:\/\/[^\s]+/gi, "[redacted-db-url]")
      .replace(/password=[^\s&]+/gi, "password=[redacted]")
      .slice(0, 200);
    return Response.json({ ok: false, db: hasDb, error: safe }, { status: 500 });
  }
}
