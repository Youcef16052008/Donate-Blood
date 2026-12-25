import { eq } from "drizzle-orm";
import { db } from "@/db";
import { caseMessages, casePledges, driveRegistrations, profiles, urgentCases } from "@/db/schema";
import { audit } from "@/server/audit";
import { requireViewer } from "@/server/auth";
import { route } from "@/server/http";

/** Right of access: everything we hold about this person, in one file. */
export const GET = route(async () => {
  const { id } = await requireViewer();
  const [[profile], cases, pledges, drives, messages] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.id, id)),
    db.select().from(urgentCases).where(eq(urgentCases.createdBy, id)),
    db.select().from(casePledges).where(eq(casePledges.donorId, id)),
    db.select().from(driveRegistrations).where(eq(driveRegistrations.donorId, id)),
    db.select().from(caseMessages).where(eq(caseMessages.senderId, id)),
  ]);
  await audit(id, "data.export", "profiles", id);
  return new Response(JSON.stringify({ exportedAt: new Date(), profile, cases, pledges, drives, messages }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="hayatdz-my-data.json"',
      "Cache-Control": "no-store",
    },
  });
});
