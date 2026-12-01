// Up and Away: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const NOMIRROR = typeof process !== 'undefined' && !!process.env?.NOMIRROR;

// 3.4 Cut Loose (kept, trimmed): version 1 steers the ball onto the scissors' button. Version 2 (odd seeds) has an
// iron HEAVY plate instead: the bowling ball alone isn't heavy enough, so the crate has to be on it too.
const cutLoose: Family = {
  id: 'cut-loose', set: 'pulleys', count: 2, seed0: 120000,
  titles: ['Cut Loose', 'Heavy Plate'],
  lessons: [
    { word: 'Tension', text: 'The rope was pulling up on the star the whole time. Ropes can only pull. Cut the rope, and gravity wins!', quiz: { q: 'What can a rope do?', a: ['Only pull', 'Only push', 'Push and pull'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 10), by = R.int(28, 33);
    const btx = R.int(18, 30);
    const hx = R.int(44, 56), sy = R.int(16, 24);
    const heavy = seed % 2 === 1;
    const c = cand(`cut-loose-${seed}`, 'pulleys', heavy
      ? 'The iron plate is HEAVY: the bowling ball alone can\'t push it down. Put the crate on the plate, then roll the ball on too, and snip goes the rope!'
      : 'The button works the scissors. Get the ball onto the button to cut the rope!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      heavy ? { id: 'button', type: 'button', x: btx, y: 0, heavy: true } : { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + (heavy ? 3.2 : 4), 0, 4),
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'star', type: 'crate', x: hx, y: sy, star: true },
      goal(hx - 6, 0, 12, 8, 'star'),
    ], heavy
      ? [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }, { part: { type: 'crate' }, count: 1 }]
      : [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
    heavy
      ? [
        { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]), hint: { x: bx + 5, y: by - 10, rot: 22 } },
        { slot: 1, space: space(btx - 4, btx + 2, 2, 6, [0], 1), hint: { x: btx + 2, y: 2, rot: 0 } },
      ]
      : [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }], heavy ? { maxRandom: 0.15, sample: 200 } : {});
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' }];
    return c;
  },
};

// 3.5 Open Sesame (introduces the Flap Door): the player's plank steers the bowling ball onto a button; the button
// opens the trapdoor the star is sitting on, far away, and the star drops into the goal.
const openSesame: Family = {
  id: 'open-sesame', set: 'pulleys', count: 2, seed0: 120100,
  titles: ['Door in the Floor', 'Trapdoor'],
  lessons: [
    { word: 'Trapdoor', text: 'A trapdoor is a floor that can swing open. When nothing holds it up, gravity swings it down, and whatever was on top falls through.', quiz: { q: 'What swung the trapdoor open?', a: ['Gravity', 'The wind', 'A hamster'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 10), by = R.int(28, 33);
    const btx = R.int(18, 28);
    const sh = R.int(14, 22), d0 = R.int(42, 48), dl = 6;
    const ball = R.chance(0.5);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      plank('shelfL', (d0 - 6 + d0 - 1) / 2, sh, 5, 0),
      { id: 'door', type: 'flapdoor', x: d0, y: sh, len: dl, rot: 0, openBy: 'button' },
      plank('shelfR', d0 + dl + 3.5, sh, 5, 0),
      ball ? { id: 'star', type: 'ball', x: d0 + 3, y: sh + 1.7, kind: 'rubber' } : { id: 'star', type: 'crate', x: d0 + 3, y: sh + 1.5, star: true },
      goal(d0 - 1, 0, dl + 4, 6, 'star'),
    ];
    if (ball) parts.push(wall('lipL', d0 - 1, sh + 0.4, 1.5), wall('lipR', d0 + dl + 1, sh + 0.4, 1.5));
    const c = cand(`open-sesame-${seed}`, 'pulleys', 'The button opens the trapdoor under the star! Use the plank to roll the ball onto the button.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14]) }, count: 1 }],
      [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }], { maxRandom: 0.3 });
    return R.chance(0.5) && !NOMIRROR ? mirror(c) : c;
  },
};

