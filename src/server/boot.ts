import { ensureDatabase } from "@/db/bootstrap";
import { isDemoMode } from "./settings";
import { sweep } from "./sweep";

const shared = globalThis as typeof globalThis & {
  __hayatReady?: Promise<void>;
  __hayatTimer?: ReturnType<typeof setInterval>;
};

/** Resolves once the schema and reference data exist. Retries if the database was not up yet. */
export function ensureReady() {
  shared.__hayatReady ??= ensureDatabase({ demo: isDemoMode() }).catch((error) => {
    shared.__hayatReady = undefined;
    throw error;
  });
  return shared.__hayatReady;
}

export async function boot() {
  const tick = () =>
    ensureReady()
      .then(sweep)
      .catch((error) => console.error("[sweep]", error));
  await tick();
  shared.__hayatTimer ??= setInterval(tick, 60_000);
  shared.__hayatTimer.unref?.();
}
