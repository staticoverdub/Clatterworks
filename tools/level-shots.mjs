// Screenshots every level twice (as the player first sees it, and with the solution built)
// and tiles them into contact sheets, for reviewing level design by eye.
// Needs the dev server on :5173 and ffmpeg. Usage: node tools/level-shots.mjs <outDir>
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'level-shots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto('http://localhost:5173/');
const { LEVELS, solutions } = await page.evaluate(async () => {
  const m = await import('/src/game/levels.ts');
  return { LEVELS: m.LEVELS.map((l) => l.id), solutions: Object.fromEntries(m.LEVELS.map((l) => [l.id, m.solutionPlacements(l)])) };
});
for (const [k, mode] of [['empty', false], ['solved', true]]) {
  await page.evaluate(({ ids, sols, mode }) => {
    const layouts = mode ? sols : {};
    const solved = Object.fromEntries(ids.map((id) => [id, { parts: 1, at: 0 }]));
    localStorage.setItem('clatterworks.save.v1', JSON.stringify({ v: 1, current: 'p', players: [{ id: 'p', name: 'Shots', colour: '#E8553D', solved, layouts }] }));
  }, { ids: LEVELS, sols: solutions, mode });
  let i = 0;
  for (const id of LEVELS) {
    await page.goto(`http://localhost:5173/#/play/${id}`);
    await page.reload();
    await page.waitForSelector('#screen-play:not([hidden])');
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${out}/${k}-${String(i++).padStart(2, '0')}.png` });
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${out}/${k}-%02d.png`, '-filter_complex', 'scale=683:-1,tile=3x4:padding=6:color=0x2b2420', '-frames:v', '1', `${out}/sheet-${k}.png`]);
}
await browser.close();
console.log(`wrote ${out}/sheet-empty.png and ${out}/sheet-solved.png`);
