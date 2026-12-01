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
      { id: 'marble', type: 'ball', x: 5, y: sy + 3.2, kind: 'marble' },
      wall('basketL', bx + 9, 0, 3),
      wall('basketR', bx + 17, 0, 3),
      tune([want]),
    ], bins,
    [{ slot: 0, space: space(ex - 2, bx + 6, 3, sy - 3, [20, 21, 22, 23, 0]), hint: { x: bx, y: by, rot: 22 } }], { maxRandom: 0.3, minNudge: 0.6 });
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
    const c = cand(`two-bells-${seed}`, 'music', 'Ring both bells! Use both planks: one for each bell.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      bell('bell1', k1, R.int(14, 22), R.int(5, 9)),
      bell('bell2', k2, R.int(3, 10), R.int(0, 4)),
      tune(['bell1', 'bell2']),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([8, 10]) }, count: 2 }],
    [
      { slot: 0, space: space(2, k1 + 2, 6, by - 3, [20, 21, 22, 23, 1, 2]), hint: { x: bx + 3, y: by - 8, rot: 22 } },
      { slot: 0, space: space(k1 - 4, k2 + 2, 2, 22, [20, 21, 22, 23, 1, 2, 3]), hint: { x: (k1 + k2) >> 1, y: 8, rot: 22 } },
    ], { maxRandom: 0.08, sample: 2000 });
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
  titles: ['Doorbell', 'Wake-Up Call'],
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
        { slot: 0, space: space(sx - 2, sx + 2, 0, 0, [20, 21, 22, 23, 0], 1), hint: { x: sx, y: 0, rot: 23 } },
        { slot: 1, space: space(sx + 2, sx + 12, 10, 16, [0], 1), hint: { x: sx + 7, y: 14, rot: 0 } },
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
    { word: 'Bouncing back', text: 'The wall sent the ball back, so it hit the drum again and again. Each bounce was a little lower, because some of its energy turned into sound.', quiz: { q: 'Why did each bounce get lower?', a: ['Energy turned into sound', 'The drum got smaller', 'Gravity got stronger'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const n = variant(seed, this.seed0) === 0 ? 3 : 4;
    // a ball rolls off a shelf and out over the open floor: one bounce on a drum sends it flying
    // away. A wall stood up beyond the drum sends it back for more.
    const sh = R.int(12, 18), sl = R.int(8, 12);
    const vx = R.pick([2, 2.5]);
    const c = cand(`drum-roll-${seed}`, 'music', `Drum roll, please! The drum must go boom ${n === 3 ? 'three' : 'four'} times. Put the drum where the ball lands, and stand the plank up as a wall to send it back again and again.`, [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.6, kind: 'rubber', vx },
      tune(Array(n).fill('drum')),
    ], [{ part: { type: 'drum' }, count: 1, ids: ['drum'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
    [
      { slot: 0, space: space(sl, sl + 14, 0, 0, [0], 1), hint: { x: sl + 6, y: 0, rot: 0 } },
      { slot: 1, space: space(sl + 6, sl + 20, 5, 7, [6, 5, 7], 1), hint: { x: sl + 12, y: 6, rot: 6 } },
    ], { maxRandom: 0.15, minNudge: 0.5, sample: 300 });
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
    // A low bell hangs near one side. The wind-up mouse runs into things and turns round, so
    // between the bell and a drum it plays them in turn, until its spring runs down (8 s).
    // The tune is bell, drum, bell: the mouse must set off toward the bell.
    const kx = R.int(8, 14);
    const d = R.int(16, 18); // bell to drum: far enough that the mouse only has time for three bumps
    const c = cand(`mouse-band-${seed}`, 'music', 'Play ding, boom, ding! The wind-up mouse turns round when it bumps into something. Put down the drum, and the mouse facing the right way. It only runs for a little while!', [
      { id: 'bell', type: 'bell', x: kx, y: 3, note: R.int(0, 7), hang: 32.9 },
      tune(['bell', 'drum', 'bell'], true),
    ], [{ part: { type: 'mouse', dir: 1 }, count: 1 }, { part: { type: 'drum' }, count: 1, ids: ['drum'] }],
    [
      { slot: 0, space: space(kx + 3, kx + d - 3, 0, 0, [0, 12], 1), hint: { x: kx + 4, y: 0, rot: 12 } },
      { slot: 1, space: space(kx + 6, kx + 24, 0, 0, [0], 1), hint: { x: kx + d, y: 0, rot: 0 } },
    ], { maxRandom: 0.15, minNudge: 0.5 });
    c.wrong = [[{ slot: 0, x: kx + 4, y: 0, rot: 0 }, { slot: 1, x: kx + d, y: 0, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const MUSIC_FAMILIES: Family[] = [ding, boomDing, scale, pickTheNote, twoBells, tossDing, doorbell, drumRoll, mouseBand];
void catapultScene; void goal; void plank; void withSwap; void variant;
