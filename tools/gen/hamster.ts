// Hamster House: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
// Hamsters always run clockwise (a belted conveyor's top moves right), so these rooms are never mirrored.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, hamsterMachine, goal, plank, space, wall, type Family } from './families.ts';

// 2.4 Snack Time (kept, trimmed): version 1 steers the ball into a fixed bowl with a plank; version 2 (odd seeds)
// also places the bowl: the ball would stop on a table, so the plank tips it off and the bowl goes where it lands.
const snackTime: Family = {
  id: 'snack-time', set: 'hamster', count: 2, seed0: 110000,
  titles: ['Snack Time', 'Breakfast Run'],
  lessons: [
    { word: 'Trigger', text: 'The ball landing in the bowl woke the hamster, and the hamster ran the whole machine. A tiny trigger can start something big!', quiz: { q: 'A small push that starts something bigger is called a…', a: ['Trigger', 'Pulley', 'Belt'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const bx = R.int(4, 12), by = R.int(28, 33);
    const kind = R.pick(['bowling', 'rubber'] as const);
    if (seed % 2 === 0) {
      const bowlx = R.int(Math.min(bx + 8, 26), 27);
      return { ...cand(`snack-time-${seed}`, 'hamster', 'The hamster wakes up when a snack lands in its bowl. Steer the ball into the bowl!', [
        { id: 'ball', type: 'ball', x: bx, y: by, kind },
        { id: 'bowl', type: 'bowl', x: bowlx, y: 0 },
        ...m.parts,
      ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
      [{ slot: 0, space: space(2, 32, 4, by - 3, [21, 22, 23, 20]) }]), links: m.links };
    }
    // The ball drops onto a table and would just sit there: tip it off with the plank, and catch it with the bowl.
    const ty = R.int(8, 14), tx0 = Math.max(1, bx - 5), tx1 = bx + R.int(5, 7);
    return { ...cand(`snack-time-${seed}`, 'hamster', 'The ball will just sit on the table! Use the plank to send it off the edge, and put the bowl where it falls.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind },
      plank('table', (tx0 + tx1) / 2, ty, tx1 - tx0, 0),
      ...m.parts,
    ], [{ part: { type: 'plank', rot: 0, len: 10 }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
    [
      { slot: 0, space: space(2, 30, ty + 3, by - 3, [21, 22, 23]), hint: { x: bx + 4, y: ty + 5, rot: 22 } },
      { slot: 1, space: space(tx1, 32, 0, 0, [0], 1), hint: { x: tx1 + 4, y: 0, rot: 0 } },
    ], { maxRandom: 0.15, sample: 200 }), links: m.links };
  },
};

// 2.5 Hamster Lift (introduces the Winch): a marble drops from a hopper and is thrown sideways by a slanted shelf;
// the player's bowl catches it, the hamster wakes, and its belt turns the winch, which winds the star up high.
const hamsterLift: Family = {
  id: 'hamster-lift', set: 'hamster', count: 2, seed0: 110100,
  titles: ['Hamster Lift', 'Going Up!'],
  lessons: [
    { word: 'Winch', text: 'A winch is a drum that winds up a rope. Each turn pulls in a bit more rope, and whatever is tied on goes up.', quiz: { q: 'What does a winch do with its rope?', a: ['Winds it up', 'Cuts it', 'Ties a bow'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const mx = R.int(6, 14);
    const left = R.chance(0.5); // which way the slanted shelf throws the marble
    const sy = R.int(16, 22);
    const hx = R.int(30, 36);
    const wx = R.int(48, 56), star = R.pick(['crate', 'weight'] as const);
    const parts: PartDef[] = [
      wall('hopL', mx - 1.2, 30, 5), wall('hopR', mx + 1.2, 30, 5),
      { id: 'marble', type: 'ball', x: mx, y: 31, kind: 'marble' },
      plank('deflect', mx + (left ? -1.5 : 1.5), sy, 5, left ? 3 : 21),
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      { id: 'winch', type: 'winch', x: wx, y: 33 },
      star === 'crate' ? { id: 'star', type: 'crate', x: wx - 0.8, y: 1, star: true } : { id: 'star', type: 'weight', x: wx - 0.8, y: 1.05 },
      goal(wx - 4, 24, 7, 7, 'star'),
    ];
    if (left && mx < 9) return null;
    const c = cand(`hamster-lift-${seed}`, 'hamster', 'The winch winds up its rope when the hamster runs. Catch the falling snack in the bowl to wake the hamster and lift the star!', parts,
      [{ part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [{ slot: 0, space: space(2, hx - 4, 0, 0, [0], 1), hint: { x: mx + (left ? -5 : 5), y: 0, rot: 0 } }], { maxRandom: 0.3 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 3 },
    ];
    return c;
  },
};

// 2.6 Back and Forth: the hamster runs the top conveyor, which carries the star right and drops it off the end. A gear
// meshed with the top conveyor turns the other way and runs the lower conveyor backwards: the player's chute drops the
// star onto it, and it rides all the way back left to the goal.
const backAndForth: Family = {
  id: 'back-and-forth', set: 'hamster', count: 2, seed0: 110200,
  titles: ['Back and Forth', 'There and Back Again'],
  lessons: [
    { word: 'Gears', text: 'When two gears touch, their teeth push each other, so one turns one way and the other turns the opposite way. That made the lower belt run backwards!', quiz: { q: 'Two touching gears turn\u2026', a: ['Opposite ways', 'The same way', 'Not at all'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const yA = R.int(17, 20), aL = R.int(11, 14), LA = R.int(26, 32), aR = aL + LA;
    if (aR > 50) return null;
    const yB = R.int(7, 10), bL = R.int(6, 9), bR = aR + R.int(0, 1);
    const ys = yA + 5;
    const sx0 = R.int(18, 22), sy = Math.min(30, ys + R.int(6, 9));
    const parts: PartDef[] = [
      plank('hshelf', 7.5, ys, 15, 0),
      { id: 'hamster', type: 'hamster', x: 4.5, y: ys + 4.4, wakeBy: 'bowl' },
      plank('slide', sx0 + 5, sy, 10, 1),
      { id: 'ball', type: 'ball', x: sx0 + 8.5, y: sy + 2.8, kind: 'rubber' },
      { id: 'top', type: 'conveyor', x: aL, y: yA, len: LA },
      { id: 'gear', type: 'gear', x: aL, y: yA - 2 },
      { id: 'star', type: 'crate', x: aL + 4, y: yA + 1.8, star: true },
      { id: 'bottom', type: 'conveyor', x: bL, y: yB, len: bR - bL },
      goal(0, 0, bL - 1, 7, 'star'),
    ];
    const c = cand(`back-and-forth-${seed}`, 'hamster', 'Wake the hamster with the bowl. The top belt takes the star right, but the gear makes the bottom belt go backwards! Use the plank to drop the star onto it.', parts,
      [{ part: { type: 'bowl' }, count: 1, ids: ['bowl'] }, { part: { type: 'plank', rot: 0, len: 8 }, count: 1 }],
      [
        { slot: 0, space: space(9, 16, Math.ceil(ys + 0.4), Math.ceil(ys + 0.4), [0], 1), hint: { x: 13, y: Math.ceil(ys + 0.4), rot: 0 } },
        { slot: 1, space: space(bR - 6, aR + 8, yB + 2, yA, [1, 2, 3, 4, 21, 22]), hint: { x: aR + 4, y: Math.round((yA + yB) / 2), rot: 3 } },
      ], { maxRandom: 0.3, sample: 200 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'top' },
      { id: 'mesh', type: 'mesh', from: 'top', to: 'gear' },
      { id: 'belt2', type: 'belt', from: 'gear', to: 'bottom' },
    ];
    return c;
  },
};

// 2.7 Raise the Gate: a heavy stone hangs from a low winch across a sloping lane, and the bowling ball leans on it.
// The player's plank steers a rubber ball into the bowl; the hamster's winch lifts the stone, and gravity rolls the
// bowling ball down the lane to the star. (A stone, not a light weight: the leaning ball would push a weight aside.)
const raiseGate: Family = {
  id: 'raise-the-gate', set: 'hamster', count: 2, seed0: 110300,
  titles: ['Raise the Gate', 'Lift the Stone'],
  lessons: [
    { word: 'Clear the way', text: 'The bowling ball wanted to roll all along, because the slope pulled it. Lifting the stone didn\'t push it; it just let gravity do the work.', quiz: { q: 'What made the bowling ball roll once the stone lifted?', a: ['Gravity on the slope', 'The hamster pushed it', 'Magic'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const by = R.int(26, 30), sx1 = R.int(12, 14);
    const hx = R.int(24, 27);
    const l0 = R.int(32, 36), ly0 = R.int(7, 10);
    const run = 60 - l0, len = Math.round(run / 0.966), ly1 = ly0 - len * 0.259;
    if (ly1 < 1) return null;
    const surf = (x: number) => ly0 - (x - l0) * 0.268;
    const gx = l0 + R.int(5, 7), gy = surf(gx) + 0.45 + 1.45;
    const wy = Math.round(gy + R.int(6, 7));
    const parts: PartDef[] = [
      plank('slide', (1 + sx1) / 2, by - (sx1 - 1) * 0.289, Math.round((sx1 - 1) / 0.866), 22),
      { id: 'ball', type: 'ball', x: 2.4, y: by + 1.6, kind: 'rubber' },
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      plank('lane', (l0 + 60) / 2, (ly0 + ly1) / 2, len, 23),
      wall('laneEnd', l0 - 0.6, 0, ly0 + 2),
      { id: 'cargo', type: 'ball', x: gx - 2.95, y: surf(gx - 2.95) + 0.45 + 1.45, kind: 'bowling' },
      { id: 'winch', type: 'winch', x: gx + 0.8, y: wy },
      { id: 'stone', type: 'ball', x: gx, y: gy + 0.1, kind: 'boulder' },
      goal(58, 0, 6, 6, 'cargo'),
    ];
    const c = cand(`raise-the-gate-${seed}`, 'hamster', 'A big stone is in the bowling ball\'s way! The rubber ball flies too far: stop it with the plank so it drops into the bowl. The hamster turns the winch, and the winch lifts the stone.', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(sx1 + 2, hx - 4, 4, by + 2, [6, 5, 7, 4, 8]), hint: { x: sx1 + 8, y: Math.round(by / 2), rot: 6 } },
        { slot: 1, space: space(sx1, hx - 7, 0, 0, [0], 1), hint: { x: sx1 + 5, y: 0, rot: 0 } },
      ], { maxRandom: 0.15, sample: 300 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'stone', stop: 2, chain: true },
    ];
    return c;
  },
};

// 2.8 Bounce Snack: a rubber ball drops behind a wall; the player's tilted plank bounces it over, and the bowl must
// go where it lands (try it and watch first). The hamster then runs the conveyor that delivers the star.
const bounceSnack: Family = {
  id: 'bounce-snack', set: 'hamster', count: 2, seed0: 110400,
  titles: ['Bounce Snack', 'Boing, Crunch!'],
  lessons: [
    { word: 'Watch and learn', text: 'Engineers try things, watch what happens, and change one thing at a time. Watching where the ball landed told you where the bowl should go.', quiz: { q: 'What\'s a good way to find where the ball lands?', a: ['Try it and watch', 'Close your eyes', 'Ask the hamster'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const bx = R.int(4, 9), by = R.int(26, 33);
    const wx = R.int(15, 19), wh = R.int(5, 8);
    return { ...cand(`bounce-snack-${seed}`, 'hamster', 'The rubber ball drops behind the wall. Tilt the plank so it bounces over, then put the bowl where it lands!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      wall('wall', wx, 0, wh),
      ...m.parts,
    ], [{ part: { type: 'plank', rot: 0, len: 6 }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
    [
      { slot: 0, space: space(2, wx - 2, 2, by - 6, [1, 2, 3, 0, 23]), hint: { x: bx, y: R.int(6, 10), rot: 2 } },
      { slot: 1, space: space(wx + 3, 31, 0, 0, [0], 1), hint: { x: wx + 7, y: 0, rot: 0 } },
    ], { maxRandom: 0.15, sample: 400 }), links: m.links };
  },
};

// 2.9 Two Hamsters: hamster A's conveyor carries a rubber ball off its end; the player's plank steers it into bowl B,
// which wakes hamster B, whose winch lifts the star. Machine A's job is to start machine B.
const twoHamsters: Family = {
  id: 'two-hamsters', set: 'hamster', count: 2, seed0: 110500,
  titles: ['Two Hamsters', 'Pass It On'],
  lessons: [
    { word: 'Relay', text: 'Hamster A\'s job was to wake up hamster B. Big machines are made of small machines passing the job along, like runners in a relay race.', quiz: { q: 'What did hamster A\'s machine do?', a: ['Woke up hamster B', 'Lifted the star', 'Ate all the snacks'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const mx = R.int(3, 6), my = R.int(28, 32);
    const ax = R.int(25, 27);
    const bxH = R.int(48, 52), wx = R.int(59, 61);
    const cy = R.int(13, 16), cR = bxH + R.int(3, 5), clen = R.int(9, 11), cx = cR - clen;
    const parts: PartDef[] = [
      plank('slide', mx + 3, my - 1, 6, 23),
      { id: 'marble', type: 'ball', x: mx + 0.8, y: my + 0.5, kind: 'marble' },
      { id: 'hamA', type: 'hamster', x: ax, y: 4, wakeBy: 'bowlA' },
      { id: 'beltA', type: 'conveyor', x: cx, y: cy, len: clen },
      { id: 'rider', type: 'ball', x: cx + 4, y: cy + 2.1, kind: 'rubber' },
      { id: 'hamB', type: 'hamster', x: bxH, y: 4, wakeBy: 'bowlB' },
      { id: 'winch', type: 'winch', x: wx, y: 21 },
      plank('beam', wx, 23.4, 6, 0),
      { id: 'star', type: 'crate', x: wx - 0.8, y: 1, star: true },
      goal(wx - 4, 12, 7, 7, 'star'),
    ];
    const c = cand(`two-hamsters-${seed}`, 'hamster', 'Two hamsters! Wake the first one with a bowl. Its belt drops the rubber ball: steer it with the plank into the second bowl, to wake the second hamster.', parts,
      [{ part: { type: 'bowl' }, count: 2, ids: ['bowlA', 'bowlB'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(2, ax - 7, 0, 0, [0], 1), hint: { x: mx + 9, y: 0, rot: 0 } },
        { slot: 0, space: space(ax + 7, bxH - 7, 0, 0, [0], 1), hint: { x: bxH - 9, y: 0, rot: 0 } },
        { slot: 1, space: space(bxH - 8, bxH + 8, 7, cy - 2, [1, 2, 3, 23, 22, 21]), hint: { x: bxH - 2, y: 10, rot: 1 } },
      ], { maxRandom: 0.1, sample: 400 });
    c.links = [
      { id: 'belt1', type: 'belt', from: 'hamA', to: 'beltA' },
      { id: 'belt2', type: 'belt', from: 'hamB', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 3 },
    ];
    return c;
  },
};

// 2.10 Lift and Roll: the hamster's winch lifts the long end of a seesaw. The bowling ball resting at that end finds
// itself on a slope the other way, rolls back over the pivot and off the short end; the player's plank turns it into the goal.
const liftRoll: Family = {
  id: 'lift-and-roll', set: 'hamster', count: 2, seed0: 110600,
  titles: ['Lift and Roll', 'Tip It Back'],
  lessons: [
    { word: 'Tilt', text: 'Lifting one end of the board made it slope the other way. Things on a slope roll downhill, so the ball rolled toward the low end.', quiz: { q: 'Which way does a ball roll on a slope?', a: ['Downhill', 'Uphill', 'It stays still'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(46, 52), by = R.int(29, 33);
    const hx = R.int(56, 59);
    const px = R.int(20, 25), len = 16, pivot = 3, py = R.int(10, 14);
    const longX = px + len - pivot, gw = px - R.int(13, 15);
    if (gw < 4) return null;
    const wx = longX - 1 + 0.8;
    const parts: PartDef[] = [
      plank('stand', px, py - 3.4, 4, 0),
      { id: 'saw', type: 'seesaw', x: px, y: py, len, pivot },
      { id: 'cargo', type: 'ball', x: longX - 2, y: py - (longX - 2 - px) * 0.268 + 1.9, kind: 'bowling' },
      { id: 'winch', type: 'winch', x: wx, y: 33 },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      plank('slide', bx - 2, by - 2.2, 6, 1),
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      goal(0, 0, gw, 6, 'cargo'),
      wall('goalWall', gw + 0.5, 0, 5),
    ];
    const c = cand(`lift-and-roll-${seed}`, 'hamster', 'Wake the hamster! Its winch lifts the end of the seesaw, so the bowling ball rolls back the other way. Use the plank to send it to the star.', parts,
      [{ part: { type: 'bowl' }, count: 1, ids: ['bowl'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(30, hx - 7, 0, 0, [0], 1), hint: { x: bx - 12, y: 0, rot: 0 } },
        { slot: 1, space: space(gw - 2, px, 3, py, [1, 2, 3, 0]), hint: { x: gw + 5, y: 7, rot: 2 } },
      ], { maxRandom: 0.15, sample: 300 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'saw', stop: Math.round(33 - py - 3.6) }, // stops with the beam tipped the other way, not torn past its stop
    ];
    return c;
  },
};

export const HAMSTER_FAMILIES: Family[] = [snackTime, hamsterLift, backAndForth, raiseGate, bounceSnack, twoHamsters, liftRoll];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
