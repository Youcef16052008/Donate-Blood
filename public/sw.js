/* HayatDZ service worker: offline pages, push alerts, background delivery. */
const VERSION = "1";
const STATIC = `hz-static-${VERSION}`;
const PAGES = `hz-pages-${VERSION}`;
const MEDIA = `hz-media-${VERSION}`;
const OFFLINE = { ar: "/ar/offline", fr: "/fr/offline" };

// Personal screens are never stored, except the scanner volunteers use where there is no signal.
const PRIVATE = /^\/(ar|fr)\/(me|alerts|desk|admin|login|welcome|join)(\/|$)/;
const SCANNER = /^\/(ar|fr)\/desk\/scan\//;

/** Saves a page together with the scripts, styles and fonts it needs to start without a network. */
async function savePage(url) {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok || res.redirected || !(res.headers.get("content-type") || "").includes("text/html")) return;
  const html = await res.clone().text();
  await (await caches.open(PAGES)).put(new URL(url, self.location.origin).pathname, res);
  const assets = [...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) || [])];
  const store = await caches.open(STATIC);
  await Promise.allSettled(
    assets.map(async (a) => {
      if (!(await store.match(a))) await store.add(a);
    }),
  );
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(Promise.allSettled(Object.values(OFFLINE).map(savePage)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [STATIC, PAGES, MEDIA];
      await Promise.all((await caches.keys()).filter((k) => !keep.includes(k)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

async function cacheFirst(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function navigate(event) {
  const url = new URL(event.request.url);
  const store = !PRIVATE.test(url.pathname) || SCANNER.test(url.pathname);
  const cache = await caches.open(PAGES);
  const cached = async () => (await cache.match(url.pathname)) || (await cache.match(OFFLINE[url.pathname.split("/")[1]] || OFFLINE.ar));
  const network = fetch(event.request).then((res) => {
    if (store && res.ok && !res.redirected) event.waitUntil(cache.put(url.pathname, res.clone()));
    return res;
  });
  network.catch(() => {});
  try {
    // On a very slow line, a saved page now beats a fresh one in twenty seconds.
    const saved = store ? await cache.match(url.pathname) : null;
    if (!saved) return await network;
    const late = new Promise((done) => setTimeout(() => done(saved.clone()), 4000));
    return await Promise.race([network, late]);
  } catch {
    return (await cached()) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/")) event.respondWith(cacheFirst(request, STATIC));
  else if (/^\/(art|icons)\//.test(url.pathname) || url.pathname === "/_next/image") event.respondWith(cacheFirst(request, MEDIA));
  else if (request.mode === "navigate" && !/^\/(api|q)\//.test(url.pathname)) event.respondWith(navigate(event));
});

self.addEventListener("message", (event) => {
  const { type, urls } = event.data || {};
  if (type === "warm") event.waitUntil(Promise.allSettled(urls.map(savePage)));
  if (type === "forget") event.waitUntil(caches.delete(PAGES));
});

/* ----------------------------------- push ---------------------------------- */

self.addEventListener("push", (event) => {
  const d = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(d.title || "HayatDZ", {
      body: d.body,
      tag: d.tag,
      renotify: Boolean(d.tag),
      dir: d.dir,
      lang: d.lang,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      data: { url: d.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data.url;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      if (open[0]) {
        await open[0].focus();
        return open[0].navigate(target);
      }
      return self.clients.openWindow(target);
    })(),
  );
});

/* --------------------------- background delivery --------------------------- */

const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function post(url, init) {
  const res = await fetch(url, { method: "POST", credentials: "same-origin", ...init });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

/** Same rules as flushQueue() in src/lib/offline.ts, for when no page is open. */
async function deliverQueue() {
  const db = await done(indexedDB.open("hayatdz"));
  try {
    if (!db.objectStoreNames.contains("queue")) return;
    const store = (mode) => db.transaction("queue", mode).objectStore("queue");
    const now = Date.now();
    for (const item of await done(store("readonly").getAll())) {
      if (item.error && item.error !== "unauthorized") continue;
      if (item.nextAt && item.nextAt > now) continue;
      const body = { ...item.body };
      if (item.file) {
        const form = new FormData();
        form.set("purpose", item.file.purpose);
        form.set("file", new File([item.file.blob], item.file.name, { type: item.file.blob.type }));
        const up = await post("/api/files", { body: form });
        if (!up.ok) {
          await done(store("readwrite").put({ ...item, error: up.data.error || "server" }));
          continue;
        }
        body[item.file.field] = up.data.id;
      }
      const res = await post(item.url, { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) await done(store("readwrite").delete(item.seq));
      else {
        const code = res.data.error || "server";
        const conflict = ["case_closed", "drive_closed", "ticket_unknown"].includes(code);
        const attempts = (item.attempts || 0) + 1;
        await done(
          store("readwrite").put({
            ...item,
            error: conflict ? "conflict" : code,
            attempts,
            nextAt: conflict ? undefined : Date.now() + Math.min(300_000, 1000 * 2 ** attempts),
          }),
        );
      }
    }
  } finally {
    db.close();
  }
}

self.addEventListener("sync", (event) => {
  if (event.tag === "hz-queue") event.waitUntil(deliverQueue());
});
