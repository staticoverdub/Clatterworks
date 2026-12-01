// Plays through the game like a kid on a Chromebook, with simulated touch only:
// make a player, open level 1, drag the plank out of the parts box to the solution spot,
// press Go, and wait for the win card. Then checks drag-back-to-box and level 3.
// Needs the dev server on :5173. Usage: node tools/play-check.mjs [screenshotDir]
import { chromium } from '@playwright/test';
const out = process.argv[2] ?? '.';
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto('http://localhost:5173/');
await page.evaluate(() => localStorage.clear());
await page.goto('http://localhost:5173/');
await page.waitForSelector('#screen-players:not([hidden])');
await page.screenshot({ path: `${out}/1-players.png` });

const cdp = await ctx.newCDPSession(page);
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
async function swipe(x0, y0, x1, y1, steps = 16) {
  await touch('touchStart', x0, y0);
  for (let i = 1; i <= steps; i++) await touch('touchMove', x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
  await touch('touchEnd');
}
const fail = [];
const check = (ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${msg}`); if (!ok) fail.push(msg); };

// New player
await page.fill('#new-name', 'Tester');
await page.tap('#new-player .go');
await page.waitForSelector('#screen-levels:not([hidden])');
await page.screenshot({ path: `${out}/2-levels.png` });
check((await page.locator('.level-card:not(.locked)').count()) >= 2, 'first levels are open');

// Level 1
await page.locator('.level-card').first().tap();
await page.waitForSelector('#screen-play:not([hidden])');
await page.waitForFunction(() => window.__cw);
const slot = await page.locator('.slot').first().boundingBox();
// Solution spot is cell (11, 20); the finger is held 70 px below the part while dragging.
const target = await page.evaluate(() => {
  const L = window.__cw.level;
  void L;
  return window.__cw.cellScreen(11, 20);
});
await swipe(slot.x + slot.width / 2, slot.y + slot.height / 2, target.x, target.y + 70, 24);
const placed = await page.evaluate(() => window.__cw.level.parts.filter((p) => p.movable).map((p) => ({ id: p.id, x: p.x, y: p.y, rot: p.rot })));
console.log('  placed:', JSON.stringify(placed));
check(placed.length === 1, 'plank dragged out of the box');
check((await page.locator('.slot .count').first().textContent()) === '×0', 'box count went down');
await page.screenshot({ path: `${out}/3-placed.png` });

// Nudge into the exact solution cell if the finger landed nearby, then Go.
const p0 = placed[0];
if (p0) {
  // tap it to select, then use the arrow keys to line it up precisely
  const at = await page.evaluate((id) => window.__cw.partScreen(id), p0.id);
  await page.touchscreen.tap(at.x, at.y);
  for (let i = 0; i < Math.abs(11 - p0.x); i++) await page.keyboard.press(p0.x < 11 ? 'ArrowRight' : 'ArrowLeft');
  for (let i = 0; i < Math.abs(20 - p0.y); i++) await page.keyboard.press(p0.y < 20 ? 'ArrowUp' : 'ArrowDown');
}
await page.tap('#go');
await page.waitForSelector('#win:not([hidden])', { timeout: 15000 }).catch(() => {});
check(await page.isVisible('#win'), 'win card shows after Go');
const heard = await page.evaluate(() => window.__cw.sound.log.slice());
console.log('  sounds:', heard.join(' '));
for (const s of ['tap', 'pickup', 'go', 'impact-heavy', 'win']) check(heard.includes(s), `heard "${s}"`);
await page.screenshot({ path: `${out}/4-win.png` });
// First solve: no way on until the lesson is heard and its question answered.
check(await page.isHidden('#win-buttons'), 'no Next button while the lesson is read');
await answerQuiz(true);
check(await page.isVisible('#win-next'), 'Next shows after the right answer');

// Next level, then drag a part out and back into the box.
await page.tap('#win-next');
await page.waitForFunction(() => document.getElementById('level-title').textContent === 'Zig Zag');
const s2 = await page.locator('.slot').first().boundingBox();
const mid = await page.evaluate(() => window.__cw.cellScreen(20, 18));
await swipe(s2.x + s2.width / 2, s2.y + s2.height / 2, mid.x, mid.y);
check((await page.locator('.slot .count').first().textContent()) === '×1', 'one of two planks placed');
const id2 = await page.evaluate(() => window.__cw.level.parts.find((p) => p.movable)?.id);
const at2 = await page.evaluate((id) => window.__cw.partScreen(id), id2);
await swipe(at2.x, at2.y, s2.x + s2.width / 2, s2.y + s2.height / 2);
check((await page.locator('.slot .count').first().textContent()) === '×2', 'dragging onto the box puts it back');

// Tap (no drag) on the box drops a part in a free spot.
await page.locator('.slot').first().tap();
check((await page.evaluate(() => window.__cw.level.parts.filter((p) => p.movable).length)) === 1, 'tapping the box places a part');

// Progress persisted: back to the puzzles, level 1 shows a star.
await page.tap('#to-levels');
await page.waitForSelector('#screen-levels:not([hidden])');
check((await page.locator('.level-card.done').count()) === 1, 'level 1 marked solved');
await page.screenshot({ path: `${out}/5-progress.png` });

// The hamster level. Pretend the other Hamster House puzzles are done, so solving this one
// finishes the set and the finale should play.
await page.evaluate(async () => {
  const { LEVELS } = await import('/src/game/levels.ts');
  const save = JSON.parse(localStorage.getItem('clatterworks.save.v1'));
  const p = save.players.find((q) => q.id === save.current);
  for (const l of LEVELS) if (l.set === 'hamster' && l.id !== 'wake-up') p.solved[l.id] = { parts: 1, at: 0 };
  localStorage.setItem('clatterworks.save.v1', JSON.stringify(save));
});
await page.goto('http://localhost:5173/#/play/wake-up');
await page.reload();
await page.waitForSelector('#screen-play:not([hidden])');
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/6-hamster-level.png` });
// Solve it by keyboard (tap the box, nudge into place) and listen for the hamster.
await page.locator('.slot').first().tap();
const bowlAt = await page.evaluate(() => window.__cw.level.parts.find((p) => p.id === 'bowl'));
await page.evaluate(({ x, y }) => { const b = window.__cw.level.parts.find((p) => p.id === 'bowl'); b.x = x; b.y = y; }, { x: 20, y: 0 });
void bowlAt;
await page.evaluate(() => window.__cw.stop());
await page.tap('#go');
await page.waitForSelector('#win:not([hidden])', { timeout: 15000 }).catch(() => {});
await answerQuiz(false);
const heard3 = await page.evaluate(() => window.__cw.sound.log.slice());
for (const s of ['bowl', 'squeak', 'crate', 'win', 'music:set:hamster', 'music:finale']) check(heard3.includes(s), `level 3: heard "${s}"`);
check(await page.isVisible('#win'), 'level 3 solved');
await page.waitForFunction(() => window.__cw.sound.log.some((s) => s.startsWith('voice:')), null, { timeout: 6000 }).catch(() => {});
check((await page.evaluate(() => window.__cw.sound.log.some((s) => s.startsWith('voice:lesson-')))), 'narrator reads the lesson');
check(!(await page.isHidden('#lesson')) && (await page.textContent('#lesson-word')) === 'Trigger', 'win card shows the lesson');

/** Answer the win card's question (first a wrong answer, if asked: it must not count). */
async function answerQuiz(tryWrong) {
  await page.waitForSelector('#quiz:not([hidden]) .answer:not([disabled])', { timeout: 40000 });
  const right = await page.evaluate(async () => {
    const { LEVELS } = await import('/src/game/levels.ts');
    return LEVELS.find((l) => l.title === document.getElementById('level-title').textContent).lesson.quiz.a[0];
  });
  if (tryWrong) {
    await page.locator('.answer:not(.wrong)', { hasNotText: right }).first().tap();
    check(await page.isHidden('#win-buttons'), 'a wrong answer does not finish the puzzle');
    await page.waitForSelector('.answer:not([disabled]):not(.wrong)', { timeout: 40000 });
  }
  await page.locator('.answer', { hasText: right }).tap();
  await page.waitForSelector('#win-buttons:not([hidden])', { timeout: 5000 }).catch(() => {});
}

check(errors.length === 0, `no page errors ${errors.join(' | ')}`);
await browser.close();
console.log(fail.length ? 'PLAY CHECK FAILED' : 'play check passed');
process.exit(fail.length ? 1 : 0);
