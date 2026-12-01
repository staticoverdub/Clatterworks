// Music Room: puzzle families with bells, drums and xylophone bars. The goal is a tune to play
// (docs/level-design.md §2.12). Shorter bars ring higher, harder hits ring louder, and a struck
// bell, drum or bar is a trigger that can run a machine.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, catapultScene, goal, mirror, plank, space, wall, type Family } from './families.ts';
import type { LinkDef } from '../../src/sim/level.ts';

/** A bell hanging on a chain from the ceiling, its lip's bottom at `bottom` cells. */
function bell(id: string, x: number, bottom: number, note: number): PartDef {
  const y = bottom + 2.25; // mount is 0.56 m (2.25 cells) above the lip's bottom
  return { id, type: 'bell', x, y, note, hang: 35.9 - y };
}
const tune = (notes: string[], ordered = false): PartDef => ({ id: 'tune', type: 'tune', x: 0, y: 0, notes, ...(ordered ? { ordered } : {}) });
/** The variant this seed makes: even offsets from seed0 are version A, odd ones version B. */
const variant = (seed: number, seed0: number) => (seed - seed0) % 2;
const withSwap = (c: Candidate, a: number, b: number) => Object.assign(c, { wrongSwap: [a, b] as [number, number] });

// ======================= 12.1 Ding =======================

