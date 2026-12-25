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
    const safe = /DATABASE_URL|password|authentication|connect|timeout|SSL|certificate|self-signed|relation|does not exist|permission|ECONN/i.test(message)
      ? message.slice(0, 180)
      : "boot_failed";
    return Response.json({ ok: false, db: hasDb, error: safe }, { status: 500 });
  }
}
