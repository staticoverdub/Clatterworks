// Splash Lab: puzzle families with water: floating and sinking, rafts and ducks, taps and paddle
// wheels, pails that fill and get heavy, tanks that fill up, and the Water Balloon
// (docs/level-design.md §2.11, docs/parts-reference.md).
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

/** A glass-sided tank of water standing on the floor: water from x0 to x0 + w, h cells deep. */
function tank(x0: number, w: number, h: number, wallUp = 3, fillTo?: number): PartDef[] {
  return [
    { id: 'water', type: 'water', x: x0, y: 0, w, h, ...(fillTo ? { fillTo } : {}) },
    wall('tankL', x0 - 0.5, 0, h + wallUp),
    wall('tankR', x0 + w + 0.5, 0, h + wallUp),
  ];
}
/** Mirror a candidate whose links name sides (pulley ropes): mirror() handles the parts. */
function flip(c: Candidate): Candidate {
  const m = mirror(c);
  m.links = (c.links ?? []).map((l) => (l.type === 'pulleyRope' ? { ...l, a: l.b, b: l.a } : l));
  return m;
}
/** The variant this seed makes: even offsets from seed0 are version A, odd ones version B. */
const variant = (seed: number, seed0: number) => (seed - seed0) % 2;
const withSwap = (c: Candidate, a: number, b: number) => Object.assign(c, { wrongSwap: [a, b] as [number, number] });

/**
 * A pail and a star weight on a big pulley: the pail (empty 0.25 kg) is lighter than the star
 * (0.55 kg), so it hangs up high until water makes it heavy. The pail is on the left.
 */
function pailLift(px: number, pailY: number): { parts: PartDef[]; links: LinkDef[] } {
  return {
    parts: [
      { id: 'pulley', type: 'pulley', x: px, y: 31, big: true },
      { id: 'pail', type: 'pail', x: px - 2, y: pailY },
      { id: 'star', type: 'weight', x: px + 2, y: 1.05 },
      goal(px + 0.5, pailY - 4, 5, 7, 'star'),
    ],
    links: [{ id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'pail', b: 'star' }],
  };
}

// ======================= 11.1 Sink or Float (absorbs float-choice) =======================

