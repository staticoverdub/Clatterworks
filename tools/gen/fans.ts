// Breezy Workshop: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
// Air pushes: it starts things, slows things, sorts light from heavy, and steers balloons.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, pinsAbove, plank, space, wall, type Family } from './families.ts';

// 8.1 Breeze: the fan blows a ball off its shelf. Version 2 adds a plank bridge to a ledge.
const fanPush: Family = {
  id: 'breeze', set: 'fans', count: 2, seed0: 200000,
  titles: ['Gone With the Wind', 'Air Bridge', 'Puff!'],
  lessons: [
    { word: 'Air push', text: 'The fan pushes the air, and the air pushes the ball. You can\'t see air, but it can push things!', quiz: { q: 'What did the fan blow on the ball?', a: ['Air', 'Water', 'Sand'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v2 = seed % 2 === 1;
    const sh = v2 ? R.int(12, 16) : R.int(6, 14);
    const x0 = R.int(4, 10), end = v2 ? R.int(30, 36) : R.int(36, 48);
    const ballX = R.int(x0 + 12, end - 5);
    const parts: PartDef[] = [
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      wall('back', x0 + 1, sh + 1, 4),
      { id: 'star', type: 'ball', x: ballX, y: sh + 2, kind: 'rubber' },
    ];
    const bin: BinSlot[] = [{ part: { type: 'fan', dir: 1 }, count: 1 }];
    const search: Candidate['search'] = [{ slot: 0, space: space(x0 + 3, ballX - 3, sh, sh + 2, [0, 12], 1), hint: { x: ballX - 4, y: sh + 1, rot: 0 } }];
    let text = 'Put the fan where it can blow the ball off the shelf and down to the star.';
    if (v2) {
      // a ledge across a gap, lower than the shelf: the ball needs a plank bridge to reach it
      const lh = sh - R.int(6, 8), gap = R.int(13, 15), lx0 = end + gap;
      parts.push(plank('ledge', (lx0 + 64) / 2, lh, 64 - lx0, 0), goal(lx0 + 3, lh + 1, 61 - lx0, 6, 'star'));
      bin.push({ part: { type: 'plank', rot: 0, len: 14 }, count: 1 });
      search.push({ slot: 1, space: space(end - 2, lx0 + 2, lh - 2, sh + 2, [21, 22, 23]), hint: { x: Math.round((end + lx0) / 2), y: Math.round((sh + lh) / 2), rot: 22 } });
      text = 'Blow the ball off the shelf! It will fall into the gap, so put a plank where it lands to bounce it over to the star on the ledge.';
    } else {
      parts.push(goal(end - 1, 0, 64 - end, 8, 'star'));
    }
    const c = cand(`breeze-${seed}`, 'fans', text, parts, bin, search, v2 ? { maxRandom: 0.25, sample: 400 } : { maxRandom: 0.45 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 8.2 Gust: the fan blows a balloon out from under a roof. Version 2 adds a slanted ceiling plank.
const fanBalloon: Family = {
  id: 'gust', set: 'fans', count: 2, seed0: 200100,
  titles: ['Blown Free', 'Slide Along the Sky', 'Under the Roof'],
  lessons: [
    { word: 'Unstuck', text: 'The balloon wanted to float up, but the roof held it. The fan\'s air pushed it sideways, out from under the roof, and up it went!', quiz: { q: 'What got the balloon unstuck?', a: ['Air from the fan', 'A pin', 'A rope'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v2 = seed % 2 === 1;
    const bx = v2 ? R.int(26, 31) : R.int(20, 44);
    const rh = R.int(10, 14), rl = R.pick([12, 14]);
    const re = bx + rl / 2; // the roof's right end (the balloon is blown out to the right)
    const parts: PartDef[] = [
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 6), colour: R.int(0, 3) },
      plank('roof', bx, rh, rl, 0),
    ];
    const bin: BinSlot[] = [{ part: { type: 'fan', dir: 1 }, count: 1 }];
    const search: Candidate['search'] = [{ slot: 0, space: space(bx - rl / 2 - 8, bx + rl / 2 + 8, 0, rh - 1, [0, 12]), hint: { x: bx - rl / 2 + 2, y: rh - 4, rot: 0 } }];
    let text = 'The balloon is stuck under the roof! Blow it out with the fan so it can float up to the star.';
    if (v2) {
      // pins all along the ceiling except the far corner: a slanted plank must slide the balloon there
      parts.push(...pinsAbove(1, 52), goal(55, 26, 9, 10, 'star'));
      bin.push({ part: { type: 'plank', rot: 0, len: 22 }, count: 1 });
      search.push({ slot: 1, space: space(re + 2, 50, 20, 30, [1, 2]), hint: { x: re + 10, y: 26, rot: 2 } });
      text = 'Blow the balloon out from under the roof. Pins on the ceiling! Put a slanted plank to slide it over to the star.';
    } else {
      parts.push(...pinsAbove(1, bx - rl / 2 - 2), goal(re + 1, 26, 63 - re, 10, 'star'));
    }
    const c = cand(`gust-${seed}`, 'fans', text, parts, bin, search, v2 ? { maxRandom: 0.15, sample: 400 } : {});
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 8.3 Headwind: a ball rolls too fast and overshoots its shelf; a fan blowing against it brakes it.
const headwind: Family = {
  id: 'headwind', set: 'fans', count: 2, seed0: 200200,
  titles: ['Headwind', 'Slow Down!', 'Brake Breeze'],
  lessons: [
    { word: 'Headwind', text: 'Wind blowing against you is called a headwind. It pushes the other way, so it slows you down, like riding a bike into the wind.', quiz: { q: 'What does a headwind do?', a: ['Slows you down', 'Speeds you up', 'Lifts you up'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(7, 10);
    const sx0 = R.int(26, 29), px = sx0 + R.int(11, 14), gw = 3, bl = 8;
    const c30 = Math.cos(Math.PI / 6), s30 = 0.5;
    const sx1 = Math.round(px + gw + bl * c30); // the far side slopes steeply down into the pit
    // a 15° slide whose low end rests just above the shelf's start
    const sl = sx0 - 1, drop = sl * Math.tan(Math.PI / 12);
    const top = sh + 0.85 + drop;
    const bx = sx0 - R.int(20, 24); // how far up the slide the ball starts sets how fast it arrives
    const parts: PartDef[] = [
      { id: 'star', type: 'ball', x: bx, y: Math.round(sh + 0.85 + (sx0 - bx) * Math.tan(Math.PI / 12) + 2.6), kind: 'rubber' },
      plank('slide', (1 + sx0 + 1) / 2, (top + sh + 0.85) / 2, sl / Math.cos(Math.PI / 12), 23),
      plank('shelfA', (sx0 + px) / 2, sh, px - sx0, 0),
      // the pocket in the shelf: a fast ball jumps right over it
      plank('pocket', px + gw / 2, sh - 3.4, gw + 2.4, 0),
      // past the hole the shelf slopes steeply down: a ball that gets there can't climb back
      plank('shelfB', px + gw + 0.4 + bl * c30 / 2, sh - 0.6 - bl * s30 / 2, bl, 22),
      goal(px, sh - 3, gw, 3.4, 'star'),
    ];
    const c = cand(`headwind-${seed}`, 'fans', 'The ball rolls so fast it jumps right over the star\'s hole! Use the fan to slow it down. Which way should it blow?', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }],
      [{ slot: 0, space: space(px + gw + 2, 62, sh - 8, sh + 1, [0, 12], 1), hint: { x: sx1 + 3, y: sh - 1, rot: 12 } }], { maxRandom: 0.25 });
    c.wrong = [[{ slot: 0, x: sx1 + 3, y: sh - 1, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

/** A weight held up by a rope that the button cuts; as it drops, the pulley lifts the star crate to the goal. */
function liftRig(px: number, trigger: string): { parts: PartDef[]; links: LinkDef[] } {
  return {
    parts: [
      { id: 'hookT', type: 'hook', x: px - 3, y: 34 },
      { id: 'pulley', type: 'pulley', x: px, y: 32 },
      { id: 'weight', type: 'weight', x: px - 3, y: 22 },
      { id: 'star', type: 'crate', x: px + 3, y: 1, star: true },
      goal(px + 1, 18, 6, 8, 'star'),
    ],
    links: [
      { id: 'tether', type: 'rope', a: 'hookT', b: 'weight', cutBy: trigger },
      { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'star' },
    ],
  };
}

// 8.4 Domino Breeze: the fan blows the first domino over; the row knocks a marble onto the button.
const dominoBreeze: Family = {
  id: 'domino-breeze', set: 'fans', count: 2, seed0: 200300,
  titles: ['Domino Breeze', 'Blow the First One', 'Wind-Up Chain'],
  lessons: [
    { word: 'Pushing the top', text: 'The fan pushed the top of the domino. Pushing high up on a tall thing tips it over much more easily than pushing near the bottom.', quiz: { q: 'Where is it easiest to push a tall thing over?', a: ['Near the top', 'Near the bottom', 'In the middle'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(8, 13), n = R.int(5, 6);
    const x0 = R.int(3, 6);
    const last = R.int(30, 36); // the domino already standing at the end
    const mx = last + 2, end = mx + 0.5;
    const rx = last - n - 1; // where the row should start (its last domino one cell before the fixed one)
    const rig = liftRig(R.int(50, 55), 'button');
    const parts: PartDef[] = [
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      // a low roof over the end of the shelf: the fan can't stand right next to the marble
      plank('roof', (rx - 1 + end + 1) / 2, sh + 3.8, end - rx + 2, 0),
      { id: 'stop', type: 'dominoes', x: last, y: sh + 1, n: 1 },
      { id: 'marble', type: 'ball', x: mx, y: sh + 1, kind: 'marble' },
      { id: 'button', type: 'button', x: Math.round(end) + 1, y: 0 },
      wall('bstop', Math.round(end) + 4, 0, 3),
      ...rig.parts,
    ];
    const c = cand(`domino-breeze-${seed}`, 'fans', 'Line up the dominoes, then use the fan to blow the first one over! The last domino pushes the marble onto the button.', parts,
      [{ part: { type: 'fan', dir: -1 }, count: 1 }, { part: { type: 'dominoes', n }, count: 1 }],
      [
        { slot: 0, space: space(x0 + 2, rx - 1, sh, sh + 2, [12], 1), hint: { x: rx - 3, y: sh + 1, rot: 12 } },
        { slot: 1, space: space(rx - 6, rx + 1, sh + 1, sh + 1, [0], 1), hint: { x: rx, y: sh + 1, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.4 });
    c.links = rig.links;
    c.wrong = [[{ slot: 0, x: rx - 3, y: sh + 1, rot: 0 }, { slot: 1, x: rx, y: sh + 1, rot: 0 }]];
    return c;
  },
};

// 8.6 Breeze and Boing: the fan rolls a bowling ball off a low shelf onto a spring, which sends it up to a high ledge.
const breezeBoing: Family = {
  id: 'breeze-boing', set: 'fans', count: 2, seed0: 200400,
  titles: ['Breeze and Boing', 'Push, Then Pop', 'Blow and Bounce'],
  lessons: [
    { word: 'Teamwork', text: 'No single part could do it. The fan made the ball move sideways, and the spring sent it up. Machines work best when each part does one job.', quiz: { q: 'Which part sent the ball up high?', a: ['The spring', 'The fan', 'The shelf'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(3, 5);
    const x0 = R.int(3, 6), end = R.int(20, 26);
    const ballX = end - R.int(5, 8);
    const lx = end + R.int(10, 13), lh = R.int(10, 11);
    const parts: PartDef[] = [
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      wall('back', x0 + 1, sh + 1, 4),
      { id: 'star', type: 'ball', x: ballX, y: sh + 2, kind: 'bowling' },
      // the high ledge, a solid block underneath it
      plank('ledge', (lx + 64) / 2, lh, 64 - lx, 0),
      wall('cliff', lx + 0.6, 0, lh - 0.4),
      goal(lx + 4, lh + 1, 60 - lx, 7, 'star'),
    ];
    const c = cand(`breeze-boing-${seed}`, 'fans', 'Get the bowling ball up onto the high ledge! The fan can roll it off the shelf, and a spring can send it up. Tap the spring to tilt it.', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'spring', rot: 0, coils: 3 }, count: 1 }],
      [
        { slot: 0, space: space(x0 + 3, ballX - 3, sh, sh + 2, [0, 12], 1), hint: { x: ballX - 3, y: sh + 1, rot: 0 } },
        { slot: 1, space: space(end + 1, lx - 2, 0, 1, [0, 1, 23], 1), hint: { x: end + 3, y: 1, rot: 23 } },
      ], { maxRandom: 0.15, sample: 300 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 8.5 Light or Heavy: one fan blows on a marble and a bowling ball rolling off a chute; they land in different baskets.
const lightHeavy: Family = {
  id: 'light-or-heavy', set: 'fans', count: 2, seed0: 200500,
  titles: ['Light or Heavy?', 'Sort It Out', 'The Great Ball Sort'],
  lessons: [
    { word: 'Mass', text: 'The fan blew on both balls. The light marble flew far away, but the heavy bowling ball barely moved. Heavy things are harder to push.', quiz: { q: 'The same push hits a light ball and a heavy ball. Which moves more?', a: ['The light ball', 'The heavy ball', 'Neither moves'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // two shelves, one above the other: the bowling ball on the low one, the marble on the high one.
    // One fan behind them blows on both.
    const hl = R.int(12, 13), le = R.int(22, 27); // the low shelf's height and end
    const bx = le - R.int(5, 7);
    const mx = bx + 3; // the marble's little shelf starts just past the bowling ball, so the air reaches both
    // basket B is tucked under the low shelf's end; basket A is far away
    const bh = 3, rim = le - 0.5, aStart = le + R.int(8, 10);
    const parts: PartDef[] = [
      plank('low', (3 + le) / 2, hl, le - 3, 0),
      plank('high', (mx - 1 + le + 4) / 2, hl + 3.8, le - mx + 5, 0),
      { id: 'heavy', type: 'ball', x: bx, y: hl + 2, kind: 'bowling' },
      { id: 'light', type: 'ball', x: mx, y: hl + 5, kind: 'marble' },
      wall('wallB', le - 8, 0, bh + 2),
      wall('rim', rim, 0, bh + 1),
      wall('rimA', aStart, 0, bh),
      { id: 'goalB', type: 'goal', x: le - 7.5, y: 0, w: 7, h: bh + 3, target: 'heavy' },
      { id: 'goalA', type: 'goal', x: aStart + 0.5, y: 0, w: 63.5 - aStart, h: bh + 3, target: 'light' },
    ];
    const c = cand(`light-or-heavy-${seed}`, 'fans', 'Two balls, two baskets! One fan can blow the light marble into the far basket. Then put a plank to steer the heavy bowling ball back into the near one.', parts,
      [{ part: { type: 'fan', dir: -1 }, count: 1 }, { part: { type: 'plank', rot: 0, len: 8 }, count: 1 }],
      [
        { slot: 0, space: space(4, bx - 3, hl + 1, hl + 3, [0, 12], 1), hint: { x: bx - 4, y: hl + 2, rot: 12 } },
        { slot: 1, space: space(le - 4, aStart - 2, bh + 2, hl - 3, [1, 2, 3]), hint: { x: le + 1, y: 6, rot: 1 } },
      ], { maxRandom: 0.15, minNudge: 0.6, sample: 400 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 8.7 Switch On the Wind: the mouse knocks over a domino row, the last domino presses the button, the fan comes on.
const switchWind: Family = {
  id: 'switch-wind', set: 'fans', count: 2, seed0: 200600,
  titles: ['Switch On the Wind', 'Wind on a Wire', 'Mouse Power'],
  lessons: [
    { word: 'Switch', text: 'The fan only started when the marble landed in the bowl. A switch lets one part of a machine tell another part when to start.', quiz: { q: 'What told the fan to start?', a: ['The marble in the bowl', 'The balloon', 'The star'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(14, 20), n = R.int(5, 7);
    const x0 = R.int(2, 5), mx = R.int(24, 28);
    const p0 = mx - 1.5, end = mx + 1.5; // a little step up: the mouse can't climb it, so only a domino can reach the marble
    const rx = Math.round(p0 - n); // the row's start: its last domino just before the step
    const bx = R.int(42, 50), rl = R.pick([10, 12]), rh = R.int(7, 9);
    const parts: PartDef[] = [
      plank('shelf', (x0 + p0) / 2, sh, p0 - x0, 0),
      plank('step', p0 + 1, sh + 1, 2, 0),
      { id: 'marble', type: 'ball', x: p0 + 0.6, y: sh + 1.9, kind: 'marble' },
      { id: 'bowl', type: 'bowl', x: Math.round(p0) + 3, y: 0 },
      { id: 'fan', type: 'fan', x: bx - rl / 2 + 1, y: rh - 5, dir: 1, startBy: 'bowl' },
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 4), colour: R.int(0, 3) },
      plank('roof', bx, rh, rl, 0),
      ...pinsAbove(bx - 12, bx + rl / 2 - 1),
      goal(bx + rl / 2 + 1, 26, 63 - bx - rl / 2, 10, 'star'),
    ];
    const c = cand(`switch-wind-${seed}`, 'fans', 'The snack bowl switches the fan on. Set up the dominoes and send the wind-up mouse to knock them over: the last one pushes the marble into the bowl!', parts,
      [{ part: { type: 'mouse', dir: -1 }, count: 1 }, { part: { type: 'dominoes', n }, count: 1 }],
      [
        { slot: 0, space: space(x0 + 2, rx - 2, sh, sh + 1, [0, 12], 1), hint: { x: rx - 4, y: sh, rot: 12 } },
        { slot: 1, space: space(x0 + 4, rx + 1, sh + 1, sh + 1, [0], 1), hint: { x: rx, y: sh + 1, rot: 0 } },
      ], { maxRandom: 0.2, minNudge: 0.4, sample: 300 });
    c.wrong = [[{ slot: 0, x: rx - 4, y: sh, rot: 0 }, { slot: 1, x: rx, y: sh + 1, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 8.8 Blow the Snack: the fan blows a marble off a high shelf; it lands in the bowl; the hamster's winch lifts the star.
const blowSnack: Family = {
  id: 'blow-snack', set: 'fans', count: 2, seed0: 200700,
  titles: ['Blow the Snack', 'Snack Delivery', 'Air Mail Snack'],
  lessons: [
    { word: 'Distance', text: 'Air from a fan spreads out and slows down as it goes. Close up, a fan pushes hard; far away, it only pushes gently.', quiz: { q: 'When is a fan\'s push strongest?', a: ['Close up', 'Far away', 'It\'s always the same'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(16, 22);
    const x0 = R.int(3, 6), end = R.int(18, 24);
    const mx = end - R.int(2, 4);
    const hx = R.int(42, 46), wx = hx + R.int(9, 12);
    const parts: PartDef[] = [
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      wall('back', x0 + 1, sh + 1, 4),
      { id: 'snack', type: 'ball', x: mx, y: sh + 1, kind: 'marble' },
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      { id: 'winch', type: 'winch', x: wx, y: 33 },
      { id: 'star', type: 'crate', x: wx - 1, y: 1, star: true },
      goal(wx - 4, 22, 7, 8, 'star'),
    ];
    const c = cand(`blow-snack-${seed}`, 'fans', 'The hamster is hungry! Blow the snack off the shelf with the fan, and put the bowl where it lands. The hamster\'s winch lifts the star.', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(x0 + 3, mx - 3, sh, sh + 2, [0, 12], 1), hint: { x: mx - 4, y: sh + 1, rot: 0 } },
        { slot: 1, space: space(end + 2, hx - 4, 0, 0, [0], 1), hint: { x: end + 6, y: 0, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.6, sample: 400 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 2 },
    ];
    return c;
  },
};

// 8.9 Balloon Pinball: two fans steer a rising balloon left, then right, past pinned overhangs.
const balloonPinball: Family = {
  id: 'balloon-pinball', set: 'fans', count: 2, seed0: 200800,
  titles: ['Balloon Pinball', 'Zig and Zag', 'Steer the Balloon'],
  lessons: [
    { word: 'Steering', text: 'The balloon went whichever way the air pushed it. Pushing first one way and then the other steered it through the zigzag.', quiz: { q: 'What steered the balloon?', a: ['Pushes from the fans', 'The pins', 'The ceiling'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const e1 = R.int(18, 26), bx = e1 - 2;
    const h1 = R.int(10, 11); // overhang 1 from the left wall to e1
    const h2 = h1 + R.int(14, 15), e2 = e1 + 1; // overhang 2 from the right wall back to e2
    if (h2 > 27) return null;
    const pinsUnder = (x0: number, x1: number, y: number, tag: string): PartDef[] => {
      const out: PartDef[] = [];
      for (let x = x0, i = 0; x <= x1; x += 3, i++) out.push({ id: `${tag}${i}`, type: 'pin', x, y: y - 0.4, rot: 12 });
      return out;
    };
    const parts: PartDef[] = [
      { id: 'star', type: 'balloon', x: bx, y: 2, colour: R.int(0, 3) },
      plank('over1', e1 / 2, h1, e1, 0),
      ...pinsUnder(2, e1 - 1, h1, 'pa'),
      plank('over2', (e2 + 64) / 2, h2, 64 - e2, 0),
      ...pinsUnder(e2 + 1, 62, h2, 'pb'),
      ...pinsAbove(e2 + 1, 63),
      goal(1, h2 + 4, e2 - 4, 35 - h2 - 4, 'star'),
    ];
    const c = cand(`balloon-pinball-${seed}`, 'fans', 'Steer the balloon up past the pins: one fan blows it one way, the other blows it back. Careful, both fans face the same way!', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 2 }],
      [
        { slot: 0, space: space(2, bx - 2, 0, h1 - 5, [0, 12], 1), hint: { x: bx - 3, y: 3, rot: 0 } },
        { slot: 0, space: space(e1 + 3, 62, h1 + 1, h2 - 5, [0, 12], 1), hint: { x: e1 + 5, y: h1 + 5, rot: 12 } },
      ], { maxRandom: 0.15, minNudge: 0.5, sample: 600 });
    c.wrong = [[{ slot: 0, x: bx - 3, y: 3, rot: 0 }, { slot: 0, x: e1 + 5, y: h1 + 5, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const FANS_FAMILIES: Family[] = [fanPush, fanBalloon, headwind, dominoBreeze, breezeBoing, lightHeavy, switchWind, blowSnack, balloonPinball];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
