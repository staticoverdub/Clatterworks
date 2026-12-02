// Checks the installed app works offline: build with GITHUB_PAGES=1, run
// `GITHUB_PAGES=1 npx vite preview --port 5198`, then `node tools/offline-check.mjs`.
import { chromium } from '@playwright/test';
const URL = process.argv[2] ?? 'http://localhost:5198/Clatterworks/';
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

await page.goto(URL);
const t0 = Date.now();
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 }).catch(() => page.reload());
await page.evaluate(() => navigator.serviceWorker.ready);
const cached = await page.evaluate(async () => {
  let n = 0;
  for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length;
  return n;
});
console.log(`service worker ready in ${Date.now() - t0} ms, ${cached} files cached`);

await ctx.setOffline(true);
await page.reload();
await page.waitForSelector('#title-hamster .origin img', { state: 'attached', timeout: 15000 });
console.log('offline reload: title screen loaded');
const r = await page.evaluate(async (base) => {
  const out = {};
  for (const p of ['audio/music/tracks.json', 'audio/music/set-fire.mp3', 'audio/voice/voice.json', 'manifest.webmanifest', 'icons/icon-512.png']) {
    try { const res = await fetch(base + p); out[p] = `${res.status} ${(await res.arrayBuffer()).byteLength}b`; } catch (e) { out[p] = 'FAILED ' + e; }
  }
  return out;
}, new globalThis.URL(URL).pathname);
console.log(r);
// A brand-new tab while offline (like launching the installed app).
const p2 = await ctx.newPage();
await p2.goto(URL);
await p2.waitForSelector('#title-hamster .origin img', { state: 'attached', timeout: 15000 });
console.log('offline fresh launch: title screen loaded');
await p2.screenshot({ path: process.env.SHOT ?? 'offline.png' });
console.log(errors.length ? 'errors:\n' + errors.join('\n') : 'no console errors');
await browser.close();
