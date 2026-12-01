// Tip and Toss: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, catapultScene, goal, mirror, plank, space, wall, type Family } from './families.ts';

const catapult: Family = {
  id: 'toss', set: 'levers', count: 13, seed0: 5000,
  titles: ['Catapult', 'Toss It', 'Flip Flop', 'Launch Pad', 'See-Saw Shot', 'Up She Goes', 'Lever Launch', 'Fling', 'Sky Toss', 'Pop Up', 'Tip Top', 'Whee!', 'Yeet', 'Moon Shot', 'Tossed Salad'],
  lessons: [
    { word: 'Lever', text: 'A seesaw is a lever. Push the short side down a little, and the long side swings up a lot, and fast!' },
    { word: 'Leverage', text: 'The crate sat far from the pivot, so it went up much faster than the short end came down. That\'s leverage.' },
    { word: 'Mass', text: 'The heavy ball landing on the short side gave the seesaw a big push. A marble is too light to toss anything.' },
    { word: 'Pivot', text: 'The seesaw turns around its pivot, the pin in the middle of the stand. One side goes down, so the other side goes up.' },
  ],
  make(seed) {
    const R = rng(seed);
    const s = catapultScene(R);
    const sh = R.int(10, 20), shx0 = R.int(0, 6), shLen = R.int(14, 20);
    const parts: PartDef[] = [
      { id: 'saw', type: 'seesaw', x: s.px, y: 3, len: s.len, pivot: s.pivot },
      { id: 'star', type: 'crate', x: s.ball.x, y: s.ball.y, star: true },
      plank('shelf', shx0 + shLen / 2, sh, shLen, 0),
      wall('lip', shx0 + shLen - 1, sh + 1, 3),
      goal(shx0, sh + 1, shLen - 2, 8, 'star'),
    ];
    let c: Candidate;
    if (R.chance(0.55)) {
      c = cand(`toss-${seed}`, 'levers', 'Drop something heavy on the short end of the seesaw to toss the star crate up onto the shelf!', parts,
        [{ part: { type: 'ball', kind: 'bowling' }, count: 1 }, { part: { type: 'ball', kind: 'marble' }, count: 1 }],
        [{ slot: 0, space: space(s.px - 6, s.px + 2, 8, 34, [0], 1) }]);
      c.wrong = []; // filled in after the search (the marble at the bowling ball's spot) — see judge
      (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [0, 1];
    } else {
      parts.push({ id: 'drop', type: 'ball', x: R.int(4, s.px - 4), y: R.int(30, 34), kind: 'bowling' });
      c = cand(`toss-${seed}`, 'levers', 'Use the plank to roll the bowling ball onto the short end of the seesaw. Up goes the crate!', parts,
        [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
        [{ slot: 0, space: space(2, s.px + 2, 6, 30, [21, 22, 23, 1, 2, 3]) }]);
    }
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Domino Alley =======================

export const LEVERS_FAMILIES: Family[] = [catapult];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
