// Block Quarry: an original blocky mining theme. Blocks (dirt, stone, sand, wood, crystal),
// powder kegs lit with candles (from Hot Stuff), boulders and mine carts.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up. Blocks are 2 × 2 cells, origin at their centre.

import type { PartDef, LinkDef, BlockKind } from '../../src/sim/level.ts';
import { rng } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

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

const blastWall: Family = {
  id: 'blast-wall', set: 'mine', count: 6, seed0: 80000,
  titles: ['Kaboom!', 'Break Through', 'Dirt Wall', 'Blast Off the Wall', 'Open Sesame', 'Tunnel Vision', 'Crumble Down'],
  lessons: [
    { word: 'Explosion', text: 'The keg\'s powder burned all at once and made a big push of hot gas. That sudden push is an explosion, and it smashed the dirt apart.' },
    { word: 'Hard and soft', text: 'Dirt is crumbly, so the blast broke it. Stone is much harder: it holds together even when something pushes it really hard.' },
  ],
  make(seed) {
    const R = rng(seed);
    const rx = R.int(10, 22);
    const rp = ramp30('ramp', 2, rx, 1.5);
    const wx = rx + R.int(3, 10);
    const h = 2;
    const ly = 2 * h + 1; // a ledge above the path, just past the wall
    const parts: PartDef[] = [
      rp.part,
      { id: 'boulder', type: 'ball', x: 4, y: rp.top + 1.2, kind: 'boulder' },
      ...column('wall', wx, 0, h, 'dirt'),
      plank('ledge', wx + 5.5, ly, 9, 0),
      { id: 'candle', type: 'candle', x: wx + R.int(5, 6), y: ly + 0.4 },
      goal(wx + R.int(8, 14), 0, R.int(10, 20), 6, 'boulder'),
    ];
    if (parts[parts.length - 1].type === 'goal') {
      const g = parts[parts.length - 1] as { x: number; w: number };
      if (g.x + g.w > 64) g.w = 64 - g.x;
    }
    // a stone pillar further on: blasting it does nothing
    
    const c = cand(`blast-wall-${seed}`, 'mine', 'The dirt wall is in the boulder\'s way! Put the powder keg where the candle will light it, close enough to blow the wall apart.', parts,
      [{ part: { type: 'keg' }, count: 1 }],
      [{ slot: 0, space: space(rx, wx + 12, 1, ly + 4, [0], 1), hint: { x: wx + 3, y: ly + 1, rot: 0 } }], { maxRandom: 0.3, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const blockBridge: Family = {
  id: 'block-bridge', set: 'mine', count: 6, seed0: 80500,
  titles: ['Fill the Hole', 'Block Bridge', 'Missing Blocks', 'Build It', 'One More Block', 'Patch the Path', 'Stepping Stone'],
  lessons: [
    { word: 'Support', text: 'Your blocks filled the hole and held the ball up. Anything that holds something up is called a support, like the legs of a table.' },
    { word: 'Building', text: 'Builders fill gaps and stack blocks to make paths, walls and bridges. You just did the same thing!' },
  ],
  make(seed) {
    const R = rng(seed);
    const gy = R.int(6, 14) | 1; // centres on odd rows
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
    const c = cand(`block-bridge-${seed}`, 'mine', 'There\'s a big hole in the path! Fill it with blocks, so the steel ball can roll all the way to the star.', parts,
      [{ part: { type: 'block', kind: 'stone' }, count: 2 }],
      [
        { slot: 0, space: space(1, 63, 1, 35, [0]), hint: { x: hx, y: gy, rot: 0 } },
        { slot: 0, space: space(1, 63, 1, 35, [0]), hint: { x: hx + 2, y: gy, rot: 0 } },
      ], { maxRandom: 0.1, minNudge: 0, grid: 2 }); // blocks snap to their grid, so an exact fit is easy to make
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const sandDrop: Family = {
  id: 'sand-drop', set: 'mine', count: 5, seed0: 81000,
  titles: ['Sand Slide', 'Burn the Floor', 'Falling Sand', 'Hourglass', 'Heavy Sand', 'Sand Trap'],
  lessons: [
    { word: 'Burning', text: 'The wooden blocks burned away, and with nothing holding it up, gravity pulled the sand down onto the button.' },
    { word: 'Weight', text: 'The sand was heavy enough to push the button down. Weight is how hard gravity pulls something towards the ground.' },
  ],
  make(seed) {
    const R = rng(seed);
    // sand sits on wooden blocks above a button; the button snips the rope holding the crystal
    const bx = R.int(10, 20), sh = R.int(10, 16) | 1;
    const kx = bx + R.int(14, 24);
    if (kx > 56) return null;
    const parts: PartDef[] = [
      ...row('floor', bx - 3, sh, 3, 'wood'),
      ...row('sand', bx - 1, sh + 2, 1, 'sand'),
      plank('ledge', bx - 5, sh - 3.6, 5, 0),
      { id: 'button', type: 'button', x: bx, y: 0 },
      { id: 'hook', type: 'hook', x: kx, y: 34 },
      { id: 'star', type: 'block', x: kx, y: R.int(16, 22), kind: 'crystal' },
      goal(kx - 4, 0, 8, 6, 'star'),
      wall('cartL', kx - 4.5, 0, 3), wall('cartR', kx + 4.5, 0, 3),
    ];
    const c = cand(`sand-drop-${seed}`, 'mine', 'Burn the wooden blocks with the candle, so the sand falls on the button and the cutters snip the chain!', parts,
      [{ part: { type: 'candle' }, count: 1 }],
      [{ slot: 0, space: space(2, 62, 0, 30, [0]), hint: { x: bx - 4, y: Math.ceil(sh - 3.2), rot: 0 } }], { maxRandom: 0.15, minNudge: 0.55 });
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button', chain: true }] as LinkDef[];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const cartRun: Family = {
  id: 'cart-run', set: 'mine', count: 5, seed0: 81500,
  titles: ['Mine Cart Run', 'All Aboard', 'Down the Track', 'Runaway Cart', 'Rail Rider', 'Crystal Express'],
  lessons: [
    { word: 'Rolling', text: 'Once the block was gone, gravity pulled the cart down the slope. Its wheels let it roll all the way to the bottom.' },
    { word: 'Stopper', text: 'The dirt block was a stopper, holding the cart back. Take away what holds something still, and gravity does the rest.' },
  ],
  make(seed) {
    const R = rng(seed);
    // rails slope down to the right; the cart waits at the top behind a dirt stopper
    const ty = R.int(16, 22), tx0 = 4, len = R.int(28, 36);
    const drop = Math.round(len * 0.26);
    const by = ty - drop;
    if (by < 3) return null;
    const cx = tx0 + 5;
    const railAt = (x: number) => ty + 0.16 - (x - tx0) * 0.268; // top of the rail
    const kx = cx + 5; // under the rail below the stopper: a ledge with the candle on it
    const parts: PartDef[] = [
      { id: 'rail', type: 'plank', x: tx0 + len / 2, y: ty - (len / 2) * 0.268, len: len + 1, rot: 23, thin: true },
      { id: 'cart', type: 'minecart', x: cx, y: railAt(cx) + 1.35 },
      { id: 'star', type: 'block', x: cx, y: railAt(cx) + 2.6, kind: 'crystal' },
      block('stop', cx + 4, railAt(cx + 3) + 1.15, 'dirt'),
      plank('ledge', kx, Math.floor(railAt(kx + 4) - 3.4), 9, 0),
      { id: 'candle', type: 'candle', x: kx + 3, y: Math.floor(railAt(kx + 4) - 3.4) + 0.4 },
      plank('station', tx0 + len + 8, Math.max(0.5, by - 2), 16, 0),
      wall('buffer', tx0 + len + 15.5, Math.max(1, by - 1.6), 4),
      goal(tx0 + len + 2, by - 2, 13, 8, 'star'),
    ];
    if (tx0 + len + 16 > 63) return null;
    const c = cand(`cart-run-${seed}`, 'mine', 'The dirt block is holding the mine cart back. Blast it with the powder keg, and send the crystal down the track!', parts,
      [{ part: { type: 'keg' }, count: 1 }],
      [{ slot: 0, space: space(2, 62, 1, 34, [0]), hint: { x: kx, y: Math.floor(railAt(kx + 4) - 3.4) + 2, rot: 0 } }], { maxRandom: 0.1, minNudge: 0.55 });
    return c;
  },
};

const chainBlast: Family = {
  id: 'chain-blast', set: 'mine', count: 4, seed0: 82000,
  titles: ['Chain Reaction', 'Boom Boom', 'Pass the Boom', 'Double Blast', 'Keg Relay'],
  lessons: [
    { word: 'Chain reaction', text: 'The first keg set off the second one, and the second one broke the wall. One thing setting off the next is a chain reaction.' },
    { word: 'Explosion', text: 'An explosion pushes hard in every direction at once, so the blast reached the next keg and lit it too.' },
  ],
  make(seed) {
    const R = rng(seed);
    // boulder rolls down a ramp and stops at a dirt wall; the kegs wait on a ledge above the path
    const rx = R.int(8, 18);
    const rp = ramp30('ramp', 2, rx, 1.5);
    const wx = rx + R.int(3, 8);
    if (wx + 22 > 62) return null;
    const h = 2;
    const ly = 2 * h + 1; // ledge just above the wall's top
    const k1 = wx + 8;
    const parts: PartDef[] = [
      rp.part,
      { id: 'boulder', type: 'ball', x: 4, y: rp.top + 1.2, kind: 'boulder' },
      ...column('wall', wx, 0, h, 'dirt'),
      plank('ledge', wx + 9, ly, 14, 0),
      { id: 'keg1', type: 'keg', x: k1, y: ly + 1.4 },
      { id: 'candle', type: 'candle', x: k1 + 3, y: ly + 0.4 },
      goal(wx + 17, 0, 63 - wx - 17, 6, 'boulder'),
    ];
    const kxSpace = [wx + 2, k1 - 2] as const;
    const c = cand(`chain-blast-${seed}`, 'mine', 'The first keg is too far from the dirt wall. Put a second keg where the first blast will set it off!', parts,
      [{ part: { type: 'keg' }, count: 1 }],
      [{ slot: 0, space: space(kxSpace[0] - 8, 62, 1, ly + 8, [0], 1), hint: { x: kxSpace[0] + 2, y: ly + 2, rot: 0 } }], { maxRandom: 0.3, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const blockStop: Family = {
  id: 'block-stop', set: 'mine', count: 6, seed0: 82500,
  titles: ['Stop Right There', 'Doorstop', 'Hold It!', 'Brake Block', 'End of the Line', 'Catch It', 'Safe Stop'],
  lessons: [
    { word: 'Stopping', text: 'A rolling thing keeps rolling until something pushes back on it. Your block pushed back and stopped the ball right on the star.' },
    { word: 'Momentum', text: 'The ball had so much get-up-and-go that it would have rolled right off the edge. Your block soaked up its momentum.' },
  ],
  make(seed) {
    const R = rng(seed);
    // a ledge of blocks the ball rolls along; it would roll off the end, so build a stopper
    const gy = R.int(5, 15) | 1;
    const x0 = R.int(10, 16) & ~1, n = R.int(12, 18);
    const x1 = x0 + 2 * n;
    if (x1 > 58) return null;
    const rp = ramp30('ramp', 2, x0, gy + 1.5);
    if (rp.top > 31) return null;
    const gw = 3; // narrow: a ball rolling straight through doesn't stay long enough to count
    const c = cand(`block-stop-${seed}`, 'mine', 'The ball will roll right off the end! Put a block on the ledge to stop it on the star.', [
      rp.part,
      { id: 'ball', type: 'ball', x: 4, y: rp.top + 1.8, kind: R.pick(['boulder', 'steel'] as const) },
      ...row('ledge', x0, gy, n, R.pick(['dirt', 'stone', 'wood'] as const)),
      goal(x1 - 2 - gw, gy + 1, gw, 6, 'ball'),
    ], [{ part: { type: 'block', kind: 'stone' }, count: 1 }],
    [{ slot: 0, space: space(1, 63, 1, 35, [0]), hint: { x: x1 - 1, y: gy + 2, rot: 0 } }], { maxRandom: 0.1, minNudge: 0, grid: 2 }); // snapped blocks: one right spot is easy to find
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const MINE_FAMILIES: Family[] = [blastWall, blockBridge, blockStop, sandDrop, cartRun, chainBlast];
