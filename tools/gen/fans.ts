// Breezy Workshop: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, pinsAbove, plank, space, wall, type Family } from './families.ts';

const fanPush: Family = {
  id: 'breeze', set: 'fans', count: 7, seed0: 8000,
  titles: ['Gone With the Wind', 'Blow It Over', 'Breezy', 'Puff!', 'Air Mail', 'Windy Day', 'Whoosh', 'Big Blow', 'Gust'],
  lessons: [
    { word: 'Force', text: 'The fan pushes the air, and the air pushes the ball. A push or a pull is called a force.' },
    { word: 'Light and heavy', text: 'The same push moves a light thing a lot and a heavy thing hardly at all. A fan can\'t budge a bowling ball!' },
    { word: 'Air', text: 'You can\'t see air, but it can push things. That\'s why kites fly and leaves blow down the street.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(6, 16);
    const x0 = R.int(4, 14), end = R.int(36, 50);
    const ballX = R.int(x0 + 12, end - 6);
    const c = cand(`breeze-${seed}`, 'fans', 'Put the fan where it can blow the ball off the shelf and down to the star.', [
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      wall('back', x0 + 1, sh + 1, 4),
      { id: 'star', type: 'ball', x: ballX, y: sh + 2, kind: 'rubber' },
      goal(end - 1, 0, 12, 8, 'star'),
    ], [{ part: { type: 'fan', dir: 1 }, count: 1 }],
    [{ slot: 0, space: space(x0 + 3, end - 2, sh - 4, sh + 2, [0, 12], 1) }], { maxRandom: 0.45 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const fanBalloon: Family = {
  id: 'gust', set: 'fans', count: 6, seed0: 8500,
  titles: ['Blown Free', 'Under the Roof', 'Fan Mail', 'Breeze Block', 'Push and Float', 'Air Traffic', 'Windswept'],
  lessons: [
    { word: 'Two pushes', text: 'The air pushed the balloon up, and the fan pushed it sideways. Two pushes at once sent it out from under the roof.' },
    { word: 'Force', text: 'A balloon is so light that even a little breeze moves it a long way. Light things are easy to push around.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(20, 44);
    const rh = R.int(10, 16), rl = R.pick([12, 14, 16]);
    const right = R.chance(0.5);
    const c = cand(`gust-${seed}`, 'fans', 'The balloon is stuck under the roof! Blow it out with the fan so it can float up to the star.', [
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 6), colour: R.int(0, 3) },
      plank('roof', bx, rh, rl, 0),
      ...pinsAbove(right ? 1 : bx + rl / 2 + 2, right ? bx - rl / 2 - 2 : 63),
      right ? goal(bx + rl / 2 + 1, 26, 63 - bx - rl / 2, 10, 'star') : goal(0, 26, bx - rl / 2, 10, 'star'),
    ], [{ part: { type: 'fan', dir: 1 }, count: 1 }],
    [{ slot: 0, space: space(bx - rl / 2 - 8, bx + rl / 2 + 8, 0, rh - 1, [0, 12]) }]);
    return c;
  },
};

// ======================= Grand Machines: two-part contraptions =======================

export const FANS_FAMILIES: Family[] = [fanPush, fanBalloon];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
