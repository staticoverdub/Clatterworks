// Boing Boing: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const bounceOver: Family = {
  id: 'boing', set: 'bounce', count: 13, seed0: 4000,
  titles: ['Boing!', 'Bounce Back', 'Spring Thing', 'Super Bounce', 'Up, Up, Over', 'Hop Scotch', 'Rebound', 'Trampoline', 'Ping', 'Pong', 'Bouncy Castle', 'Kangaroo', 'Pogo', 'High Jump', 'Skip'],
  lessons: [
    { word: 'Bounce', text: 'The rubber ball squashed when it hit, then sprang back into shape. That spring-back is what makes it bounce.' },
    { word: 'Angles', text: 'A ball bounces off a slope at an angle. Tilt the plank more, and the ball bounces off in a new direction.' },
    { word: 'Energy', text: 'A bouncing ball never goes quite as high as where it started. A little of its energy turns into sound and heat each bounce.' },
    { word: 'Elastic', text: 'Rubber is elastic: it stretches and squashes, then snaps back. A bowling ball isn\'t, so it just goes thud.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(5, 16), by = R.int(30, 34);
    const wx = R.int(Math.max(bx + 10, 22), 38), wh = R.int(6, 12);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      wall('wall', wx, 0, wh),
      goal(wx + 2, 0, 62 - wx, 10, 'ball'),
    ];
    if (R.chance(0.35)) parts.push(plank('roof', wx, wh + R.int(9, 13), R.pick([10, 14]), 0));
    const c = cand(`boing-${seed}`, 'bounce', 'Rubber balls bounce! Tilt a plank so the ball bounces over the wall.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([6, 8, 10]) }, count: 1 }],
      [{ slot: 0, space: space(2, wx - 3, 2, by - 4, [20, 21, 22, 23, 1, 2]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Tip and Toss: levers =======================

export const BOUNCE_FAMILIES: Family[] = [bounceOver];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
