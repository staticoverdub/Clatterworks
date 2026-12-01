// Brain Busters: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, hamsterMachine, mirror, pinsAbove, plank, space, wall, type Family } from './families.ts';

const doubleBank: Family = {
  id: 'bank-shot', set: 'advanced', count: 5, seed0: 10000,
  titles: ['Bank Shot', 'Double Boing', 'Two Walls', 'Trick Shot', 'Ricochet', 'Ping Ping'],
  lessons: [
    { word: 'Angles', text: 'Two bounces! Each plank turned the ball a new way. Pool players call this a bank shot: they plan the angles before they hit.' },
    { word: 'Energy', text: 'A bouncing ball never goes quite as high as where it started. A little of its energy turns into sound and heat each bounce.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 8), by = R.int(30, 34);
    const wx1 = R.int(15, 20), wh1 = R.int(6, 9);
    const wx2 = wx1 + R.int(16, 22), wh2 = R.int(7, 11);
    if (wx2 > 50) return null;
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      wall('wall1', wx1, 0, wh1),
      wall('wall2', wx2, 0, wh2),
      goal(wx2 + 2, 0, 62 - wx2, 10, 'ball'),
    ];
    if (R.chance(0.6)) parts.push(plank('roof', (wx1 + wx2) / 2, Math.max(wh1, wh2) + R.int(9, 12), wx2 - wx1 - 4, 0));
    const c = cand(`bank-shot-${seed}`, 'advanced', 'Two walls! Use both planks to bounce the rubber ball over one wall, then the other.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([6, 8]) }, count: 2 }],
      [
        { slot: 0, space: space(2, wx1 - 3, 2, by - 4, [20, 21, 22, 23, 1, 2]), hint: { x: bx + 2, y: by - 10, rot: 22 } },
        { slot: 0, space: space(wx1 + 3, wx2 - 3, 1, 12, [20, 21, 22, 23, 1, 2, 3]), hint: { x: (wx1 + wx2) >> 1, y: 3, rot: 22 } },
      ], { maxRandom: 0.08, sample: 2500 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const snipToss: Family = {
  id: 'snip-toss', set: 'advanced', count: 5, seed0: 10500,
  titles: ['Drop and Toss', 'Snip, Thud, Whee!', 'Domino Effect', 'Long Story', 'The Relay', 'Ball Drop'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, button, scissors, bowling ball, seesaw, crate! Each part passed its push to the next. That\'s a chain reaction.' },
    { word: 'Lever', text: 'A seesaw is a lever. Push the short side down a little, and the long side swings up a lot, and fast!' },
  ],
  make(seed) {
    const R = rng(seed);
    // A bowling ball hangs over the short end of a seesaw; cutting its rope tosses the star crate onto the shelf.
    const px = R.int(28, 34), len = R.pick([10, 11, 12]), pivot = 3;
    const cx = px + len - pivot - 2;
    const cy = Math.ceil(3 - (cx - px) * 0.2588 / 0.9659 + 0.42 + 1.6);
    const sh = R.int(12, 18), shLen = R.int(14, 18);
    const hx = px - 2;
    const bx = R.int(40, 48), by = R.int(30, 34);
    const btx = R.int(52, 57);
    const c = cand(`snip-toss-${seed}`, 'advanced', 'Press the button to drop the heavy ball on the seesaw, and toss the star crate up onto the shelf!', [
      { id: 'saw', type: 'seesaw', x: px, y: 3, len, pivot },
      { id: 'star', type: 'crate', x: cx, y: cy, star: true },
      plank('shelf', shLen / 2, sh, shLen, 0),
      wall('lip', shLen - 1, sh + 1, 3),
      goal(0, sh + 1, shLen - 2, 8, 'star'),
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'heavy', type: 'ball', x: hx, y: R.int(16, 22), kind: 'bowling' },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', Math.min(btx + 4, 62), 0, 4),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12]) }, count: 1 }],
    [{ slot: 0, space: space(36, btx + 2, 3, by - 3, [21, 22, 23, 20]) }], { maxRandom: 0.4 }); // the long chain is the puzzle
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'heavy', cutBy: 'button' }];
    return c;
  },
};

const bounceBowl: Family = {
  id: 'predict', set: 'advanced', count: 3, seed0: 11000,
  titles: ['Guess Where', 'Landing Zone', 'Called It', 'Prediction', 'Bullseye'],
  lessons: [
    { word: 'Prediction', text: 'You had to guess where the ball would land before you put the bowl down. Scientists call a careful guess a prediction.' },
    { word: 'Trigger', text: 'The ball landing in the bowl woke the hamster, and the hamster ran the whole machine. A tiny trigger can start something big!' },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const bx = R.int(3, 7), by = R.int(30, 34);
    const wx = R.int(13, 18), wh = R.int(5, 8);
    return {
      ...cand(`predict-${seed}`, 'advanced', 'Send the ball over the wall, and put the snack bowl right where it lands to wake the hamster.', [
        { id: 'ball', type: 'ball', x: bx, y: by, kind: R.pick(['bowling', 'bowling', 'rubber'] as const) },
        wall('wall', wx, 0, wh),
        ...m.parts,
      ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12]) }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(2, wx - 3, 3, by - 4, [20, 21, 22, 23]), hint: { x: bx + 3, y: by - 8, rot: 22 } },
        { slot: 1, space: space(wx + 3, 30, 0, 0, [0], 1), hint: { x: wx + 8, y: 0, rot: 0 } },
      ], { maxRandom: 0.08, sample: 2500 }),
      links: m.links,
    };
  },
};

