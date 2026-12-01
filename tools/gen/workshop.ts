// The Workshop: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const overTheWall: Family = {
  id: 'wall-hop', set: 'workshop', count: 6, seed0: 1000,
  titles: ['Over the Fence', 'Hop It', 'Up and Over', 'Long Jump', 'The Big Leap', 'Clear the Wall', 'Fly Over'],
  lessons: [
    { word: 'Momentum', text: 'The ball rolled off the plank so fast it flew right over the wall. Moving things keep on moving: that\'s momentum.' },
    { word: 'Gravity', text: 'Gravity pulls the ball down the whole time it flies, so its path bends into a curve, like a rainbow.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 12), by = R.int(27, 33);
    const wx = R.int(26, 40), wh = R.int(5, 9);
    const gw = R.int(10, 16);
    const len = R.pick([14, 16, 18]);
    const c = cand(`wall-hop-${seed}`, 'workshop', 'There\'s a wall in the way! Put the plank where it will send the ball flying over.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      wall('wall', wx, 0, wh),
      goal(64 - gw, 0, gw, 8, 'ball'),
    ], [{ part: { type: 'plank', rot: 0, len }, count: 1 }],
    [{ slot: 0, space: space(2, wx - 2, 4, by - 3, [21, 22, 23]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Hamster House: wake the hamster =======================

export const WORKSHOP_FAMILIES: Family[] = [overTheWall];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
