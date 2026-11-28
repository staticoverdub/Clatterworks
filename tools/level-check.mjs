// Proves every level is fair: its solution fits (no overlaps), solves it, and the level does
// NOT solve itself with an empty room. Also measures how forgiving the solution is: how many
// ±1-cell nudges of each placed part still work (kids won't hit the exact cell).
// Usage: node --experimental-strip-types --no-warnings tools/level-check.mjs [levelId] [--trace]
import Box2DFactory from 'box2d3-wasm/compat';
import { Sim } from '../src/sim/sim.ts';
import { LEVELS, assemble, placedPart, solutionPlacements } from '../src/game/levels.ts';
import { overlapping } from '../src/sim/placement.ts';

const only = process.argv.slice(2).find((a) => !a.startsWith('--'));
const trace = process.argv.includes('--trace');
const b2 = await Box2DFactory();
const SECONDS = 30;

function run(level, placements, watch) {
  const sim = new Sim(b2, assemble(level, placements));
  for (let i = 0; i < SECONDS * 60 && !sim.success; i++) {
    sim.step();
    if (watch && i % 30 === 29) {
      const row = watch.map((id) => { const p = sim.pose(id); return p ? `${id}(${p.x.toFixed(2)},${p.y.toFixed(2)})` : ''; }).join(' ');
      console.log(`    t=${((i + 1) / 60).toFixed(1).padStart(4)}s ${row}`);
    }
  }
  const out = { success: sim.success, tick: sim.successTick, events: sim.events };
  sim.destroy();
  return out;
}

let failed = false;
for (const level of LEVELS) {
  if (only && level.id !== only) continue;
  const sol = solutionPlacements(level);
  const L = assemble(level, sol);
  const problems = [];
  for (const p of sol) {
    const d = placedPart(level, p);
    const o = overlapping(L, L.parts.find((q) => q.id === d.id));
    if (o.length) problems.push(`solution part ${d.id} overlaps ${o.join(',')}`);
  }
  for (const d of level.parts) {
    const o = overlapping(L, d).filter((id) => level.parts.some((q) => q.id === id) || id === 'room');
    if (o.length) problems.push(`fixed part ${d.id} overlaps ${o.join(',')}`);
  }
  const counts = new Map();
  for (const p of sol) counts.set(p.slot, (counts.get(p.slot) ?? 0) + 1);
  for (const [s, c] of counts) if (c > level.bin[s].count) problems.push(`solution uses ${c} of bin slot ${s} (only ${level.bin[s].count})`);

  const watch = trace ? [...new Set(level.parts.filter((p) => ['ball', 'crate', 'weight'].includes(p.type)).map((p) => p.id))] : null;
  const empty = run(level, []);
  if (empty.success) problems.push('solves itself with nothing placed');
  for (const w of level.wrong ?? []) {
    const used = new Map();
    const pl = w.map((p) => { const n = used.get(p.slot) ?? 0; used.set(p.slot, n + 1); return { ...p, n }; });
    if (run(level, pl).success) problems.push(`a wrong answer works: ${JSON.stringify(w)}`);
  }
  if (trace) console.log(`  ${level.id} with solution:`);
  const solved = run(level, sol, watch);
  if (!solved.success) problems.push('solution does not solve it');

  // Forgiveness: nudge each placed part by one cell in each of 8 directions.
  let ok = 0, tried = 0;
  for (let i = 0; i < sol.length; i++) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const moved = sol.map((p, j) => (j === i ? { ...p, x: p.x + dx, y: p.y + dy } : p));
      const Lm = assemble(level, moved);
      const d = placedPart(level, moved[i]);
      if (overlapping(Lm, Lm.parts.find((q) => q.id === d.id)).length) continue;
      tried++;
      if (run(level, moved).success) ok++;
    }
  }
  const pct = tried ? Math.round((100 * ok) / tried) : 100;
  const status = problems.length ? 'FAIL' : 'ok';
  console.log(`${status.padEnd(4)} ${level.id.padEnd(12)} solved at ${(solved.tick / 60).toFixed(2)}s · nudges that still work ${ok}/${tried} (${pct}%)`);
  for (const e of solved.events) if (trace) console.log(`    [${(e.tick / 60).toFixed(2)}s] ${e.text}`);
  for (const p of problems) console.log(`     ✗ ${p}`);
  if (problems.length) failed = true;
}
process.exit(failed ? 1 : 0);
