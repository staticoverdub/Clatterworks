// Audit: finds near-duplicate puzzles (same family, nearly the same room and answer) and prints
// each set's running order by family. Usage: node --experimental-strip-types --no-warnings tools/audit-levels.mjs
import { LEVELS, SETS } from '../src/game/levels.ts';
const fam = (l) => l.id.replace(/-\d+$/, '');
const sig = (l) => [...l.parts.filter((p) => p.type !== 'goal' && p.type !== 'tune').map((p) => [p.type, p.x, p.y]), ...l.solution.map((s) => ['sol', s.x, s.y])];
function dist(a, b) {
  const A = sig(a), B = sig(b);
  if (A.length !== B.length) return Infinity;
  let worst = 0;
  for (const p of A) {
    let best = Infinity;
    for (const q of B) if (q[0] === p[0]) best = Math.min(best, Math.hypot(q[1] - p[1], q[2] - p[2]));
    worst = Math.max(worst, best);
  }
  return worst;
}
const dups = [];
for (let i = 0; i < LEVELS.length; i++) for (let j = i + 1; j < LEVELS.length; j++) {
  const a = LEVELS[i], b = LEVELS[j];
  if (fam(a) !== fam(b)) continue;
  const d = Math.min(dist(a, b), dist(a, mirrorL(b)));
  if (d <= 4) dups.push([a.id, b.id, d.toFixed(1)]);
}
function mirrorL(l) { return { ...l, parts: l.parts.map((p) => ({ ...p, x: 64 - p.x })), solution: l.solution.map((s) => ({ ...s, x: 64 - s.x })) }; }
console.log(`near-duplicates (every part within 4 cells): ${dups.length}`);
for (const d of dups) console.log('  ', d.join('  '));
for (const s of SETS) console.log(s.id.padEnd(10), LEVELS.filter((l) => l.set === s.id).map(fam).join(' '));
