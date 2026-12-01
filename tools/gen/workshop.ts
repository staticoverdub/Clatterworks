// The Workshop: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

/** NOMIRROR=1 in the environment keeps rooms unmirrored (for tracing a candidate by hand). */
const NOMIRROR = typeof process !== 'undefined' && !!process.env?.NOMIRROR;

/** A ramp from (x0, y0) down to (x1, y1) at 15° steps: returns the plank centred between the ends. */
export function rampBetween(id: string, x0: number, x1: number, yTop: number, rot: number): { part: PartDef; yEnd: number; x1: number } {
  const a = (rot > 12 ? rot - 24 : rot) * Math.PI / 12;
  const run = x1 - x0;
  const len = Math.round(Math.abs(run / Math.cos(a)));
  const rise = len * Math.sin(a) * Math.sign(run);
  return { part: plank(id, x0 + (len * Math.cos(a) * Math.sign(run)) / 2, yTop + rise / 2, len, rot), yEnd: yTop + rise, x1: x0 + len * Math.cos(a) * Math.sign(run) };
}

// 1.6 Wall Hop: a slide, the player's ski-jump plank over a wall, and a crate to stop the ball on the landing ledge.
const wallHop: Family = {
  id: 'wall-hop', set: 'workshop', count: 2, seed0: 100000,
  titles: ['Over the Fence', 'Ski Jump'],
  lessons: [
    { word: 'Launch', text: 'A ramp that tips upward at the end throws the ball into the air. The faster it goes, the farther it flies.', quiz: { q: 'What makes the ball fly farther?', a: ['Going faster', 'Being painted', 'Going slower'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const tY = R.int(10, 13), top = tY + R.int(12, 14);
    const slide = rampBetween('slide', 1, 1 + Math.round((top - tY - 0.7) / 0.577), top, 22);
    const sx1 = Math.round(slide.x1), tx1 = sx1 + R.int(7, 9);
    const wx = tx1 + R.int(7, 9), wh = tY + R.int(0, 1);
    const len = R.int(12, 16), lx1 = wx + 0.5 + len * 0.966, ly1 = wh - len * 0.259;
    const c = cand(`wall-hop-${seed}`, 'workshop', 'Make a ski jump to send the ball over the wall. Then put the crate by the bump at the end, so the ball stops on the star!', [
      slide.part,
      plank('table', (sx1 + tx1) / 2 + 0.5, tY - 0.4, tx1 - sx1, 0),
      { id: 'ball', type: 'ball', x: 2.5, y: top + 1.5, kind: 'bowling' },
      wall('wall', wx, 0, wh),
      plank('ledge', (wx + 0.5 + lx1) / 2, (wh + ly1) / 2 - 0.4, len, 23),
      wall('lip', lx1 + 0.6, ly1 - 1.8, 3),
      goal(Math.round(lx1 - 6.5), Math.round(ly1 - 1), 4, 5, 'ball'),
    ], [{ part: { type: 'plank', rot: 0, len: 6 }, count: 1 }, { part: { type: 'crate' }, count: 1 }],
    [
      { slot: 0, space: space(sx1, wx - 2, tY - 3, tY + 5, [1, 2, 3], 1), hint: { x: tx1 + 3, y: tY + 1, rot: 2 } },
      { slot: 1, space: space(wx + 2, Math.round(lx1 - 2), Math.ceil(ly1 + 1.9), Math.ceil(ly1 + 1.9) + 6, [0], 1), hint: { x: Math.round(lx1 - 2), y: Math.ceil(ly1 + 1.9), rot: 0 } },
    ], { maxRandom: 0.3 });
    return R.chance(0.5) && !NOMIRROR ? mirror(c) : c;
  },
};

// 1.7 Kiss Shot: the bowling ball crosses the player's bridge and hits a marble at a low gate. The bowling ball
// is too big to pass, so it stops; the marble zooms under, off the shelf, hits the player's backboard and drops in the cup.
const kissShot: Family = {
  id: 'kiss-shot', set: 'workshop', count: 2, seed0: 100100,
  titles: ['Kiss Shot', 'Pass the Push'],
  lessons: [
    { word: 'Passing the push', text: 'The big ball was too big to fit under the gate, but it could still hit the marble. The hit passed its push on, and the little marble zoomed away.', quiz: { q: 'How did the marble get moving?', a: ['The big ball hit it', 'It rolled by itself', 'The wind blew it'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const top = R.int(24, 28);
    const slide = rampBetween('slide', 1, R.int(14, 17), top, 22);
    const sh = R.int(10, 14), x0 = Math.round(slide.x1) + R.int(6, 8), x1 = x0 + R.int(18, 22);
    if (x1 > 44) return null;
    const xc = x1 - R.int(5, 7);
    const cx = x1 + R.int(7, 9);
    const c = cand(`kiss-shot-${seed}`, 'workshop', 'The bowling ball is too big for the gate, but the marble fits! Bridge the gap so the big ball hits the marble. Then stand the long plank up as a backboard, so the marble drops into the cup.', [
      slide.part,
      { id: 'ball', type: 'ball', x: 2.5, y: top + 1.5, kind: 'bowling' },
      plank('shelf', (x0 + x1) / 2, sh, x1 - x0, 0),
      { id: 'gate', type: 'plank', x: xc, y: sh + 1.6 + 3, rot: 6, len: 6 },
      { id: 'marble', type: 'ball', x: xc - 0.9, y: sh + 0.9, kind: 'marble' },
      wall('cupL', cx - 2.5, 0, 3),
      wall('cupR', cx + 2.5, 0, 3),
      goal(cx - 2, 0, 4, 4, 'marble'),
    ], [{ part: { type: 'plank', rot: 0, len: 10 }, count: 1 }, { part: { type: 'plank', rot: 0, len: 8 }, count: 1 }],
    [
      { slot: 0, space: space(Math.round(slide.x1) - 2, x0 + 4, sh - 2, Math.round(slide.yEnd) + 2, [21, 22, 23, 0]), hint: { x: Math.round((slide.x1 + x0) / 2) + 1, y: Math.round((slide.yEnd + sh) / 2), rot: 22 } },
      { slot: 1, space: space(x1 + 2, 62, 4, sh + 6, [6, 5, 7, 4]), hint: { x: cx + 4, y: 7, rot: 6 } },
    ], { maxRandom: 0.15 });
    return R.chance(0.5) && !NOMIRROR ? mirror(c) : c;
  },
};

// 1.8 Catch Both: two balls drop at once on either side; two planks make a V funnel into one basket.
const catchBoth: Family = {
  id: 'catch-both', set: 'workshop', count: 2, seed0: 100200,
  titles: ['Catch Both', 'The Funnel'],
  lessons: [
    { word: 'Funnel', text: 'Two ramps leaning together make a funnel. Whatever lands on either side rolls down to the same place in the middle.', quiz: { q: 'Where does a funnel send things?', a: ['To the middle', 'Up in the air', 'Out the sides'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const cx = R.int(26, 38);
    const lx = cx - R.int(13, 17), rx = cx + R.int(13, 17);
    if (lx < 4 || rx > 60) return null;
    const [kl, kr] = R.pick([['marble', 'bowling'], ['bowling', 'rubber'], ['rubber', 'marble']] as const);
    const ly = R.int(24, 32), ry = R.int(24, 32);
    const parts: PartDef[] = [
      { id: 'left', type: 'ball', x: lx, y: ly, kind: kl },
      { id: 'right', type: 'ball', x: rx, y: ry, kind: kr },
      wall('cupL', cx - 3, 0, 3),
      wall('cupR', cx + 3, 0, 3),
      { id: 'goalL', type: 'goal', x: cx - 2.5, y: 0, w: 5, h: 4, target: 'left' },
      { id: 'goalR', type: 'goal', x: cx - 2.5, y: 0, w: 5, h: 4, target: 'right' },
    ];
    // a low shelf over one side keeps a single long plank from catching both
    const c = cand(`catch-both-${seed}`, 'workshop', 'Two balls drop at the same time! Lean two planks together like a V, so both balls roll into the basket.', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 2 }],
      [
        { slot: 0, space: space(lx - 4, cx, 4, ly - 4, [21, 22, 23]), hint: { x: cx - 6, y: 8, rot: 22 } },
        { slot: 0, space: space(cx, rx + 4, 4, ry - 4, [1, 2, 3]), hint: { x: cx + 6, y: 8, rot: 2 } },
      ], { maxRandom: 0.15, sample: 300 });
    return c;
  },
};

// 1.9 Higher Than You Started?: the player places the ball itself on a long hill, and a thin ramp up to the
// ledge on the other side. Start it too low and it rolls back; start it high enough and it climbs onto the ledge.
const higherStart: Family = {
  id: 'higher-start', set: 'workshop', count: 2, seed0: 100300,
  titles: ['Start Up High', 'Up the Hill'],
  lessons: [
    { word: 'Energy', text: 'A rolling ball can never climb higher than where it started. Starting high up the hill gave it the energy to roll all the way up to the ledge.', quiz: { q: 'Can a rolling ball climb higher than where it started?', a: ['No', 'Yes, always', 'Only on Tuesdays'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const ly = R.int(3, 4), lx1 = R.int(8, 11);
    const rx0 = lx1 + R.int(15, 18);
    const hrun = 62.8 - rx0, hill = { part: plank('hill', (rx0 + 62.8) / 2, hrun * 0.134 + 0.5, Math.round(hrun / 0.9659), 1) };
    const c = cand(`higher-start-${seed}`, 'workshop', 'Roll the ball up onto the high shelf! Put the ball on the hill and build a ramp up to the star. How high must the ball start?', [
      plank('ledge', lx1 / 2, ly, lx1, 0),
      wall('ledgeWall', lx1 - 0.6, 0, ly - 0.4),
      hill.part,
      goal(0, ly, lx1, 6, 'ball'),
    ], [{ part: { type: 'ball', kind: 'bowling' }, count: 1, ids: ['ball'] }, { part: { type: 'plank', rot: 0, len: 14, thin: true }, count: 1 }],
    [
      { slot: 0, space: space(rx0, 62, 2, 18, [0]), hint: { x: 60, y: Math.round((60 - rx0) * 0.268) + 3, rot: 0 } },
      { slot: 1, space: space(lx1 + (lx1 % 2), rx0, 2, ly + 6, [21, 22, 23]), hint: { x: lx1 + 7, y: 2, rot: 23 } },
    ], { maxRandom: 0.15, sample: 300 });
    return R.chance(0.5) && !NOMIRROR ? mirror(c) : c;
  },
};

// 1.10 One Way Only (introduces the Flip Flap): the rubber ball rolls down, up a little ramp into a pocket and
// bounces off the end wall. Without a gate it bounces straight back out; the flap, flipped the right way, traps it.
const oneWay: Family = {
  id: 'one-way', set: 'workshop', count: 2, seed0: 100400,
  titles: ['One Way Only', 'No Way Out'],
  lessons: [
    { word: 'One-way gate', text: 'The flap swings open when it is pushed from one side, but its stop won\'t let it swing the other way. Things get in, but they can\'t get out!', quiz: { q: 'Which way can things pass the flap?', a: ['Only one way', 'Both ways', 'No way at all'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const py = R.int(9, 13), top = py + R.int(10, 12);
    const slide = rampBetween('slide', 1, 1 + Math.round((top - py - 1.5) / 0.577), top, 22);
    const px0 = Math.round(slide.x1) - 1, mouth = R.int(47, 52);
    const sl = Math.floor((63.3 - mouth) / 0.866); // inside the box the floor slopes up to the end wall: a trapped ball rolls back down to the flap
    const c = cand(`one-way-${seed}`, 'workshop', 'The ball rolls into the box, up the slope and right back out! Hang the flip flap in the doorway. Tap \u21c6 to flip it, so the ball can get in but not out.', [
      slide.part,
      { id: 'ball', type: 'ball', x: 2.5, y: top + 1.6, kind: 'bowling' },
      plank('floor', (px0 + mouth - 0.15) / 2, py, mouth - 0.15 - px0, 0),
      plank('slope', mouth + 0.15 + sl * 0.433, py + sl * 0.25, sl, 2),
      plank('roof', (mouth + 63.6) / 2, py + 10, 63.6 - mouth, 0),
      goal(mouth - 1, py + 1, 3.5, 1.6, 'ball'),
    ], [{ part: { type: 'flipflap', rot: 0, dir: -1 }, count: 1 }],
    [{ slot: 0, space: space(mouth - 6, mouth + 1, py + 3, py + 8, [24, 0], 1), hint: { x: mouth, y: py + 4, rot: 24 } }],
    { maxRandom: 0.25, minNudge: 0.6, wrong: [[{ slot: 0, x: mouth, y: py + 4, rot: 0 }]] });
    return R.chance(0.5) && !NOMIRROR ? mirror(c) : c;
  },
};

// 1.11 Ball Sorter: a slow marble and a fast bowling ball leave the same chute. The slow one drops into the near
// bin; the fast one jumps the gap, hits the player's launch lip and flies onto the far ledge, where the player's
// backstop stops it. A Flip Flap in the box is a decoy: either ball can push it open.
const ballSorter: Family = {
  id: 'ball-sorter', set: 'workshop', count: 2, seed0: 100500,
  titles: ['Ball Sorter', 'Fast and Slow'],
  lessons: [
    { word: 'Speed and distance', text: 'Both balls left the same edge. The slow marble just dropped, but the fast bowling ball flew right over the gap before gravity pulled it down.', quiz: { q: 'Off the same edge, which ball flies farther?', a: ['The faster one', 'The slower one', 'They land together'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const ce = R.int(11, 14), top = ce + R.int(14, 17);
    const chute = rampBetween('chute', 1, 1 + Math.round((top - ce) / 0.577), top, 22);
    const x1 = chute.x1;
    const surf = (x: number) => top - (x - 1) * 0.577;
    const ly0 = surf(x1 - 3) + 4.8; // the marble's own short lane above the chute end, high enough for the bowling ball to pass under
    const fx0 = Math.round(x1) + R.int(10, 12), fx1 = fx0 + R.int(9, 12), fy = ce - R.int(3, 5);
    if (fx1 > 62) return null;
    const binX0 = Math.round(x1) - 2, binX1 = Math.round(x1) + 6;
    const c = cand(`ball-sorter-${seed}`, 'workshop', 'Sort the balls! The slow marble must drop into the near bin, and the fast bowling ball must fly over to the far shelf. Use the planks to launch it and to stop it.', [
      chute.part,
      { id: 'bowling', type: 'ball', x: 2.5, y: top + 1.6, kind: 'bowling' },
      plank('lane', x1 - 1.5, ly0, 3, 0),
      { id: 'marble', type: 'ball', x: x1 - 2.4, y: ly0 + 0.85, kind: 'marble', vx: 0.8 },
      wall('binL', binX0, 0, 4),
      wall('binR', binX1, 0, 4),
      plank('far', (fx0 + fx1) / 2, fy, Math.round((fx1 - fx0) / 0.966), 23),
      wall('table', fx0 + 0.5, 0, fy - 0.4 + (fx1 - fx0) * 0.134 - 0.3),
      { id: 'goalM', type: 'goal', x: binX0 + 0.5, y: 0, w: binX1 - binX0 - 1, h: 4, target: 'marble' },
      { id: 'goalB', type: 'goal', x: fx1 - 4, y: fy - 3, w: 4, h: 5, target: 'bowling' },
    ], [
      { part: { type: 'plank', rot: 0, len: 6 }, count: 1 },
      { part: { type: 'plank', rot: 0, len: 6 }, count: 1 },
      { part: { type: 'flipflap', rot: 0, dir: 1 }, count: 1 },
    ],
    [
      { slot: 0, space: space(binX1, fx0 - 2, 2, ce + 2, [1, 2, 3, 0, 23]), hint: { x: binX1 + 3, y: ce - 3, rot: 2 } },
      { slot: 1, space: space(fx0, 63, fy, fy + 5, [6, 5, 7, 0]), hint: { x: fx1 - 1, y: fy + 2, rot: 6 } },
    ], { maxRandom: 0.15, sample: 300 });
    return R.chance(0.5) && !NOMIRROR ? mirror(c) : c;
  },
};

export const WORKSHOP_FAMILIES: Family[] = [wallHop, kissShot, catchBoth, higherStart, oneWay, ballSorter];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
