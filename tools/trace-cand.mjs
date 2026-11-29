// Runs one generated candidate with a placement you give, printing where loose things go.
// Usage: node --experimental-strip-types --no-warnings tools/trace-cand.mjs <familyId> <seed> [slot,x,y,rot ...] [--secs N]
import Box2DFactory from 'box2d3-wasm/compat';
import { FAMILIES } from './gen/all.ts';
import { Sim } from '../src/sim/sim.ts';
import { assemble } from '../src/game/levels.ts';
const args = process.argv.slice(2);
const si = args.indexOf('--secs');
const secs = si >= 0 ? +args[si + 1] : 8;
const [fam, seed, ...rest] = args.filter((a, i) => a !== '--secs' && args[i - 1] !== '--secs');
const c = FAMILIES.find((f) => f.id === fam).make(+seed);
const used = new Map();
const pl = rest.map((s) => { const [slot, x, y, rot] = s.split(',').map(Number); const n = used.get(slot) ?? 0; used.set(slot, n + 1); return { slot, n, x, y, rot }; });
console.log('parts:', c.parts.map((p) => `${p.id}:${p.type}@${p.x},${p.y}${p.w ? ` ${p.w}x${p.h}` : ''}`).join(' '));
console.log('search:', JSON.stringify(c.search));
const b2 = await Box2DFactory();
const L = assemble({ ...c, solution: [] }, pl);
const sim = new Sim(b2, L);
const watch = L.parts.filter((p) => ['ball', 'crate', 'duck', 'raft', 'balloon', 'weight', 'leaf', 'apple', 'plane', 'cart', 'rocket', 'weight', 'block', 'keg', 'minecart'].includes(p.type));
for (let i = 0; i < secs * 60 && !sim.success; i++) {
  sim.step();
  if (i % 30 === 29) console.log(`t=${((i + 1) / 60).toFixed(1)} ` + watch.map((p) => { const q = sim.pose(p.id); return q ? `${p.id}(${(q.x / 0.25).toFixed(1)},${(q.y / 0.25).toFixed(1)})` : `${p.id}(-)`; }).join(' '));
}
for (const e of sim.events) console.log(`  [${(e.tick / 60).toFixed(2)}] ${e.text}`);
console.log('success', sim.success);
