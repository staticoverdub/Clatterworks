// Scratch tracer: node tools/trace-ids.mjs <level.json> id1,id2 [ticks] [every] — positions and velocities.
import Box2DFactory from 'box2d3-wasm/compat';
import { readFileSync } from 'node:fs';
import { Sim } from '../src/sim/sim.ts';
const lv = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const ids = process.argv[3].split(',');
const every = +(process.argv[5] ?? 10);
const b2 = await Box2DFactory();
const sim = new Sim(b2, lv);
for (let i = 0; i < +(process.argv[4] ?? 300); i++) {
  sim.step();
  if (i % every === 0) console.log(i, ids.map((id) => { const p = sim.pose(id); const v = sim.vel(id); return p ? `${id}(${p.x.toFixed(2)},${p.y.toFixed(2)} v${v[0].toFixed(1)},${v[1].toFixed(1)})` : `${id}-`; }).join(' '));
}
for (const e of sim.events) console.log(`  [${e.tick}] ${e.text}`);
console.log('success', sim.success);
