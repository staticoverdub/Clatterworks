// Runs the test bench headless and prints the event timeline, key positions and state hash.
// Usage: node --experimental-strip-types --no-warnings tools/run-level.mjs [seconds]
import Box2DFactory from 'box2d3-wasm/compat';
import { Sim } from '../src/sim/sim.ts';
import { TEST_BENCH } from '../src/sim/level.ts';

const seconds = Number(process.argv[2] ?? 20);
const b2 = await Box2DFactory();
const sim = new Sim(b2, TEST_BENCH);
const watch = ['ball', 'crate', 'weight', 'star', 'marble'];
let solvedHash = null;
for (let i = 0; i < seconds * 60; i++) {
  sim.step();
  if (sim.success && solvedHash === null) solvedHash = sim.stateHash();
  if (i % 60 === 59) {
    const row = watch.map((id) => { const p = sim.pose(id); return `${id}(${p.x.toFixed(2)},${p.y.toFixed(2)})`; }).join(' ');
    console.log(`t=${((i + 1) / 60).toFixed(0).padStart(2)}s ${row}`);
  }
}
for (const e of sim.events) console.log(`  [${(e.tick / 60).toFixed(2)}s] ${e.text}`);
console.log('success:', sim.success, 'at tick', sim.successTick, 'state hash at goal:', solvedHash);
