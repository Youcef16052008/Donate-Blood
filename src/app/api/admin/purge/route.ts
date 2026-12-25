import { removeDemo } from "@/db/demo";
import { audit } from "@/server/audit";
import { requireSuperAdmin } from "@/server/auth";
import { route } from "@/server/http";

/** Removes every sample row before launch. */
export const POST = route(async () => {
  const admin = await requireSuperAdmin();
  await removeDemo(admin.id);
  await audit(admin.id, "demo.remove", "app_settings", null);
  return { ok: true };
});
