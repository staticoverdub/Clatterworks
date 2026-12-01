// Runs the test bench several times in Node (fresh wasm each time) and compares state hashes.
// Usage: node --experimental-strip-types --no-warnings tools/determinism-node.mjs
import Box2DFactory from 'box2d3-wasm/compat';
import { Sim } from '../src/sim/sim.ts';
import { TEST_BENCH, PARTS_BENCH, THEMES_BENCH, LAB_BENCH, SKY_BENCH, QUARRY_BENCH, MACHINE_BENCH, TOY_BENCH, SUN_BENCH, SPLASH_BENCH } from '../src/sim/level.ts';

const results = [];
for (let i = 0; i < 3; i++) {
  const b2 = await Box2DFactory();
  const one = (lv) => {
    const sim = new Sim(b2, JSON.parse(JSON.stringify(lv)));
    for (let t = 0; t < 12 * 60; t++) sim.step();
    return `${sim.stateHash()}@${sim.successTick}`;
  };
  results.push(`${one(TEST_BENCH)} ${one(PARTS_BENCH)} ${one(THEMES_BENCH)} ${one(LAB_BENCH)} ${one(SKY_BENCH)} ${one(QUARRY_BENCH)} ${one(MACHINE_BENCH)} ${one(TOY_BENCH)} ${one(SUN_BENCH)} ${one(SPLASH_BENCH)}`);
}
console.log('node:', results.join(' '));
console.log(new Set(results).size === 1 ? 'DETERMINISTIC ✓' : 'MISMATCH ✗');
process.exit(new Set(results).size === 1 ? 0 : 1);
