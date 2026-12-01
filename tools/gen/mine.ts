// Block Quarry: an original blocky mining theme (docs/level-design.md §2.17). Materials: dirt, sand and
// wood break in a blast, stone doesn't; dirt, stone and wood stay put in mid-air, sand and crystal fall;
// wood burns; a blast is a big push; carts carry, and fling their load when they stop.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up. Blocks are 2 × 2 cells, origin at their centre.
//
// Measured numbers the rooms are built on (see docs/parts-reference.md):
// - a keg lights when a candle's heat box touches it: the box reaches 2.4 cells either side of the
//   candle and from 0.4 to 3.6 cells above its base; the fuse burns 45 ticks (0.75 s), then boom.
// - the blast breaks dirt, sand and wood blocks whose middle is within 7 cells, unless a stone block
//   is on the straight line between them; it sets off other kegs within 5.6 cells and shoves loose things.
// - a mine cart's origin is 0.96 cells above the rail top; a keg rides in it 1.16 cells above that.

import type { PartDef, LinkDef, BlockKind } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, goal, mirror, space, wall, type Family } from './families.ts';

/** A 30° ramp running down to the right from (x0, top) to x1: returns the plank and the height of its top surface at x0. */
function ramp30(id: string, x0: number, x1: number, bottom: number): { part: PartDef; top: number } {
  const run = x1 - x0, rise = run * 0.5774;
  const len = Math.round(run / 0.866);
  return { part: { id, type: 'plank', x: (x0 + x1) / 2, y: bottom + rise / 2, len, rot: 22 }, top: bottom + rise };
}
/** A 15° ramp running down to the right. */
function ramp15(id: string, x0: number, x1: number, bottom: number): { part: PartDef; top: number } {
  const run = x1 - x0, rise = run * 0.2679;
  return { part: { id, type: 'plank', x: (x0 + x1) / 2, y: bottom + rise / 2, len: Math.round(run / 0.9659), rot: 23 }, top: bottom + rise };
}
const block = (id: string, x: number, y: number, kind: BlockKind): PartDef => ({ id, type: 'block', x, y, kind });
/** A column of blocks standing on y0 (cells), n blocks tall, centred on x. */
function column(prefix: string, x: number, y0: number, n: number, kind: BlockKind): PartDef[] {
  return Array.from({ length: n }, (_, i) => block(`${prefix}${i}`, x, y0 + 1 + 2 * i, kind));
}
/** A row of blocks at height y (centres), from x0 for n blocks. */
function row(prefix: string, x0: number, y: number, n: number, kind: BlockKind, skip = -1, gap = 1): PartDef[] {
  return Array.from({ length: n }, (_, i) => i).filter((i) => i < skip || i >= skip + gap || skip < 0).map((i) => block(`${prefix}${i}`, x0 + 1 + 2 * i, y, kind));
}
/** A shelf plank whose top is at `top` (cells), from x0 to x1. */
const shelf = (id: string, x0: number, x1: number, top: number, thin = false): PartDef =>
  ({ id, type: 'plank', x: (x0 + x1) / 2, y: top - (thin ? 0.16 : 0.4), len: x1 - x0, rot: 0, ...(thin ? { thin: true } : {}) });
/** A thin rail sloping down to the right at 15° from (x0, top0): the plank, and its top height at any x. */
function rail15(id: string, x0: number, x1: number, top0: number, steep = false): { part: PartDef; at: (x: number) => number } {
  const k = steep ? 0.5774 : 0.2679, run = x1 - x0;
  const at = (x: number) => top0 - (x - x0) * k;
  // (the plank's middle is 0.16 / cos below its top surface)
  return { part: { id, type: 'plank', x: (x0 + x1) / 2, y: top0 - (run / 2) * k - 0.16 * Math.sqrt(1 + k * k), len: Math.round(run * Math.sqrt(1 + k * k)), rot: steep ? 22 : 23, thin: true }, at };
}
/** A plank whose top surface runs from (x0, y0) to (x1, y1) (the angle is rounded to 15° steps). */
function slope(id: string, x0: number, y0: number, x1: number, y1: number, thin = false): PartDef {
  const step = Math.round(Math.atan2(y1 - y0, x1 - x0) / (Math.PI / 12));
  const a = step * Math.PI / 12, hh = thin ? 0.16 : 0.4;
  const len = Math.hypot(x1 - x0, y1 - y0);
  // the plank's middle sits hh below the middle of its top surface (along the plank's normal)
  return { id, type: 'plank', x: (x0 + x1) / 2 + Math.sin(a) * hh, y: (y0 + y1) / 2 - Math.cos(a) * hh, len: Math.round(len), rot: (step + 24) % 24, ...(thin ? { thin: true } : {}) };
}
/** A mine cart standing on a rail whose top is at(x): its uphill (left) wheel just touches. */
const cartOn = (id: string, x: number, at: (x: number) => number): PartDef =>
  ({ id, type: 'minecart', x, y: Math.max(at(x - 1.04) + 1.1, at(x + 1.04) + 1.1, at(x - 1.75) + 0.35, at(x + 1.75) + 0.35) });
/** The variant this seed makes: even offsets from seed0 are version 1, odd ones version 2. */
const variant = (seed: number, seed0: number) => ((seed - seed0) % 2) + 1;
const clampGoal = (g: PartDef) => { if (g.type === 'goal' && g.x + g.w > 64) g.w = 64 - g.x; return g; };

