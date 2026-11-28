// Drives the test bench (/?bench) with simulated touch in Chrome: tap the ramp, tilt it,
// drag the bowl, and check the edits land on the grid. Needs the dev server on :5173.
import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true, isMobile: false });
const page = await ctx.newPage();
await page.goto('http://localhost:5173/?bench');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => window.__cw);
const part = (id) => page.evaluate((id) => window.__cw.level.parts.find((p) => p.id === id), id);

const at = (id) => page.evaluate((id) => window.__cw.partScreen(id), id);
await page.waitForTimeout(200);
const ramp = await at('ramp');
await page.touchscreen.tap(ramp.x, ramp.y);
console.log('tools visible after tap:', await page.isVisible('#tools'));
const before = await part('ramp');
await page.tap('#rotL');
await page.tap('#rotL');
const after = await part('ramp');
console.log('ramp rot', before.rot, '→', after.rot);

// Drag the bowl right by ~3 cells with a touch-like pointer drag.
const b0 = await part('bowl');
const bowl = await at('bowl');
const [BX, BY] = [bowl.x, bowl.y];
const cdp = await ctx.newCDPSession(page);
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
await touch('touchStart', BX, BY);
for (let i = 1; i <= 10; i++) await touch('touchMove', BX + i * 6.5, BY);
await touch('touchEnd');
const b1 = await part('bowl');
console.log('bowl x', b0.x, '→', b1.x, '(integer cells:', Number.isInteger(b1.x), ')');
// Try to drag the bowl right into the hamster wheel: it must refuse and stay outside.
const b2 = await part('bowl');
const bowl2 = await at('bowl');
await touch('touchStart', bowl2.x, bowl2.y);
for (let i = 1; i <= 20; i++) await touch('touchMove', bowl2.x + i * 8, bowl2.y);
await touch('touchEnd');
const b3 = await part('bowl');
const clash = await page.evaluate(async () => {
  const { overlapping } = await import('/src/sim/placement.ts');
  const L = window.__cw.level;
  return overlapping(L, L.parts.find((p) => p.id === 'bowl'));
});
console.log('bowl dragged into the wheel: x', b2.x, '→', b3.x, clash.length ? `OVERLAPS ${clash}` : '(stopped outside, no overlap)');
let failed = clash.length > 0 || after.rot === before.rot || !Number.isInteger(b1.x);
await page.screenshot({ path: process.argv[2] ?? 'touch.png' });
await browser.close();
console.log(failed ? 'TOUCH CHECK FAILED' : 'touch check passed');
process.exit(failed ? 1 : 0);
