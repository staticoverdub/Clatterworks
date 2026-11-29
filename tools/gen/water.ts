// Splash Lab: puzzle families with water (floating and sinking, rafts, ducks, taps, paddle wheels).
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

/** A glass-sided tank of water standing on the floor: water from x0 to x0 + w, h cells deep. */
function tank(x0: number, w: number, h: number, wallUp = 3): PartDef[] {
  return [
    { id: 'water', type: 'water', x: x0, y: 0, w, h },
    wall('tankL', x0 - 0.5, 0, h + wallUp),
    wall('tankR', x0 + w + 0.5, 0, h + wallUp),
  ];
}

const sinkOrFloat: Family = {
  id: 'sink-or-float', set: 'water', count: 6, seed0: 20000,
  titles: ['Sink or Float?', 'Down to the Bottom', 'Plop!', 'Deep Dive', 'Heavy Drop', 'Bottoms Up', 'Glug Glug'],
  lessons: [
    { word: 'Density', text: 'The bowling ball is heavy for its size, so it sank right to the bottom. The rubber ball is light for its size, so it floats.' },
    { word: 'Buoyancy', text: 'Water pushes up on everything in it. If the push is bigger than the thing\'s weight, it floats. If not, down it goes!' },
  ],
  make(seed) {
    const R = rng(seed);
    const x0 = R.int(14, 26), w = R.int(12, 18), h = R.int(8, 12);
    const btx = x0 + R.int(3, w - 3);
    const hx = R.int(Math.max(x0 + w + 8, 46), 57), sy = R.int(18, 26);
    const parts: PartDef[] = [
      ...tank(x0, w, h),
      { id: 'button', type: 'button', x: btx, y: 0 },
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'star', type: 'crate', x: hx, y: sy, star: true },
      goal(hx - 5, 0, 10, 7, 'star'),
    ];
    // Sometimes a lid covers part of the tank: drop it through the gap.
    if (R.chance(0.5)) {
      const left = btx - x0 > w / 2;
      const lidLen = Math.floor(w / 2);
      parts.push(plank('lid', left ? x0 + lidLen / 2 : x0 + w - lidLen / 2, h + 5, lidLen, 0));
    }
    const c = cand(`sink-or-float-${seed}`, 'water', 'The button is at the bottom of the tank. Which ball will sink down and press it?', parts,
      [{ part: { type: 'ball', kind: 'bowling' }, count: 1 }, { part: { type: 'ball', kind: 'rubber' }, count: 1 }],
      [{ slot: 0, space: space(x0 + 1, x0 + w - 1, h + 3, 32, [0], 1) }], { maxRandom: 0.7 });
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' }];
    (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [0, 1];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const floatFree: Family = {
  id: 'float-free', set: 'water', count: 5, seed0: 20500,
  titles: ['Duck Dive', 'Pop Up!', 'Let It Float', 'Bob Up', 'Surface!', 'Free the Duck'],
  lessons: [
    { word: 'Buoyancy', text: 'The duck wanted to float up the whole time, but the rope held it down. Cut the rope, and up it pops!' },
    { word: 'Floating', text: 'Ducks float because they are light for their size. The water pushed the duck up until it bobbed on top.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 9), by = R.int(28, 33);
    const btx = R.int(16, 26);
    const x0 = R.int(btx + 8, 40), w = R.int(10, 16), h = R.int(10, 14);
    if (x0 + w > 61) return null;
    const dx = x0 + Math.floor(w / 2);
    const c = cand(`float-free-${seed}`, 'water', 'The duck is tied down under the water! Get the ball onto the button to cut it free.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      ...tank(x0, w, h),
      { id: 'anchor', type: 'weight', x: dx, y: 2 },
      { id: 'star', type: 'duck', x: dx, y: R.int(5, h - 4) },
      goal(x0, h - 2, w, 6, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
    [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }]);
    c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'button' }];
    return c;
  },
};

const duckRace: Family = {
  id: 'duck-race', set: 'water', count: 5, seed0: 21000,
  titles: ['Duck Race', 'Breezy Bath', 'Paddle Power', 'Full Steam Ahead', 'Quack Attack', 'Sail Away'],
  lessons: [
    { word: 'Drag', text: 'The fan pushed the duck, and the water slowed it down. Water pushes back on anything moving through it. That\'s called drag.' },
    { word: 'Force', text: 'The air pushed the duck across the water. Something light that floats is easy to push, so a little breeze goes a long way.' },
  ],
  make(seed) {
    const R = rng(seed);
    const x0 = R.int(2, 6), h = R.int(5, 9);
    const w = 62 - x0 - R.int(0, 4);
    const dx = x0 + R.int(5, 9);
    const gx = dx + R.int(8, 12);
    const parts: PartDef[] = [
      ...tank(x0, w, h, 2),
      { id: 'star', type: 'duck', x: dx, y: h + 1 },
      goal(gx, h - 2, 6, 6, 'star'),
    ];
    // a low bridge over the water: the fan must blow under it
    if (R.chance(0.5)) parts.push(plank('bridge', Math.floor((dx + gx) / 2) + 1, h + R.int(6, 8), R.int(6, 10), 0));
    const c = cand(`duck-race-${seed}`, 'water', 'Help the duck reach the star! Put the fan where its breeze will push the duck along the water.', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }],
      [{ slot: 0, space: space(x0, dx - 2, h - 5, h + 4, [0, 12], 1) }], { maxRandom: 0.45 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const raftBridge: Family = {
  id: 'raft-bridge', set: 'water', count: 5, seed0: 21500,
  titles: ['Floating Bridge', 'River Crossing', 'All Aboard', 'Raft Run', 'Over the River', 'Ferry'],
  lessons: [
    { word: 'Floating', text: 'The raft floats because it\'s made of light wood. It held the ball up, like a bridge that floats!' },
    { word: 'Boats', text: 'Boats work like your raft: they push water out of the way, and the water pushes back up on them.' },
  ],
  make(seed) {
    const R = rng(seed);
    const hs = R.int(6, 10);
    const len = R.pick([8, 10]);
    const gx0 = R.int(18, 26), gx1 = gx0 + len + 0.5; // the raft only just fits: there's one spot for it
    const xe = gx1 + R.int(4, 8); // the right bank ends here: beyond it is the pit with the star
    if (xe > 54) return null;
    const c = cand(`raft-bridge-${seed}`, 'water', 'The ball can\'t swim across! Float the raft in the river so the ball can roll over it.', [
      plank('bankL', gx0 / 2, hs, gx0, 0),
      plank('bankR', (gx1 + xe) / 2, hs, xe - gx1, 0),
      { id: 'water', type: 'water', x: gx0, y: 0, w: gx1 - gx0, h: hs + 0.75 },
      wall('riverL', gx0 + 0.5, 0, hs - 1),
      wall('riverR', gx1 - 0.5, 0, hs - 1),
      wall('pit', xe - 0.5, 0, hs - 1),
      { id: 'ball', type: 'ball', x: R.int(3, 8), y: hs + 1.6, kind: 'rubber', vx: R.pick([4, 4.5, 5]) },
      goal(xe, 0, 64 - xe, hs, 'ball'),
    ], [{ part: { type: 'raft', len }, count: 1 }],
    [{ slot: 0, space: space(4, 60, 2, 30, [0]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const floatChoice: Family = {
  id: 'float-choice', set: 'water', count: 5, seed0: 21700,
  titles: ['Floaty', 'Stay on Top', 'Bob Along', 'Which One Floats?', 'Light as a Cork', 'Top of the Tank'],
  lessons: [
    { word: 'Density', text: 'The bowling ball is heavy for its size, so it sank right to the bottom. The rubber ball is light for its size, so it floats.' },
    { word: 'Floating', text: 'Rubber is light for its size, so the water held the ball up at the top, right where the star was.' },
  ],
  make(seed) {
    const R = rng(seed);
    const x0 = R.int(30, 40), w = R.int(12, 18), h = R.int(10, 14);
    if (x0 + w > 61) return null;
    // Two balls roll off two shelves. Catch the one that floats and send it into the tank.
    const ya = R.int(26, 30), yb = R.int(16, 20), la = R.int(8, 12), lb = R.int(8, 12);
    const rubberHigh = R.chance(0.5);
    const c = cand(`float-choice-${seed}`, 'water', 'Two balls are rolling! Catch the one that floats and send it into the tank, so it bobs at the star.', [
      plank('shelfA', la / 2, ya, la, 0),
      plank('shelfB', lb / 2, yb, lb, 0),
      { id: rubberHigh ? 'star' : 'heavy', type: 'ball', x: 2, y: ya + 1.6, kind: rubberHigh ? 'rubber' : 'bowling', vx: 1.5 },
      { id: rubberHigh ? 'heavy' : 'star', type: 'ball', x: 2, y: yb + 1.8, kind: rubberHigh ? 'bowling' : 'rubber', vx: 1.5 },
      ...tank(x0, w, h, 2),
      goal(x0, h - 2, w, 5, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
    [{ slot: 0, space: space(4, x0 - 2, 3, 30, [21, 22, 23, 20]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

/** A conveyor with the star crate on it, carried right to the goal at its end. */
function starConveyor(R: ReturnType<typeof rng>, cx: number) {
  const cy = R.int(10, 16), len = R.int(14, 18);
  const end = cx + len;
  return {
    parts: [
      { id: 'conveyor', type: 'conveyor', x: cx, y: cy, len } as PartDef,
      { id: 'star', type: 'crate', x: cx + 3, y: cy + 2, star: true } as PartDef,
      goal(end, 0, 64 - end, 8, 'star'),
    ],
    end,
  };
}

const wheelPlace: Family = {
  id: 'paddle-wheel', set: 'water', count: 6, seed0: 22000,
  titles: ['Water Power', 'Splash and Spin', 'Wheel Deal', 'Mill Pond', 'Round and Round', 'Pour Decision', 'Spin Cycle'],
  lessons: [
    { word: 'Energy', text: 'Falling water has energy. The paddle wheel caught it and turned it into spinning, and the belt carried the spin to the conveyor.' },
    { word: 'Direction', text: 'Water poured on one side of the wheel pushes that side down, so the wheel turns. Pour on the other side and it turns the other way!' },
  ],
  make(seed) {
    const R = rng(seed);
    const sx = R.int(10, 24), sy = R.int(24, 30);
    const cx = sx + R.int(7, 12);
    const sc = starConveyor(R, cx);
    if (sc.end > 58) return null;
    const c = cand(`paddle-wheel-${seed}`, 'water', 'The tap is pouring. Put the paddle wheel where the water will turn it the right way to run the conveyor!', [
      { id: 'tap', type: 'spout', x: sx, y: sy },
      ...sc.parts,
    ], [{ part: { type: 'waterwheel' }, count: 1, ids: ['wheel'] }],
    [{ slot: 0, space: space(3, cx - 4, 4, 4, [0], 1) }], { minNudge: 0.6, maxRandom: 0.3 });
    c.links = [{ id: 'belt', type: 'belt', from: 'wheel', to: 'conveyor' }];
    c.wrong = [[{ slot: 0, x: sx + 2, y: 4, rot: 0 }], [{ slot: 0, x: sx + 1, y: 4, rot: 0 }]];
    return c;
  },
};

const tapSwitch: Family = {
  id: 'tap-switch', set: 'water', count: 4, seed0: 22500,
  titles: ['Turn on the Tap', 'Water Works', 'Flow Control', 'Button Bath', 'Plumber'],
  lessons: [
    { word: 'Chain reaction', text: 'The button turned on the tap, the water turned the wheel, and the wheel ran the conveyor. One push started the whole chain!' },
    { word: 'Energy', text: 'Falling water has energy. The paddle wheel caught it and turned it into spinning, and the belt carried the spin to the conveyor.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 7), by = R.int(29, 33);
    const btx = R.int(14, 20);
    const sx = R.int(btx + 10, 32), sy = R.int(24, 30);
    const cx = sx + R.int(7, 10);
    const sc = starConveyor(R, cx);
    if (sc.end > 58) return null;
    const c = cand(`tap-switch-${seed}`, 'water', 'The button turns on the tap. Roll the ball onto the button and let the water do the work!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'tap', type: 'spout', x: sx, y: sy, startBy: 'button' },
      { id: 'wheel', type: 'waterwheel', x: sx - 2, y: 4 },
      ...sc.parts,
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14]) }, count: 1 }],
    [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }]);
    c.links = [{ id: 'belt', type: 'belt', from: 'wheel', to: 'conveyor' }];
    return c;
  },
};

const grandWater: Family = {
  id: 'grand-water', set: 'water', count: 4, seed0: 23000,
  titles: ['Waterworks', 'The Mill', 'Splash Machine', 'Plumbing Puzzle', 'Hydro Power'],
  lessons: [
    { word: 'Machines', text: 'Button, tap, water, wheel, belt, conveyor! You built a machine where every part passes the push along to the next.' },
    { word: 'Direction', text: 'Water poured on one side of the wheel pushes that side down, so the wheel turns. Pour on the other side and it turns the other way!' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 7), by = R.int(29, 33);
    const btx = R.int(14, 18);
    const sx = R.int(btx + 9, 30), sy = R.int(24, 30);
    const cx = sx + R.int(7, 10);
    const sc = starConveyor(R, cx);
    if (sc.end > 58) return null;
    const c = cand(`grand-water-${seed}`, 'water', 'Two jobs: get the ball onto the button to turn on the tap, and put the paddle wheel where the water will turn it the right way.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'tap', type: 'spout', x: sx, y: sy, startBy: 'button' },
      ...sc.parts,
    ], [{ part: { type: 'plank', rot: 0, len: 14 }, count: 1 }, { part: { type: 'waterwheel' }, count: 1, ids: ['wheel'] }],
    [
      { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23]), hint: { x: bx + 5, y: by - 8, rot: 22 } },
      { slot: 1, space: space(btx + 5, cx - 4, 4, 4, [0], 1), hint: { x: sx - 2, y: 4, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0.6, sample: 1500 });
    c.links = [{ id: 'belt', type: 'belt', from: 'wheel', to: 'conveyor' }];
    return c;
  },
};

export const WATER_FAMILIES: Family[] = [sinkOrFloat, floatChoice, floatFree, duckRace, wheelPlace, tapSwitch, grandWater]
void raftBridge; // the raft only crossed when placed exactly: too fiddly for a touchscreen (kept for later);
