// Level design aid: move one solution part across a range of cells and map which spots solve.
// Usage: node --experimental-strip-types --no-warnings tools/sweep.mjs <level> <partIndex> <x0> <x1> <y0> <y1> [rot]
// █ solves, - fails, · overlaps something.
import Box2DFactory from 'box2d3-wasm/compat';
import { Sim } from '../src/sim/sim.ts';
import { LEVELS, assemble, solutionPlacements } from '../src/game/levels.ts';
import { overlapping } from '../src/sim/placement.ts';
const [id, idx, x0, x1, y0, y1, rot] = process.argv.slice(2);
const b2 = await Box2DFactory();
const L = LEVELS.find((l) => l.id === id);
const base = solutionPlacements(L);
for (let y = +y1; y >= +y0; y--) {
  let row = `${String(y).padStart(3)} `;
  for (let x = +x0; x <= +x1; x++) {
    const pl = base.map((p, i) => (i === +idx ? { ...p, x, y, rot: rot !== undefined ? +rot : p.rot } : p));
    const lv = assemble(L, pl);
    if (overlapping(lv, lv.parts[lv.parts.length - pl.length + +idx]).length) { row += '·'; continue; }
    const sim = new Sim(b2, lv);
    for (let i = 0; i < 1800 && !sim.success; i++) sim.step();
    row += sim.success ? '█' : '-';
    sim.destroy();
  }
  console.log(row);
}
console.log('    x from', x0);
