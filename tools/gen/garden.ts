// Wild Garden: puzzle families with mushrooms, leaves, apple trees and sunflowers that grow
// (docs/level-design.md §2.14). Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

/** The variant this seed makes: even offsets from seed0 are version 1, odd ones version 2. */
const variant = (seed: number, seed0: number) => (seed - seed0) % 2;
/** A goal with its own id (for puzzles with two goals). */
const goalN = (id: string, x: number, y: number, w: number, h: number, target: string): PartDef => ({ id, type: 'goal', x, y, w, h, target });
/** A low basket: two little walls round a goal box on the floor (or a shelf at y). */
function basket(n: string, x: number, w: number, target: string, y = 0, gid = 'goal', back = 2): PartDef[] {
  return [wall(`basketL${n}`, x - 0.5, y, 2), wall(`basketR${n}`, x + w + 0.5, y, back), goalN(gid, x, y, w, 3, target)];
}
/** An apple tree whose branch reaches right, with one apple hanging from it. */
function tree(id: string, tx: number, apple: string, y = 0, dir: 1 | -1 = 1, reach = 2.5): PartDef[] {
  return [
    { id, type: 'tree', x: tx, y, dir },
    { id: apple, type: 'apple', x: tx + reach * dir, y: y + 6.2, on: id },
  ];
}
/** Where a bowling ball rolling off a shelf end (x = sl, top at sh) at vx m/s meets a mushroom cap. */
function landX(sl: number, sh: number, vx: number) {
  const t = Math.sqrt((2 * (sh + 1.8 - 3.9) * 0.25) / 9.8);
  return Math.round(sl + (vx * 5 / 7) * t * 4 - 1); // it rolls, so it leaves at 5/7 of its speed
}
/** Mirror a candidate whose links name sides (pulley ropes): mirror() handles the parts. */
function flip(c: Candidate): Candidate {
  const m = mirror(c);
  m.links = (c.links ?? []).map((l) => (l.type === 'pulleyRope' ? { ...l, a: l.b, b: l.a } : l));
  return m;
}
const HEAD = 0.52 / 0.25; // a sunflower's head starts this many cells above its pot's bottom
/** Sunflower Lever: the button ledge's height (its top is a cell higher) and the flower's growth. */
const LEDGE = 3, GROW = 6;

// ======================= 14.1 Mushroom Hop =======================

