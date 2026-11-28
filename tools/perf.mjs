// Measures the cost of one 60 Hz game tick on the test bench.
import Box2DFactory from 'box2d3-wasm/compat';
import { Sim } from '../src/sim/sim.ts';
import { TEST_BENCH } from '../src/sim/level.ts';
const b2 = await Box2DFactory();
const sim = new Sim(b2, TEST_BENCH);
const times = [];
for (let i = 0; i < 900; i++) { const t = performance.now(); sim.step(); times.push(performance.now() - t); }
times.sort((a, b) => a - b);
const avg = times.reduce((a, b) => a + b) / times.length;
console.log(`per tick: avg ${avg.toFixed(3)} ms, p95 ${times[Math.floor(times.length * 0.95)].toFixed(3)} ms, max ${times.at(-1).toFixed(3)} ms (budget 16.7 ms)`);
