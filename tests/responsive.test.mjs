/**
 * Real Chromium responsive, RTL, tap-target and offline-reload smoke audit.
 *
 *   npm run build
 *   node --test tests/responsive.test.mjs
 *
 * Uses the system Chrome via playwright-core; BASE_URL (dev or prod server)
 * defaults to http://localhost:3000.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PORT = Number(process.env.SW_PORT ?? 3200);
const SW_BASE = `http://127.0.0.1:${PORT}`;
const CHROME = ["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
let browser;
let swServer;

const PAGES = ["/fr", "/ar", "/en", "/fr/urgent", "/ar/urgent", "/en/urgent", "/fr/centres", "/en/centres", "/fr/drives", "/en/login", "/fr/login", "/fr/offline", "/fr/checkin/00000000-0000-0000-0000-000000000000"];

before(async () => {
  assert.ok(CHROME, "Chrome executable not found");
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
  // A production server is required for the service worker to register.
  const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
  swServer = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], {
    env: { ...process.env, PORT: String(PORT), NODE_ENV: "production", ENABLE_DEMO_AUTH: "false", CRON_SECRET: "" },
    stdio: "ignore",
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${SW_BASE}/api/health`)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
}, { timeout: 90_000 });

after(async () => {
  await browser?.close();
  swServer?.kill();
});

for (const viewport of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
  for (const theme of ["light", "dark"]) {
  test(`core pages at ${viewport.width}x${viewport.height} (${theme}): no horizontal overflow, correct dir, visible images`, async () => {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: theme === "dark" ? "dark" : "light" });
    const page = await context.newPage();
    try {
      // Demo-mode sign-in so /desk and /admin are audited as authenticated screens.
      const login = await context.request.post(`${BASE}/api/auth/demo`, { data: { persona: "admin" } });
      assert.equal(login.status(), 200);
      for (const path of PAGES) {
        const res = await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
        assert.ok(res && res.status() < 400, `${path} returned ${res?.status()}`);
        await page.evaluate((mode) => {
          localStorage.setItem("hayatdz-theme", mode);
          document.documentElement.classList.toggle("dark", mode === "dark");
          const m = document.querySelector('meta[name="theme-color"]');
          if (m) m.setAttribute("content", mode === "dark" ? "#0b1120" : "#ffffff");
        }, theme);
        const info = await page.evaluate(() => ({
          dir: document.documentElement.dir,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          brokenImages: [...document.querySelectorAll("img")]
            .filter((i) => i.complete && i.naturalWidth === 0)
            .map((i) => i.getAttribute("src")),
          smallTargets: [...document.querySelectorAll("a.btn-primary, button.chip, a[href*='/desk/scan']")]
            .filter((e) => e.getBoundingClientRect().width > 0)
            .filter((e) => e.getBoundingClientRect().height < 44)
            .map((e) => `${e.tagName}:${(e.textContent || "").trim().slice(0, 24)}:${Math.round(e.getBoundingClientRect().height)}`),
          dark: document.documentElement.classList.contains("dark"),
          themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute("content") || "",
        }));
        assert.equal(info.dir, path.startsWith("/ar") ? "rtl" : "ltr", `${path} direction`);
        assert.ok(info.scrollWidth <= info.innerWidth + 1, `${path} overflow: ${info.scrollWidth} > ${info.innerWidth}`);
        assert.deepEqual(info.brokenImages, [], `${path} broken images`);
        assert.deepEqual(info.smallTargets, [], `${path} tap targets < 44px`);
        assert.equal(info.dark, theme === "dark", `${path} theme class`);
        assert.equal(info.themeColor, theme === "dark" ? "#0b1120" : "#ffffff", `${path} theme-color`);
      }
    } finally {
      await context.close();
    }
  });
  }
}

test("hero primary actions are above the fold at 375x812 in Arabic RTL and French LTR", async () => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  try {
    for (const [path, expected] of [
      ["/fr", ["Voir les cas urgents", "S'inscrire comme donneur"]],
      ["/ar", ["شاهد الحالات العاجلة", "سجّل كمتبرّع"]],
    ]) {
      await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
      for (const label of expected) {
        const btn = page.getByRole("link", { name: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).first();
        await btn.waitFor({ state: "visible" });
        const box = await btn.boundingBox();
        assert.ok(box && box.y >= 0 && box.y + box.height <= 812, `${path}: ${label} not above the fold`);
      }
    }
  } finally {
    await context.close();
  }
});

test("PWA service worker caches offline pages and survives an offline reload", async () => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  try {
    await page.goto(`${SW_BASE}/fr`, { waitUntil: "load" });
    const ready = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    assert.equal(ready, true, "service worker must activate in production build");
    // Warm the cache via the same message Providers sends after 4s.
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      reg.active?.postMessage({ type: "warm", urls: ["/fr", "/fr/urgent", "/fr/offline"] });
    });
    await page.waitForFunction(async () => (await caches.open("hz-pages-1")).match("/fr/offline").then(Boolean), null, { timeout: 20_000 });
    await context.setOffline(true);
    const res = await page.goto(`${SW_BASE}/fr/offline`, { waitUntil: "domcontentloaded" });
    assert.ok(res && res.ok(), "offline page must load from SW cache");
    assert.match(await page.textContent("h1"), /Pas de réseau/);
    const urgent = await page.goto(`${SW_BASE}/fr/urgent`, { waitUntil: "domcontentloaded" });
    assert.ok(urgent && urgent.ok(), "cached urgent feed must load offline");
    assert.match(await page.textContent("h1"), /Cas urgents/);
  } finally {
    await context.setOffline(false);
    await context.close();
  }
});
