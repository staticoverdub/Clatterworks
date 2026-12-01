// Balloon Sky: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, pinsAbove, plank, space, wall, type Family } from './families.ts';

const balloonSteer: Family = {
  id: 'float', set: 'balloons', count: 7, seed0: 7000,
  titles: ['Float Away', 'Watch the Pins!', 'Up the Ramp', 'Steer Clear', 'Sky High', 'Pointy Ceiling', 'Balloon Ride', 'Drift', 'Lift Off'],
  lessons: [
    { word: 'Buoyancy', text: 'The balloon is lighter than the air around it, so the air pushes it up. That push is called buoyancy.' },
    { word: 'Upside-down ramp', text: 'A balloon rolls UP a ramp, the way a ball rolls down one. Your plank was a ramp for something that falls upward!' },
    { word: 'Air', text: 'Air is all around us, even though we can\'t see it. A balloon floats on it, like a boat floats on water.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(14, 40);
    const right = bx < 28;
    const parts: PartDef[] = [
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 8), colour: R.int(0, 3) },
      ...pinsAbove(Math.max(1, bx - 6), Math.min(63, bx + 6)),
      right ? goal(bx + 9, 26, 64 - bx - 9, 10, 'star') : goal(0, 26, bx - 9, 10, 'star'),
    ];
    const c = cand(`float-${seed}`, 'balloons', 'Balloons float up, but the pins will pop it! Tilt a plank to steer the balloon to the star.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
      [{ slot: 0, space: space(bx - 10, bx + 10, 12, 30, [1, 2, 3, 21, 22, 23]) }]);
    return c;
  },
};

const balloonCut: Family = {
  id: 'release', set: 'balloons', count: 6, seed0: 7500,
  titles: ['Let It Fly', 'Free the Balloon', 'Up It Goes', 'Snip and Float', 'Tied Down', 'Bye Bye Balloon', 'Liftoff'],
  lessons: [
    { word: 'Buoyancy', text: 'The balloon was pulling up on its string the whole time. When the rope was cut, nothing held it down, so up it floated!' },
    { word: 'Forces', text: 'The heavy weight pulled down harder than the balloon pulled up, so it stayed put. Cut the rope and the balloon wins.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 10), by = R.int(28, 33);
    const btx = R.int(18, 32);
    const wx = R.int(44, 56);
    const c = cand(`release-${seed}`, 'balloons', 'The button works the scissors. Drop the ball on the button to cut the balloon free!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'anchor', type: 'weight', x: wx, y: 2 },
      { id: 'star', type: 'balloon', x: wx, y: R.int(10, 14), colour: R.int(0, 3) },
      goal(wx - 6, 27, 12, 9, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
    [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }]);
    c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'button' }];
    return c;
  },
};

// ======================= Breezy Workshop: fans =======================

export const BALLOONS_FAMILIES: Family[] = [balloonSteer, balloonCut];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
