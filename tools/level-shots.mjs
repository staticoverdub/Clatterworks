// Screenshots every level twice (as the player first sees it, and with the solution built)
// and tiles them into contact sheets, for reviewing level design by eye.
// Needs the dev server on :5173 and ffmpeg. Usage: node tools/level-shots.mjs <outDir> [setId]
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'level-shots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto('http://localhost:5173/');
const only = process.argv[3]; // optional: one set id
const { LEVELS, SETS, solutions } = await page.evaluate(async (only) => {
  const m = await import('/src/game/levels.ts');
  const lv = m.LEVELS.filter((l) => !only || l.set === only);
  return { LEVELS: lv.map((l) => [l.id, l.set]), SETS: m.SETS.map((s) => s.id).filter((s) => !only || s === only), solutions: Object.fromEntries(lv.map((l) => [l.id, m.solutionPlacements(l)])) };
}, only);
for (const [k, mode] of [['empty', false], ['solved', true]]) {
  await page.evaluate(({ ids, sols, mode }) => {
    const layouts = mode ? sols : {};
    const solved = Object.fromEntries(ids.map((id) => [id, { parts: 1, at: 0 }]));
    localStorage.setItem('clatterworks.save.v1', JSON.stringify({ v: 1, era: 2, current: 'p', players: [{ id: 'p', name: 'Shots', colour: '#E8553D', solved, layouts }] }));
  }, { ids: LEVELS.map(([id]) => id), sols: solutions, mode });
  for (const set of SETS) {
    let i = 0;
    for (const [id, s] of LEVELS) {
      if (s !== set) continue;
      await page.goto(`http://localhost:5173/#/play/${id}`);
      await page.reload();
      await page.waitForSelector('#screen-play:not([hidden])');
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${out}/${set}-${k}-${String(i++).padStart(2, '0')}.png` });
    }
    // One sheet per set, 4 across.
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${out}/${set}-${k}-%02d.png`, '-filter_complex', `scale=683:-1,tile=4x${Math.ceil(i / 4)}:padding=6:color=0x2b2420`, '-frames:v', '1', `${out}/sheet-${set}-${k}.png`]);
  }
}
await browser.close();
console.log(`wrote ${out}/sheet-<set>-empty.png and -solved.png`);