const sinkOrFloat: Family = {
  id: 'sink-or-float', set: 'water', count: 2, seed0: 250000,
  titles: ['Sink or Float?', 'Down the Chute'],
  lessons: [
    { word: 'Sink or float', text: 'The bowling ball is heavy for its size, so it sank right to the bottom. The rubber ball and the duck are light for their size, so they float.', quiz: { q: 'Which ball sank to the button?', a: ['The heavy one', 'The light one', 'The duck'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    const bin: Candidate['bin'] = [
      { part: { type: 'ball', kind: 'bowling' }, count: 1 },
      { part: { type: 'ball', kind: 'rubber' }, count: 1 },
      { part: { type: 'duck' }, count: 1 },
    ];
    if (!plus) {
      const x0 = R.int(14, 26), w = R.int(12, 16), h = R.int(8, 11);
      const btx = x0 + R.int(3, w - 3);
      const hx = R.int(Math.max(x0 + w + 8, 46), 57), sy = R.int(18, 26);
      const c = cand(`sink-or-float-${seed}`, 'water', 'The button is at the bottom of the tank. Which one will sink down and press it: the bowling ball, the rubber ball or the duck?', [
        ...tank(x0, w, h),
        { id: 'button', type: 'button', x: btx, y: 0 },
        { id: 'hook', type: 'hook', x: hx, y: 34 },
        { id: 'star', type: 'crate', x: hx, y: sy, star: true },
        goal(hx - 5, 0, 10, 7, 'star'),
      ], bin,
      [{ slot: 0, space: space(btx - 2, btx + 2, h + 3, 30, [0], 1), hint: { x: btx, y: h + 6, rot: 0 } }], { maxRandom: 1 });
      c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' }];
      c.wrong = [[{ slot: 2, x: btx, y: h + 6, rot: 0 }]];
      withSwap(c, 0, 1);
      return R.chance(0.5) ? mirror(c) : c;
    }
    // Version 2: a lid covers the tank. The only way in is a slot above its low left wall:
    // a plank must roll the chosen ball in from the side.
    const x0 = R.int(24, 30), w = R.int(12, 15), h = R.int(7, 9);
    const lid = h + 6;
    const btx = x0 + w - 2;
    const hx = R.int(x0 + w + 7, 58), sy = R.int(18, 24);
    if (hx > 58) return null;
    const c = cand(`sink-or-float-${seed}`, 'water', 'The tank has a lid! Pick the one that sinks, and use the plank to roll it in through the gap. It must press the button at the bottom.', [
      { id: 'water', type: 'water', x: x0, y: 0, w, h },
      wall('tankL', x0 - 0.5, 0, h + 1),
      wall('tankR', x0 + w + 0.5, 0, lid - 0.5),
      plank('lid', x0 + w / 2, lid + 0.25, w + 2, 0),
      // the tank's floor slopes down to the button
      plank('floor', x0 + (w - 4) / 2 + 0.2, 1.3 + ((w - 4) / 2) * 0.27, w - 4, 23),
      { id: 'button', type: 'button', x: btx, y: 0 },
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'star', type: 'crate', x: hx, y: sy, star: true },
      goal(hx - 5, 0, 10, 7, 'star'),
    ], [...bin, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
    [
      { slot: 0, space: space(x0 - 16, x0 - 4, h + 8, h + 16, [0]), hint: { x: x0 - 9, y: h + 10, rot: 0 } },
      { slot: 3, space: space(x0 - 14, x0 - 2, h + 1, h + 9, [20, 21, 22, 23]), hint: { x: x0 - 6, y: h + 5, rot: 22 } },
    ], { maxRandom: 0.3, minNudge: 0.6 });
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' }];
    withSwap(c, 0, 1);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 11.2 Float Free =======================

const floatFree: Family = {
  id: 'float-free', set: 'water', count: 1, seed0: 251000,
  titles: ['Free the Duck'],
  lessons: [
    { word: 'Floating', text: 'The duck wanted to float up the whole time, but the string held it down. Cut the string, and up it pops! Ducks are light for their size, so the water pushes them up.', quiz: { q: 'Why did the duck rise when the string was cut?', a: ['Ducks float', 'Ducks fly', 'The water pushed it down'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 9), by = R.int(28, 33);
    const btx = R.int(16, 26);
    const x0 = R.int(btx + 8, 40), w = R.int(10, 16), h = R.int(10, 14);
    if (x0 + w > 61) return null;
    const dx = x0 + Math.floor(w / 2);
    const c = cand(`float-free-${seed}`, 'water', 'The duck is tied down under the water! Get the ball onto the button to cut the string.', [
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

// ======================= 11.3 Raft Bridge =======================

const raftBridge: Family = {
  id: 'raft-bridge', set: 'water', count: 2, seed0: 252000,
  titles: ['Floating Bridge', 'River Crossing'],
  lessons: [
    { word: 'Floating', text: 'The raft is made of light wood, so it floats. It held the ball up on the water, like a bridge that floats!', quiz: { q: 'What held the ball up on the water?', a: ['The floating raft', 'A rope', 'Magic'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const hs = R.int(6, 9); // the banks' height
    const len = R.pick([12, 14]);
    const gx0 = R.int(22, 28), gx1 = gx0 + len + 1; // the river: the raft just fits
    const xe = gx1 + R.int(6, 9); // the right bank ends here: beyond it is the pit with the star
    if (xe > 54) return null;
    const yl = hs + R.int(12, 16); // the ball's ledge, up in the corner
    const c = cand(`raft-bridge-${seed}`, 'water', 'The ball can\'t swim! Float the raft in the river as a bridge, and use the plank as a ramp so the ball rolls fast enough to get across.', [
      plank('ledge', 3.5, yl, 7, 23),
      { id: 'ball', type: 'ball', x: 2.5, y: yl + 2.4, kind: 'rubber' },
      plank('bankL', gx0 / 2, hs, gx0, 0),
      plank('bankR', (gx1 + xe) / 2, hs, xe - gx1, 0),
      { id: 'water', type: 'water', x: gx0, y: 0, w: gx1 - gx0, h: hs + 0.3 },
      wall('riverL', gx0 + 0.5, 0, hs - 1),
      wall('riverR', gx1 - 0.5, 0, hs - 1),
      wall('pit', xe - 0.5, 0, hs - 1),
      wall('back', 63, 0, 8),
      goal(xe, 0, 64 - xe, hs, 'ball'),
    ], [{ part: { type: 'raft', len }, count: 1 }, { part: { type: 'plank', rot: 0, len: 14 }, count: 1 }],
    [
      { slot: 0, space: space(gx0 - 6, xe + 2, hs, hs + 8, [0], 2), hint: { x: Math.round((gx0 + gx1) / 2), y: hs + 2, rot: 0 } },
      { slot: 1, space: space(6, gx0 - 6, hs + 2, yl - 2, [21, 22, 23]), hint: { x: 13, y: Math.round(hs + 4), rot: 22 } },
    ], { maxRandom: 0.25, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 11.4 Paddle Power (paddle-wheel + grand-water) =======================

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

const paddlePower: Family = {
  id: 'paddle-power', set: 'water', count: 2, seed0: 253000,
  titles: ['Water Power', 'Waterworks'],
  lessons: [
    { word: 'Water power', text: 'Falling water has energy. The paddle wheel caught it and turned it into spinning, and the belt carried the spin to the conveyor. Pour on the other side, and the wheel turns the other way!', quiz: { q: 'What turned the paddle wheel?', a: ['Falling water', 'A hamster', 'The wind'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    if (!plus) {
      const sx = R.int(10, 24), sy = R.int(24, 30);
      const cx = sx + R.int(7, 12);
      const sc = starConveyor(R, cx);
      if (sc.end > 58) return null;
      const c = cand(`paddle-power-${seed}`, 'water', 'The tap is pouring. Put the paddle wheel where the water will turn it the right way to run the conveyor!', [
        { id: 'tap', type: 'spout', x: sx, y: sy },
        ...sc.parts,
      ], [{ part: { type: 'waterwheel' }, count: 1, ids: ['wheel'] }],
      [{ slot: 0, space: space(3, cx - 4, 4, 4, [0], 1), hint: { x: sx - 2, y: 4, rot: 0 } }], { minNudge: 0.6, maxRandom: 0.3 });
      c.links = [{ id: 'belt', type: 'belt', from: 'wheel', to: 'conveyor' }];
      c.wrong = [[{ slot: 0, x: sx + 2, y: 4, rot: 0 }], [{ slot: 0, x: sx + 1, y: 4, rot: 0 }]];
      return c;
    }
    // Version 2: the tap is off. A ball must roll onto its button first.
    const bx = R.int(3, 7), by = R.int(29, 33);
    const btx = R.int(14, 18);
    const sx = R.int(btx + 9, 30), sy = R.int(24, 30);
    const cx = sx + R.int(7, 10);
    const sc = starConveyor(R, cx);
    if (sc.end > 58) return null;
    const c = cand(`paddle-power-${seed}`, 'water', 'Two jobs: roll the ball onto the button to turn on the tap, and put the paddle wheel where the water will turn it the right way.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'tap', type: 'spout', x: sx, y: sy, startBy: 'button' },
      ...sc.parts,
    ], [{ part: { type: 'plank', rot: 0, len: 14 }, count: 1 }, { part: { type: 'waterwheel' }, count: 1, ids: ['wheel'] }],
    [
      { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23]), hint: { x: bx + 5, y: by - 8, rot: 22 } },
      { slot: 1, space: space(btx + 5, cx - 4, 4, 4, [0], 1), hint: { x: sx - 2, y: 4, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0.6 });
    c.links = [{ id: 'belt', type: 'belt', from: 'wheel', to: 'conveyor' }];
    c.wrong = [[{ slot: 0, x: bx + 5, y: by - 8, rot: 22 }, { slot: 1, x: sx + 2, y: 4, rot: 0 }]];
    return c;
  },
};

// ======================= 11.5 Duck Race: a zigzag with two fans =======================

const duckRace: Family = {
  id: 'duck-race', set: 'water', count: 1, seed0: 254000,
  titles: ['Duck Race'],
  lessons: [
    { word: 'Wind power', text: 'A fan\'s breeze only reaches so far, and it only pushes one way. One fan sent the duck over the waterfall, and the other, turned round, blew it back home.', quiz: { q: 'What pushed the duck along?', a: ['The fan\'s wind', 'A wave', 'A fish'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // An upper pond on a shelf, ending in a waterfall, above a long lower pond. The duck must
    // go right along the top, drop off the end, then come back left under the shelf to the star.
    const yu = R.int(13, 16), xs = R.int(19, 22), hl = R.int(4, 6);
    const dx = xs - R.int(8, 10);
    const c = cand(`duck-race-${seed}`, 'water', 'Duck race! Blow the duck along the top pond and over the waterfall, then blow it back under the shelf to the star. You have two fans: which way must each one face?', [
      plank('shelf', xs / 2, yu, xs, 0),
      { id: 'pond', type: 'water', x: 0, y: yu + 0.25, w: xs, h: 2.5 },
      { id: 'water', type: 'water', x: 0, y: 0, w: 61.5, h: hl },
      wall('tankR', 62, 0, hl + 3),
      { id: 'star', type: 'duck', x: dx, y: yu + 3 },
      goal(0, hl - 2, 15, 5, 'star'),
    ], [{ part: { type: 'fan', dir: 1 }, count: 2 }],
    [
      { slot: 0, space: space(2, dx - 3, yu + 1, yu + 3, [0, 12], 1), hint: { x: dx - 3, y: yu + 1, rot: 0 } },
      { slot: 0, space: space(xs + 7, xs + 14, hl - 2, hl + 1, [0, 12], 1), hint: { x: xs + 10, y: hl - 1, rot: 12 } },
    ], { maxRandom: 0.1, minNudge: 0.6 });
    return c;
  },
};

// ======================= 11.6 Fill the Pail =======================

const fillThePail: Family = {
  id: 'fill-the-pail', set: 'water', count: 2, seed0: 255000,
  titles: ['Heavy Water', 'Bucket Lift'],
  lessons: [
    { word: 'Water is heavy', text: 'A bucket of water is surprisingly heavy! As the pail filled up, it got heavier and heavier, until it was heavier than the star weight, and down it went.', quiz: { q: 'What made the pail heavy?', a: ['The water in it', 'The air', 'Its color'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 7), by = R.int(29, 33);
    const btx = R.int(14, 18);
    const px = R.int(btx + 14, 50), py = R.int(10, 15);
    const lift = pailLift(px, py);
    const c = cand(`fill-the-pail-${seed}`, 'water', 'The star weight is heavier than the empty pail. Roll the ball onto the button to turn on the tap, and put the tap where it will fill the pail!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      ...lift.parts,
    ], [{ part: { type: 'plank', rot: 0, len: 14 }, count: 1 }, { part: { type: 'spout', startBy: 'button' }, count: 1 }],
    [
      { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23]), hint: { x: btx - 8, y: 7, rot: 22 } },
      { slot: 1, space: space(px - 4, px, py + 5, py + 11, [0], 1), hint: { x: px - 2, y: py + 8, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0.6 });
    c.links = lift.links;
    return R.chance(0.5) ? flip(c) : c;
  },
};

// ======================= 11.7 Rising Tide =======================

const risingTide: Family = {
  id: 'rising-tide', set: 'water', count: 2, seed0: 256000,
  titles: ['Rising Tide', 'High Water'],
  lessons: [
    { word: 'Floating up', text: 'Things that float always stay at the top of the water. When the water rose, the duck rose with it, all the way up to the star.', quiz: { q: 'The water gets deeper. What does a floating duck do?', a: ['Rises with it', 'Sinks', 'Stays at the bottom'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // A high shelf on the left, a deep tank beside it, only a little water in it.
    const fillTo = R.int(8, 10), h = fillTo - R.int(4, 5);
    const ys = fillTo + R.int(3, 5); // the shelf: higher than the tank's rim
    const xs = R.int(16, 22); // the shelf's end = the tank's left wall
    const x0 = xs + 1, w = R.int(10, 14);
    if (x0 + w > 58) return null;
    const dx = xs - R.int(4, 6);
    const c = cand(`rising-tide-${seed}`, 'water', 'The star is at the top of the tank, but the water is low. Blow the duck into the tank with the fan, then fill the tank with the tap!', [
      plank('shelf', xs / 2, ys, xs, 0),
      { id: 'star', type: 'duck', x: dx, y: ys + 1.2 },
      { id: 'water', type: 'water', x: x0, y: 0, w, h, fillTo },
      wall('tankL', x0 - 0.5, 0, fillTo + 1.5),
      wall('tankR', x0 + w + 0.5, 0, fillTo + 3),
      goal(x0, fillTo - 1.5, w, 4, 'star'),
    ], [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'spout' }, count: 1 }],
    [
      { slot: 0, space: space(2, xs + 4, ys + 1, ys + 7, [0, 12], 1), hint: { x: dx - 3, y: ys + 1, rot: 0 } },
      { slot: 1, space: space(x0 - 6, x0 + w + 6, fillTo + 4, fillTo + 14, [0]), hint: { x: x0 + 2, y: fillTo + 8, rot: 0 } },
    ], { maxRandom: 0.25, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 11.8 Splash Down (introduces the Water Balloon) =======================

const splashDown: Family = {
  id: 'splash-down', set: 'water', count: 2, seed0: 257000,
  titles: ['Splash Down', 'Water Bomb'],
  lessons: [
    { word: 'Splash', text: 'A water balloon is a stretchy bag of water. Pop it, and the water falls out, right where it was. You popped it over the pail, so the water landed in the pail.', quiz: { q: 'What came out when the water balloon popped?', a: ['Water', 'Air', 'Sand'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // a slide down from the top left; the pail on its pulley further right
    const sy = R.int(22, 26); // slide's low end
    const sl = 14;
    const sxEnd = R.int(14, 18);
    const parts: PartDef[] = [plank('slide', sxEnd - 6, sy + 3.5, sl, 22)];
    if (!plus) {
      const px = sxEnd + R.int(7, 10), py = R.int(9, 12);
      const lift = pailLift(px, py);
      parts.push(...lift.parts);
      const c = cand(`splash-down-${seed}`, 'water', 'This is a water balloon! Fill the pail with its water, so the pail gets heavy. Let the balloon roll down the slide, and put the pin where it will pop it right over the pail.', parts,
        [{ part: { type: 'waterballoon' }, count: 1 }, { part: { type: 'pin', rot: 0 }, count: 1 }],
        [
          { slot: 0, space: space(sxEnd - 12, sxEnd - 6, sy + 5, sy + 9, [0], 1), hint: { x: sxEnd - 10, y: sy + 8, rot: 0 } },
          { slot: 1, space: space(sxEnd - 4, px + 8, 2, sy + 4, [0, 21, 22, 23, 1, 2, 3]), hint: { x: px - 2, y: py + 8, rot: 0 } },
        ], { maxRandom: 0.25, minNudge: 0.5 });
      c.links = lift.links;
      return R.chance(0.5) ? flip(c) : c;
    }
    // Version 2: the balloon is already on the slide, and the pail is far away: steer it there.
    const px = sxEnd + R.int(18, 24), py = R.int(9, 12);
    if (px > 56) return null;
    const lift = pailLift(px, py);
    parts.push({ id: 'wb', type: 'waterballoon', x: sxEnd - 11, y: sy + 8.3 }, ...lift.parts);
    const c = cand(`splash-down-${seed}`, 'water', 'The water balloon will roll down the slide. Steer it toward the pail with the plank, and pop it with the pin right over the pail. The water will make the pail heavy!', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }, { part: { type: 'pin', rot: 0 }, count: 1 }],
      [
        { slot: 0, space: space(sxEnd, px - 6, sy - 8, sy - 1, [0, 21, 22, 23, 1]), hint: { x: sxEnd + 6, y: sy - 4, rot: 23 } },
        { slot: 1, space: space(px - 6, px + 1, py + 4, sy - 2, [0, 21, 22, 23, 1, 2, 3], 1), hint: { x: px - 2, y: py + 7, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.5 });
    c.links = lift.links;
    return R.chance(0.5) ? flip(c) : c;
  },
};

// ======================= 11.9 Water Clock (replaces Ferry) =======================

const waterClock: Family = {
  id: 'water-clock', set: 'water', count: 2, seed0: 258000,
  titles: ['Water Clock', 'Drip Drop Door'],
  lessons: [
    { word: 'Water clock', text: 'Long ago, people told the time with water: it drips in at the same speed, so how full the pot is shows how much time has passed. Your pail was a clock and a switch: when it was full, the door opened.', quiz: { q: 'What opened the trapdoor?', a: ['The full pail', 'The wind', 'A hamster'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // The tap pours from the start. When the pail under it is full, the trapdoor opens: the star
    // ball on it drops, and a plank must roll it over to the star.
    const tx = R.int(8, 16), ty = R.int(20, 26); // tap
    const dx = R.int(26, 32), dy = R.int(20, 24); // trapdoor hinge (left end), 6 long
    const gx = dx + R.int(12, 16);
    if (gx + 6 > 62) return null;
    const c = cand(`water-clock-${seed}`, 'water', 'The trapdoor opens when the pail is full of water. Put the pail under the tap, then use the plank to roll the ball to the star when it drops!', [
      { id: 'tap', type: 'spout', x: tx, y: ty },
      plank('ledge', dx - 2.5, dy - 0.25, 4, 0),
      { id: 'door', type: 'flapdoor', x: dx, y: dy, len: 6, rot: 0, openBy: 'pail' },
      wall('stopL', dx - 5, dy, 3),
      wall('stopR', dx + 6.7, dy - 1, 4),
      { id: 'star', type: 'ball', x: dx + 3, y: dy + 2.6, kind: 'bowling' },
      wall('kerb', gx - 0.5, 0, 3),
      wall('back', gx + 6.5, 0, 12),
      goal(gx, 0, 6, 5, 'star'),
    ], [{ part: { type: 'pail' }, count: 1, ids: ['pail'] }, { part: { type: 'plank', rot: 0, len: 14 }, count: 1 }],
    [
      { slot: 0, space: space(tx - 1, tx + 1, 0, ty - 6, [0], 1), hint: { x: tx, y: 0, rot: 0 } },
      { slot: 1, space: space(dx - 2, gx, 3, dy - 5, [21, 22, 23]), hint: { x: dx + 8, y: Math.round(dy / 2), rot: 23 } },
    ], { maxRandom: 0.15, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 11.10 Water Winch =======================

const waterWinch: Family = {
  id: 'water-winch', set: 'water', count: 2, seed0: 259000,
  titles: ['Water Winch', 'Up the Well'],
  lessons: [
    { word: 'Water mill', text: 'Long ago, people used falling water to turn big wheels that ground flour and lifted heavy loads. Your paddle wheel did the same job: it wound up the winch and lifted the star.', quiz: { q: 'What did people long ago use water wheels for?', a: ['Doing heavy work', 'Making it rain', 'Catching fish'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // The tap pours from the start. The star sits at the bottom of a deep well. Put the paddle
    // wheel under the tap and the winch over the well, and make them turn the same way.
    const tx = R.int(8, 18), ty = R.int(24, 30);
    const wx = R.int(tx + 16, 50); // the well's middle
    const wh = R.int(10, 14);
    const left = R.chance(0.5); // tap over the wheel's left or right side
    const c = cand(`water-winch-${seed}`, 'water', 'The star is stuck down the well! Put the paddle wheel under the tap and the winch over the well. The water turns the wheel, the belt turns the winch. Which way must they turn?', [
      { id: 'tap', type: 'spout', x: tx, y: ty },
      wall('wellL', wx - 2.5, 0, wh),
      wall('wellR', wx + 2.5, 0, wh),
      { id: 'star', type: 'crate', x: wx, y: 1, star: true },
      goal(wx - 3, wh + 4, 6, 8, 'star'),
    ], [{ part: { type: 'waterwheel' }, count: 1, ids: ['wheel'] }, { part: { type: 'winch' }, count: 1, ids: ['winch'] }],
    [
      { slot: 0, space: space(tx - 6, tx + 6, 4, 4, [0], 1), hint: { x: left ? tx + 2 : tx - 2, y: 4, rot: 0 } },
      { slot: 1, space: space(wx - 7, wx + 7, 27, 33, [0, 12], 1), hint: { x: left ? wx - 1 : wx + 1, y: 32, rot: left ? 12 : 0 } },
    ], { maxRandom: 0.15, minNudge: 0.6 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'wheel', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 2 },
    ];
    const hx = left ? tx + 2 : tx - 2;
    c.wrong = [[{ slot: 0, x: hx, y: 4, rot: 0 }, { slot: 1, x: left ? wx + 1 : wx - 1, y: 32, rot: left ? 0 : 12 }]];
    return c;
  },
};

// ======================= 11.11 Rain Maker (replaces Low Bridge): the grand water machine =======================

const rainMaker: Family = {
  id: 'rain-maker', set: 'water', count: 2, seed0: 260000,
  titles: ['Rain Maker', 'Special Delivery'],
  lessons: [
    { word: 'Machines', text: 'Tap, paddle wheel, belt, conveyor, pin, pail, pulley! Each part passed the job to the next one, and water did the work all the way: it turned the wheel, then it filled the pail.', quiz: { q: 'What turned the paddle wheel?', a: ['Falling water', 'The conveyor', 'A balloon'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // tap (on) → the player's paddle wheel → belt → conveyor carries a water balloon to its end →
    // it drops onto the player's pin over the pail → the pail gets heavy → the star weight rises.
    const tx = R.int(6, 12), ty = R.int(26, 30);
    const cx = R.int(18, 22), cy = R.int(18, 22), clen = R.int(12, 16);
    const end = cx + clen;
    const px = end + R.int(4, 6), py = R.int(6, 9);
    if (px + 4 > 62) return null;
    const lift = pailLift(px, py);
    const c = cand(`rain-maker-${seed}`, 'water', 'Make it rain on the pail! The tap\'s water can turn the paddle wheel, the wheel runs the conveyor, and the conveyor carries the water balloon. Then pop it over the pail!', [
      { id: 'tap', type: 'spout', x: tx, y: ty },
      { id: 'conveyor', type: 'conveyor', x: cx, y: cy, len: clen },
      wall('backstop', cx - 1.5, cy - 1, 4),
      { id: 'wb', type: 'waterballoon', x: cx + 2, y: cy + 2.2 },
      ...lift.parts,
    ], [{ part: { type: 'waterwheel' }, count: 1, ids: ['wheel'] }, { part: { type: 'pin', rot: 0 }, count: 1 }],
    [
      { slot: 0, space: space(tx - 3, tx + 3, 4, 4, [0], 1), hint: { x: tx - 2, y: 4, rot: 0 } },
      { slot: 1, space: space(end - 2, px + 1, py + 4, cy - 3, [0, 21, 22, 23, 1, 2, 3], 1), hint: { x: px - 2, y: py + 8, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0.5 });
    c.links = [{ id: 'belt', type: 'belt', from: 'wheel', to: 'conveyor' }, ...lift.links];
    c.wrong = [[{ slot: 0, x: tx + 2, y: 4, rot: 0 }, { slot: 1, x: px - 2, y: py + 8, rot: 0 }]];
    return c;
  },
};

export const WATER_FAMILIES: Family[] = [sinkOrFloat, floatFree, raftBridge, paddlePower, duckRace, fillThePail, risingTide, splashDown, waterClock, waterWinch, rainMaker];
