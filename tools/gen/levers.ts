// Tip and Toss: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
// A seesaw's origin is its pivot, 3 cells above the floor; `pivot` cells from the beam's left end; it tips
// at most 15° each way and rests with its long arm down. In the bin, placement rot 12 = flipped.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, catapultScene, goal, mirror, plank, space, wall, type Family } from './families.ts';

type WithSwap = Candidate & { wrongSwap?: [number, number] };

/** Where a crate rests on the long (right) arm of a seesaw at (px, 3), `d` cells right of the pivot. */
const onArm = (d: number) => Math.ceil(3 - d * 0.2588 / 0.9659 + 0.42 + 1.6);

/** The star's shelf, top left: a shelf with a lip, and the goal over it. */
function starShelf(sh: number, x0: number, len: number, h = 8): PartDef[] {
  return [
    plank('shelf', x0 + len / 2, sh, len, 0),
    wall('lip', x0 + len - 1, sh + 1, 3),
    goal(x0, sh + 1, len - 2, h, 'star'),
  ];
}

// 5.1 Toss (kept, trimmed): drop the heavy ball on the short end; the crate flies up onto the shelf.
// Its plus-one (the seesaw is placed too, and flipped) is the next concept, Which End?
const toss: Family = {
  id: 'toss', set: 'levers', count: 2, seed0: 150000,
  titles: ['Toss', 'Up She Goes'],
  lessons: [{
    word: 'Lever', text: 'A seesaw is a lever. Push the short side down a little, and the long side swings up a lot, and fast!',
    quiz: { q: 'Where should the heavy thing land to toss the crate?', a: ['The short end', 'The long end', 'The middle'] },
  }],
  make(seed) {
    const R = rng(seed);
    const s = catapultScene(R);
    const sh = R.int(10, 20), shx0 = R.int(0, 6), shLen = R.int(14, 20);
    const parts: PartDef[] = [
      { id: 'saw', type: 'seesaw', x: s.px, y: 3, len: s.len, pivot: s.pivot },
      { id: 'star', type: 'crate', x: s.ball.x, y: s.ball.y, star: true },
      ...starShelf(sh, shx0, shLen),
    ];
    const c: WithSwap = cand(`toss-${seed}`, 'levers', 'Drop something heavy on the short end of the seesaw to toss the star crate up onto the shelf!', parts,
      [{ part: { type: 'ball', kind: 'bowling' }, count: 1 }, { part: { type: 'ball', kind: 'marble' }, count: 1 }],
      [{ slot: 0, space: space(s.px - 6, s.px + 2, 8, 34, [0], 1) }]);
    c.wrongSwap = [0, 1];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 5.2 Which End? (Toss's plus-one): the bin's seesaw has its long arm on the wrong side; flip it, put it under the crate, and drop the ball.
const whichEnd: Family = {
  id: 'which-end', set: 'levers', count: 2, seed0: 150100,
  titles: ['Which End?', 'Flip the Seesaw'],
  lessons: [{
    word: 'Long arm', text: 'When the short end goes down a little, the long end goes up a lot, and fast. That speed is what throws the crate.',
    quiz: { q: 'The short end goes down a little. What does the long end do?', a: ['Goes up a lot', 'Goes down too', 'Stays still'] },
  }],
  make(seed) {
    const R = rng(seed);
    const s = catapultScene(R);
    const px = s.px;
    const sh = R.int(10, 20), shx0 = R.int(0, 6), shLen = R.int(14, 20);
    const parts: PartDef[] = [
      { id: 'star', type: 'crate', x: s.ball.x, y: s.ball.y, star: true },
      ...starShelf(sh, shx0, shLen),
    ];
    // the box's seesaw has its long arm on the LEFT: it must be flipped, so the crate sits on the long arm
    const c: WithSwap = cand(`which-end-${seed}`, 'levers', 'Build a catapult! Put the seesaw under the crate, with the crate on the LONG end. Flip it if you need to! Then drop the ball on the short end.', parts,
      [{ part: { type: 'seesaw', len: s.len, pivot: s.len - s.pivot }, count: 1 }, { part: { type: 'ball', kind: 'bowling' }, count: 1 }],
      [
        { slot: 0, space: space(px - 6, px + 6, 3, 3, [12, 0], 1), hint: { x: px, y: 3, rot: 12 } },
        { slot: 1, space: space(px - 6, px + 2, 8, 34, [0], 1), hint: { x: px - 2, y: 22, rot: 0 } },
      ], { maxRandom: 0.1, minNudge: 0.6 }); // a seesaw moved a cell catches the crate somewhere else on its arm
    c.wrong = [[{ slot: 0, x: px, y: 3, rot: 0, n: 0 }, { slot: 1, x: px - 2, y: 22, rot: 0, n: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 5.5 Toss to the Hamster: the seesaw flicks a marble snack over a wall in an arc; the bowl must wait where it
// comes down. The bowl wakes the hamster, whose winch lifts the star.
const tossHamster: Family = {
  id: 'toss-hamster', set: 'levers', count: 2, seed0: 150400,
  titles: ['Toss to the Hamster', 'Snack Catapult'],
  lessons: [{
    word: 'Arc', text: 'Anything thrown flies in a curved path called an arc. It goes up, slows down, then gravity pulls it back down.',
    quiz: { q: 'What is the curved path of a thrown ball called?', a: ['An arc', 'A circle', 'A line'] },
  }],
  make(seed) {
    const R = rng(seed);
    const px = R.int(38, 44), len = R.pick([11, 12]), pivot = 3, arm = len - pivot;
    const mx = px + arm - 1.5;
    const wx = px - R.int(7, 10), wh = R.int(5, 8);
    const hx = 5, wnx = 14;

    const parts: PartDef[] = [
      { id: 'saw', type: 'seesaw', x: px, y: 3, len, pivot },
      { id: 'snack', type: 'ball', x: mx, y: onArm(arm - 1.5) - 0.8, kind: 'marble' },
      wall('wall', wx, 0, wh),
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      { id: 'winch', type: 'winch', x: wnx, y: 33 },
      { id: 'star', type: 'crate', x: wnx - 1, y: 1, star: true },
      goal(wnx - 3.5, 20, 5, 8, 'star'),
    ];
    const c: WithSwap = cand(`toss-hamster-${seed}`, 'levers', 'Snack time! Drop the heavy ball on the seesaw to toss the marble over the wall. Put the bowl where it lands, and the hamster will wake up and lift the star.', parts,
      [{ part: { type: 'ball', kind: 'bowling' }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(px - 6, px + 2, 8, 30, [0], 1), hint: { x: px - 2, y: 18, rot: 0 } },
        { slot: 1, space: space(wnx + 2, wx - 3, 0, 0, [0], 1), hint: { x: wx - 8, y: 0, rot: 0 } },
      ], { maxRandom: 0.1, sample: 400, minNudge: 0.6 }); // press Go once to see where the snack lands
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 4 },
    ];
    return c;
  },
};

// 5.8 Trapdoor Toss: drop the crate down the chimney onto the button; the button opens a trapdoor way up high,
// and the bowling ball on it falls a long way onto the seesaw the player has put under it.
const trapdoorToss: Family = {
  id: 'trapdoor-toss', set: 'levers', count: 2, seed0: 150700,
  titles: ['Trapdoor Toss', 'Long Drop'],
  lessons: [{
    word: 'Falling faster', text: 'The longer something falls, the faster it goes. The bowling ball fell from very high, so it hit the seesaw really hard.',
    quiz: { q: 'Something falls from very high. How does it land?', a: ['Fast and hard', 'Slow and soft', 'It floats down'] },
  }],
  make(seed) {
    const R = rng(seed);
    const px = R.int(28, 36), len = R.pick([11, 12]), pivot = 3, arm = len - pivot;
    const cx = px + arm - 2;
    const dy = R.int(24, 28), hx = px - 6; // the door's hinge; the ball sits over px - 2
    const chx = px + arm + R.int(5, 9), sh = R.int(15, 20), shx0 = R.int(0, 3), shLen = px - 5 - shx0;
    // the chimney stands beyond the seesaw's long end, from the floor up to `top`
    if (chx > 58) return null;
    const top = R.int(10, 14);
    const parts: PartDef[] = [
      { id: 'star', type: 'crate', x: cx, y: onArm(arm - 2), star: true },
      { id: 'door', type: 'flapdoor', x: hx, y: dy, len: 6, rot: 0, openBy: 'button' },
      { id: 'drop', type: 'ball', x: hx + 4, y: dy + 1.9, kind: 'bowling' },
      wall('stopper', hx + 6.8, dy + 0.4, 3),
      ...starShelf(sh, shx0, shLen, Math.min(8, dy - sh - 4)),
      { id: 'button', type: 'button', x: chx, y: 0 },
      wall('chimL', chx - 2.4, 0, top),
      wall('chimR', chx + 2.4, 0, top),
    ];
    const c: WithSwap = cand(`trapdoor-toss-${seed}`, 'levers', 'Drop the crate down the chimney onto the button. It opens the trapdoor way up high! Put the seesaw where the bowling ball will land.', parts,
      [{ part: { type: 'crate' }, count: 1 }, { part: { type: 'seesaw', len, pivot }, count: 1 }],
      [
        { slot: 0, space: space(chx - 8, chx + 8, top + 1, top + 10, [0], 1), hint: { x: chx, y: top + 3, rot: 0 } },
        { slot: 1, space: space(px - 6, px + 6, 3, 3, [0], 1), hint: { x: px, y: 3, rot: 0 } },
      ], { maxRandom: 0.1, sample: 400, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 5.3 Tipping Bridge: a seesaw on a post is a bridge that tips. The ball races down onto it, rolls past the pivot,
// and its weight tips the far end down toward the low shelf; the plank closes the last gap. (Either way round works:
// a fast heavy ball always tips it, so the flip from the design was dropped.)
const tippingBridge: Family = {
  id: 'tipping-bridge', set: 'levers', count: 2, seed0: 150200,
  titles: ['Tipping Bridge', 'Tilt-a-Bridge'],
  lessons: [{
    word: 'Balance point', text: 'A seesaw tips toward the heavier side. When the ball rolled past the middle, it made the other side heavier, so the seesaw tipped.',
    quiz: { q: 'Which way does a seesaw tip?', a: ['Toward the heavier side', 'Toward the lighter side', 'It never tips'] },
  }],
  make(seed) {
    const R = rng(seed);
    const len = 14, longA = 8, shortA = len - longA;
    const py = R.int(9, 12), a = R.int(10, 16);
    const px = a + shortA + 0.5;
    const hs = py + shortA * 0.2588 + 0.4; // the high shelf's top meets the beam's raised (short) end
    const g = R.int(4, 6), lx0 = Math.round(px + longA + g), hl = py - R.int(0, 1); // a step UP from the tipped end
    const parts: PartDef[] = [
      plank('high', a / 2 + 0.5, hs - 0.4 + (a / 2 - 0.5) * 0.577, (a - 1) / 0.866, 22),
      { id: 'ball', type: 'ball', x: 3, y: hs + (a - 3) * 0.577 + 2, kind: 'bowling' },
      wall('post', Math.round(px), 0, py - 3.1),
      plank('low', (lx0 + 64) / 2, hl, 64 - lx0, 0),
      goal(lx0 + 4, hl + 0.5, 60 - lx0 - 4, 6, 'ball'),
    ];
    const c: WithSwap = cand(`tipping-bridge-${seed}`, 'levers', 'Make a bridge that tips! Stand the seesaw on the post: the ball rolls across and tips it down. Then lay the plank across the last gap.', parts,
      [{ part: { type: 'seesaw', len, pivot: longA }, count: 1 }, { part: { type: 'plank', rot: 0, len: 8 }, count: 1 }],
      [
        { slot: 0, space: space(Math.round(px) - 4, Math.round(px) + 4, py, py, [12, 0], 1), hint: { x: Math.round(px), y: py, rot: 12 } },
        { slot: 1, space: space(lx0 - 8, lx0 + 2, hl - 2, hl + 4, [0, 22, 23, 1], 1), hint: { x: lx0 - 2, y: hl + 1, rot: 23 } },
      ], { maxRandom: 0.15, sample: 400, minNudge: 0.5 }); // a seesaw lifted a cell off its post misses the shelf (counts as a nudge)
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 5.7 Lift the Barrier: the seesaw's long end rests down across a lane and blocks the star ball. Roll the
// bowling ball onto the short end (the plank is its ramp): down goes the short end, up goes the barrier.
const liftBarrier: Family = {
  id: 'lift-barrier', set: 'levers', count: 2, seed0: 150600,
  titles: ['Lift the Barrier', 'Up Goes the Gate'],
  lessons: [{
    word: 'Lever', text: 'A lever turns a push down on one end into a lift up on the other end. Push here, and up goes something over there!',
    quiz: { q: 'Push one end of a lever down. What does the other end do?', a: ['Goes up', 'Goes down', 'Falls off'] },
  }],
  make(seed) {
    const R = rng(seed);
    const len = 14, shortA = 5, longA = len - shortA;
    const px = R.int(22, 34), py = R.int(9, 13);
    const endY = py - longA * 0.2588; // the long end, resting down
    const lane = endY - 0.8; // lane top: too small a gap under the end for the ball
    const hs = py + R.int(7, 12), hx1 = px - R.int(13, 16);
    const parts: PartDef[] = [
      { id: 'saw', type: 'seesaw', x: px, y: py, len, pivot: shortA },
      wall('post', px, 0, py - 3.1),
      wall('stop', px - shortA - 0.9, py - 1.5, 3.5),
      plank('lane', px + longA, lane - 0.4, 14, 1),
      { id: 'star', type: 'ball', x: px + longA + 5, y: lane + 1.6 + 5 * 0.27, kind: 'rubber' },
      goal(px + 2, lane - 2.5, 5, 4, 'star'),
      plank('high', hx1 / 2, hs, hx1, 23),
      { id: 'ball', type: 'ball', x: 3, y: hs + (hx1 / 2 - 3) * 0.27 + 2, kind: 'bowling' },
    ];
    const c: WithSwap = cand(`lift-barrier-${seed}`, 'levers', 'The seesaw is blocking the star ball! Use the plank to roll the bowling ball onto the short end. Push one end down, and the other end lifts up.', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [{ slot: 0, space: space(hx1 - 2, px - 2, py, hs, [20, 21, 22, 23], 1), hint: { x: hx1 + 3, y: hs - 4, rot: 22 } }], { maxRandom: 0.15, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const LEVERS_FAMILIES: Family[] = [toss, whichEnd, liftBarrier, tippingBridge, tossHamster, trapdoorToss];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
