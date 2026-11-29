// Wild Garden: puzzle families with mushrooms, leaves, apple trees and sunflowers that grow.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef } from '../../src/sim/level.ts';
import { rng } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const mushroomHop: Family = {
  id: 'mushroom-hop', set: 'garden', count: 6, seed0: 50000,
  titles: ['Mushroom Hop', 'Toadstool Trampoline', 'Spring Up', 'Squishy Bounce', 'Fungus Fling', 'Boing in the Woods'],
  lessons: [
    { word: 'Springy', text: 'The mushroom cap is soft and springy. It squashed down, then sprang back up and threw the heavy ball high!' },
    { word: 'Energy', text: 'The falling ball\'s energy went into squashing the mushroom, and the mushroom gave it back as a big bounce.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(20, 28), sl = R.int(8, 12);
    const gh = R.int(Math.round(sh * 0.35), Math.round(sh * 0.55));
    const gx = sl + R.int(14, 22), gl = R.int(10, 14);
    if (gx + gl > 62) return null;
    const c = cand(`mushroom-hop-${seed}`, 'garden', 'A bowling ball hardly bounces at all. Put the mushroom where the ball will land, and bounce it up onto the shelf!', [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.8, kind: 'bowling', vx: R.pick([2, 2.5]) },
      plank('high', gx + gl / 2, gh, gl, 0),
      wall('lip', gx + gl - 1, gh + 0.5, 3),
      goal(gx, gh + 0.5, gl - 1.5, 6, 'ball'),
    ], [{ part: { type: 'mushroom' }, count: 1 }],
    [{ slot: 0, space: space(sl - 2, gx, 0, 0, [0], 1) }], { maxRandom: 0.25 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const leafDrift: Family = {
  id: 'leaf-drift', set: 'garden', count: 9, seed0: 50500,
  titles: ['Falling Leaf', 'Autumn Breeze', 'Drifting Down', 'Leaf Glider', 'Blow the Leaf', 'Gone With the Breeze', 'Floaty Leaf', 'Leaf Landing', 'Swoosh', 'Feather Light'],
  lessons: [
    { word: 'Air resistance', text: 'A leaf is light and flat, so the air pushes back on it as it falls. That\'s air resistance, and it\'s why leaves float down slowly.' },
    { word: 'Wind', text: 'A breeze can push a falling leaf a long way, because the leaf is light and drifts down so slowly.' },
  ],
  make(seed) {
    const R = rng(seed);
    const lx = R.int(8, 22), ly = R.int(28, 33);
    const gx = lx + R.int(4, 8), gw = R.int(6, 8); // within the breeze's reach
    if (gx + gw > 62) return null;
    const parts: PartDef[] = [
      { id: 'star', type: 'leaf', x: lx, y: ly },
      goal(gx, 0, gw, 7, 'star'),
    ];
    if (R.chance(0.5)) parts.push(wall('fence', gx - 0.5, 0, R.int(3, 6)));
    const c = cand(`leaf-drift-${seed}`, 'garden', 'The leaf will float straight down. Put the fan where its breeze will carry the leaf to the star!', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }],
      [{ slot: 0, space: space(2, lx + 4, 0, ly - 2, [0, 12]) }], { maxRandom: 0.3 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const appleDrop: Family = {
  id: 'apple-drop', set: 'garden', count: 8, seed0: 51000,
  titles: ['Apple Drop', 'Shake the Tree', 'Bonk!', 'Harvest Time', 'Falling Fruit', 'Apple a Day', 'Orchard', 'Newton\'s Apple', 'Tree Bump'],
  lessons: [
    { word: 'Gravity', text: 'Bump! The tree shook, the apple let go, and gravity pulled it straight down. A scientist called Isaac Newton wondered about falling apples, too!' },
    { word: 'Gravity', text: 'Things fall because the Earth pulls everything towards it. That pull is called gravity.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 8), by = R.int(28, 33);
    const tx = R.int(26, 44);
    const ax = tx + R.int(2, 3); // the apple hangs under the branch (to the right)
    const gx = tx + 1.5, gw = 5; // a basket right beside the trunk, under the branch
    const c = cand(`apple-drop-${seed}`, 'garden', 'Get the apple into the star! Send the ball to bump the tree, and the apple will fall.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'tree', type: 'tree', x: tx, y: 0, dir: 1 },
      { id: 'star', type: 'apple', x: ax, y: 6.2, on: 'tree' },
      goal(gx, 0, gw, 3, 'star'),
      wall('basketL', gx - 0.5, 0, 2),
      wall('basketR', gx + gw + 0.5, 0, 2),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
    [{ slot: 0, space: space(2, tx - 2, 3, by - 3, [20, 21, 22, 23]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const growUp: Family = {
  id: 'grow-up', set: 'garden', count: 9, seed0: 51500,
  titles: ['Grow, Sunflower!', 'Reach for the Sky', 'Watering Can', 'Up, Up, Up', 'Green Thumb', 'Beanstalk', 'Sprout', 'Thirsty Flower', 'Sky High Bloom'],
  lessons: [
    { word: 'Growing', text: 'Plants need water to grow. The more water the sunflower drank, the taller it grew, all the way up towards the sun!' },
    { word: 'Plant power', text: 'A growing plant is strong! Roots and stems can push soil, rocks, and even an apple up as they grow.' },
  ],
  make(seed) {
    const R = rng(seed);
    const px = R.int(20, 44), grow = R.int(10, 18);
    const headY = 0.52 / 0.25; // the head starts 0.52 m above the pot's bottom
    const gy = Math.round(headY + grow) - 1;
    const parts: PartDef[] = [
      { id: 'pot', type: 'pot', x: px, y: 0, grow },
      { id: 'star', type: 'apple', x: px, y: headY + 0.8 },
      goal(px - 3, gy, 6, 4, 'star'),
    ];
    if (R.chance(0.5)) {
      // Variant: the tap is fixed and switched by a button; steer the ball onto the button.
      const bx = R.int(3, 7), by = R.int(29, 33), btx = R.int(12, Math.min(18, px - 8));
      parts.push(
        { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
        { id: 'button', type: 'button', x: btx, y: 0 },
        wall('stop', btx + 4, 0, 4),
        { id: 'tap', type: 'spout', x: px + 1, y: R.int(gy + 6, 33), startBy: 'button' },
      );
      return cand(`grow-up-${seed}`, 'garden', 'The button turns on the tap. Water the sunflower, and it will grow and lift the apple to the star!', parts,
        [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14]) }, count: 1 }],
        [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }]);
    }
    return cand(`grow-up-${seed}`, 'garden', 'Put the tap where it will water the sunflower. As it grows, it will lift the apple up to the star!', parts,
      [{ part: { type: 'spout' }, count: 1 }],
      [{ slot: 0, space: space(4, 60, gy + 5, 33, [0], 1) }], { minNudge: 0.6 });
  },
};

const bounceBonk: Family = {
  id: 'bounce-bonk', set: 'garden', count: 5, seed0: 52000,
  titles: ['Bounce and Bonk', 'Up the Tree', 'Mushroom Mischief', 'Treetop Bump', 'Forest Machine'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, mushroom, tree, apple! The bounce carried the ball\'s energy up into the tree, and gravity did the rest.' },
    { word: 'Springy', text: 'The mushroom cap is soft and springy. It squashed down, then sprang back up and threw the heavy ball high!' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(22, 28), sl = R.int(8, 12);
    const tx = sl + R.int(12, 18);
    const ax = tx + R.int(2, 3);
    const gx = tx + 1.5, gw = 5;
    if (gx + gw > 62) return null;
    // A low fence keeps the ball from rolling into the tree along the floor: it has to bounce.
    const c = cand(`bounce-bonk-${seed}`, 'garden', 'Bounce the bowling ball off the mushroom and into the tree, so the apple falls into the star!', [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.8, kind: 'bowling', vx: R.pick([1.5, 2]) },
      wall('fence', tx - 4, 0, R.int(5, 7)),
      { id: 'tree', type: 'tree', x: tx, y: 0, dir: 1 },
      { id: 'star', type: 'apple', x: ax, y: 6.2, on: 'tree' },
      goal(gx, 0, gw, 3, 'star'),
      wall('basketL', gx - 0.5, 0, 2),
      wall('basketR', gx + gw + 0.5, 0, 2),
    ], [{ part: { type: 'mushroom' }, count: 1 }],
    [{ slot: 0, space: space(sl - 2, tx - 6, 0, 0, [0], 1) }], { maxRandom: 0.3 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const GARDEN_FAMILIES: Family[] = [mushroomHop, leafDrift, appleDrop, growUp, bounceBonk];
