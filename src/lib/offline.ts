"use client";

import Dexie, { liveQuery, type Table } from "dexie";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { CaseView, CentreView } from "./types";

/**
 * Offline engine. Reads come from IndexedDB first; writes made without a
 * network wait in a first-in-first-out queue. Each one carries its own
 * idempotency key, so a replay can never create a duplicate on the server.
 */

export type QueueKind = "case" | "pledge" | "checkin" | "message";

export type QueueItem = {
  seq?: number;
  key: string;
  kind: QueueKind;
  url: string;
  body: Record<string, unknown>;
  file?: { blob: Blob; name: string; purpose: string; field: string };
  createdAt: number;
  attempts?: number;
  nextAt?: number;
  error?: string;
};

class HayatDB extends Dexie {
  cases!: Table<CaseView, string>;
  centres!: Table<CentreView, string>;
  queue!: Table<QueueItem, number>;
  kv!: Table<{ key: string; value: unknown }, string>;

  constructor() {
    super("hayatdz");
    // public/sw.js opens the same "queue" store. Keep both in step.
    this.version(1).stores({ cases: "id, wilayaId", centres: "id, wilayaId", queue: "++seq, &key", kv: "key" });
  }
}

let instance: HayatDB | null = null;
export function localDb(): HayatDB | null {
  if (typeof indexedDB === "undefined") return null;
  instance ??= new HayatDB();
  return instance;
}

/** Storage can be blocked (private browsing, embedded frames). The app must keep working without it. */
export async function quietly<T>(work: (db: HayatDB) => Promise<T>, fallback: T): Promise<T> {
  const db = localDb();
  if (!db) return fallback;
  try {
    return await work(db);
  } catch {
    return fallback;
  }
}

/* -------------------------------- requests -------------------------------- */

export class RequestError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}

export async function api<T = unknown>(url: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init.method ?? (init.body || init.form ? "POST" : "GET"),
      headers: init.body ? { "Content-Type": "application/json" } : undefined,
      body: init.form ?? (init.body ? JSON.stringify(init.body) : undefined),
    });
  } catch {
    throw new RequestError("network", 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new RequestError(data.error ?? "server", res.status);
  return data;
}

export const codeOf = (error: unknown) => (error instanceof RequestError ? error.code : "server");

async function send(item: QueueItem) {
  const body = { ...item.body };
  if (item.file) {
    const form = new FormData();
    form.set("purpose", item.file.purpose);
    form.set("file", new File([item.file.blob], item.file.name, { type: item.file.blob.type }));
    body[item.file.field] = (await api<{ id: string }>("/api/files", { form })).id;
  }
  return api<Record<string, unknown>>(item.url, { method: "POST", body });
}

/** Sends now, or keeps it for later when there is no network. */
export async function sendOrQueue<T>(item: Omit<QueueItem, "createdAt" | "seq">): Promise<{ queued: boolean; data?: T }> {
  const entry: QueueItem = { ...item, createdAt: Date.now(), attempts: 0 };
  try {
    if (!navigator.onLine) throw new RequestError("network", 0);
    return { queued: false, data: (await send(entry)) as T };
  } catch (error) {
    if (codeOf(error) !== "network") throw error;
    const db = localDb();
    if (!db) throw error;
    await db.queue.put(entry);
    // Lets the service worker deliver it even if the page is closed by then.
    navigator.serviceWorker?.ready
      .then((r) => (r as unknown as { sync?: { register(tag: string): Promise<void> } }).sync?.register("hz-queue"))
      .catch(() => {});
    return { queued: true };
  }
}

let flushing = false;
export async function flushQueue(): Promise<number> {
  const db = localDb();
  if (!db || flushing || !navigator.onLine) return 0;
  flushing = true;
  let delivered = 0;
  try {
    const now = Date.now();
    for (const item of await db.queue.orderBy("seq").toArray()) {
      if (item.error && item.error !== "unauthorized") continue;
      if (item.nextAt && item.nextAt > now) continue;
      try {
        await send(item);
        await db.queue.delete(item.seq!);
        delivered++;
      } catch (error) {
        const code = codeOf(error);
        if (code === "network") break;
        const attempts = (item.attempts ?? 0) + 1;
        // A case fulfilled or expired while offline is a calm conflict, not a crash.
        const conflict = ["case_closed", "drive_closed", "ticket_unknown"].includes(code);
        await db.queue.update(item.seq!, {
          error: conflict ? "conflict" : code,
          attempts,
          nextAt: conflict ? undefined : now + Math.min(300_000, 1_000 * 2 ** attempts),
        });
      }
    }
  } catch {
    // IndexedDB unavailable: nothing was queued in the first place.
  } finally {
    flushing = false;
  }
  return delivered;
}

/* ---------------------------------- hooks --------------------------------- */

export function useQueue(): QueueItem[] {
  const [items, setItems] = useState<QueueItem[]>([]);
  useEffect(() => {
    const db = localDb();
    if (!db) return;
    const sub = liveQuery(() => db.queue.orderBy("seq").toArray()).subscribe({ next: setItems, error: () => {} });
    return () => sub.unsubscribe();
  }, []);
  return items;
}

const watchNetwork = (notify: () => void) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};
export const useOnline = () =>
  useSyncExternalStore(
    watchNetwork,
    () => navigator.onLine,
    () => true,
  );

/** Runs now and then every few seconds, but only while the page is visible. */
export function usePoll(work: () => void | Promise<void>, ms: number) {
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") void work();
    };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
    };
  }, [work, ms]);
}

/** Phones take 8 MB photos. A slip stays readable at 1,600 px and uploads on a slow network. */
export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 400_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.82));
    return blob ? new File([blob], "slip.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}
