// Drives the test bench with simulated touch in Chrome: tap the ramp, tilt it,
// drag the bowl, and check the edits land on the grid. Needs the dev server on :5173.
import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true, isMobile: false });
const page = await ctx.newPage();
await page.goto('http://localhost:5173/');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => window.__cw);
const part = (id) => page.evaluate((id) => window.__cw.sim.level.parts.find((p) => p.id === id), id);

// Ramp centre is roughly at (270, 230) in the 1366×768 layout; tap it with a finger.
await page.touchscreen.tap(275, 230);
console.log('tools visible after tap:', await page.isVisible('#tools'));
const before = await part('ramp');
await page.tap('#rotL');
await page.tap('#rotL');
const after = await part('ramp');
console.log('ramp rot', before.rot, '→', after.rot);

// Drag the bowl right by ~3 cells with a touch-like pointer drag.
const b0 = await part('bowl');
const cdp = await ctx.newCDPSession(page);
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
await touch('touchStart', 516, 370);
for (let i = 1; i <= 10; i++) await touch('touchMove', 516 + i * 6.5, 370);
await touch('touchEnd');
const b1 = await part('bowl');
console.log('bowl x', b0.x, '→', b1.x, '(integer cells:', Number.isInteger(b1.x), ')');
// Try to drag the bowl right into the hamster wheel: it must refuse and stay outside.
const b2 = await part('bowl');
await touch('touchStart', 516 + 10 * 6.5, 370);
for (let i = 1; i <= 20; i++) await touch('touchMove', 516 + 10 * 6.5 + i * 8, 370);
await touch('touchEnd');
const b3 = await part('bowl');
const clash = await page.evaluate(async () => {
  const { overlapping } = await import('/src/sim/placement.ts');
  const L = window.__cw.sim.level;
  return overlapping(L, L.parts.find((p) => p.id === 'bowl'));
});
console.log('bowl dragged into the wheel: x', b2.x, '→', b3.x, clash.length ? `OVERLAPS ${clash}` : '(stopped outside, no overlap)');
let failed = clash.length > 0 || after.rot === before.rot || !Number.isInteger(b1.x);
await page.screenshot({ path: process.argv[2] ?? 'touch.png' });
await browser.close();
console.log(failed ? 'TOUCH CHECK FAILED' : 'touch check passed');
process.exit(failed ? 1 : 0);
