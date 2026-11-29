// Music Room: puzzle families with bells, drums and xylophone bars. The goal is a tune to play.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, catapultScene, mirror, plank, space, wall, type Family } from './families.ts';

/** A bell hanging on a chain from the ceiling, its lip's bottom at `bottom` cells. */
function bell(id: string, x: number, bottom: number, note: number): PartDef {
  const y = bottom + 2.25; // mount is 0.56 m (2.25 cells) above the lip's bottom
  return { id, type: 'bell', x, y, note, hang: 35.9 - y };
}
const tune = (notes: string[], ordered = false): PartDef => ({ id: 'tune', type: 'tune', x: 0, y: 0, notes, ordered });

const ding: Family = {
  id: 'ding', set: 'music', count: 8, seed0: 30000,
  titles: ['Ding!', 'Ring My Bell', 'Ding Dong', 'Bell Ringer', 'Ting!', 'Dinner Bell', 'Wake-Up Bell', 'Clang!'],
  lessons: [
    { word: 'Vibration', text: 'When the ball hit the bell, the bell shook back and forth very fast. That shaking is called vibration, and vibrations make sound.' },
    { word: 'Sound waves', text: 'The bell\'s shaking pushed on the air, and the air carried the sound to your ears, like ripples spreading across a pond.' },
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

const boomDing: Family = {
  id: 'boom-ding', set: 'music', count: 8, seed0: 30500,
  titles: ['Boom, Ding!', 'Drum Jump', 'Bounce Up High', 'Big Boom', 'Trampoline Drum', 'Boom Bap', 'Rat-a-Tat', 'Drum Roll'],
  lessons: [
    { word: 'Bounce', text: 'The drum skin is stretched tight like a trampoline. It pushed the ball back up, and its wobble made the boom!' },
    { word: 'Vibration', text: 'A drum\'s skin wobbles when something hits it. The wobble pushes the air, and the air carries the boom to your ears.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(18, 24), sl = R.int(8, 14);
    // the ball drops off the shelf a little past its end; the bell hangs a few steps beyond,
    // a bit lower than the shelf (a bounce never quite gets back as high as it started)
    const kx = sl + R.int(8, 14), kb = R.int(Math.round(sh * 0.68), Math.round(sh * 0.8)); // above a floor bounce, below a drum bounce
    const c = cand(`boom-ding-${seed}`, 'music', 'The bell is up high! Put the drum where the ball will bounce off it and up into the bell.', [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.6, kind: 'rubber', vx: R.pick([2.5, 3]) },
      bell('bell', kx, kb, R.int(0, 7)),
      tune(['bell']),
    ], [{ part: { type: 'drum' }, count: 1 }],
    [{ slot: 0, space: space(sl, 60, 0, 0, [0], 1) }], { maxRandom: 0.25 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const scale: Family = {
  id: 'scale', set: 'music', count: 6, seed0: 31000,
  titles: ['Do Re Mi', 'Going Down', 'Musical Stairs', 'Plinky Plonk', 'Low and High', 'Xylophone', 'Tumbling Tune'],
  lessons: [
    { word: 'Pitch', text: 'Short bars wobble fast and sing high notes. Long bars wobble slowly and sing low notes. How high or low a note sounds is called pitch.' },
    { word: 'Melody', text: 'You played the notes one after another, in order. That\'s all a tune is: notes in a row!' },
  ],
  make(seed) {
    const R = rng(seed);
    // A staircase of bars going down to the right, each shorter (higher) than the last.
    // One step is too far: the plank must carry the ball across.
    const n = R.int(3, 4);
    const lens = [12, 10, 8, 6].slice(0, n);
    const bars: PartDef[] = [];
    let x = R.int(8, 12), y = R.int(28, 31);
    const gapAt = R.int(1, n - 1);
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        x += lens[i - 1] / 2 + lens[i] / 2 + (i === gapAt ? R.int(8, 12) : R.int(1, 2));
        y -= i === gapAt ? R.int(4, 6) : R.int(4, 6);
      }
      bars.push({ id: `bar${i + 1}`, type: 'bar', x, y, len: lens[i], rot: 23 });
    }
    if (x + lens[n - 1] / 2 > 60) return null;
    const b0 = bars[0] as { x: number; y: number };
    const prev = bars[gapAt - 1] as { x: number; y: number; len: number };
    const next = bars[gapAt] as { x: number; y: number; len: number };
    const c = cand(`scale-${seed}`, 'music', 'Play the tune: make the ball roll down every bar in order! One plank will help it across the gap.', [
      { id: 'ball', type: 'ball', x: b0.x - 4, y: b0.y + 4, kind: 'rubber' },
      ...bars,
      tune(bars.map((b) => b.id), true),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([6, 8]) }, count: 1 }],
    [{ slot: 0, space: space(prev.x, next.x, next.y - 2, prev.y + 2, [20, 21, 22, 23, 0, 1]) }], { maxRandom: 0.25 });
    return c;
  },
};

const twoBells: Family = {
  id: 'two-bells', set: 'music', count: 5, seed0: 31500,
  titles: ['Ding and Dong', 'Double Ding', 'Two Tones', 'Bell Duet', 'Ding-a-Ling'],
  lessons: [
    { word: 'Loud and soft', text: 'A hard hit makes a big wobble and a loud sound. A gentle tap makes a small wobble and a quiet sound.' },
    { word: 'Pitch', text: 'The two bells sang different notes. Each bell wobbles at its own speed, and that decides how high or low it sounds.' },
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

const tossDing: Family = {
  id: 'toss-ding', set: 'music', count: 5, seed0: 32000,
  titles: ['Fling a Ding', 'Seesaw Song', 'Catapult Chime', 'Up and Ding', 'Launch a Note'],
  lessons: [
    { word: 'Lever', text: 'The seesaw flung the ball up high enough to ring the bell. A lever can turn a big push into a fast launch!' },
    { word: 'Vibration', text: 'When the ball hit the bell, the bell shook back and forth very fast. That shaking is called vibration, and vibrations make sound.' },
  ],
  make(seed) {
    const R = rng(seed);
    const s = catapultScene(R);
    const kx = R.int(s.px - 14, s.px + 2), kb = R.int(14, 24);
    const c = cand(`toss-ding-${seed}`, 'music', 'Drop something heavy on the short end of the seesaw. Can you toss the ball high enough to ring the bell?', [
      { id: 'saw', type: 'seesaw', x: s.px, y: 3, len: s.len, pivot: s.pivot },
      { id: 'ball', type: 'ball', x: s.ball.x, y: s.ball.y, kind: 'rubber' },
      bell('bell', kx, kb, R.int(0, 7)),
      tune(['bell']),
    ], [{ part: { type: 'ball', kind: 'bowling' }, count: 1 }, { part: { type: 'ball', kind: 'marble' }, count: 1 }],
    [{ slot: 0, space: space(s.px - 6, s.px + 2, 8, 34, [0], 1) }]);
    (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [0, 1];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const MUSIC_FAMILIES: Family[] = [ding, boomDing, scale, twoBells, tossDing];
