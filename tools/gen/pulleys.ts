// Up and Away: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, plank, space, wall, type Family } from './families.ts';

const snipRoute: Family = {
  id: 'cut-loose', set: 'pulleys', count: 6, seed0: 3000,
  titles: ['Cut Loose', 'Drop Zone', 'Ready, Set, Snip', 'Let It Go', 'Snip Snap', 'Hanging Around', 'Down It Comes'],
  lessons: [
    { word: 'Tension', text: 'The rope was pulling up on the star the whole time. Ropes can only pull. Cut the rope, and gravity wins!' },
    { word: 'Gravity', text: 'As soon as the rope was cut, gravity pulled the star straight down. Everything falls at the same speed, heavy or light.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 10), by = R.int(28, 33);
    const btx = R.int(16, 32);
    const hx = R.int(44, 56), sy = R.int(16, 24);
    const c = cand(`cut-loose-${seed}`, 'pulleys', 'The button works the scissors. Get the ball onto the button to cut the rope!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'star', type: 'crate', x: hx, y: sy, star: true },
      goal(hx - 6, 0, 12, 8, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
    [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }]);
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' }];
    return c;
  },
};

// ======================= Boing Boing: bounces =======================

export const PULLEYS_FAMILIES: Family[] = [snipRoute];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
