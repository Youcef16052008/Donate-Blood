import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export async function audit(
  actorId: string | null,
  action: string,
  targetTable: string,
  targetId: string | null,
  metadata: Record<string, unknown> = {},
) {
  await db.insert(auditLogs).values({ actorId, action, targetTable, targetId, metadata });
}