const ding: Family = {
  id: 'ding', set: 'music', count: 1, seed0: 270000,
  titles: ['Ding!'],
  lessons: [
    { word: 'Vibration', text: 'When the ball hit the bell, the bell shook back and forth very fast. That shaking is called vibration, and vibrations make sound.', quiz: { q: 'What made the bell ring?', a: ['The ball hit it', 'The wind', 'A mouse sang'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 8), by = R.int(29, 33);
    const kx = R.int(24, 52), kb = R.int(3, 10);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: R.pick(['bowling', 'rubber'] as const) },
      bell('bell', kx, kb, R.int(0, 7)),
      tune(['bell']),
    ];
    if (R.chance(0.5)) parts.push(wall('wall', R.int(14, kx - 6), 0, R.int(4, 8)));
    const c = cand(`ding-${seed}`, 'music', 'Ring the bell! Put the plank where it will send the ball into the bell.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
      [{ slot: 0, space: space(2, kx - 2, 3, by - 3, [20, 21, 22, 23, 1, 2]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.2 Boom-Ding =======================

const boomDing: Family = {
  id: 'boom-ding', set: 'music', count: 2, seed0: 271000,
  titles: ['Boom, Ding!', 'Trampoline Drum'],
  lessons: [
    { word: 'Bounce', text: 'The drum skin is stretched tight like a trampoline. It pushed the ball back up high, and its wobble made the boom!', quiz: { q: 'Why did the ball bounce so high off the drum?', a: ['The drum skin is springy', 'The ball was angry', 'The drum was hot'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    if (!plus) {
      const sh = R.int(18, 24), sl = R.int(8, 14);
      // the ball drops off the shelf a little past its end; the bell hangs a few steps beyond,
      // a bit lower than the shelf (a bounce never quite gets back as high as it started)
      const kx = sl + R.int(8, 14), kb = R.int(Math.round(sh * 0.68), Math.round(sh * 0.8));
      const c = cand(`boom-ding-${seed}`, 'music', 'The bell is up high! Put the drum where the ball will bounce off it and up into the bell.', [
        plank('shelf', sl / 2, sh, sl, 0),
        { id: 'ball', type: 'ball', x: 2, y: sh + 1.6, kind: 'rubber', vx: R.pick([2.5, 3]) },
        bell('bell', kx, kb, R.int(0, 7)),
        tune(['bell']),
      ], [{ part: { type: 'drum' }, count: 1 }],
      [{ slot: 0, space: space(sl, 60, 0, 0, [0], 1), hint: { x: sl + 4, y: 0, rot: 0 } }], { maxRandom: 0.25 });
      return R.chance(0.5) ? mirror(c) : c;
    }
    // Version 2: the ball just drops from the corner. A plank must send it out to the drum first.
    const bx = R.int(3, 6), by = R.int(30, 33);
    const kx = R.int(28, 34), kb = R.int(19, 23);
    const c = cand(`boom-ding-${seed}`, 'music', 'The ball falls straight down. Use the plank to send it rolling, then put the drum where it lands, so it bounces up into the bell!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      wall('post', 16, 0, R.int(5, 8)),
      bell('bell', kx, kb, R.int(0, 7)),
      tune(['bell']),
    ], [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }, { part: { type: 'drum' }, count: 1 }],
    [
      { slot: 0, space: space(2, 16, 10, by - 4, [20, 21, 22, 23]), hint: { x: bx + 3, y: by - 9, rot: 22 } },
      { slot: 1, space: space(18, 50, 0, 0, [0], 1), hint: { x: kx - 9, y: 0, rot: 0 } },
    ], { maxRandom: 0.15, minNudge: 0.6, sample: 300 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.3 Scale =======================

const scale: Family = {
  id: 'scale', set: 'music', count: 2, seed0: 272000,
  titles: ['Do Re Mi', 'Musical Stairs'],
  lessons: [
    { word: 'Pitch', text: 'Short bars wobble fast and sing high notes. Long bars wobble slowly and sing low notes. Going down the stairs, the bars got shorter, so the notes went up!', quiz: { q: 'On a xylophone, which bars play high notes?', a: ['The short ones', 'The long ones', 'The red ones'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // A staircase of bars going down to the right, each shorter (higher) than the last. One step
    // is too far: the plank must carry the ball across. And one bar is missing: it's in the box.
    const n = R.int(3, 4);
    const lens = [12, 10, 8, 6].slice(0, n);
    const bars: PartDef[] = [];
    let x = R.int(8, 12), y = R.int(28, 31);
    const gapAt = R.int(1, n - 1);
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        x += lens[i - 1] / 2 + lens[i] / 2 + (i === gapAt ? R.int(8, 11) : R.int(1, 2));
        y -= R.int(4, 6);
      }
      bars.push({ id: `bar${i + 1}`, type: 'bar', x, y, len: lens[i], rot: 23 });
    }
    if (x + lens[n - 1] / 2 > 60) return null;
    // the missing bar: one that the ball lands on from a bar, not the first or the one after the gap
    const choices = [...Array(n).keys()].filter((i) => i > 0 && i !== gapAt);
    if (!choices.length) return null;
    const mi = R.pick(choices);
    const miss = bars[mi] as { x: number; y: number; len: number };
    const b0 = bars[0] as { x: number; y: number };
    const prev = bars[gapAt - 1] as { x: number; y: number; len: number };
    const next = bars[gapAt] as { x: number; y: number; len: number };
    const c = cand(`scale-${seed}`, 'music', 'Play the tune: the ball must roll down every bar in order! One bar is missing: put it back in its step. And one plank will help the ball across the gap.', [
      { id: 'ball', type: 'ball', x: b0.x - 4, y: b0.y + 4, kind: 'rubber' },
      ...bars.filter((_, i) => i !== mi),
      tune(bars.map((b) => b.id), true),
    ], [{ part: { type: 'bar', rot: 0, len: miss.len }, count: 1, ids: [`bar${mi + 1}`] }, { part: { type: 'plank', rot: 0, len: R.pick([6, 8]) }, count: 1 }],
    [
      { slot: 0, space: space(miss.x - 3, miss.x + 3, miss.y - 3, miss.y + 3, [22, 23, 0], 1), hint: { x: miss.x, y: miss.y, rot: 23 } },
      { slot: 1, space: space(prev.x, next.x, next.y - 2, prev.y + 2, [20, 21, 22, 23, 0, 1]), hint: { x: Math.round((prev.x + prev.len / 2 + next.x - next.len / 2) / 2), y: Math.round((prev.y + next.y) / 2) + 1, rot: 22 } },
    ], { maxRandom: 0.15, minNudge: 0.5 });
    return c;
  },
};

// ======================= 12.4 Pick the Note =======================

const pickTheNote: Family = {
  id: 'pick-the-note', set: 'music', count: 2, seed0: 273000,
  titles: ['Pick the Note', 'High or Low?'],
  lessons: [
    { word: 'Pitch', text: 'A short bar shakes very fast and makes a high sound. A long bar shakes slowly and makes a low sound. How high or low a sound is called pitch.', quiz: { q: 'A short bar makes a…', a: ['High sound', 'Low sound', 'No sound'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const high = variant(seed, this.seed0) === 0; // version 1 asks for the high note, version 2 the low one
    // A marble rolls down a slide and off its end; a bar under the drop plays its note, then the
    // marble rolls into a basket.
    const sy = R.int(18, 24), sl = 14;
    const sx = 2 + sl / 2;
    const ex = sx + 6; // the slide's low end, roughly
    const want = high ? 'short' : 'long';
    const bins: Candidate['bin'] = [
      { part: { type: 'bar', rot: 0, len: high ? 4 : 12 }, count: 1, ids: [want] },
      { part: { type: 'bar', rot: 0, len: 8 }, count: 1, ids: ['middle'] },
      { part: { type: 'bar', rot: 0, len: high ? 12 : 4 }, count: 1, ids: [high ? 'long' : 'short'] },
    ];
    const bx = ex + R.int(6, 9), by = R.int(8, 11);
    const c = cand(`pick-the-note-${seed}`, 'music', high
      ? 'Play a HIGH note! Pick the bar that sings the highest, and put it where the marble will roll over it.'
      : 'Play a LOW note! Pick the bar that sings the lowest, and put it where the marble will roll over it.', [
      plank('slide', sx, sy, sl, 22),
      { id: 'marble', type: 'ball', x: 5, y: sy + 3.7, kind: 'marble' },
      wall('basketL', bx + 9, 0, 3),
      wall('basketR', bx + 17, 0, 3),
      tune([want]),
    ], bins,
    [{ slot: 0, space: space(ex - 6, bx + 16, 2, sy - 2, [20, 21, 22, 23, 0]), hint: { x: bx, y: by, rot: 22 } }], { maxRandom: 0.3, minNudge: 0.6 });
    c.wrong = [[{ slot: 1, x: bx, y: by, rot: 22 }]];
    withSwap(c, 0, 2);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.5 Two Bells =======================

const twoBells: Family = {
  id: 'two-bells', set: 'music', count: 1, seed0: 274000,
  titles: ['Ding and Dong'],
  lessons: [
    { word: 'Pitch', text: 'The two bells sang different notes. Each bell wobbles at its own speed, and that decides how high or low it sounds. Two planks, two bells, one ball!', quiz: { q: 'How many bells rang?', a: ['Two', 'One', 'None'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 7), by = R.int(30, 33);
    const k1 = R.int(16, 28), k2 = R.int(k1 + 12, 54);
    const c = cand(`two-bells-${seed}`, 'music', 'Ring both bells! One plank sends the ball to the high bell. Where will it fall after that? Catch it with the other plank and roll it to the low bell.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      bell('bell1', k1, R.int(14, 22), R.int(5, 9)),
      bell('bell2', k2, 1, R.int(0, 4)), // low: the ball rolls into it
      tune(['bell1', 'bell2']),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([8, 10]) }, count: 2 }],
    [
      { slot: 0, space: space(2, k1 + 2, 6, by - 3, [20, 21, 22, 23, 1, 2]), hint: { x: bx + 3, y: by - 8, rot: 22 } },
      { slot: 0, space: space(k1 - 14, k1 + 2, 2, 14, [20, 21, 22, 23, 1, 2, 3]), hint: { x: k1 - 7, y: 6, rot: 22 } },
    ], { maxRandom: 0.15, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.6 Toss Ding =======================

const tossDing: Family = {
  id: 'toss-ding', set: 'music', count: 1, seed0: 275000,
  titles: ['Seesaw Song'],
  lessons: [
    { word: 'Lever', text: 'The heavy ball slammed down on the short end, and the seesaw flung the light ball up high enough to ring the bell. A lever can turn a big push into a fast launch!', quiz: { q: 'What threw the ball up to the bell?', a: ['The seesaw', 'The bell', 'A balloon'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const s = catapultScene(R);
    // the bowling ball falls from up high, right over where the short end's tip should go
    const drop = s.px - s.pivot + 1;
    const kx = s.px + R.int(1, 2), kb = R.int(17, 21); // right in the light ball's flight
    const c = cand(`toss-ding-${seed}`, 'music', 'The bowling ball is going to fall! Put the seesaw where it lands, and a light ball on the other end. Can you toss it high enough to ring the bell?', [
      { id: 'heavy', type: 'ball', x: drop, y: R.int(28, 32), kind: 'bowling' },
      bell('bell', kx, kb, R.int(0, 7)),
      tune(['bell']),
    ], [
      { part: { type: 'seesaw', len: s.len, pivot: s.pivot }, count: 1 },
      { part: { type: 'ball', kind: 'rubber' }, count: 1 },
      { part: { type: 'ball', kind: 'steel' }, count: 1 },
    ],
    [
      { slot: 0, space: space(s.px - 6, s.px + 6, 3, 3, [0, 12], 1), hint: { x: s.px, y: 3, rot: 0 } },
      { slot: 1, space: space(s.ball.x - 3, s.ball.x + 3, s.ball.y, s.ball.y + 6, [0], 1), hint: { x: s.ball.x, y: s.ball.y + 1, rot: 0 } },
    ], { maxRandom: 0.15, minNudge: 0.5 });
    withSwap(c, 1, 2);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.7 Doorbell =======================

const doorbell: Family = {
  id: 'doorbell', set: 'music', count: 2, seed0: 276000,
  titles: ['Doorbell', 'Ding-Dong, Hamster!'],
  lessons: [
    { word: 'Sound travels', text: 'When the bell rang, it shook the air, and the shaking travelled all the way to the hamster\'s ears. Sound is shaking air. Your bell was an alarm clock!', quiz: { q: 'What is sound?', a: ['Shaking air', 'Tiny balls', 'Light'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // A bowling ball drops onto the player's spring, which must be tilted to throw it into the
    // bell the player hangs up. The bell wakes the hamster, whose conveyor carries the star away.
    const sx = R.int(6, 12), drop = R.int(5, 7);
    const hx = sx + R.int(17, 20);
    const cx = hx + 6;
    if (cx + 17 > 60) return null;
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: sx, y: drop + 1.5, kind: 'bowling' },
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bell' },
      { id: 'conveyor', type: 'conveyor', x: cx, y: 11, len: 17 },
      { id: 'star', type: 'crate', x: cx + 4, y: 13, star: true },
      goal(cx + 17, 0, 64 - cx - 17, 8, 'star'),
    ];
    const links: LinkDef[] = [{ id: 'belt', type: 'belt', from: 'hamster', to: 'conveyor' }];
    const c = cand(`doorbell-${seed}`, 'music', 'The hamster is asleep! Hang up the bell as a doorbell, and tilt the spring so it throws the falling ball into the bell. Ding! Wake up!', parts,
      [{ part: { type: 'spring', rot: 0, coils: 3 }, count: 1 }, { part: { type: 'bell', note: R.int(0, 7), hang: 3 }, count: 1, ids: ['bell'] }],
      [
        { slot: 0, space: space(sx - 3, sx + 3, 1, 1, [20, 21, 22, 23, 0, 1], 1), hint: { x: sx, y: 1, rot: 23 } },
        { slot: 1, space: space(sx + 2, sx + 12, 13, 17, [0], 1), hint: { x: sx + 7, y: 14, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.5 });
    c.links = links;
    c.wrong = [[{ slot: 0, x: sx, y: 0, rot: 0 }, { slot: 1, x: sx + 7, y: 14, rot: 0 }]];
    return c;
  },
};

// ======================= 12.8 Drum Roll =======================

const drumRoll: Family = {
  id: 'drum-roll', set: 'music', count: 2, seed0: 277000,
  titles: ['Drum Roll', 'Boom Boom Boom'],
  lessons: [
    { word: 'Bouncing back', text: 'The bouncy ball kept coming back down on the drum, and the walls of the pit kept it from bouncing away. It hit the drum again and again. Each bounce was a little lower, because some of its energy turned into sound.', quiz: { q: 'Why did each bounce get lower?', a: ['Energy turned into sound', 'The drum got smaller', 'Gravity got stronger'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const n = variant(seed, this.seed0) === 0 ? 3 : 4;
    // A ball rolls off a high shelf. Further on is a drum pit: a narrow well with tall walls. The
    // plank must throw the ball into the pit, and the drum must stand at its bottom: the walls send
    // the ball back again and again, so it keeps bouncing on the drum. Boom, boom, boom!
    const sh = R.int(18, 24), sl = R.int(6, 12);
    const px = sl + R.int(16, 24); // the pit's middle
    if (px + 5 > 62) return null;
    const pw = 3.5; // half the pit's width, inside
    const c = cand(`drum-roll-${seed}`, 'music', `Drum roll, please! The drum must go boom ${n === 3 ? 'three' : 'four'} times. Put the drum at the bottom of the pit, and use the plank to send the ball in. The walls will send it back to the drum again and again!`, [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.6, kind: 'rubber', vx: 1.5 },
      wall('pitL', px - pw - 0.5, 0, 8),
      wall('pitR', px + pw + 0.5, 0, 12),
      tune(Array(n).fill('drum')),
    ], [{ part: { type: 'drum' }, count: 1, ids: ['drum'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
    [
      { slot: 0, space: space(px - 2, px + 2, 0, 0, [0], 1), hint: { x: px, y: 0, rot: 0 } },
      { slot: 1, space: space(sl, px - 6, 8, sh - 2, [20, 21, 22, 23]), hint: { x: px - 13, y: sh - 7, rot: 22 } },
    ], { maxRandom: 0.15, minNudge: 0.5 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.9 Mouse Band (replaces Bell to Bell: hanging bells don't swing) =======================

const mouseBand: Family = {
  id: 'mouse-band', set: 'music', count: 2, seed0: 278000,
  titles: ['Mouse Band', 'Ding Boom Ding'],
  lessons: [
    { word: 'Rhythm', text: 'The mouse ran back and forth, bumping the bell and the drum in turn: ding, boom, ding! Sounds that come again and again make a rhythm.', quiz: { q: 'What rang the bell?', a: ['The mouse bumped it', 'The wind', 'A ball'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // A low bell hangs near one side and a drum stands further along. The wind-up mouse runs
    // into things and turns round, so between them it plays them in turn, until its spring runs
    // down (8 s): time for three bumps, not four. The tune is bell, drum, bell, so the mouse must
    // set off toward the bell. (A placed drum let the mouse shuttle in a tiny gap either way, so
    // the drum is fixed: this is a one-part "which way, and where to start" puzzle.)
    const kx = R.int(8, 14);
    const d = R.int(16, 18); // bell to drum: far enough that the mouse only has time for three bumps
    const c = cand(`mouse-band-${seed}`, 'music', 'Play ding, boom, ding! The wind-up mouse turns round when it bumps into something. Which way must it face? Hurry: it only runs for a little while!', [
      { id: 'bell', type: 'bell', x: kx, y: 3, note: R.int(0, 7), hang: 32.9 },
      { id: 'drum', type: 'drum', x: kx + d, y: 0 },
      tune(['bell', 'drum', 'bell'], true),
    ], [{ part: { type: 'mouse', dir: 1 }, count: 1 }],
    [{ slot: 0, space: space(kx + 3, kx + d - 3, 0, 0, [0, 12], 1), hint: { x: kx + 4, y: 0, rot: 12 } }],
    { maxRandom: 0.4, minNudge: 0.5 }); // half the random tries face the right way: the flip is the puzzle
    c.wrong = [[{ slot: 0, x: kx + 4, y: 0, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.10 Marble Melody =======================

const marbleMelody: Family = {
  id: 'marble-melody', set: 'music', count: 2, seed0: 279000,
  titles: ['Marble Melody', 'Tumbling Tune'],
  lessons: [
    { word: 'Melody', text: 'A melody is notes played in an order. Change the order, and you get a different tune, even with the same notes. Long bars play low notes, short bars play high ones.', quiz: { q: 'What makes a melody?', a: ['Notes in an order', 'One loud note', 'Silence'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const up = variant(seed, this.seed0) === 0; // version 1: low, middle, high. Version 2: high, middle, low.
    // A marble drops into a tall chute. Three bars, tilted one way then the other, make it zigzag
    // down; it plays each bar it rolls over. The order of the bars makes the tune.
    const x0 = R.int(14, 30); // the chute's left wall
    const mx = x0 + 4;
    const parts: PartDef[] = [
      wall('chuteL', x0, 0, 33),
      wall('chuteR', x0 + 22, 0, 33),
      { id: 'marble', type: 'ball', x: mx, y: 32, kind: 'marble' },
      tune(up ? ['low', 'middle', 'high'] : ['high', 'middle', 'low'], true),
    ];
    const bin: Candidate['bin'] = [
      { part: { type: 'bar', rot: 0, len: 12 }, count: 1, ids: ['low'] },
      { part: { type: 'bar', rot: 0, len: 8 }, count: 1, ids: ['middle'] },
      { part: { type: 'bar', rot: 0, len: 4 }, count: 1, ids: ['high'] },
    ];
    // where each bar goes (relative to the chute), top to bottom
    const spots = up
      ? [{ slot: 0, x: mx + 3, y: 26, rot: 22 }, { slot: 1, x: mx + 11, y: 18, rot: 2 }, { slot: 2, x: mx + 5, y: 11, rot: 22 }]
      : [{ slot: 2, x: mx + 1, y: 26, rot: 22 }, { slot: 1, x: mx + 6, y: 18, rot: 2 }, { slot: 0, x: mx + 2, y: 10, rot: 22 }];
    const c = cand(`marble-melody-${seed}`, 'music', up
      ? 'Play the tune: low, middle, high! Tilt the bars so the marble zigzags down over all three. Which bar goes first?'
      : 'Play the tune: high, middle, low! Tilt the bars so the marble zigzags down over all three. Which bar goes first?', parts, bin,
    spots.map((p) => ({ slot: p.slot, space: space(x0 + 2, x0 + 20, p.y - 3, p.y + 3, [21, 22, 23, 1, 2, 3], 1), hint: { x: p.x, y: p.y, rot: p.rot } })),
    { maxRandom: 0.1, minNudge: 0.5 });
    // the same spots with the long and short bars swapped
    c.wrong = [spots.map((p) => ({ ...p, slot: p.slot === 0 ? 2 : p.slot === 2 ? 0 : 1 }))];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.11 Loud and Soft =======================

const loudAndSoft: Family = {
  id: 'loud-and-soft', set: 'music', count: 2, seed0: 280500,
  titles: ['Loud and Soft', 'Ring It Loud'],
  lessons: [
    { word: 'Loud and soft', text: 'A hard, fast hit makes a big shake and a loud sound. A gentle tap makes a small shake and a quiet sound. The slow marble only whispered, but your fast one rang out!', quiz: { q: 'How do you make a bell ring louder?', a: ['Hit it harder', 'Hit it softer', 'Paint it'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // A bell hangs low over a shelf, under a little roof. A marble already rolls gently into it
    // from the right: too soft to ring. The player's marble must come in fast from the left.
    const hs = R.int(5, 9), kx = R.int(32, 42);
    const kb = hs + 0.6; // lip bottom
    const roof = hs + 5;
    const mount = kb + 2.25;
    const c = cand(`loud-and-soft-${seed}`, 'music', 'Listen: the little marble rolls into the bell too gently to ring it. Use the plank as a ramp and send your marble into the bell FAST!', [
      plank('shelf', kx - 4, hs, 26, 0),
      plank('roof', kx, roof + 0.25, 10, 0),
      { id: 'bell', type: 'bell', x: kx, y: mount, note: R.int(0, 7), hang: roof - mount - 0.4 },
      { id: 'slow', type: 'ball', x: kx + 4, y: hs + 0.8, kind: 'marble', vx: -0.4 },
      tune(['bell']),
    ], [{ part: { type: 'ball', kind: 'marble' }, count: 1 }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
    [
      { slot: 0, space: space(kx - 30, kx - 2, roof + 4, 34, [0], 2), hint: { x: kx - 16, y: 30, rot: 0 } },
      { slot: 1, space: space(kx - 26, kx - 4, hs + 2, hs + 14, [20, 21, 22, 23]), hint: { x: kx - 12, y: hs + 4, rot: 22 } },
    ], { maxRandom: 0.25, minNudge: 0.5 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 12.12 Encore =======================

const encore: Family = {
  id: 'encore', set: 'music', count: 2, seed0: 281500,
  titles: ['Encore!', 'The Big Band'],
  lessons: [
    { word: 'Rhythm', text: 'Boom, ding, ting! Sounds spaced out in time make a rhythm. Your machine was a drummer, a bell ringer and a xylophone player all at once, and the music woke the hamster too.', quiz: { q: 'Sounds spaced out in time make a…', a: ['Rhythm', 'Rainbow', 'Rope'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // ball → the player's drum (boom) → up into the bell (ding) → the bell opens a trapdoor → a
    // marble drops onto the player's bar (ting) → rolls into the player's bowl → the hamster wakes
    // → its winch lifts the star. The tune and the star both count.
    const sh = R.int(17, 24), sl = R.int(6, 12);
    const kx = sl + R.int(10, 12), kb = R.int(Math.round(sh * 0.7), Math.round(sh * 0.76));
    const dx = R.int(26, 33), dy = R.int(24, 29); // trapdoor hinge (left end)
    const hx = 53;
    const wx = 60;
    const parts: PartDef[] = [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.6, kind: 'rubber', vx: 2.5 },
      { id: 'bell', type: 'bell', x: kx, y: kb + 2.25, note: R.int(0, 7), hang: 35.9 - kb - 2.25 },
      plank('ledge', dx - 2.5, dy - 0.25, 4, 0),
      { id: 'door', type: 'flapdoor', x: dx, y: dy, len: 6, rot: 0, openBy: 'bell' },
      wall('stopR', dx + 6.7, dy - 1, 4),
      { id: 'marble', type: 'ball', x: dx + 3, y: dy + 0.8, kind: 'marble' },
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      { id: 'winch', type: 'winch', x: wx, y: 33 },
      { id: 'star', type: 'crate', x: wx - 0.8, y: 1, star: true },
      goal(wx - 4, 20, 7, 9, 'star'),
      tune(['drum', 'bell', 'bar'], true),
    ];
    const c = cand(`encore-${seed}`, 'music', 'Play boom, ding, ting! The drum bounces the ball up to the bell, the bell opens the trapdoor, and the marble must ring the bar and land in the bowl to wake the hamster. Its winch lifts the star!', parts,
      [{ part: { type: 'drum' }, count: 1, ids: ['drum'] }, { part: { type: 'bar', rot: 0, len: 8 }, count: 1, ids: ['bar'] }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(sl, kx + 4, 0, 0, [0], 1), hint: { x: sl + 4, y: 0, rot: 0 } },
        { slot: 1, space: space(dx - 2, dx + 10, dy - 12, dy - 4, [21, 22, 23]), hint: { x: dx + 5, y: dy - 8, rot: 22 } },
        { slot: 2, space: space(dx + 6, hx - 5, 0, 0, [0], 1), hint: { x: dx + 16, y: 0, rot: 0 } },
      ], { maxRandom: 0.1, minNudge: 0.5 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 3 },
    ];
    return c;
  },
};

export const MUSIC_FAMILIES: Family[] = [ding, boomDing, scale, pickTheNote, twoBells, tossDing, drumRoll, loudAndSoft, mouseBand, doorbell, marbleMelody, encore];