// ======================= 17.1 Blast Wall (kept): a blast breaks dirt =======================

const blastWall: Family = {
  id: 'blast-wall', set: 'mine', count: 2, seed0: 380000,
  titles: ['Kaboom!', 'Break Through'],
  lessons: [
    { word: 'Explosion', text: 'The keg\'s powder burned all at once and made a big push of hot gas. A blast like that breaks dirt, sand and wood, but stone is too hard to break.', quiz: { q: 'What can a blast break?', a: ['Dirt, sand and wood', 'Stone', 'Nothing'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0);
    const rx = R.int(10, 20);
    const rp = ramp30('ramp', 2, rx, 1.5);
    const wx = rx + R.int(4, 9);
    const lt = 4; // the ledge's top: level with the wall's top, high enough for the boulder to pass under
    const cx = wx + R.int(5, 6);
    const parts: PartDef[] = [
      rp.part,
      { id: 'boulder', type: 'ball', x: 4, y: rp.top + 1.2, kind: 'boulder' },
      ...column('wall', wx, 0, 2, 'dirt'),
      shelf('ledge', wx + 1.5, wx + 11.5, lt),
      clampGoal(goal(wx + R.int(9, 14), 0, R.int(10, 16), 6, 'boulder')),
    ];
    if (v === 1) parts.push({ id: 'candle', type: 'candle', x: cx, y: lt });
    const bin: Candidate['bin'] = [{ part: { type: 'keg' }, count: 1 }];
    const search: Candidate['search'] = [{ slot: 0, space: space(rx, wx + 12, 1, lt + 4, [0], 1), hint: { x: wx + 3, y: lt + 1, rot: 0 } }];
    if (v === 2) {
      bin.push({ part: { type: 'candle' }, count: 1 });
      search.push({ slot: 1, space: space(wx + 2, wx + 11, lt, lt, [0], 1), hint: { x: wx + 5, y: lt, rot: 0 } });
    }
    const c = cand(`blast-wall-${seed}`, 'mine', v === 1
      ? 'The dirt wall is in the boulder\'s way! Put the powder keg where the candle will light it, close enough to blow the wall apart.'
      : 'The dirt wall is in the boulder\'s way! Put the powder keg near the wall, and stand the candle next to it to light the fuse.', parts, bin, search,
    { maxRandom: v === 1 ? 0.3 : 0.2, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.6 Block Stop (kept, plus a plank): a block stops a rolling ball =======================

const blockStop: Family = {
  id: 'block-stop', set: 'mine', count: 1, seed0: 380100,
  titles: ['Stop Right There'],
  lessons: [
    { word: 'Stopping', text: 'A rolling ball keeps rolling until something pushes back on it. Your stone block pushed back and stopped the ball right on the star.', quiz: { q: 'What stopped the ball?', a: ['The block', 'The wind', 'Nothing'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // the ball rolls off a high shelf and drops into a gap; the player's plank ramps it down onto the
    // block ledge, and the player's stone block stops it on the star before the ledge's end
    const gy = R.int(4, 7) * 2 + 1; // block centres on odd rows: the ledge top is gy + 1
    const sh = gy + 1 + R.int(9, 10), sx = R.int(9, 13);
    const x0 = (sx + R.int(11, 12)) & ~1, n = R.int(9, 12);
    const x1 = x0 + 2 * n;
    if (x1 > 60) return null;
    const parts: PartDef[] = [
      shelf('shelf', 0, sx, sh),
      { id: 'ball', type: 'ball', x: sx - 4, y: sh + 0.6, kind: 'steel', vx: 1.2 },
      ...row('ledge', x0, gy, n, R.pick(['dirt', 'wood'] as const)),
      goal(x1 - 5, gy + 1, 3, 5, 'ball'),
    ];
    const c = cand(`block-stop-${seed}`, 'mine', 'Lay the plank so the steel ball rolls down onto the block ledge. Then put the stone block where it stops the ball on the star!', parts,
      [{ part: { type: 'plank', len: 14, rot: 22 }, count: 1 }, { part: { type: 'block', kind: 'stone' }, count: 1 }],
      [
        { slot: 0, space: space(sx - 2, x0 + 4, gy + 3, sh, [22], 1), hint: { x: Math.round((sx + x0) / 2), y: gy + 5, rot: 22 } },
        // placed blocks snap to odd cells: the one right spot is at the ledge's end
        { slot: 1, space: space(x1 - 1, x1 - 1, gy + 2, gy + 2, [0], 2), hint: { x: x1 - 1, y: gy + 2, rot: 0 } },
      ], { maxRandom: 0.25, minNudge: 0.5 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.2 Block Bridge (kept): dirt, stone and wood stay put in mid-air =======================

const blockBridge: Family = {
  id: 'block-bridge', set: 'mine', count: 2, seed0: 380200,
  titles: ['Block Bridge', 'Missing Blocks'],
  lessons: [
    { word: 'Support', text: 'Dirt, stone and wood blocks stay right where you put them, even in mid-air, so they can hold the ball up. Sand can\'t: it falls down.', quiz: { q: 'Which blocks stay put in mid-air?', a: ['Dirt, stone and wood', 'Sand', 'Crystal'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0);
    const gy = R.int(3, 7) * 2 + 1; // centres on odd rows
    const x0 = R.int(12, 16) & ~1, n = R.int(10, 14);
    const hole = n - R.int(5, 6); // far along, where the ball is rolling, not flying
    const rp = ramp15('ramp', 2, x0, gy + 1.2);
    if (rp.top > 31) return null;
    const parts: PartDef[] = [
      rp.part,
      { id: 'boulder', type: 'ball', x: 4, y: rp.top + 0.8, kind: 'steel' },
      ...row('ground', x0, gy, n, R.pick(['dirt', 'stone'] as const), hole, 2),
      wall('end', x0 + 2 * n + 0.5, gy + 1, 4),
      goal(x0 + 2 * n - 8, gy + 1, 8, 6, 'boulder'),
    ];
    const hx = x0 + 1 + 2 * hole;
    const bin: Candidate['bin'] = v === 1
      ? [{ part: { type: 'block', kind: 'stone' }, count: 2 }]
      : [{ part: { type: 'block', kind: 'wood' }, count: 2 }, { part: { type: 'block', kind: 'sand' }, count: 2 }];
    const c = cand(`block-bridge-${seed}`, 'mine', v === 1
      ? 'There\'s a big hole in the path! Fill it with blocks, so the steel ball can roll all the way to the star.'
      : 'There\'s a big hole in the path! Which blocks will stay put over the hole? Fill it so the steel ball can roll to the star.', parts, bin,
    [
      { slot: 0, space: space(hx - 6, hx + 8, gy - 4, gy + 4, [0]), hint: { x: hx, y: gy, rot: 0 } },
      { slot: 0, space: space(hx - 6, hx + 8, gy - 4, gy + 4, [0]), hint: { x: hx + 2, y: gy, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0, grid: 2, ...(v === 2 ? { wrongSwap: [0, 1] } : {}) }); // blocks snap to their grid, so an exact fit is easy to make
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.3 Sand Drop (kept, plus a plank): wood burns, sand falls =======================

const sandDrop: Family = {
  id: 'sand-drop', set: 'mine', count: 1, seed0: 380300,
  titles: ['Sand Slide'],
  lessons: [
    { word: 'Falling sand', text: 'Sand can\'t float in the air like dirt or stone. When the wooden block under it burned away, the sand fell down, and your plank slid it onto the button.', quiz: { q: 'What did the sand do when the wood burned?', a: ['Fell down', 'Floated', 'Melted'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // sand sits on wooden blocks; the candle burns them, the sand falls, and the player's plank must
    // slide it sideways onto the button, which snips the chain holding the crystal
    const bx = R.int(12, 18) | 1, sh = R.int(6, 7) * 2 + 1;
    const px = bx + R.int(7, 9); // the button, off to the side of where the sand lands
    const kx = px + R.int(10, 14);
    if (kx > 56) return null;
    const lt = sh - 4; // the candle's ledge top: its flame reaches the wood
    const parts: PartDef[] = [
      block('floor', bx, sh, 'wood'),
      block('sand', bx, sh + 2, 'sand'),
      shelf('ledge', bx - 9, bx - 2, lt),
      { id: 'button', type: 'button', x: px, y: 0 },
      ...column('kerb', px + 3, 0, 2, 'stone'), // a sliding block stops on the button
      { id: 'hook', type: 'hook', x: kx, y: 34 },
      { id: 'star', type: 'block', x: kx, y: R.int(16, 22), kind: 'crystal' },
      goal(kx - 4, 0, 8, 6, 'star'),
      wall('cartL', kx - 4.5, 0, 3), wall('cartR', kx + 4.5, 0, 3),
    ];
    const c = cand(`sand-drop-${seed}`, 'mine', 'Burn the wooden block with the candle, so the sand falls. Put the plank where the sand slides onto the button, and the cutters snip the chain!', parts,
      [{ part: { type: 'candle' }, count: 1 }, { part: { type: 'plank', len: 12, rot: 21 }, count: 1 }],
      [
        { slot: 0, space: space(bx - 8, bx - 3, lt, lt, [0], 1), hint: { x: bx - 3, y: lt, rot: 0 } },
        { slot: 1, space: space(bx - 4, px + 4, 2, sh - 2, [21], 1), hint: { x: bx + 2, y: sh - 6, rot: 21 } },
      ], { maxRandom: 0.15, minNudge: 0.55 });
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button', chain: true }] as LinkDef[];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.4 Cart Run (kept, plus a stone end stop) =======================

const cartRun: Family = {
  id: 'cart-run', set: 'mine', count: 1, seed0: 380400,
  titles: ['Mine Cart Run'],
  lessons: [
    { word: 'Stopper', text: 'The dirt block held the cart still. Once the blast took it away, gravity rolled the cart down the slope, and your stone block stopped it at the station.', quiz: { q: 'What did the cart need to start rolling?', a: ['The block moved away', 'A push from a fan', 'A bell'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // the cart waits at the top of a sloping rail behind a dirt stopper; a candle burns on a ledge
    // under the rail; the player's keg blows the stopper away, and the player's stone block stops the
    // cart at the station (without it, the cart runs off the end and drops into the pit)
    const ty = R.int(16, 22), tx0 = 3, len = R.int(26, 32);
    const r = rail15('rail', tx0, tx0 + len, ty);
    const by = r.at(tx0 + len);
    if (by < 4) return null;
    const cx = tx0 + 5;
    const kx = cx + 5;
    const lt = Math.floor(r.at(kx + 4) - 3);
    const st = 2 * Math.floor((by - 1) / 2); // the station's top (a little below the rail's end; even, so blocks fit)
    const sx1 = (tx0 + len + R.int(12, 16)) & ~1;
    if (sx1 > 52) return null;
    const parts: PartDef[] = [
      r.part,
      cartOn('cart', cx, r.at),
      block('star', cx, cartOn('c', cx, r.at).y + 1.25, 'crystal'),
      block('stop', cx + 4, r.at(cx + 3) + 1.05, 'dirt'),
      shelf('ledge', kx - 4, kx + 4, lt),
      { id: 'candle', type: 'candle', x: kx + 3, y: lt },
      shelf('station', tx0 + len - 1, sx1, st, true),
      goal(sx1 - 6, st, 4, 6, 'star'),
    ];
    const c = cand(`cart-run-${seed}`, 'mine', 'The dirt block holds the mine cart back. Blast it with the powder keg! Then put the stone block at the end of the station, so the cart stops on the star.', parts,
      [{ part: { type: 'keg' }, count: 1 }, { part: { type: 'block', kind: 'stone' }, count: 1 }],
      [
        { slot: 0, space: space(kx - 4, kx + 4, lt + 1, lt + 1, [0], 1), hint: { x: kx, y: lt + 1, rot: 0 } },
        { slot: 1, space: space(sx1 - 13, sx1 + 1, st + 1, st + 1, [0], 2), hint: { x: sx1 - 1, y: st + 1, rot: 0 } },
      ], { maxRandom: 0.2, minNudge: 0.5, grid: 2 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.8 Blast Off: a blast is a big push =======================

const blastOff: Family = {
  id: 'blast-off', set: 'mine', count: 2, seed0: 380500,
  titles: ['Blast Off', 'Push Comes to Shove'],
  lessons: [
    { word: 'Explosion', text: 'An explosion pushes everything around it away, very fast. Miners used careful blasts to move rock, but blasts are very dangerous.', quiz: { q: 'What does an explosion do to things nearby?', a: ['Pushes them away', 'Pulls them in', 'Makes them sleep'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0);
    // a mine cart with a crystal in it waits on a high flat shelf. Nothing moves it… unless a keg
    // goes off right behind it: the blast shoves it off the edge and down the slope to the station.
    // Version 2: the shelf drops away on BOTH sides, so the keg must go on the far side of the cart.
    const T = v === 1 ? R.int(7, 8) : R.int(6, 7);
    const run = Math.round((T - 1.3) * 3.732);
    const e = v === 1 ? R.int(18, 22) : R.int(26, 28); // the right-hand edge
    const cx = e - (v === 1 ? R.int(3, 4) : 6);
    const s0 = v === 1 ? 0 : cx - 6; // the left-hand edge (version 2): room for a keg and a candle on either side
    if (e + run > 54) return null;
    const cy = T + 1.0;
    const parts: PartDef[] = [
      shelf('shelf', s0, e, T),
      slope('ramp', e + 0.5, T - 0.3, e + 0.5 + (T - 1.3) * 3.732, 1), // 15°: a gentle drop, so the crystal stays in
      { id: 'cart', type: 'minecart', x: cx, y: cy },
      block('star', cx, cy + 1.25, 'crystal'),
      wall('buffer', 63, 0, 4),
      goal(e + run + 4, 0, 62 - (e + run + 4), 6, 'star'),
    ];
    if (v === 2) parts.push(slope('rampL', s0 - 0.5, T - 0.3, s0 - 0.5 - (T * 0.5 - 0.3) * 3.732, T * 0.5));
    const c = cand(`blast-off-${seed}`, 'mine', v === 1
      ? 'The mine cart is stuck on the high shelf. Put the powder keg right behind it and light it with the candle: BOOM! The blast will shove the cart down to the station.'
      : 'Shove the mine cart down the right-hand slope to the station! A blast pushes things AWAY from the keg, so which side of the cart should the keg go?', parts,
    [{ part: { type: 'keg' }, count: 1 }, { part: { type: 'candle' }, count: 1 }],
    [
      { slot: 0, space: space(s0 - 6, e + 6, T + 1, T + 3, [0], 1), hint: { x: cx - 3, y: T + 1, rot: 0 } },
      { slot: 1, space: space(cx - 6, cx - 4, T, T, [0], 1), hint: { x: cx - 5, y: T, rot: 0 } },
    ], { maxRandom: 0.15, minNudge: 0.6 });
    if (v === 2) c.wrong = [[{ slot: 0, x: cx + 3, y: T + 1, rot: 0 }, { slot: 1, x: cx + 5, y: T, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.5 Chain Blast (kept, now two kegs): one blast sets off the next =======================

const chainBlast: Family = {
  id: 'chain-blast', set: 'mine', count: 1, seed0: 380600,
  titles: ['Pass the Boom'],
  lessons: [
    { word: 'Chain reaction', text: 'The candle lit the first keg, the first blast set off the second keg, and the second blast broke the wall. One thing setting off the next is a chain reaction.', quiz: { q: 'What lit the second keg?', a: ['The first blast', 'A candle', 'The sun'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // the boulder rolls down its ramp and stops at a dirt wall; the candle burns at the far end of a
    // long ledge, too far from the wall for one keg. Two kegs, each in reach of the next, carry the boom.
    const rx = R.int(8, 16);
    const rp = ramp30('ramp', 2, rx, 1.5);
    const wx = rx + R.int(3, 7);
    const lt = 4;
    const cx = wx + 11;
    if (cx + 8 > 60) return null;
    const parts: PartDef[] = [
      rp.part,
      { id: 'boulder', type: 'ball', x: 4, y: rp.top + 1.2, kind: 'boulder' },
      ...column('wall', wx, 0, 2, 'dirt'),
      shelf('ledge', wx + 1.5, cx + 4, lt),
      { id: 'candle', type: 'candle', x: cx, y: lt },
      clampGoal(goal(cx + 5, 0, 62 - cx - 5, 6, 'boulder')),
      wall('end', 63, 0, 4),
    ];
    const c = cand(`chain-blast-${seed}`, 'mine', 'The candle is too far from the dirt wall for one keg. Use both kegs: the first blast will set off the second one!', parts,
      [{ part: { type: 'keg' }, count: 2 }],
      [
        { slot: 0, space: space(wx + 2, cx + 3, lt + 1, lt + 1, [0], 1), hint: { x: cx - 2, y: lt + 1, rot: 0 } },
        { slot: 0, space: space(wx + 2, cx + 3, lt + 1, lt + 1, [0], 1), hint: { x: wx + 4, y: lt + 1, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.55 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.7 Stone Shield: use the strong material as a shield =======================

const stoneShield: Family = {
  id: 'stone-shield', set: 'mine', count: 2, seed0: 380700,
  titles: ['Stone Shield', 'Duck and Cover'],
  lessons: [
    { word: 'Strong materials', text: 'Stone is much harder than dirt or wood, and the blast couldn\'t get past it. Builders choose strong materials for the parts that must not break.', quiz: { q: 'Which block survived the blast?', a: ['Stone', 'Dirt', 'Wood'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // the cart waits on a sloping rail behind a dirt stopper; past the rail's end, the track crosses
    // a pit on a bridge of wooden blocks. The keg (lit by the fixed candle under the rail) must break
    // the stopper, but its blast would break the nearest bridge blocks too, unless a stone block
    // stands between them. A dirt block in the same spot breaks.
    const xb = (R.int(30, 36) & ~1) + 1; // the bridge's left edge (odd, so a stone block left of it fits the grid)
    const yb = R.int(5, 7) * 2; // the bridge's top (even: block centres on odd rows)
    const top0 = yb + (xb - 3) * 0.2679;
    if (top0 > 28) return null;
    const r = rail15('rail', 3, xb, top0);
    const xs = xb - 4; // the dirt stopper, on the rail
    const n = R.int(5, 6);
    const lt = Math.floor(r.at(xs) - 5); // the keg's ledge, under the rail
    const cx = xs - 3; // the fixed candle
    const sx = xb + 2 * n; // the bridge's right edge: then the station
    if (sx + 10 > 63) return null;
    const cy = cartOn('c', xs - 4, r.at).y;
    const parts: PartDef[] = [
      r.part,
      { id: 'cart', type: 'minecart', x: xs - 4, y: cy },
      block('star', xs - 4, cy + 1.25, 'crystal'),
      block('stop', xs, r.at(xs - 1) + 1.05, 'dirt'),
      ...row('bridge', xb, yb - 1, n, 'wood'),
      shelf('ledge', cx - 3, xs + 2, lt),
      { id: 'candle', type: 'candle', x: cx, y: lt },
      shelf('station', sx, 64, yb, true),
      wall('buffer', 63, yb, 4),
      goal(sx + 2, yb, 62 - sx - 2, 6, 'star'),
    ];
    // where the stone goes: halfway between the keg and the first bridge block, on the blocks' grid
    const hx = xb - 2, hy = 2 * Math.round((lt + 2.5 - 1) / 2) + 1;
    const c = cand(`stone-shield-${seed}`, 'mine', 'Blast the dirt stopper so the mine cart rolls! But the blast will break the wooden bridge too… unless something strong stands in the way. Which block won\'t break?', parts,
      [{ part: { type: 'keg' }, count: 1 }, { part: { type: 'block', kind: 'stone' }, count: 1 }, { part: { type: 'block', kind: 'dirt' }, count: 1 }],
      [
        { slot: 0, space: space(cx - 2, xs + 2, lt + 1, lt + 1, [0], 1), hint: { x: xs - 1, y: lt + 1, rot: 0 } },
        { slot: 1, space: space(hx - 4, hx + 2, hy - 2, hy + 2, [0], 2), hint: { x: hx, y: hy, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.3, grid: 2, wrongSwap: [1, 2] }); // a shield has to be in just the right line
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.9 Lit on the Go: a fuse is a delay =======================

const litOnTheGo: Family = {
  id: 'lit-on-the-go', set: 'mine', count: 2, seed0: 380800,
  titles: ['Lit on the Go', 'Fuse on the Move'],
  lessons: [
    { word: 'Fuse', text: 'A fuse is a slow-burning string. It gives a delay between lighting it and the bang, so there is time to get away, or to roll somewhere!', quiz: { q: 'What does a fuse give you?', a: ['Time before the bang', 'A bigger bang', 'Light'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0);
    // the cart rolls down a short slope and along a long, high track into a stone tunnel, where a dirt
    // wall blocks it. The keg rides in the cart; the candle stands on the shelf UNDER the track, and its
    // flame reaches up through the rails to light the keg as the cart rolls over. Too early, and the
    // keg goes off halfway; light it near the end, and it goes off at the wall. (Nothing near the wall
    // can hold a candle without blocking the track, and the tunnel's stone roof shields the wall.)
    const g = R.int(7, 8); // the shelf's top
    const yB = g + 2.33; // the track's top: the flame pokes just above it
    // a fast cart: the fuse's delay carries the keg further. Version 2 starts on a steep 30° slope.
    const drop = 6;
    const xa = 3 + Math.round(drop / (v === 1 ? 0.2679 : 0.5774));
    const top0 = yB + drop;
    const rA = rail15('railA', 3, xa, top0, v === 2);
    const w = R.int(49, 52); // the dirt wall
    const xc = w - 6; // in the tunnel the track tips down a little, so the cart rolls on once the wall is gone
    const rC = rail15('railC', xc, 63, yB);
    const xg = w - 8; // the shelf's right end
    const cy = cartOn('c', 7, rA.at).y;
    const parts: PartDef[] = [
      rA.part,
      shelf('railB', xa + 0.4, xc - 0.4, yB, true),
      rC.part,
      shelf('shelf', xa + 1, xg, g),
      { id: 'cart', type: 'minecart', x: 7, y: cy },
      ...column('wall', w, rC.at(w - 1), 2, 'dirt'),
      // the tunnel's stone roof follows the track down, resting on the wall
      ...Array.from({ length: Math.floor((64 - (w - 11)) / 2) }, (_, i) => w - 10 + 2 * i).map((x, i) => block(`roof${i}`, x, Math.min(yB, rC.at(x - 1)) + 5, 'stone')),
      goal(w + 4, rC.at(62) - 1, 58 - w, 7, 'cart'),
    ];
    const c = cand(`lit-on-the-go-${seed}`, 'mine', 'Blow up the dirt wall at the end of the tunnel, so the mine cart can roll through! Put the keg in the cart. The candle\'s flame pokes up through the track: if the keg is lit too early, it goes off before the wall.', parts,
      [{ part: { type: 'keg' }, count: 1 }, { part: { type: 'candle' }, count: 1 }],
      [
        { slot: 0, space: space(3, 40, Math.ceil(cy + 1), Math.ceil(cy + 3), [0], 2), hint: { x: 7, y: Math.ceil(cy + 1.4), rot: 0 } },
        { slot: 1, space: space(2, 62, 0, g, [0], 2), hint: { x: xg - 2, y: g, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.6 });
    c.wrong = [[{ slot: 0, x: 7, y: Math.ceil(cy + 1.4), rot: 0 }, { slot: 1, x: xa + 2, y: g, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.10 Fill the Hole: one blast, two jobs =======================

const fillTheHole: Family = {
  id: 'fill-the-hole', set: 'mine', count: 2, seed0: 380900,
  titles: ['Fill the Hole', 'Sand Patch'],
  lessons: [
    { word: 'Fill it in', text: 'Sand pours and piles up, so it fills holes. Builders fill holes with sand and gravel to make the ground flat and strong.', quiz: { q: 'Why did the sand fill the hole?', a: ['It falls and piles up', 'It floats', 'It\'s sticky'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0);
    // the cart waits on a sloping rail behind a dirt stopper, above a pit in the track. Over the pit,
    // sand sits on a dirt shelf, guarded by a stone block on the keg's side (a blast breaks sand too,
    // but not through stone). One keg on the ledge, lit by a candle beside it, must do both jobs: break
    // the stopper below AND the dirt shelf, so the sand drops into the pit and fills it.
    const yb = v === 1 ? R.int(5, 7) : R.int(6, 7); // the ground's top
    const xp = (v === 1 ? R.int(26, 30) : R.int(30, 34)) | 1; // the pit's left edge
    const top0 = yb + (xp - 3) * 0.2679;
    if (top0 > 24) return null;
    const r = rail15('rail', 3, xp, top0);
    const lt = yb + 6; // the keg's ledge, above the cart's path
    const yP = lt + 1; // the dirt shelf's middle: level with a keg on the ledge
    const pw = 1, pd = v === 1 ? 1 : 2; // the pit is one block wide; version 2 is twice as deep, with twice the sand
    const cx = xp - 9.8; // far enough up the slope that the sand lands first
    const parts: PartDef[] = [
      r.part,
      cartOn('cart', cx, r.at),
      block('star', cx, cartOn('c', cx, r.at).y + 1.25, 'crystal'),
      block('stop', xp - 7, r.at(xp - 8) + 1.05, 'dirt'),
      shelf('ledge', xp - 6.5, xp - 1.5, lt, true),
      ...Array.from({ length: pw }, (_, i) => block(`shelf${i}`, xp + 1.1 + 2.05 * i, yP, 'dirt')),
      ...Array.from({ length: pw * pd }, (_, i) => block(`sand${i}`, xp + 1.1 + 2.05 * (i % pw), yP + 2 + 2 * Math.floor(i / pw), 'sand')),
      ...Array.from({ length: pd }, (_, i) => block(`guard${i}`, xp - 1, yP + 1.5 + 2 * i, 'stone')),
      block('wallL', xp - 1, yb - 1.3, 'stone'), // the pit's left wall, under the rail's end
      ...(pd === 2 ? [block('wallL2', xp - 1, yb - 3.3, 'stone')] : []),
      ...Array.from({ length: pw }, (_, i) => block(`pit${i}`, xp + 1.1 + 2.05 * i, yb - 1 - 2 * pd, 'stone')),
      ...Array.from({ length: Math.floor((63 - (xp + 0.2 + 2 * pw)) / 2) }, (_, i) => block(`ground${i}`, xp + 0.2 + 2 * pw + 1 + 2 * i, yb - 1, 'stone')),
      wall('buffer', 63, yb, 4),
      goal(50, yb, 13, 6, 'star'),
    ];
    const c = cand(`fill-the-hole-${seed}`, 'mine', 'The dirt block holds the cart back, and it can\'t cross the hole anyway. One keg has to do both jobs: break the dirt block AND the shelf under the sand, so the sand drops into the hole!', parts,
      [{ part: { type: 'keg' }, count: 1 }, { part: { type: 'candle' }, count: 1 }],
      [
        { slot: 0, space: space(xp - 14, xp + 10, lt + 1, lt + 5, [0], 1), hint: { x: xp - 4, y: lt + 1, rot: 0 } },
        { slot: 1, space: space(xp - 14, xp + 10, lt - 6, lt, [0], 2), hint: { x: xp - 6, y: lt, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.55 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 17.11 Rock Lift (was Boulder Bowling): a falling boulder is a counterweight =======================
// (The design's domino row doesn't work here: a rolling boulder is faster than the toppling dominoes, so it
// bulldozes the row flat, and anything a domino can reach, the taller boulder reaches too. So the boulder's
// weight does the job instead: it drops into the player's pail, and the pail's pulley lifts the crystal.)

/** Mirror a candidate whose links name sides (pulley ropes): mirror() handles the parts. */
function flip(c: Candidate): Candidate {
  const m = mirror(c);
  m.links = (c.links ?? []).map((l) => (l.type === 'pulleyRope' ? { ...l, a: l.b, b: l.a } : l));
  return m;
}

const rockLift: Family = {
  id: 'rock-lift', set: 'mine', count: 2, seed0: 381000,
  titles: ['Rock Lift', 'Boulder Elevator'],
  lessons: [
    { word: 'Counterweight', text: 'Gravity rolled the heavy boulder down the slope and into the pail. The boulder was much heavier than the crystal, so down went the pail, and up went the crystal!', quiz: { q: 'Why did the crystal go up?', a: ['The boulder was heavier', 'The crystal floated', 'The wind blew it'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0);
    // a boulder waits at the top of a slope behind a dirt plug; the fixed candle burns on a ledge under
    // the slope. Blast the plug: the boulder rolls down onto a shelf, drops through a hole, and, if the
    // player hung the pail under the hole, its weight pulls the pail down and the crystal up the other side.
    const S = v === 1 ? R.int(13, 15) : R.int(17, 19); // the shelf's top
    const H = S + 7; // the slope's top (15°)
    const x1 = Math.round(2 + 7 / 0.2679); // where the slope meets the shelf
    const slopeTop = (x: number) => H - (x - 2) * 0.2679;
    const px = 6.5; // the plug
    const lt = Math.floor(slopeTop(px) - 5); // the keg's ledge under the slope
    const xh = x1 + R.int(2, 5); // the hole's left edge
    const hw = 3.4; // the hole's width: a boulder (2.8 across) drops through
    const pc = xh + hw / 2; // the pail hangs under the hole's middle...
    const pulx = pc + 2; // ...from the left side of a big pulley
    const parts: PartDef[] = [
      slope('slope', 2, H, x1, S),
      { id: 'boulder', type: 'ball', x: 3.6, y: slopeTop(3.6) + 1.6, kind: 'boulder' },
      block('plug', px, slopeTop(px - 1) + 1.05, 'dirt'),
      shelf('ledge', 0, px + 4, lt),
      { id: 'candle', type: 'candle', x: 3, y: lt },
      shelf('shelf', x1, xh, S),
      block('stopper', xh + hw + 1, S + 1, 'stone'), shelf('shelf2', xh + hw, xh + hw + 4, S),
      { id: 'pulley', type: 'pulley', x: pulx, y: 31, big: true },
      { id: 'star', type: 'block', x: pulx + 2, y: 1, kind: 'crystal' },
      goal(pulx + 0.5, S - 9, 3.5, 6, 'star'), // the crystal rises as far as the pail drops: hang it high
    ];
    const c = cand(`rock-lift-${seed}`, 'mine', 'Blast the dirt plug with the keg, and the heavy boulder rolls down and drops through the hole. Hang the pail high up under the hole: the boulder\'s weight will pull the crystal up!', parts,
      [{ part: { type: 'keg' }, count: 1 }, { part: { type: 'pail' }, count: 1, ids: ['pail'] }],
      [
        { slot: 0, space: space(1, 10, lt + 1, lt + 3, [0], 1), hint: { x: 5, y: lt + 1, rot: 0 } },
        { slot: 1, space: space(Math.round(pc) - 8, Math.round(pc) + 6, 2, S - 5, [0], 1), hint: { x: Math.round(pc), y: S - 5, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.55 });
    c.links = [{ id: 'rope', type: 'pulleyRope', pulley: 'pulley', a: 'pail', b: 'star' }];
    return R.chance(0.5) ? flip(c) : c;
  },
};

// ======================= 17.12 Grand Quarry: stop the cart, and its load flies on =======================

const grandQuarry: Family = {
  id: 'grand-quarry', set: 'mine', count: 2, seed0: 381100,
  titles: ['Grand Quarry', 'Seat Belts, Please'],
  lessons: [
    { word: 'Inertia', text: 'Moving things keep moving until something stops them. The stone block stopped the cart, but nothing stopped the crystal, so it flew on. That\'s why we wear seat belts!', quiz: { q: 'Why do we wear seat belts?', a: ['We keep moving when the car stops', 'They look nice', 'To stay warm'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0);
    // three levels. Top: a mine cart full of sand, a crystal on top, parked on a dirt floor. Middle: a
    // track. Bottom: a tunnel with a powder keg, far from everything. The wind-up mouse (it comes facing
    // the wrong way) pushes the keg along the tunnel; the candle, standing under the dirt floor, lights
    // it and stops it there: boom! The dirt floor breaks, the cart drops onto the track and races down to
    // the player's stone block, which stops it dead… and the crystal flies on, over the gap, to the goal.
    const T = v === 1 ? 10 : 11; // the tunnel floor's top (a floor candle below can't reach anything)
    const dx = (v === 1 ? R.int(21, 23) : R.int(24, 25)) | 1; // the dirt floor's left block (odd, so the stone stop lands on the grid)
    const yD = T + 7; // the dirt blocks' middle: 6 cells above a keg in the tunnel
    const yf = 8; // the track's flat end (even: a stone block sits on it)
    // the track: 15° just under the dirt floor (the cart drops only a little way onto it), then 30° down to the flat
    const xs0 = dx - 3, xm = dx + 7;
    const r = rail15('rail', xs0, xm, yD - 2.2 + 5 * 0.2679);
    const ym = r.at(xm);
    const xf = Math.round(xm + (ym - yf) / 0.5774);
    const r2 = rail15('rail2', xm + 0.3, xf, ym - 0.17, true);
    const xw = Math.min(61, xf + 22); // a tall stone wall at the end of the line
    const st = 2 * Math.floor((xf + 4) / 2) + 1; // where the player's stone stop goes (odd: blocks snap to odd cells)
    const kx = dx - 12; // the keg, far from the dirt floor
    const cy = yD + 1 + 1.0;
    const parts: PartDef[] = [
      shelf('tunnel', kx - 6, dx + 5, T), // a mouse sent the wrong way walks off its far end
      block('tunnelEnd', dx + 6, T + 1, 'stone'),
      { id: 'keg', type: 'keg', x: kx, y: T + 0.97 },
      ...Array.from({ length: 2 }, (_, i) => block(`dirt${i}`, dx + 2 * i, yD, 'dirt')),
      { id: 'cart', type: 'minecart', x: dx + 1, y: cy },
      block('sand', dx + 1, cy + 1.25, 'sand'),
      block('star', dx + 1, cy + 3.3, 'crystal'),
      r.part, r2.part,
      shelf('flat', xf + 0.3, xw - 1, yf, true),
      ...column('end', xw, yf, 3, 'stone'),
      // the goal is low, on the track itself: a crystal riding high in the cart (on the sand) is above it,
      // and one thrown against the tall end wall drops beyond it
      goal(st + 3, yf, Math.min(9, xw - st - 9), 2.6, 'star'),
    ];
    const c = cand(`grand-quarry-${seed}`, 'mine', 'Turn the wind-up mouse round (⇆) so it pushes the keg along the tunnel. Stand the candle under the dirt floor to light it there. Then put the stone block at the end of the track: when the cart stops, the crystal keeps going!', parts,
      [{ part: { type: 'mouse', dir: -1 }, count: 1 }, { part: { type: 'candle' }, count: 1 }, { part: { type: 'block', kind: 'stone' }, count: 1 }],
      [
        { slot: 0, space: space(kx - 5, kx + 8, T, T, [12], 1), hint: { x: kx - 3, y: T, rot: 12 } },
        { slot: 1, space: space(kx + 3, dx + 4, T, T, [0], 1), hint: { x: dx + 2, y: T, rot: 0 } },
        { slot: 2, space: space(st - 2, st - 2 + 2 * Math.floor((xw - 1 - st) / 2), yf + 1, yf + 1, [0], 2), hint: { x: st, y: yf + 1, rot: 0 } }, // odd ends: mirrored, they stay odd
      ], { maxRandom: 0.1, minNudge: 0.55, grid: 2 });
    c.wrong = [[{ slot: 0, x: kx - 3, y: T, rot: 0 }, { slot: 1, x: dx + 2, y: T, rot: 0 }, { slot: 2, x: st, y: yf + 1, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const MINE_FAMILIES: Family[] = [blastWall, blockStop, blockBridge, sandDrop, cartRun, blastOff, chainBlast, stoneShield, litOnTheGo, fillTheHole, rockLift, grandQuarry];
