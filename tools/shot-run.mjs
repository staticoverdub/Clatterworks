// Opens a level with its solution built, presses Go, and screenshots it after some seconds.
// Needs the dev server on :5173. Usage: node tools/shot-run.mjs <levelId> <seconds> <out.png>
import { chromium } from '@playwright/test';
const [id, secs, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto('http://localhost:5173/');
await page.evaluate(async (id) => {
  const m = await import('/src/game/levels.ts');
  const l = m.LEVELS.find((q) => q.id === id);
  localStorage.setItem('clatterworks.save.v1', JSON.stringify({ v: 1, era: 2, current: 'p', players: [{ id: 'p', name: 'Shot', colour: '#E8553D', solved: Object.fromEntries(m.LEVELS.map((q) => [q.id, { parts: 1, at: 0 }])), layouts: { [id]: m.solutionPlacements(l) } }] }));
}, id);
await page.goto(`http://localhost:5173/#/play/${id}`);
await page.reload();
await page.waitForSelector('#screen-play:not([hidden])');
await page.waitForTimeout(400);
await page.evaluate(() => window.__cw.run());
await page.waitForTimeout(+secs * 1000);
await page.screenshot({ path: out });
console.log(await page.evaluate(() => window.__cw.sim.events.map((e) => e.text).join(' | ')));
await browser.close();
