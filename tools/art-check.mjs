// Runs the art ↔ physics silhouette check in Chrome. Needs the dev server on :5173.
import { chromium } from '@playwright/test';
const HOST = process.env.CW_URL ?? 'http://localhost:5173'; // the dev server (CW_URL for another port)
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`${HOST}/artcheck.html`);
const results = await page.waitForFunction(() => window.__artcheck, null, { timeout: 30000 }).then((h) => h.jsonValue());
let bad = 0;
for (const r of results) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.id.padEnd(16)} ${r.kind.padEnd(5)} spill ${String(r.spill).padStart(5)}  undrawn ${String(r.hole).padStart(5)}`);
  if (!r.ok) bad++;
}
if (process.argv[2]) await page.screenshot({ path: process.argv[2], fullPage: true });
await browser.close();
console.log(bad ? `\n${bad} drawings do not match their physics` : '\nall drawings match their physics');
process.exit(bad ? 1 : 0);
