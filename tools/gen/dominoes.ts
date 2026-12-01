// Domino Alley: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, dominoShelf, goal, mirror, plank, space, type Family } from './families.ts';

const dominoStart: Family = {
  id: 'topple', set: 'dominoes', count: 7, seed0: 6000,
  titles: ['Topple', 'Knock Knock', 'Domino Day', 'Tip Tip Tip', 'Fall in Line', 'Clickety-Clack', 'One Push', 'All Fall Down', 'Toppling Time'],
  lessons: [
    { word: 'Chain reaction', text: 'Each domino knocked over the next one. One push at the start traveled all the way down the line!' },
    { word: 'Balance', text: 'A domino is tall and thin, so it is easy to tip. Once its middle leans past its bottom edge, over it goes!' },
    { word: 'Energy', text: 'Every falling domino passes its energy on to the next, like a whisper passed down a line of friends.' },
  ],
  make(seed) {
    const R = rng(seed);
    const d = dominoShelf(R);
    const shelfLen = d.shelfEnd - d.x0;
    const bx = R.int(3, d.x0 - 2), by = R.int(28, 34);
    const c = cand(`topple-${seed}`, 'dominoes', 'Start the chain reaction! Get the bowling ball rolling into the first domino.', [
      plank('shelf', d.x0 + shelfLen / 2, d.sh, shelfLen, 0),
      { id: 'row', type: 'dominoes', x: d.dx, y: d.sh + 1, n: d.n },
      { id: 'star', type: 'ball', x: d.starX, y: d.sh + 2, kind: 'rubber' },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      goal(Math.floor(d.shelfEnd) - 1, 0, 10, 6, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
    [{ slot: 0, space: space(2, d.dx, d.sh + 3, by - 3, [21, 22, 23, 20]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const dominoGap: Family = {
  id: 'mind-the-dominoes', set: 'dominoes', count: 6, seed0: 6500,
  titles: ['Fill the Gaps', 'Missing Pieces', 'Bridge the Line', 'Keep It Going', 'Gap Toothed', 'Plug the Holes', 'Next in Line'],
  lessons: [
    { word: 'Chain reaction', text: 'A chain reaction only works if every link is there. Your dominoes filled the gaps, so the push could keep going.' },
    { word: 'Spacing', text: 'Dominoes must be close enough that each one reaches the next as it falls. Too far apart, and the chain stops.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(6, 14);
    const x0 = R.int(3, 8);
    const n1 = R.int(3, 5), g1 = R.int(3, 5), n2 = R.int(3, 4), g2 = R.int(3, 5), n3 = R.int(3, 4);
    const d1 = x0 + 6, d2 = d1 + n1 + g1, d3 = d2 + n2 + g2;
    const last = d3 + n3 - 1, starX = last + 2, end = starX + 0.5;
    if (end > 56) return null;
    const len = end - x0;
    const c = cand(`mind-the-dominoes-${seed}`, 'dominoes', 'There are gaps in the dominoes! Put in the missing ones so the chain keeps going.', [
      plank('shelf', x0 + len / 2, sh, len, 0),
      { id: 'pusher', type: 'ball', x: x0 + 2, y: sh + 1, kind: 'marble', vx: 2 }, // light: it starts the chain but can't roll on through it
      { id: 'row1', type: 'dominoes', x: d1, y: sh + 1, n: n1 },
      { id: 'row2', type: 'dominoes', x: d2, y: sh + 1, n: n2 },
      { id: 'row3', type: 'dominoes', x: d3, y: sh + 1, n: n3 },
      { id: 'star', type: 'ball', x: starX, y: sh + 2, kind: 'rubber' },
      goal(Math.floor(end) - 1, 0, 10, 6, 'star'),
    ], [{ part: { type: 'dominoes', n: g1 }, count: 1 }, { part: { type: 'dominoes', n: g2 }, count: 1 }],
    [
      // dominoes stand on the shelf, so the search stays on the shelf's row
      { slot: 0, space: space(d1 + n1 - 1, d2 - 1, sh + 1, sh + 1, [0], 1), hint: { x: d1 + n1, y: sh + 1, rot: 0 } },
      { slot: 1, space: space(d2 + n2 - 1, d3 - 1, sh + 1, sh + 1, [0], 1), hint: { x: d2 + n2, y: sh + 1, rot: 0 } },
    ], { maxRandom: 1, minNudge: 0.3 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Balloon Sky =======================

export const DOMINOES_FAMILIES: Family[] = [dominoStart, dominoGap];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