const dominoRelay: Family = {
  id: 'domino-relay', set: 'advanced', count: 3, seed0: 11500,
  titles: ['Broken Chain', 'Start and Fix', 'Two Jobs', 'Mend the Line', 'Restart'],
  lessons: [
    { word: 'Chain reaction', text: 'A chain reaction only works if every link is there. Your dominoes filled the gaps, so the push could keep going.' },
    { word: 'Machines', text: 'Every part of a machine has to work, or the whole thing stops. You fixed the start and the middle!' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(8, 14);
    const x0 = R.int(14, 20);
    const n1 = R.int(3, 4), g = R.int(3, 4), n2 = R.int(3, 5);
    const d1 = x0 + 6, d2 = d1 + n1 + g, last = d2 + n2 - 1, starX = last + 2, end = starX + 0.5;
    if (end > 54) return null;
    const bx = R.int(3, x0 - 3), by = R.int(29, 34);
    const c = cand(`domino-relay-${seed}`, 'advanced', 'Two jobs: fill the gap in the dominoes, then start the chain with the ball!', [
      plank('shelf', x0 + (end - x0) / 2, sh, end - x0, 0),
      { id: 'row1', type: 'dominoes', x: d1, y: sh + 1, n: n1 },
      { id: 'row2', type: 'dominoes', x: d2, y: sh + 1, n: n2 },
      { id: 'star', type: 'ball', x: starX, y: sh + 2, kind: 'rubber' },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: R.pick(['marble', 'rubber'] as const) },
      goal(Math.floor(end) - 1, 0, 10, 6, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }, { part: { type: 'dominoes', n: g }, count: 1 }],
    [
      { slot: 0, space: space(2, d1, sh + 3, by - 3, [21, 22, 23, 20]), hint: { x: bx + 4, y: by - 8, rot: 22 } },
      { slot: 1, space: space(d1 + n1 - 1, d2 - 1, sh + 1, sh + 1, [0], 1), hint: { x: d1 + n1, y: sh + 1, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0.4, sample: 2500 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const balloonZigzag: Family = {
  id: 'zigzag', set: 'advanced', count: 3, seed0: 12000,
  titles: ['Zig Zag Sky', 'Balloon Maze', 'Up and Around', 'Threading', 'Escape Route'],
  lessons: [
    { word: 'Buoyancy', text: 'The balloon always wants to go up. Your planks didn\'t fight that push, they just pointed it the right way.' },
    { word: 'Upside-down ramp', text: 'A balloon rolls UP a ramp, the way a ball rolls down one. Your plank was a ramp for something that falls upward!' },
  ],
  make(seed) {
    const R = rng(seed);
    const re = R.int(38, 46), rl = R.int(12, 16), ry = R.int(14, 18);
    const bx = re - R.int(4, Math.floor(rl / 2));
    const c = cand(`zigzag-${seed}`, 'advanced', 'The balloon is stuck under the roof, and the ceiling is full of pins! Use two planks to steer it to the star.', [
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 5), colour: R.int(0, 3) },
      plank('roof', re - rl / 2, ry, rl, 0),
      ...pinsAbove(1, 52),
      goal(55, 26, 9, 10, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: 10 }, count: 2 }],
    [
      { slot: 0, space: space(re - rl, re + 2, 6, ry - 2, [1, 2, 3]), hint: { x: re - 2, y: ry - 4, rot: 2 } },
      { slot: 0, space: space(re, 60, ry + 2, 32, [1, 2, 3]), hint: { x: re + 6, y: ry + 8, rot: 2 } },
    ], { maxRandom: 0.08, sample: 2500 });
    return c;
  },
};

const switchGust: Family = {
  id: 'switch-gust', set: 'advanced', count: 5, seed0: 12500,
  titles: ['Remote Breeze', 'Switch and Float', 'Air Lift', 'Push Button Sky', 'The Long Way Up'],
  lessons: [
    { word: 'Switch', text: 'The button was a switch: when the ball pressed it, the fan turned on. Switches let one thing start another, far away.' },
    { word: 'Two pushes', text: 'The air pushed the balloon up, and the fan pushed it sideways. Two pushes at once sent it out from under the roof.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 8), by = R.int(29, 33);
    const btx = R.int(16, 22);
    const bx2 = R.int(38, 46), rh = R.int(10, 13), rl = R.pick([12, 14]);
    const c = cand(`switch-gust-${seed}`, 'advanced', 'The button switches the fan on. Roll the ball onto the button, and put the fan where it will blow the balloon free!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'star', type: 'balloon', x: bx2, y: R.int(3, 5), colour: R.int(0, 3) },
      plank('roof', bx2, rh, rl, 0),
      ...pinsAbove(1, bx2 - rl / 2 - 2),
      goal(bx2 + rl / 2 + 1, 26, 63 - bx2 - rl / 2, 10, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: 14 }, count: 1 }, { part: { type: 'fan', dir: 1, startBy: 'button' }, count: 1 }],
    [
      { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23]), hint: { x: bx + 5, y: by - 8, rot: 22 } },
      { slot: 1, space: space(bx2 - rl / 2 - 8, bx2, 2, rh - 1, [0], 1), hint: { x: bx2 - rl / 2 - 3, y: rh - 3, rot: 0 } },
    ], { maxRandom: 0.08, sample: 2500 });
    return c;
  },
};

export const ADVANCED_FAMILIES: Family[] = [doubleBank, snipToss, bounceBowl, dominoRelay, balloonZigzag, switchGust];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
