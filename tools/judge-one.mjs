// Judges a few candidates of one family and prints the verdicts (for designing families).
// Usage: node --experimental-strip-types --no-warnings tools/judge-one.mjs <familyId> [seed ...]
import Box2DFactory from 'box2d3-wasm/compat';
import { judge } from './gen/judge.ts';
import { FAMILIES } from './gen/all.ts';
const b2 = await Box2DFactory();
const [fam, ...seeds] = process.argv.slice(2);
const F = FAMILIES.find((f) => f.id === fam);
for (const sd of seeds.length ? seeds.map(Number) : [F.seed0, F.seed0 + 1, F.seed0 + 2]) {
  const c = F.make(sd);
  if (!c) { console.log(sd, 'declined'); continue; }
  const t = Date.now();
  const r = judge(b2, c);
  console.log(fam, sd, r.ok ? `✓ ${JSON.stringify(r.level.solution)} nudge ${r.stats.nudge.toFixed(2)} random ${r.stats.random.toFixed(2)} runs ${r.stats.runs}` : `✗ ${r.reason}`, `${((Date.now() - t) / 1000).toFixed(0)}s`);
}