const mushroomHop: Family = {
  id: 'mushroom-hop', set: 'garden', count: 2, seed0: 360000,
  titles: ['Mushroom Hop', 'Toadstool Catch'],
  lessons: [
    { word: 'Springy', text: 'The mushroom cap is soft and springy. It squashed down, then sprang back up and threw the heavy ball high!', quiz: { q: 'Why did the bowling ball bounce on the mushroom?', a: ['The mushroom is springy', 'The ball was light', 'It was windy'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    const sh = R.int(22, 27), sl = R.int(8, 11);
    if (!plus) {
      const gh = R.int(Math.round(sh * 0.35), Math.round(sh * 0.5));
      const gx = sl + R.int(14, 20), gl = R.int(10, 13);
      if (gx + gl > 62) return null;
      const vx = R.pick([2, 2.5]);
      const c = cand(`mushroom-hop-${seed}`, 'garden', 'A bowling ball hardly bounces at all. Put the mushroom where the ball will land, and bounce it up onto the shelf!', [
        plank('shelf', sl / 2, sh, sl, 0),
        { id: 'ball', type: 'ball', x: 2, y: sh + 1.8, kind: 'bowling', vx },
        plank('high', gx + gl / 2, gh, gl, 0),
        wall('lip', gx + gl - 1, gh + 0.5, 3),
        goal(gx, gh + 0.5, gl - 1.5, 6, 'ball'),
      ], [{ part: { type: 'mushroom' }, count: 1 }],
      [{ slot: 0, space: space(sl - 2, gx, 0, 0, [0], 1), hint: { x: landX(sl, sh, vx), y: 0, rot: 0 } }], { maxRandom: 0.25 });
      return R.chance(0.5) ? mirror(c) : c;
    }
    // Version 2: the mushroom throws the ball over a tall fence, and there's no shelf to land on:
    // the plank must catch it, up in the nest by the far wall.
    const vx = R.pick([2, 2.5]);
    const mx = landX(sl, sh, vx); // where the ball lands
    const fx = mx + R.int(5, 6), fh = R.int(8, 9);
    const gy = R.int(6, 7), gx = fx + 6, gw = 10;
    const c = cand(`mushroom-hop-${seed}`, 'garden', 'Bounce the bowling ball over the fence with the mushroom. Then put the plank where it can catch the ball, up in the star!', [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.8, kind: 'bowling', vx },
      wall('fence', fx, 0, fh),
      wall('post', gx + gw, gy, 36 - gy),
      goal(gx, gy, gw, 6, 'ball'),
    ], [{ part: { type: 'mushroom' }, count: 1 }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
    [
      { slot: 0, space: space(sl + 2, fx - 3, 0, 0, [0], 1), hint: { x: mx, y: 0, rot: 0 } },
      { slot: 1, space: space(fx + 4, gx + gw - 4, gy - 4, gy + 2, [0, 23, 22]), hint: { x: gx + 4, y: gy - 1, rot: 23 } },
    ], { maxRandom: 0.3, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 14.2 Leaf Drift =======================

const leafDrift: Family = {
  id: 'leaf-drift', set: 'garden', count: 2, seed0: 361000,
  titles: ['Falling Leaf', 'Leaf Zigzag'],
  lessons: [
    { word: 'Air resistance', text: 'A leaf is light and flat, so the air pushes back on it as it falls. That\'s why leaves float down slowly, and a breeze can carry them a long way.', quiz: { q: 'Why does a leaf fall slowly?', a: ['The air holds it up', 'It\'s heavy', 'It\'s sleepy'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    if (!plus) {
      const lx = R.int(8, 20), ly = R.int(28, 33);
      const gx = lx + R.int(5, 8), gw = R.int(6, 8);
      const parts: PartDef[] = [
        { id: 'star', type: 'leaf', x: lx, y: ly },
        goal(gx, 0, gw, 7, 'star'),
        wall('fence', gx - 0.5, 0, R.int(3, 6)),
      ];
      const c = cand(`leaf-drift-${seed}`, 'garden', 'The leaf will float straight down. Put the fan where its breeze will carry the leaf to the star!', parts,
        [{ part: { type: 'fan', dir: 1 }, count: 1 }],
        [{ slot: 0, space: space(2, lx + 2, 0, ly - 4, [0, 12]), hint: { x: lx - 3, y: Math.round(ly / 2), rot: 0 } }], { maxRandom: 0.3 });
      return R.chance(0.5) ? mirror(c) : c;
    }
    // Version 2: the leaf falls onto the roof of a shed, but the star is inside it. One fan blows
    // the leaf past the roof; the other, turned round, blows it back in along the floor.
    const lx = R.int(14, 20), ly = R.int(31, 33), uy = R.int(10, 12);
    const parts: PartDef[] = [
      { id: 'star', type: 'leaf', x: lx, y: ly },
      plank('roof', lx, uy, 10, 0),
      wall('back', lx - 5.5, 0, uy - 0.3),
      goal(lx - 5, 0, 9, uy - 1, 'star'),
    ];
    const c = cand(`leaf-drift-${seed}`, 'garden', 'The star is inside the shed, but the leaf will land on its roof! Use one fan to blow the leaf past the roof, and the other to blow it back in. Tap ⇆ to turn a fan round.', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 2 }],
      [
        { slot: 0, space: space(2, lx - 2, uy + 2, ly - 4, [0]), hint: { x: lx - 4, y: uy + 6, rot: 0 } },
        { slot: 0, space: space(lx + 8, 62, 0, 4, [12]), hint: { x: lx + 14, y: 0, rot: 12 } },
      ], { maxRandom: 0.15, minNudge: 0.6 });
    c.wrong = [[{ slot: 0, x: lx - 4, y: uy + 6, rot: 0 }, { slot: 0, x: lx + 14, y: 0, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 14.3 Apple Drop =======================

const appleDrop: Family = {
  id: 'apple-drop', set: 'garden', count: 2, seed0: 362000,
  titles: ['Apple Drop', 'Apple Slide'],
  lessons: [
    { word: 'Gravity', text: 'Bump! The tree shook, the apple let go, and gravity pulled it down. A scientist called Isaac Newton wondered about falling apples, too!', quiz: { q: 'What made the apple fall?', a: ['The tree was bumped', 'The apple jumped', 'It was night'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    const bx = R.int(3, 7), by = R.int(29, 33);
    const tx = R.int(24, 32);
    const ax = tx + 2.5;
    // the basket is off to the side, beyond the branch: a plank must catch the apple and roll it there
    const gx = Math.round(ax) + R.int(5, 7), gw = 5;
    if (gx + gw > 61) return null;
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      ...tree('tree', tx, 'star'),
      ...basket('', gx, gw, 'star', 0, 'goal', 5),
    ];
    // version 2: a pond under the branch: an apple that falls in floats there for good
    if (plus) parts.push(wall('bank', tx + 1.3, 0, 2), { id: 'pond', type: 'water', x: tx + 1.5, y: 0, w: gx - tx - 2, h: 1.6 });
    const c = cand(`apple-drop-${seed}`, 'garden', plus
      ? 'Roll the ball into the tree to shake the apple down. Catch the apple with a plank, so it rolls over the pond and into the basket!'
      : 'Roll the ball into the tree to shake the apple down. The basket is too far away: catch the apple with a plank and roll it into the basket!', parts,
    [{ part: { type: 'plank', rot: 0, len: 14 }, count: 1 }, { part: { type: 'plank', rot: 0, len: 10 }, count: 1 }],
    [
      { slot: 0, space: space(2, tx - 4, 4, by - 3, [21, 22, 23]), hint: { x: bx + 5, y: by - 6, rot: 22 } },
      { slot: 1, space: space(Math.round(ax), gx + 2, 2, 5, [22, 23]), hint: { x: Math.round(ax) + 4, y: 4, rot: 23 } },
    ], { maxRandom: 0.15, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 14.4 Grow Up =======================

const growUp: Family = {
  id: 'grow-up', set: 'garden', count: 2, seed0: 363000,
  titles: ['Grow, Sunflower!', 'Thirsty Flower'],
  lessons: [
    { word: 'Growing', text: 'Plants need water to grow. The more water the sunflower drank, the taller it grew, lifting the apple up towards the sun!', quiz: { q: 'What does a plant need to grow?', a: ['Water', 'Sand', 'Noise'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    const px = R.int(34, 46), grow = R.int(10, 14);
    // version 2: the pot stands on a tall garden bed, so the goal is way up high
    const py = plus ? R.int(6, 9) : 0;
    const gy = Math.round(py + HEAD + grow) - 1;
    const bx = R.int(3, 7), by = R.int(29, 33), btx = R.int(20, 24);
    const parts: PartDef[] = [
      { id: 'pot', type: 'pot', x: px, y: py, grow },
      { id: 'star', type: 'apple', x: px, y: py + HEAD + 0.8 },
      goal(px - 3, gy, 6, 4, 'star'),
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 2.6, 0, 20),
    ];
    if (plus) parts.push(plank('bed', px, py - 0.5, 8, 0), wall('bedL', px - 3.5, 0, py - 1), wall('bedR', px + 3.5, 0, py - 1));
    const c = cand(`grow-up-${seed}`, 'garden', 'The button turns the tap on. Put the tap over the flower pot, and roll the ball onto the button. Water makes the sunflower grow and lift the apple!', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }, { part: { type: 'spout', startBy: 'button' }, count: 1 }],
      [
        { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23]), hint: { x: bx + 4, y: by - 5, rot: 23 } },
        { slot: 1, space: space(px - 4, px + 4, gy + 5, 33, [0], 1), hint: { x: px + 1, y: Math.min(33, gy + 7), rot: 0 } },
    ], { maxRandom: 0.15, minNudge: 0.6 });
    return c;
  },
};

// ======================= 14.5 Bounce Bonk =======================

const bounceBonk: Family = {
  id: 'bounce-bonk', set: 'garden', count: 1, seed0: 364000,
  titles: ['Bounce and Bonk'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, mushroom, mushroom, tree, apple! Each bounce carried the ball further, until it bonked the tree and gravity did the rest.', quiz: { q: 'What did the ball bounce off before hitting the tree?', a: ['The mushroom', 'The apple', 'The sun'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(24, 28), sl = R.int(8, 10);
    // a ditch between two fences: one bounce lands the ball in it, a second bounce gets it out
    const m1 = landX(sl, sh, 2), m2 = m1 + 10; // a bounce carries the ball about 10 cells on
    const f1 = m1 + R.int(4, 6), f2 = m2 + R.int(4, 5);
    const tx = m2 + R.int(11, 12);
    const gx = tx + 1.5, gw = 5;
    if (gx + gw > 62) return null;
    const c = cand(`bounce-bonk-${seed}`, 'garden', 'Two fences are in the way! Bounce the bowling ball off one mushroom, then the other, to bonk the tree and drop the apple into the star.', [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.8, kind: 'bowling', vx: 2 },
      wall('fence1', f1, 0, R.int(6, 7)),
      wall('fence2', f2, 0, R.int(6, 7)),
      ...tree('tree', tx, 'star'),
      ...basket('', gx, gw, 'star'),
    ], [{ part: { type: 'mushroom' }, count: 2 }],
    [
      { slot: 0, space: space(sl, f1 - 2, 0, 0, [0], 1), hint: { x: m1, y: 0, rot: 0 } },
      { slot: 0, space: space(f1 + 2, f2 - 2, 0, 0, [0], 1), hint: { x: m2, y: 0, rot: 0 } },
    ], { maxRandom: 0.35, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 14.6 Beanstalk Elevator =======================

const beanstalk: Family = {
  id: 'beanstalk-elevator', set: 'garden', count: 2, seed0: 365000,
  titles: ['Beanstalk Elevator', 'Going Up, Going Over'],
  lessons: [
    { word: 'Growing', text: 'Plants grow up toward the light, and they can lift things as they grow. A sunflower can grow taller than a grown-up in one summer!', quiz: { q: 'What can a growing plant do?', a: ['Lift things up', 'Fly', 'Sing'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // The ball rests on a little peg. The tap is already pouring, onto the floor. A pot under the
    // ball (and under the water) grows a stalk that lifts it, up into the breeze of a fan on the
    // ledge, which blows it off the flower onto the high shelf.
    const ax = R.int(24, 32), py = R.int(4, 6);
    const sh = R.int(15, 19);
    const grow = Math.round(sh + 1 - HEAD);
    const s0 = ax + 2, sl = R.int(12, 16);
    const parts: PartDef[] = [
      plank('peg', ax, py, 2, 0),
      { id: 'star', type: 'ball', x: ax, y: py + 1.6, kind: 'rubber' },
      { id: 'tap', type: 'spout', x: ax - 1.6, y: R.int(29, 32) },
      plank('ledge', ax - 7, sh - 0.4, 6, 0),
      plank('shelf', s0 + sl / 2, sh - 0.4, sl, 0),
      wall('lip', s0 + sl - 0.5, sh, 2),
      goal(s0 + 1, sh, sl - 2, 5, 'star'),
    ];
    // version 2: the fan comes facing the wrong way
    const dir = plus ? -1 : 1;
    const c = cand(`beanstalk-elevator-${seed}`, 'garden', plus
      ? 'The tap is already running! A watered sunflower grows and lifts what sits on it. Put the pot under the ball, then put the fan on the ledge to blow the ball onto the shelf. Which way must the fan blow?'
      : 'The tap is already running! A watered sunflower grows and lifts what sits on it. Put the pot under the ball, then put the fan on the ledge to blow the ball onto the shelf.', parts,
    [{ part: { type: 'pot', grow }, count: 1 }, { part: { type: 'fan', dir }, count: 1 }],
    [
      { slot: 0, space: space(ax - 2, ax + 2, 0, 0, [0], 1), hint: { x: ax, y: 0, rot: 0 } },
      { slot: 1, space: space(ax - 9, ax - 4, sh, sh, [plus ? 12 : 0], 1), hint: { x: ax - 6, y: sh, rot: plus ? 12 : 0 } },
    ], { maxRandom: 0.15, minNudge: 0.5 });
    if (plus) c.wrong = [[{ slot: 0, x: ax, y: 0, rot: 0 }, { slot: 1, x: ax - 6, y: sh, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 14.7 Rain Dance (crossover: Water Balloon) =======================

const rainDance: Family = {
  id: 'rain-dance', set: 'garden', count: 2, seed0: 366000,
  titles: ['Rain Dance', 'Greenhouse Shower'],
  lessons: [
    { word: 'Rain', text: 'Plants drink water through their roots. Rain soaks into the soil, and the roots suck it up so the plant can grow.', quiz: { q: 'How do plants drink water?', a: ['Through their roots', 'Through their petals', 'They don\'t drink'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // A greenhouse up high (so nothing can fall far enough onto it to burst by itself). The pot
    // inside has an apple on its flower. Pop the water balloon with the pin right over the pot:
    // one splash makes the flower grow about 5 cells, lifting the apple into the star.
    const P = R.int(20, 22), px = R.int(30, 40);
    const parts: PartDef[] = [
      wall('trunk', px, 0, P - 0.8),
      plank('floor', px - 0.5, P - 0.4, 15, 0),
      plank('roof', px - 0.5, P + 10, 15, 0),
      wall('back', px + 6.8, P, 9.6),
      { id: 'pot', type: 'pot', x: px, y: P, grow: 5 },
      { id: 'star', type: 'apple', x: px, y: P + HEAD + 0.8 },
      goal(px - 3, P + HEAD + 4, 6, 3.5, 'star'),
    ];
    if (plus) parts.push(plank('gutter', px - 9.5, P + 6.7, 14, 23));
    else parts.push(wall('kerb', px - 7.8, P, 1.5));
    const bin: Candidate['bin'] = [{ part: { type: 'waterballoon' }, count: 1 }, { part: { type: 'pin', rot: 0 }, count: 1 }];
    const c = cand(`rain-dance-${seed}`, 'garden', plus
      ? 'A water balloon is full of water. Roll it down the gutter into the greenhouse, and pop it with the pin over the flower pot. The splash waters the flower!'
      : 'A water balloon is full of water. Pop it with the pin over the flower pot, and the splash waters the flower so it grows!', parts, bin,
    plus ? [
      { slot: 0, space: space(px - 22, px - 8, P + 9, P + 14, [0], 1), hint: { x: px - 15, y: P + 11, rot: 0 } },
      { slot: 1, space: space(px - 7, px + 6, P + 1, P + 7, [0], 1), hint: { x: px + 3, y: P + 2, rot: 0 } },
    ] : [
      { slot: 0, space: space(px - 5, px + 5, P + 4, P + 8, [0], 1), hint: { x: px + 4, y: P + 6, rot: 0 } },
      { slot: 1, space: space(px - 5, px + 5, P + 1, P + 3, [0], 1), hint: { x: px + 4, y: P + 1, rot: 0 } },
    ], { maxRandom: 0.15, minNudge: 0.5 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 14.8 Two Trees =======================

const twoTrees: Family = {
  id: 'two-trees', set: 'garden', count: 2, seed0: 367000,
  titles: ['Two Trees', 'Orchard Run'],
  lessons: [
    { word: 'Keep going', text: 'After bumping the first tree, the ball still had lots of energy left, enough to bump another one.', quiz: { q: 'How many trees did one ball bump?', a: ['Two', 'One', 'Three'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // The ball bounces off the mushroom onto tree 1's leafy top (its apple drops into basket 1),
    // rolls off the far side, and the plank must carry it on into tree 2's trunk.
    const sh = R.int(24, 28), sl = R.int(7, 9);
    const m1 = landX(sl, sh, 2);
    const t1 = m1 + 8, t2 = t1 + (plus ? 21 : 19);
    const g1 = t1 - 5, g2 = t2 + 1.5;
    if (g2 + 5 > 62) return null;
    const parts: PartDef[] = [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.8, kind: 'bowling', vx: 2 },
      ...tree('tree1', t1, 'apple1', 0, -1),
      ...basket('1', g1, 3.5, 'apple1', 0, 'goal1'),
      wall('hedge', t1 + 15, 0, 4),
      ...tree('tree2', t2, 'apple2'),
      ...basket('2', g2, 5, 'apple2', 0, 'goal2'),
    ];
    const c = cand(`two-trees-${seed}`, 'garden', 'Fill BOTH baskets! Bounce the bowling ball off the mushroom onto the first tree, then use the plank to send it on to the second tree.', parts,
      [{ part: { type: 'mushroom' }, count: 1 }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(sl, g1 - 3, 0, 0, [0], 1), hint: { x: m1, y: 0, rot: 0 } },
        { slot: 1, space: space(t1 + 6, t1 + 16, 4, 12, [21, 22, 23, 0]), hint: { x: t1 + 11, y: 8, rot: 23 } },
      ], { maxRandom: 0.15, minNudge: 0.5 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 14.9 Sunflower Lever =======================

const sunflowerLever: Family = {
  id: 'sunflower-lever', set: 'garden', count: 2, seed0: 368000,
  titles: ['Flower Power', 'Push, Petals, Push!'],
  lessons: [
    { word: 'Plant power', text: 'Growing plants push very slowly but very strongly. The sunflower pushed the seesaw up all by itself, and tree roots can even crack a sidewalk!', quiz: { q: 'What can growing tree roots do?', a: ['Crack a sidewalk', 'Run away', 'Make music'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // A seesaw on a pedestal, its left end held down by a crate. The tap is already pouring, just
    // past that end. A pot under the end grows and slowly pushes it up; the other end comes down on
    // the button, which snips the rope holding up the weight; the weight drops and the pulley lifts
    // the star.
    const b = 4, half = plus ? 7 : 8;
    const sx = plus ? R.int(23, 26) : R.int(17, 20), E = sx - half;
    const hx = plus ? R.int(40, 42) : R.int(47, 50);
    const parts: PartDef[] = [
      plank('pedestal', sx, b - 0.4, 5, 0),
      wall('post', sx, 0, b - 0.8),
      { id: 'saw', type: 'seesaw', x: sx, y: b + 3, len: 2 * half, pivot: half },
      { id: 'load', type: 'crate', x: E + 2, y: b + 4.6 },
      { id: 'tap', type: 'spout', x: E - 0.8, y: R.int(28, 32) },
      plank('ledge', sx + half - 1, LEDGE + 0.6, 5, 0),
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'weight', type: 'weight', x: hx, y: R.int(20, 23) },
      { id: 'pulley', type: 'pulley', x: hx + 3, y: 32 },
      { id: 'star', type: 'crate', x: hx + 6, y: 1, star: true },
      goal(hx + 4, R.int(17, 20), 5, 7, 'star'),
    ];
    const c = cand(`sunflower-lever-${seed}`, 'garden', 'The tap is already running. Put the pot where the water falls, under the end of the seesaw, so the growing flower pushes it up. Put the button where the other end comes down: it cuts the rope!', parts,
      [{ part: { type: 'pot', grow: GROW }, count: 1 }, { part: { type: 'button' }, count: 1, ids: ['button'] }],
      [
        { slot: 0, space: space(E - 6, E + 6, 0, 0, [0], 1), hint: { x: E, y: 0, rot: 0 } },
        { slot: 1, space: space(sx + half - 7, sx + half + 5, LEDGE + 1, LEDGE + 7, [0], 1), hint: { x: sx + half - 1, y: LEDGE + 1, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.5 });
    c.links = [
      { id: 'tether', type: 'rope', a: 'hook', b: 'weight', cutBy: 'button' },
      { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'star' },
    ];
    return R.chance(0.5) ? flip(c) : c;
  },
};

// ======================= 14.10 Apple Snack =======================

const appleSnack: Family = {
  id: 'apple-snack', set: 'garden', count: 2, seed0: 369000,
  titles: ['Apple Snack', 'Apple for Breakfast'],
  lessons: [
    { word: 'Food is fuel', text: 'Food gives animals energy to move. The apple gave the hamster the energy to run, and its running lifted the star.', quiz: { q: 'What gives animals energy?', a: ['Food', 'Rain', 'Shadows'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // A tree on a hill. The wind-up mouse bumps its trunk; the apple drops onto a rock, rolls off,
    // and the mushroom bounces it over the fence into the hamster's bowl. The hamster wakes up and
    // runs, and its belt turns the winch that lifts the star.
    const H = R.int(9, 11), tx = plus ? R.int(22, 24) : R.int(16, 18);
    const rx = tx + 5.5; // the rock under the branch
    const mx = tx + 11; // where the apple lands
    const fx = mx + R.int(4, 5), bx = fx + 5;
    const hx = bx + 8, wx = R.int(56, 58);
    const parts: PartDef[] = [
      // a hill with steep sides: a mouse walking the wrong way falls off it
      plank('hill', tx - 5.25, H - 0.4, 13.5, 0),
      wall('hillside', tx + 1, 0, H - 0.8),
      wall('hillback', tx - 11.5, 0, H - 0.8),
      ...tree('tree', tx, 'apple', H, 1, 3.2),
      plank('rock', rx, H - 2, 6, 22),
      wall('fence', fx, 0, 5),
      { id: 'bowl', type: 'bowl', x: bx, y: 0 },
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      { id: 'winch', type: 'winch', x: wx, y: 33 },
      plank('perch', wx - 1, 7.6, 4, 0),
      { id: 'star', type: 'crate', x: wx - 1, y: 9, star: true },
      { ...goal(wx - 4, 20, 6, 8, 'star') },
    ];
    const c = cand(`apple-snack-${seed}`, 'garden', plus
      ? 'The hamster is hungry! Send the wind-up mouse to bump the tree (tap ⇆ to turn it round), then bounce the apple into the bowl with the mushroom. A fed hamster runs and lifts the star!'
      : 'The hamster is hungry! Send the wind-up mouse to bump the tree, then bounce the falling apple into the bowl with the mushroom. A fed hamster runs and lifts the star!', parts,
    [{ part: { type: 'mouse', dir: plus ? -1 : 1 }, count: 1 }, { part: { type: 'mushroom' }, count: 1 }],
    [
      { slot: 0, space: space(tx - 10, tx - 3, 0, H, [plus ? 12 : 0], 1), hint: { x: tx - 6, y: H, rot: plus ? 12 : 0 } },
      { slot: 1, space: space(tx + 3, bx - 4, 0, 0, [0], 1), hint: { x: mx, y: 0, rot: 0 } },
    ], { maxRandom: 0.15, minNudge: 0.5 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 2 },
    ];
    if (plus) c.wrong = [[{ slot: 0, x: tx - 6, y: H, rot: 0 }, { slot: 1, x: mx, y: 0, rot: 0 }]];
    return c;
  },
};

export const GARDEN_FAMILIES: Family[] = [mushroomHop, leafDrift, appleDrop, growUp, bounceBonk, beanstalk, rainDance, twoTrees, sunflowerLever, appleSnack];
