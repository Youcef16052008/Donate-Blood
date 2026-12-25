import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { caseReports, urgentCases } from "@/db/schema";
import { uuidSchema } from "@/lib/validate";
import { audit } from "@/server/audit";
import { requireSuperAdmin } from "@/server/auth";
import { ApiError, readJson, route } from "@/server/http";

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const admin = await requireSuperAdmin();
  const id = uuidSchema.parse((await params).id);
  const { decision } = z.object({ decision: z.enum(["dismissed", "removed"]) }).parse(await readJson(req));
  const [report] = await db.select().from(caseReports).where(eq(caseReports.id, id));
  if (!report) throw new ApiError(404, "not_found");
  if (decision === "removed") {
    await db
      .update(urgentCases)
      .set({ status: "cancelled", verificationStatus: "suspended", radarNextAt: null })
      .where(eq(urgentCases.id, report.caseId));
    // One decision settles every report about the same case.
    await db.update(caseReports).set({ status: "removed" }).where(eq(caseReports.caseId, report.caseId));
  } else {
    await db.update(caseReports).set({ status: "dismissed" }).where(eq(caseReports.id, id));
  }
  await audit(admin.id, `report.${decision}`, "urgent_cases", report.caseId);
  return { ok: true };
});
