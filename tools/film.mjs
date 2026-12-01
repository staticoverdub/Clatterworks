// Films a puzzle with its solution built: screenshots while it runs, then one contact sheet
// (a grid of frames, for looking at the whole run in one picture) and optionally an mp4.
// Needs the dev server on :5173 (npm run dev) and ffmpeg.
// Usage:
//   node tools/film.mjs <levelId | scene.json> [seconds=6] [out=film] [--frames 12] [--mp4] [--empty]
//   levelId   a puzzle in the game (LEVELS)
//   scene.json a LevelDef (with solution) that isn't in the game yet, e.g. from tools/gen
//   --empty   run it WITHOUT the solution (does it really fail?)
//   --port N  dev server port (default 5173, or $FILM_PORT)
// Writes <out>-sheet.png (and <out>.mp4), prints the event feed.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => (args.indexOf(n) >= 0 ? args[args.indexOf(n) + 1] : d);
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--frames', '--port'].includes(args[i - 1])));
const [what, secs = '6', out = 'film'] = pos;
const frames = +opt('--frames', 12);
const empty = flag('--empty');
const PORT = opt('--port', process.env.FILM_PORT ?? '5173');
const BASE = process.env.CW_URL ?? `http://localhost:${PORT}`; // the dev server (CW_URL or --port for another one)

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto(`${BASE}/`);
let url;
if (what.endsWith('.json')) {
  const scene = JSON.parse(readFileSync(what, 'utf8'));
  if (empty) scene.solution = [];
  await page.evaluate((s) => localStorage.setItem('clatterworks.scene', JSON.stringify(s)), scene);
  url = `${BASE}/?scene`;
} else {
  await page.evaluate(async ({ id, empty }) => {
    const m = await import('/src/game/levels.ts');
    const l = m.LEVELS.find((q) => q.id === id);
    if (!l) throw new Error(`no level ${id}`);
    localStorage.setItem('clatterworks.save.v1', JSON.stringify({ v: 1, era: 2, current: 'p', players: [{ id: 'p', name: 'Film', colour: '#E8553D', solved: Object.fromEntries(m.LEVELS.map((q) => [q.id, { parts: 1, at: 0 }])), layouts: { [id]: empty ? [] : m.solutionPlacements(l) } }] }));
  }, { id: what, empty });
  url = `${BASE}/#/play/${what}`;
}
await page.goto(url);
await page.reload();
await page.waitForSelector('#screen-play:not([hidden])');
await page.waitForTimeout(500);
const dir = mkdtempSync(join(tmpdir(), 'film-'));
await page.screenshot({ path: join(dir, 'f000.png') });
await page.evaluate(() => window.__cw.run());
const total = +secs * 1000, mp4 = flag('--mp4');
const shots = mp4 ? Math.round(+secs * 15) : frames - 1;
const t0 = Date.now();
for (let i = 1; i <= shots; i++) {
  const due = t0 + (i * total) / shots;
  const wait = due - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
  await page.screenshot({ path: join(dir, `f${String(i).padStart(3, '0')}.png`) });
}
const feed = await page.evaluate(() => window.__cw.sim.events.map((e) => `[${(e.tick / 60).toFixed(1)}] ${e.text}`));
await browser.close();
// contact sheet: `frames` evenly spaced shots (left to right, top to bottom), 4 across, half size
const pick = [];
for (let i = 0; i < frames; i++) pick.push(Math.round((i * shots) / Math.max(1, frames - 1)));
const list = [...new Set(pick)].map((i) => join(dir, `f${String(i).padStart(3, '0')}.png`));
const cols = 4, rows = Math.ceil(list.length / cols);
const inputs = list.flatMap((f) => ['-i', f]);
const filt = list.map((_, i) => `[${i}:v]scale=683:-1[v${i}]`).join(';')
  + `;${list.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${list.length}:layout=${list.map((_, i) => `${(i % cols) ? Array.from({ length: i % cols }, () => 'w0').join('+') : '0'}_${Math.floor(i / cols) ? Array.from({ length: Math.floor(i / cols) }, () => 'h0').join('+') : '0'}`).join('|')}:fill=black`;
if (list.length > 1) execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', filt, `${out}-sheet.png`]);
else execFileSync('cp', [list[0], `${out}-sheet.png`]);
if (mp4) execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '15', '-i', join(dir, 'f%03d.png'), '-vf', 'scale=1366:-2', '-pix_fmt', 'yuv420p', `${out}.mp4`]);
rmSync(dir, { recursive: true });
console.log(feed.join('\n'));
console.log(`→ ${out}-sheet.png (${rows}×${cols})${mp4 ? ` and ${out}.mp4` : ''}`);