// 3.6 Heavier Wins (introduces the Pail): a big pulley with the star weight on one side and nothing on the other. The
// player hangs the pail on the empty side and chooses what to put in it: only the steel ball makes the pail heavier
// than the weight (decoys: marble, rubber ball), so the pail sinks and the star rises to the high goal.
const heavierWins: Family = {
  id: 'heavier-wins', set: 'pulleys', count: 2, seed0: 120200,
  titles: ['Heavier Wins', 'Tug of War'],
  lessons: [
    { word: 'Heavier wins', text: 'A pulley is like a tug of war between its two sides. The heavier side pulls down, and that lifts the lighter side up. The little steel ball is small, but it is heavy!', quiz: { q: 'On a pulley, which side goes down?', a: ['The heavier side', 'The lighter side', 'The left side'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const px = R.int(20, 44), pyl = R.int(26, 31);
        const parts: PartDef[] = [
      { id: 'pulley', type: 'pulley', x: px, y: pyl, big: true },
      { id: 'star', type: 'weight', x: px + 2, y: 1.05 },
      goal(px + 0.5, 7, 3, pyl - 12, 'star'),
    ];
    const ph = R.int(10, 16);
    const c = cand(`heavier-wins-${seed}`, 'pulleys', 'Hang the pail right under the empty side of the pulley, then drop a ball in it. Which ball is heavy enough to pull the star up?', parts,
      [
        { part: { type: 'pail' }, count: 1, ids: ['pail'] },
        { part: { type: 'ball', kind: 'marble' }, count: 1 },
        { part: { type: 'ball', kind: 'steel' }, count: 1 },
        { part: { type: 'ball', kind: 'rubber' }, count: 1 },
      ],
      [
        { slot: 0, space: space(px - 4, px, 8, pyl - 8, [0], 1), hint: { x: px - 2, y: ph, rot: 0 } },
        { slot: 2, space: space(px - 4, px, 10, pyl - 4, [0], 1), hint: { x: px - 2, y: ph + 4, rot: 0 } },
      // the puzzle is the choice of ball (the decoys are proven wrong by wrongSwap and wrong), not the spot, so
      // a random spot in the small space under the pulley may well work
      ], { maxRandom: 0.5, sample: 100, wrongSwap: [2, 1] } as Partial<Candidate>);
    c.links = [{ id: 'rope', type: 'pulleyRope', pulley: 'pulley', a: 'pail', b: 'star' }];
    c.wrong = [[{ slot: 0, x: px - 2, y: ph, rot: 0 }, { slot: 3, x: px - 2, y: ph + 4, rot: 0 }]];
    return R.chance(0.5) && !NOMIRROR ? mirror(c) : c;
  },
};

// 3.7 Two Ropes: the star hangs from two ropes, each with its own scissors and button. Cutting one only makes the star
// swing on the other: the player routes both balls, one plank each, onto both buttons.
const twoRopes: Family = {
  id: 'two-ropes', set: 'pulleys', count: 2, seed0: 120300,
  titles: ['Two Ropes', 'Snip, Snip!'],
  lessons: [
    { word: 'Sharing the load', text: 'Two ropes were sharing the star\'s weight. Cutting one wasn\'t enough; the other rope held it all by itself.', quiz: { q: 'The star hung on two ropes. How many had to be cut?', a: ['Both', 'One', 'None'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sx = R.int(28, 36), sy = R.int(16, 22);
    const h1 = sx - R.int(5, 8), h2 = sx + R.int(5, 8);
    const b1x = R.int(4, 8), b2x = R.int(56, 60), by1 = R.int(28, 33), by2 = R.int(28, 33);
    const t1 = R.int(13, 18), t2 = R.int(46, 51);
    const parts: PartDef[] = [
      { id: 'ball1', type: 'ball', x: b1x, y: by1, kind: 'bowling' },
      { id: 'ball2', type: 'ball', x: b2x, y: by2, kind: 'bowling' },
      { id: 'buttonA', type: 'button', x: t1, y: 0 },
      wall('stopA', t1 + 3.5, 0, 4),
      { id: 'buttonB', type: 'button', x: t2, y: 0 },
      wall('stopB', t2 - 3.5, 0, 4),
      { id: 'hook1', type: 'hook', x: h1, y: 34 },
      { id: 'hook2', type: 'hook', x: h2, y: 34 },
      { id: 'star', type: 'crate', x: sx, y: sy, star: true },
      goal(sx - 5, 0, 10, 7, 'star'),
    ];
    const c = cand(`two-ropes-${seed}`, 'pulleys', 'The star hangs on TWO ropes, and each button cuts one. Use a plank for each ball, so both buttons get pressed!', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 2 }],
      [
        { slot: 0, space: space(2, t1 + 2, 3, by1 - 3, [21, 22, 23, 20]), hint: { x: b1x + 5, y: by1 - 10, rot: 22 } },
        { slot: 0, space: space(t2 - 2, 62, 3, by2 - 3, [1, 2, 3, 4]), hint: { x: b2x - 5, y: by2 - 10, rot: 2 } },
      ], { maxRandom: 0.1, sample: 300 });
    c.links = [
      { id: 'ropeA', type: 'rope', a: 'hook1', b: 'star', cutBy: 'buttonA' },
      { id: 'ropeB', type: 'rope', a: 'hook2', b: 'star', cutBy: 'buttonB' },
    ];
    return R.chance(0.5) && !NOMIRROR ? mirror(c) : c;
  },
};

// 3.8 Double Click: the player's crate presses button 1, which opens the trapdoor under a bowling ball. The ball drops
// onto a slide, and the player's plank steers it onto button 2, whose scissors drop the counterweight: the pulley
// lifts the star. One switch sets off the next.
const doubleClick: Family = {
  id: 'double-click', set: 'pulleys', count: 2, seed0: 120400,
  titles: ['Double Click', 'Button, Button'],
  lessons: [
    { word: 'Switch', text: 'A button is a switch: a small press that turns something else on. One switch can set off the next switch, and the next.', quiz: { q: 'What is a button?', a: ['A switch', 'A wheel', 'A rope'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const b1 = R.int(3, 8);
    const dx = R.int(14, 22), dy = R.int(22, 30);
    const sx0 = dx + 1, sy0 = dy - R.int(5, 7), slen = R.int(10, 12);
    const sx1 = sx0 + slen * 0.866, sy1 = sy0 - slen * 0.5;
    const b2 = Math.round(sx1) - R.int(2, 4); // under the slide: the ball has to be turned back
    const wx = R.int(47, 55);
    const wy = R.int(18, 26), gy = wy - R.int(4, 6);
    if (b2 + 6 > wx - 4) return null;
    const parts: PartDef[] = [
      { id: 'button1', type: 'button', x: b1, y: 0 },
      plank('perchL', dx - 2.5, dy, 4, 0),
      { id: 'door', type: 'flapdoor', x: dx, y: dy, len: 4, rot: 0, openBy: 'button1' },
      plank('perchR', dx + 6.5, dy, 4, 0),
      { id: 'heavy', type: 'ball', x: dx + 2, y: dy + 1.9, kind: 'bowling' },
      plank('slide', (sx0 + sx1) / 2, (sy0 + sy1) / 2, slen, 22),
      { id: 'button2', type: 'button', x: b2, y: 0 },
      wall('stop2', b2 - 3.5, 0, 4),
      wall('fence', wx - 4, 0, 3),
      { id: 'hookT', type: 'hook', x: wx, y: 34 },
      { id: 'pulley', type: 'pulley', x: wx + 3, y: 32 },
      { id: 'weight', type: 'weight', x: wx, y: wy },
      { id: 'star', type: 'crate', x: wx + 6, y: 1, star: true },
      goal(wx + 4, gy, 6, 8, 'star'),
    ];
    const c = cand(`double-click-${seed}`, 'pulleys', 'Two buttons! Drop the crate on the first button to open the trapdoor. Then steer the falling ball onto the second button with the plank.', parts,
      [{ part: { type: 'crate' }, count: 1 }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(2, dx - 4, 2, 20, [0], 1), hint: { x: b1, y: 3, rot: 0 } },
        { slot: 1, space: space(Math.round(sx1), Math.round(sx1) + 12, 2, Math.round(sy1), [1, 2, 3, 4, 0]), hint: { x: Math.round(sx1) + 5, y: Math.round(sy1 / 2), rot: 2 } },
      ], { maxRandom: 0.15, sample: 300 });
    c.links = [
      { id: 'tether', type: 'rope', a: 'hookT', b: 'weight', cutBy: 'button2' },
      { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'star' },
    ];
    return c;
  },
};

// 3.9 Pail Elevator: the star rides in a pail on a big pulley. The heavy stone on the other side is tied up; the
// player's plank rolls a ball onto the button, the scissors cut the tie, the stone drops and the pail rises. At the top
// its rim catches a peg and it tips, pouring the star onto a high shelf; the player's second plank bridges it to the goal.
const pailElevator: Family = {
  id: 'pail-elevator', set: 'pulleys', count: 2, seed0: 120500,
  titles: ['Pail Elevator', 'Going Up, Tipping Out'],
  lessons: [
    { word: 'Elevator', text: 'An elevator is a box on a rope, lifted by a weight going down the other side. Real lifts in buildings use a heavy counterweight just like this.', quiz: { q: 'What went down to lift the pail?', a: ['A heavy weight', 'A balloon', 'A feather'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const px = R.int(34, 48), pyl = 31;
    const pegY = R.int(18, 25);
    const shY = pegY - 2, sh0 = px - R.int(13, 15), sh1 = px - 5;
    const gx1 = sh0 - R.int(8, 10), gy = shY - R.int(3, 5);
    const btx = R.int(px + 8, 60);
    if (gx1 < 6) return null;
    const parts: PartDef[] = [
      { id: 'pulley', type: 'pulley', x: px, y: pyl, big: true },
      { id: 'pail', type: 'pail', x: px - 2, y: 0 },
      { id: 'star', type: 'ball', x: px - 2, y: 1.7, kind: 'rubber' },
      { id: 'hookT', type: 'hook', x: px + 2, y: 34 },
      { id: 'stone', type: 'weight', x: px + 2, y: pegY + 2 },
      plank('peg', px - 4.5, pegY, 2.6, 0),
      plank('shelf', (sh0 + sh1) / 2, shY - (sh1 - sh0) * 0.134 + 0.6, Math.round((sh1 - sh0) / 0.966), 1),
      plank('ledge', gx1 / 2, gy, gx1, 0),
      goal(0, gy, gx1 - 1, 6, 'star'),
      { id: 'button', type: 'button', x: btx, y: 0 },
    ];
    const c = cand(`pail-elevator-${seed}`, 'pulleys', 'The star is riding in the pail! Drop the crate on the button to cut the rope: the weight drops and up goes the pail. At the top it tips out: build a bridge to the star!', parts,
      [{ part: { type: 'crate' }, count: 1 }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(px + 5, 62, 2, 30, [0], 1), hint: { x: btx, y: 4, rot: 0 } },
        { slot: 1, space: space(gx1 - 4, sh0 + 3, gy - 2, shY + 2, [1, 2, 0, 23]), hint: { x: Math.round((gx1 + sh0) / 2), y: Math.round((gy + shY) / 2), rot: 1 } },
      ], { maxRandom: 0.15, sample: 300 });
    c.links = [
      { id: 'tether', type: 'rope', a: 'hookT', b: 'stone', cutBy: 'button' },
      { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'pail', b: 'stone' },
    ];
    return c;
  },
};

export const PULLEYS_FAMILIES: Family[] = [cutLoose, openSesame, heavierWins, twoRopes, doubleClick, pailElevator];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng | typeof mirror | typeof NOMIRROR);
