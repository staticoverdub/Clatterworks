// Hamster House: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, hamsterMachine, plank, space, type Family } from './families.ts';

const bowlRoute: Family = {
  id: 'snack-time', set: 'hamster', count: 6, seed0: 2000,
  titles: ['Snack Time', 'Breakfast Run', 'Seed Delivery', 'Lunch Is Served', 'Hungry Hamster', 'Midnight Snack', 'Room Service'],
  lessons: [
    { word: 'Trigger', text: 'The ball landing in the bowl woke the hamster, and the hamster ran the whole machine. A tiny trigger can start something big!' },
    { word: 'Energy', text: 'The hamster turned its snack into running, and the running turned the belt. Energy moves from one thing to the next.' },
    { word: 'Gravity', text: 'Gravity always pulls straight down. Your ramp turned that pull sideways, so the ball rolled where the bowl was.' },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const bx = R.int(4, 14), by = R.int(28, 33);
    const kind = R.pick(['bowling', 'rubber'] as const);
    if (R.chance(0.5)) {
      // The bowl is fixed; steer the ball into it with a plank.
      const bowlx = R.int(Math.min(bx + 8, 26), 27);
      return { ...cand(`snack-time-${seed}`, 'hamster', 'The hamster wakes up when a snack lands in its bowl. Steer the ball into the bowl!', [
        { id: 'ball', type: 'ball', x: bx, y: by, kind },
        { id: 'bowl', type: 'bowl', x: bowlx, y: 0 },
        ...m.parts,
      ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
      [{ slot: 0, space: space(2, 32, 4, by - 3, [21, 22, 23, 20]) }]), links: m.links };
    }
    // A fixed ramp sends the ball somewhere: put the bowl where it lands.
    const rx = bx + R.int(3, 6), ry = R.int(10, by - 6);
    return { ...cand(`snack-time-${seed}`, 'hamster', 'Where will the ball land? Put the snack bowl there to wake the hamster.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind },
      plank('ramp', rx, ry, R.pick([8, 10, 12]), R.pick([21, 22])),
      ...m.parts,
    ], [{ part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
    [{ slot: 0, space: space(2, 30, 0, 0, [0], 1) }], { maxRandom: 0.4 }), links: m.links };
  },
};

// ======================= Up and Away: buttons and ropes =======================

export const HAMSTER_FAMILIES: Family[] = [bowlRoute];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
