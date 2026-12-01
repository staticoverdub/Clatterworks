// Loads determinism.html in Chrome, Firefox and WebKit and compares hashes with Node.
// Needs the dev server running on :5173.
import { chromium, firefox, webkit } from '@playwright/test';
const HOST = process.env.CW_URL ?? 'http://localhost:5173'; // the dev server (CW_URL for another port)
const url = `${HOST}/determinism.html`;
const out = {};
for (const [name, type, opts] of [['chrome', chromium, { channel: 'chrome' }], ['firefox', firefox, {}], ['webkit', webkit, {}]]) {
  const browser = await type.launch(opts);
  const page = await browser.newPage();
  page.on('pageerror', e => console.log(name, 'error:', e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__result, null, { timeout: 30000 });
  out[name] = await page.evaluate(() => window.__result.hash);
  await browser.close();
}
console.log(out);
