// Scratch runner: node tools/try-scene.mjs <file.json> [seconds] — prints loose positions and events.
import Box2DFactory from 'box2d3-wasm/compat';
import { readFileSync } from 'node:fs';
import { Sim } from '../src/sim/sim.ts';
const lv = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const secs = +(process.argv[3] ?? 6);
const b2 = await Box2DFactory();
const sim = new Sim(b2, lv);
const watch = lv.parts.filter((p) => ['ball', 'crate', 'weight', 'balloon', 'dominoes', 'seesaw', 'raft', 'duck', 'waterwheel', 'leaf', 'apple', 'plane', 'cart', 'rocket', 'pinwheel', 'mouse', 'waterballoon', 'lantern', 'pail'].includes(p.type));
for (let i = 0; i < secs * 60; i++) {
  sim.step();
  if (i % 30 === 29) {
    console.log(`t=${((i + 1) / 60).toFixed(1)} ` + watch.map((p) => {
      const rt = sim.parts.get(p.id);
      if (p.type === 'waterwheel' || p.type === 'pinwheel') return `${p.id}ω${sim.omega(p.id).toFixed(1)}`;
      if (p.type === 'seesaw') return `${p.id}∠${(sim.poseOf(rt.beam).a * 57.3).toFixed(0)}°`;
      if (p.type === 'dominoes') return `${p.id}[${rt.bodies.map((b) => (sim.poseOf(b).a * 57.3).toFixed(0)).join(',')}]`;
      const q = sim.pose(p.id); return q ? `${p.id}(${q.x.toFixed(2)},${q.y.toFixed(2)})` : `${p.id}(gone)`;
    }).join(' '));
  }
}
for (const e of sim.events) console.log(`  [${(e.tick / 60).toFixed(2)}] ${e.text}`);
console.log('success', sim.success, 'worst overlap', sim.worstSeparation);
