// Brain Busters: the hardest core set (docs/level-design.md §2.10). Decoy-heavy bins, AND-triggers,
// parts used in odd orientations, and the order of events. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, pinsAbove, plank, space, wall, type Family } from './families.ts';

const SET = 'advanced';
/** Mirror half the rooms (NOMIRROR=1 in the environment keeps them unmirrored, for tracing). */
const maybeMirror = (R: ReturnType<typeof rng>, c: Candidate) => (R.chance(0.5) && !(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.NOMIRROR ? mirror(c) : c);
const BALL_R = { bowling: 1.4, steel: 0.6, rubber: 1.2, marble: 0.4, boulder: 1.4 } as const;

/**
 * A level shelf from x0 to x1 (top surface at y + 0.4) with a button sunk into it at bx, its cap
 * flush with the shelf, so a ball rolling along presses it on the way past instead of bouncing off.
 */
function deckWithButton(pre: string, btn: string, x0: number, x1: number, y: number, bx: number, tilt = false): PartDef[] {
  const o = y - 0.64; // button origin: cap top level with the shelf top
  // tilt: the part past the button slopes gently down (15°), so the ball keeps rolling
  const rl = x1 - bx - 1.8, c = Math.cos(Math.PI / 12), s = Math.sin(Math.PI / 12);
  const right = tilt ? plank(`${pre}R`, bx + 2.2 + (rl / 2) * c, y - 0.4 - (rl / 2) * s, Math.round(rl / c), 23) : plank(`${pre}R`, (bx + 1.8 + x1) / 2, y, rl, 0);
  return [
    plank(`${pre}L`, (x0 + bx - 1.8) / 2, y, bx - 1.8 - x0, 0),
    right,
    plank(`${pre}S`, bx, o - 0.6, 3.2, 0),
    { id: btn, type: 'button', x: bx, y: o },
  ];
}

/** A ball of `kind` resting on plank `p` at x: its centre (a hair above the surface). */
function ballOn(id: string, p: PartDef, x: number, kind: keyof typeof BALL_R): PartDef {
  const pl = p as Extract<PartDef, { type: 'plank' }>;
  const a = (pl.rot * 15 * Math.PI) / 180;
  const y = pl.y + (x - pl.x) * Math.tan(a) + (0.45 + BALL_R[kind]) / Math.cos(a) + 0.1;
  return { id, type: 'ball', x, y: Math.round(y * 100) / 100, kind };
}

// 10.1 Bank Shot (kept): two planks bounce the rubber ball over one wall, then another.
const bankShot: Family = {
  id: 'bank-shot', set: SET, count: 2, seed0: 230003,
  titles: ['Bank Shot', 'Ricochet', 'Trick Shot'],
  lessons: [
    { word: 'Plan the path', text: 'Two bounces! Each plank turned the ball a new way. Pool players call this a bank shot: they plan the angles before they hit.',
      quiz: { q: 'How many bounces did the ball need?', a: ['Two', 'One', 'None'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 8), by = R.int(30, 34);
    const wx1 = R.int(15, 20), wh1 = R.int(6, 9);
    const wx2 = wx1 + R.int(16, 22), wh2 = R.int(7, 11);
    if (wx2 > 50) return null;
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      wall('wall1', wx1, 0, wh1),
      wall('wall2', wx2, 0, wh2),
      goal(wx2 + 2, 0, 62 - wx2, 10, 'ball'),
    ];
    if (R.chance(0.6)) parts.push(plank('roof', (wx1 + wx2) / 2, Math.max(wh1, wh2) + R.int(9, 12), wx2 - wx1 - 4, 0));
    const c = cand(`bank-shot-${seed}`, SET, 'Two walls! Use both planks to bounce the rubber ball over one wall, then the other.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([6, 8]) }, count: 2 }],
      [
        { slot: 0, space: space(2, wx1 - 3, 2, by - 4, [20, 21, 22, 23, 1, 2]), hint: { x: bx + 2, y: by - 10, rot: 22 } },
        { slot: 0, space: space(wx1 + 3, wx2 - 3, 1, 12, [20, 21, 22, 23, 1, 2, 3]), hint: { x: (wx1 + wx2) >> 1, y: 3, rot: 22 } },
      ], { maxRandom: 0.08, sample: 2500 });
    return maybeMirror(R, c);
  },
};

// 10.2 Pin Alley (was zigzag): two planks steer a balloon under a pin-studded ceiling.
const pinAlley: Family = {
  id: 'pin-alley', set: SET, count: 1, seed0: 231000,
  titles: ['Pin Alley', 'Prickly Ceiling'],
  lessons: [
    { word: 'Upside-down ramp', text: 'A balloon rolls UP a ramp, the way a ball rolls down one. Your planks were ramps for something that falls upward, and they kept it away from the sharp pins.',
      quiz: { q: 'What would happen if the balloon touched a pin?', a: ['It would pop', 'It would bounce', 'It would grow'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const re = R.int(38, 46), rl = R.int(12, 16), ry = R.int(14, 18);
    const bx = re - R.int(4, Math.floor(rl / 2));
    return cand(`pin-alley-${seed}`, SET, 'The balloon is stuck under the roof, and the ceiling is full of pins! Use two planks to steer it to the star.', [
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 5), colour: R.int(0, 3) },
      plank('roof', re - rl / 2, ry, rl, 0),
      ...pinsAbove(1, 52),
      goal(55, 26, 9, 10, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: 10 }, count: 2 }],
    [
      { slot: 0, space: space(re - rl, re + 2, 6, ry - 2, [1, 2, 3]), hint: { x: re - 2, y: ry - 4, rot: 2 } },
      { slot: 0, space: space(re, 60, ry + 2, 32, [1, 2, 3]), hint: { x: re + 6, y: ry + 8, rot: 2 } },
    ], { maxRandom: 0.08, sample: 2500 });
  },
};

// 10.5 Bumper: a spring turned on its side against the far wall fires the bowling ball back, fast,
// up the player's launch ramp and over the wall in front of the goal.
const bumper: Family = {
  id: 'wall-kick', set: SET, count: 2, seed0: 232000,
  titles: ['Bumper', 'Boomerang Ball', 'Back Atcha'],
  lessons: [
    { word: 'Bumper', text: 'A bumper is a spring standing sideways. When the ball squashed it, the spring pushed back hard and sent the ball zooming the other way.',
      quiz: { q: 'What did the sideways spring do to the ball?', a: ['Sent it back faster', 'Stopped it dead', 'Made it float'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // goal behind a tall wall on the left; the ball starts on a high shelf; the far wall is a backboard
    const gw = R.int(14, 18), wh = R.int(6, 8);
    const sy = R.int(24, 28), s0 = gw + 3, s1 = s0 + R.int(8, 12);
    const rx = s1 + R.int(14, 18), rh = R.int(22, 26);
    const shelfP = plank('shelf', (s0 + s1) / 2, sy, s1 - s0, 23);
    const parts: PartDef[] = [
      goal(0, 0, gw, wh, 'ball'),
      wall('wall', gw + 1, 0, wh),
      shelfP,
      ballOn('ball', shelfP, s0 + 2, 'bowling'),
      wall('board', rx, 0, rh),
    ];
    const c = cand(`bumper-${seed}`, SET, 'The goal is behind the tall wall! Ramp the ball over to the far wall, and turn the spring on its side there: a bumper fires the ball back.', parts,
      [{ part: { type: 'spring', rot: 0, coils: 3 }, count: 1 }, { part: { type: 'plank', rot: 0, len: 10 }, count: 1 }],
      [
        { slot: 0, space: space(rx - 3, rx - 1, 3, 20, [6, 5, 4], 1), hint: { x: rx - 1, y: 12, rot: 5 } },
        { slot: 1, space: space(s1 - 2, s1 + 10, sy - 14, sy - 4, [21, 22, 23], 1), hint: { x: s1 + 4, y: sy - 6, rot: 22 } },
      ], { maxRandom: 0.1, sample: 1500 });
    c.wrong = [[{ slot: 0, x: rx - 2, y: 0, rot: 0 }, { slot: 1, x: s1 + 4, y: sy - 8, rot: 21 }]];
    return maybeMirror(R, c);
  },
};

// 10.9 Team Weight: the heavy plate needs about 2 kg. The bowling ball alone isn't enough, the steel
// ball alone isn't either: two planks bring both balls into the plate's pit, and together they press it.
const teamWeight: Family = {
  id: 'team-weight', set: SET, count: 2, seed0: 233000,
  titles: ['Team Weight', 'Heavy Duty', 'Two Make It'],
  lessons: [
    { word: 'Weight adds up', text: 'The heavy plate needed lots of weight. The big ball wasn\'t enough and the little steel ball wasn\'t enough, but together their weights added up.',
      quiz: { q: 'Two things sit on a scale together. Their weights…', a: ['Add up', 'Cancel out', 'Disappear'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const px = R.int(29, 35); // plate centre
    const bsy = R.int(11, 15), bse = R.int(10, 13); // bowling ball shelf (left)
    const ssy = R.int(17, 22), sss = R.int(50, 54); // steel ball shelf (right)
    const lsh = plank('lshelf', (1 + bse) / 2, bsy, bse - 1, 23), rsh = plank('rshelf', (sss + 63) / 2, ssy, 63 - sss, 1);
    const parts: PartDef[] = [
      lsh,
      ballOn('big', lsh, 3, 'bowling'),
      rsh,
      ballOn('small', rsh, 61, 'steel'),
      { id: 'plate', type: 'button', x: px, y: 0, heavy: true },
      wall('pitL', px - 3.1, 0, 3),
      wall('pitR', px + 3.1, 0, 3),
      plank('ledge', px, 23, 6, 0),
      { id: 'anchor', type: 'weight', x: px, y: 24.8 },
      { id: 'star', type: 'balloon', x: px, y: 28.5, colour: R.int(0, 3) },
      goal(px - 5, 31, 10, 5, 'star'),
    ];
    const c = cand(`team-weight-${seed}`, SET, 'The iron plate needs LOTS of weight to press it. Get both balls into its pit to snip the balloon free!', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 2 }, { part: { type: 'flipflap', rot: 0, dir: 1 }, count: 1 }],
      [
        { slot: 0, space: space(bse - 2, px - 4, 3, bsy - 3, [21, 22, 23], 1), hint: { x: (bse + px) / 2 | 0, y: Math.max(4, bsy - 6), rot: 22 } },
        { slot: 0, space: space(px + 4, sss + 2, 3, ssy - 3, [1, 2, 3], 1), hint: { x: (sss + px) / 2 | 0, y: ssy - 8, rot: 2 } },
      ], { maxRandom: 0.1, minNudge: 0.6, sample: 1500 });
    c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'plate' }];
    return maybeMirror(R, c);
  },
};

// 10.3 One Ball, Two Buttons: the trapdoor under the star needs BOTH buttons. The ball presses A on
// the top shelf by itself; two planks zigzag it back and forth so it rolls over B on the floor too.
const twoButtons: Family = {
  id: 'two-buttons', set: SET, count: 2, seed0: 234000,
  titles: ['One Ball, Two Buttons', 'Both Keys', 'Two to Open'],
  lessons: [
    { word: 'Both at once', text: 'This door needed two switches, like a lock with two keys. Pressing just one did nothing. Both had to be pressed.',
      quiz: { q: 'How many buttons did the door need?', a: ['Two', 'One', 'Three'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const ty = R.int(24, 27), tse = R.int(35, 40); // top shelf: a slope, then flat to x = tse
    const ax = R.int(18, tse - 8);
    const my = R.int(12, 15), mx0 = R.int(10, 13), mx1 = tse - R.int(4, 6); // middle ledge
    const bx = mx0 + R.int(6, 9); // button B on a low deck, sheltered under the middle ledge
    if (mx1 - mx0 < 18) return null;
    const slope = plank('slope', 7, ty + 1.3, 10, 22);
    const parts: PartDef[] = [
      slope,
      ballOn('ball', slope, 4, 'bowling'),
      ...deckWithButton('top', 'btnA', 11, tse, ty, ax, true),
      wall('bump', tse + 4.5, Math.round(ty - (tse - ax) * 0.27 - 1), 5),
      plank('mid', (mx0 + mx1) / 2, my, Math.round((mx1 - mx0) / 0.966), 1),
      ...deckWithButton('deck', 'btnB', mx0 + 1, Math.min(bx + 6, mx1 - 2), 2, bx),
      plank('dshelf', 51, 28, 6, 0),
      { id: 'door', type: 'flapdoor', x: 54.5, y: 28, len: 7, rot: 0, openBy: ['btnA', 'btnB'] },
      { id: 'star', type: 'crate', x: 58, y: 29.5, star: true },
      wall('back', 63, 0, 30),
      goal(52, 0, 11, 7, 'star'),
    ];
    const c = cand(`two-buttons-${seed}`, SET, 'The trapdoor opens only when BOTH buttons are pressed. One ball has to press them both!', parts,
      [{ part: { type: 'plank', rot: 0, len: 10 }, count: 2 }, { part: { type: 'balloon' }, count: 1 }],
      [
        { slot: 0, space: space(tse - 6, tse + 3, my + 2, ty - 6, [1, 2, 3], 1), hint: { x: tse - 2, y: my + 4, rot: 2 } },
        { slot: 0, space: space(mx0 - 8, mx0 + 2, 5, my - 3, [21, 22, 23], 1), hint: { x: mx0 - 3, y: my - 5, rot: 22 } },
      ], { maxRandom: 0.1, minNudge: 0.65, sample: 1500 });
    return maybeMirror(R, c);
  },
};

// 10.6 Mouse Maze: the wind-up mouse only walks straight and turns round at walls. A plank wall turns
// it back, a plank bridge carries it over the trap, and it walks off the end into the dominoes.
// (The mouse is fixed in the room: a placeable one could just be put next to the dominoes.)
const mouseMaze: Family = {
  id: 'mouse-maze', set: SET, count: 2, seed0: 235000,
  titles: ['Mouse Maze', 'Robot Mouse', 'Mouse Program'],
  lessons: [
    { word: 'Program it', text: 'The mouse just walks straight and turns round at walls. By putting a wall and a bridge in the right places, you programmed its path, like a robot.',
      quiz: { q: 'What does the mouse do when it bumps a wall?', a: ['Turns around', 'Stops forever', 'Jumps over'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const T = R.int(22, 25), ts0 = R.int(30, 32), ts1 = ts0 + R.int(5, 6); // top shelf (the mouse starts here)
    const M = T - R.int(7, 8), mr1 = ts1 + R.int(10, 12); // middle shelf, right piece: from the gap to mr1
    const g0 = R.int(24, 26), g1 = g0 + R.int(5, 6); // the gap (a trap under it)
    const ml0 = R.int(18, 20), ly = M - 5; // left piece, lower
    const n = 5, d0 = ml0 - 4 - n; // domino row on the floor
    const parts: PartDef[] = [
      plank('top', (ts0 + ts1) / 2, T, ts1 - ts0, 0),
      { id: 'mouse', type: 'mouse', x: ts0 + 1.5, y: T + 0.5, dir: 1 },
      plank('midR', (g1 + mr1) / 2, M, mr1 - g1, 0),
      plank('midL', (ml0 + g0) / 2, ly, g0 - ml0, 0),
      wall('trapL', g0 - 1, 0, ly - 1.6),
      wall('trapR', g1 + 1, 0, M - 1.6),
      { id: 'row', type: 'dominoes', x: d0, y: 0, n },
      { id: 'star', type: 'ball', x: d0 - 1.8, y: 1.25, kind: 'rubber' },
      goal(0, 0, d0 - 3, 6, 'star'),
    ];
    const c = cand(`mouse-maze-${seed}`, SET, 'The mouse walks straight and turns round when it bumps a wall. Use the planks to steer it to the dominoes!', parts,
      [{ part: { type: 'plank', rot: 0, len: 6 }, count: 2 }, { part: { type: 'spring', rot: 0, coils: 2 }, count: 1 }],
      [
        { slot: 0, space: space(g1 + 2, 62, M - 2, M + 8, [6]), hint: { x: ts1 + 4, y: M + 3, rot: 6 } },
        { slot: 0, space: space(4, g1 + 4, ly - 2, M + 2, [0, 1, 23]), hint: { x: (g0 + g1) >> 1, y: Math.round(M - 2), rot: 0 } },
      ], { maxRandom: 0.1, sample: 1500 });
    return maybeMirror(R, c);
  },
};

// 10.8 Who Goes First?: both balls start rolling at once. Ball B rolls along a track over a trapdoor
// with the goal under it; the trapdoor only opens when ball A presses the button. One plank turns A
// back onto its button; the other turns B the long way round (right along the upper plank, then
// back down the whole track), so it
// reaches the trapdoor AFTER it has opened. The short way, B is too early and rolls over the closed door.
const whoFirst: Family = {
  id: 'who-first', set: SET, count: 2, seed0: 236000,
  titles: ['Who Goes First?', 'After You!', 'Wait Your Turn'],
  lessons: [
    { word: 'Order', text: 'In a machine, the order things happen matters. The trapdoor had to open first, then the ball could drop in. Sending the top ball the long way round made it wait its turn.',
      quiz: { q: 'What had to happen first?', a: ['The trapdoor opened', 'The top ball rolled in', 'A bell rang'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const c15 = Math.cos(Math.PI / 12), s15 = Math.sin(Math.PI / 12);
    const zw = R.int(14, 16), zh = R.int(16, 19); // ball A's corner, walled off
    const Ta = R.int(13, 15); // A's shelf, sloping left
    const bx = R.int(10, zw - 3); // A's button, on a low deck
    const Ty = R.int(7, 9), td = R.int(26, 29); // B's track, with the trapdoor from td to td + 6
    const bs = R.int(41, 43), Tb = 33; // B's shelf: a short slide from bs + 9 down to bs
    const z0 = bs + 3; // the long way starts here: right along the zig, then all the way back along the track
    const shA = plank('shelfA', 9, Ta, 8, 1);
    const shB = plank('shelfB', bs + 4.5, Tb, 9, 1);
    const trl = Math.round((63.3 - td - 6.3) / c15); // the track's right part, sloping gently left, wall to door
    const zl = Math.round((58 - z0) / c15); // ends 4 cells short of the wall, so B drops off onto the track
    const parts: PartDef[] = [
      shA, ballOn('a', shA, 11, 'bowling'),
      wall('zone', zw, 0, zh),
      ...deckWithButton('deck', 'btn', 5, zw - 0.6, 2, bx),
      shB, ballOn('b', shB, bs + 3, 'bowling'),
      plank('trackL', (zw + 1 + td - 1) / 2, Ty, td - zw - 2, 0),
      { id: 'door', type: 'flapdoor', x: td, y: Ty, len: 6, rot: 0, openBy: 'btn' },
      plank('trackR', td + 6.3 + (trl / 2) * c15, Ty + 0.1 + (trl / 2) * s15, trl, 1),
      plank('zig', z0 + (zl / 2) * c15, Ty + (62 - td - 6) * s15 / c15 + 4 + (zl / 2) * s15, zl, 23),
      goal(td - 1, 0, 8, Ty - 3, 'b'),
    ];
    const c = cand(`who-first-${seed}`, SET, 'The trapdoor opens when the ball in the corner presses its button. The top ball must get there AFTER it opens! Steer the corner ball to its button, and send the top ball the long way round.', parts,
      [{ part: { type: 'plank', rot: 0, len: 8 }, count: 2 }],
      [
        { slot: 0, space: space(1, zw - 4, 6, Ta - 3, [21, 22, 23], 1), hint: { x: 5, y: Ta - 5, rot: 22 } },
        { slot: 0, space: space(bs - 6, z0 + 1, Tb - 9, Tb - 3, [20, 21, 22, 23], 1), hint: { x: bs - 2, y: Tb - 5, rot: 22 } },
      ], { maxRandom: 0.1, sample: 1500 });
    return maybeMirror(R, c);
  },
};

// 10.4 Toolbox: six tools, three jobs. A spring throws the ball over the tall wall, a plank turns it
// down into the gap before it lands on the long low roof, and a fan blows it along under the roof to
// the star at the far end. Seesaw, bowl and balloon are decoys.
const toolbox: Family = {
  id: 'toolbox', set: SET, count: 2, seed0: 237000,
  titles: ['Toolbox', 'Right Tool, Right Job', 'Pick Three'],
  lessons: [
    { word: 'The right tool', text: 'Every tool is good at one job. Springs throw, ramps turn, fans push air. Choosing the right tool is half of being an engineer.',
      quiz: { q: 'What is a spring good at?', a: ['Throwing things up', 'Cutting ropes', 'Making music'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sy = R.int(6, 8); // start shelf, from x 1 to 7, sloping right
    const wx = R.int(16, 18), wh = R.int(10, 13); // tall wall
    const gx = wx + R.int(4, 5), ry = R.int(8, 9); // the low roof: from gx to the right wall, at ry
    const near = R.int(8, 10), far = R.int(14, 16), d0 = gx + (seed % 2 ? far : near); // odd seeds: a deeper hall before the den // the den: a low roof from d0 to the right wall, a balloon stuck in its doorway
    const sh = plank('shelf', 4, sy, 7, 23);
    const parts: PartDef[] = [
      sh, ballOn('ball', sh, 2.5, 'rubber'),
      wall('wall', wx, 0, wh),
      plank('roof', (gx + d0) / 2, ry, d0 - gx, 0),
      plank('den', (d0 + 63) / 2, 5, 63 - d0, 0),
      { id: 'stuck', type: 'balloon', x: d0 + 1.5, y: 3.25, colour: R.int(0, 3) },
      plank('step', (wx + 0.6 + gx + 1) / 2, 4.5, gx + 0.6 - wx, 23), // a little shelf the ball lands on (room for a fan under it)
      goal(d0 + 3, 0, 60 - d0, 4, 'ball'),
    ];
    const c = cand(`toolbox-${seed}`, SET, 'Pick the right three tools! Throw the ball over the wall, turn it down to the floor, and blow the stuck balloon out of the way.', parts,
      [
        { part: { type: 'spring', rot: 0, coils: 3 }, count: 1 },
        { part: { type: 'plank', rot: 0, len: 8 }, count: 1 },
        { part: { type: 'fan', dir: 1 }, count: 1 },
        { part: { type: 'seesaw', len: 10, pivot: 5 }, count: 1 },
        { part: { type: 'bowl' }, count: 1 },
        { part: { type: 'balloon' }, count: 1 },
      ],
      [
        { slot: 0, space: space(8, wx - 3, 0, 0, [23, 0], 1), hint: { x: 11, y: 0, rot: 0 } },
        { slot: 1, space: space(wx + 2, gx + 6, ry + 3, wh + 6, [3, 4, 5, 6], 1), hint: { x: gx + 1, y: ry + 7, rot: 5 } },
        { slot: 2, space: space(wx + 1, d0 - 3, 0, 0, [0, 12], 1), hint: { x: wx + 2, y: 0, rot: 0 } },
      ], { maxRandom: 0.1, sample: 2000 });
    return maybeMirror(R, c);
  },
};

// 10.7 Double Trouble: two stars, one push. The mouse shoves the bowling ball into the pail; the pail
// sinks and hauls star 1 up on the pulley; where the pail lands is where the button must go; the
// button switches on the fan, which blows star 2 (a balloon) out from under its roof.
const doubleTrouble: Family = {
  id: 'double-trouble', set: SET, count: 2, seed0: 238000,
  titles: ['Two Stars, One Push', 'The Big Domino', 'Double Whammy'],
  lessons: [
    { word: 'Domino effect', text: 'One thing set off the next, which set off the next, all the way to two stars. People call that a domino effect, even when there are no dominoes!',
      quiz: { q: 'One thing setting off the next, and the next, is called a…', a: ['Domino effect', 'Magic trick', 'Lucky day'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const px = R.int(22, 27), py = 32; // big pulley: pail hangs at px - 2, star 1 at px + 2
    const pailY = R.int(9, 11);
    const sy = pailY + 5, s0 = R.int(4, 8), s1 = px - 4.5; // shelf: the ball rolls off its end into the pail
    const rx = R.int(42, 46), ry = R.int(10, 13), rl = R.int(10, 12); // roof over star 2
    const shelf = plank('shelf', (s0 + s1) / 2, sy, s1 - s0, 0);
    const parts: PartDef[] = [
      shelf,
      ballOn('ball', shelf, s1 - 2, 'bowling'),
      { id: 'pulley', type: 'pulley', x: px, y: py, big: true },
      { id: 'pail', type: 'pail', x: px - 2, y: pailY },
      { id: 'star1', type: 'ball', x: px + 2, y: 1.45, kind: 'boulder' },
      goal(px - 4, 6, 13, pailY + 2, 'star1'), // wide: the stone swings as it rises
      plank('roof', rx, ry, rl, 0),
      { id: 'star2', type: 'balloon', x: rx, y: ry - 1.75, colour: R.int(0, 3) },
      { ...goal(Math.round(rx + rl / 2 - 3), 27, 63 - Math.round(rx + rl / 2 - 3), 9, 'star2'), id: 'goal2' },
    ];
    const c = cand(`double-trouble-${seed}`, SET, 'Two stars! Wind up the mouse to push the ball. Put the button where it will get pressed, and point the fan (it switches on with the button) at the balloon.', parts,
      [
        { part: { type: 'mouse', dir: -1 }, count: 1 },
        { part: { type: 'button' }, count: 1, ids: ['btn'] },
        { part: { type: 'fan', dir: -1, startBy: 'btn' }, count: 1 },
      ],
      [
        { slot: 0, space: space(s0 + 1, s1 - 4, sy + 1, sy + 1, [12, 0], 1), hint: { x: s0 + 2, y: sy + 1, rot: 12 } },
        { slot: 1, space: space(2, rx - rl / 2 - 2, 0, 0, [0]), hint: { x: px - 2, y: 0, rot: 0 } },
        { slot: 2, space: space(px + 4, 62, 2, 24, [12, 0]), hint: { x: Math.round(rx - rl / 2 - 2), y: ry - 3, rot: 12 } },
      ], { maxRandom: 0.1, sample: 300 });
    c.links = [{ id: 'rope', type: 'pulleyRope', pulley: 'pulley', a: 'pail', b: 'star1' }];
    const h = c.search;
    c.wrong = [[0, 1, 2].map((i) => ({ slot: h[i].slot, x: h[i].hint!.x, y: h[i].hint!.y, rot: i === 2 ? 0 : h[i].hint!.rot }))];
    return c; // never mirrored: a pulley has a handedness (see mirror() in families.ts)
  },
};

export const ADVANCED_FAMILIES: Family[] = [bankShot, pinAlley, bumper, teamWeight, twoButtons, mouseMaze, whoFirst, toolbox, doubleTrouble];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
