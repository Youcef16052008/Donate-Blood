import { sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureReady } from "@/server/boot";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureReady();
    await db.execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[health]", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
