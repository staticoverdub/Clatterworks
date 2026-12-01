// Records every level's solution run (state hash, success tick, event log) so an engine change can
// prove it left the old parts alone. Usage:
//   node --experimental-strip-types --no-warnings tools/level-baseline.mjs before.json
//   … change the engine …
//   node --experimental-strip-types --no-warnings tools/level-baseline.mjs after.json before.json
// With a second file it compares and lists every level that differs.
import Box2DFactory from 'box2d3-wasm/compat';
import { readFileSync, writeFileSync } from 'node:fs';
import { Sim } from '../src/sim/sim.ts';
import { LEVELS, assemble, solutionPlacements } from '../src/game/levels.ts';

const [outFile, against] = process.argv.slice(2);
const b2 = await Box2DFactory();
const out = {};
for (const level of LEVELS) {
  const sim = new Sim(b2, assemble(level, solutionPlacements(level)));
  for (let i = 0; i < 30 * 60 && !sim.success; i++) sim.step();
  for (let i = 0; i < 60; i++) sim.step();
  out[level.id] = { hash: sim.stateHash(), tick: sim.successTick, busy: sim.busy(), events: sim.events.map((e) => `${e.tick}:${e.text}`) };
  sim.destroy();
}
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, 'levels recorded');
if (against) {
  const a = JSON.parse(readFileSync(against, 'utf8'));
  let bad = 0;
  for (const k of Object.keys(a)) {
    if (JSON.stringify(a[k]) !== JSON.stringify(out[k])) {
      bad++;
      console.log('DIFF', k);
    }
  }
  console.log(`${Object.keys(a).length} compared, ${bad} differ`);
  process.exit(bad ? 1 : 0);
}
