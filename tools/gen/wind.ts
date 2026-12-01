// Windy Hill: wind as power and flight (docs/level-design.md §2.15): lift from speed, rising air,
// air that a wall can block, sails, pinwheels, hovering leaves, a plane as a messenger, a doorbell.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
//
// Paper planes are never in the parts box: a placed plane could simply be put down in its own
// goal. Every plane here is fixed; the player builds the air around it.

import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const plane = (id: string, x: number, y: number, dir: 1 | -1 = 1): PartDef => ({ id, type: 'plane', x, y, dir });
/** A shelf's top is 0.4 cells above its centre line; a plane rests 0.18 cells above that. */
const onShelf = (sh: number) => sh + 0.6;
/** A fan standing on a shelf (its base on the shelf's top). */
const fanOn = (id: string, x: number, sh: number, dir: 1 | -1, extra: Partial<PartDef> = {}): PartDef => ({ id, type: 'fan', x, y: sh + 0.4, dir, ...extra } as PartDef);
/** Which version this seed makes: seeds count up from seed0, and versions take turns. */
const variant = (seed: number, seed0: number, n: number) => (seed - seed0) % n;
/** A goal with its own id (for rooms with two). */
const goalN = (id: string, x: number, y: number, w: number, h: number, target: string): PartDef => ({ ...goal(x, y, w, h, target), id });
/**
 * Where a plane launched off a shelf (len 14 from the left wall, plane 4 cells from its end, a fan
 * close behind) is when it passes x: it glides about 3 cells forward for every cell down.
 */
const glideY = (sh: number, x: number) => sh + 0.4 - Math.max(0, x - 22) / 3;
/** …and where it is when it has come down to height y. */
const glideX = (sh: number, y: number) => 22 + 3 * (sh + 0.4 - y);

// ======================= 15.1 Take-Off: a push makes lift =======================

const takeOff: Family = {
  id: 'take-off', set: 'wind', count: 2, seed0: 330000,
  titles: ['Take Off!', 'Second Wind'],
  lessons: [
    { word: 'Lift', text: 'The fan\'s push sent the plane rushing forward, and the air flowing past its wings pushed it up. That push is called lift. The faster a plane goes, the more lift it gets.', quiz: { q: 'What holds a paper plane up?', a: ['Air flowing past its wings', 'A string', 'Magnets'] } },
  ],
  make(seed) {
    const R = rng(seed);
    if (variant(seed, this.seed0, 2) === 0) {
      // One fan: blow the plane off its shelf, over the fence.
      const sh = R.int(10, 18), sl = R.int(12, 18);
      const px = sl - R.int(3, 5);
      const fx = R.int(24, 36), fh = R.int(4, 8);
      const c = cand(`take-off-${seed}`, 'wind', 'The paper plane is ready to fly! Put the fan where it will blow the plane off the shelf, over the fence, to the star.', [
        plank('shelf', sl / 2, sh, sl, 0),
        plane('star', px, onShelf(sh)),
        wall('fence', fx, 0, fh),
        goal(fx + 1, 0, 63 - fx, 6, 'star'),
      ], [{ part: { type: 'fan', dir: 1 }, count: 1 }],
      [{ slot: 0, space: space(1, 63, 0, 34, [0, 12]), hint: { x: px - 4, y: sh + 1, rot: 0 } }], { maxRandom: 0.2 });
      return R.chance(0.5) ? mirror(c) : c;
    }
    // Plus one: a tall hedge far away. One push isn't enough; a second fan along the way gives
    // the plane new speed (and so new lift) to clear it.
    const sh = R.int(10, 13), sl = 14, px = 10;
    const hx = R.int(44, 48);
    const hh = Math.round(glideY(sh, hx) + 3);
    const bx = R.int(24, 28);
    const c = cand(`take-off-${seed}`, 'wind', 'The hedge is too far for one push! Use one fan to launch the plane, and the other fan along the way to give it a second push.', [
      plank('shelf', sl / 2, sh, sl, 0),
      plane('star', px, onShelf(sh)),
      wall('hedge', hx, 0, hh),
      goal(hx + 1, 0, 63 - hx, 6, 'star'),
    ], [{ part: { type: 'fan', dir: 1 }, count: 2 }],
    [
      { slot: 0, space: space(1, px - 2, sh, sh + 3, [0], 1), hint: { x: px - 4, y: sh + 1, rot: 0 } },
      { slot: 0, space: space(px + 4, hx - 4, 0, sh + 4, [0]), hint: { x: bx, y: Math.round(glideY(sh, bx) - 2.5), rot: 0 } },
    ], { maxRandom: 0.15 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 15.2 Wind Shadow: a wall stops the wind =======================

const windShadow: Family = {
  id: 'wind-shadow', set: 'wind', count: 2, seed0: 331000,
  titles: ['Wind Shadow', 'Calm Corner'],
  lessons: [
    { word: 'Windbreak', text: 'Air can\'t blow through a solid plank. Your plank stopped the rising air, so the plane glided gently into its hangar. Farmers plant hedges as windbreaks to shelter their fields.', quiz: { q: 'What stopped the rising air?', a: ['The plank', 'The plane', 'The star'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0, 2);
    const sh = R.int(13, 16), sl = 14, px = 10;
    const hx = R.int(50, 53);
    const hy = Math.max(1, Math.round(glideY(sh, hx + 3) - 2.5)), hh = 6;
    const vx = R.int(30, hx - 14);
    const parts: PartDef[] = [
      plank('shelf', sl / 2, sh, sl, 0),
      plane('star', px, onShelf(sh)),
      { id: 'vent', type: 'vent', x: vx, y: 0 },
      plank('floor', (hx + 64) / 2, hy, 64 - hx, 0),
      plank('roof', (hx - 1 + 64) / 2, hy + hh, 65 - hx, 0),
      goal(hx + 1, hy + 0.5, 62 - hx, hh - 1.5, 'star'),
    ];
    const bin: Candidate['bin'] = [{ part: { type: 'plank', rot: 0, len: 8 }, count: 1 }];
    const search: Candidate['search'] = [{ slot: 0, space: space(2, 62, 1, 30, [0]), hint: { x: vx, y: 3, rot: 0 } }];
    if (!v) parts.push(fanOn('fan', px - 4, sh, 1));
    else {
      // plus one: launch the plane yourself
      bin.push({ part: { type: 'fan', dir: 1 }, count: 1 });
      search.push({ slot: 1, space: space(1, px - 2, sh, sh + 3, [0], 1), hint: { x: px - 4, y: sh + 1, rot: 0 } });
    }
    const c = cand(`wind-shadow-${seed}`, 'wind', v
      ? 'Fly the plane into its hangar! But watch out: the air rising from the vent will lift it too high. Launch it with the fan, and use the plank to stop the vent\'s air.'
      : 'The plane would glide right into its hangar, but the air rising from the vent will lift it too high! Use the plank to stop the vent\'s air.', parts, bin, search,
    { maxRandom: 0.15, minNudge: 0.6, ...(v ? { sample: 30 } : {}) });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 15.3 Updraft: rising air lifts =======================

const updraft: Family = {
  id: 'updraft', set: 'wind', count: 2, seed0: 332000,
  titles: ['Ride the Breeze', 'Sky Elevator'],
  lessons: [
    { word: 'Updraft', text: 'Air blowing upwards is called an updraft. The vent\'s rising air lifted the plane while it kept flying forward, so it climbed higher than where it started!', quiz: { q: 'What did the vent\'s air do to the plane?', a: ['Lifted it up', 'Pushed it down', 'Nothing'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0, 2);
    const sh = R.int(9, 13), sl = R.int(12, 14);
    const px = sl - 3;
    // the landing ledge is higher than the shelf the plane starts on: it has to climb
    const ly = sh + (v ? R.int(3, 4) : R.int(1, 2)), lx = R.int(48, 54);
    const parts: PartDef[] = [
      plank('shelf', sl / 2, sh, sl, 0),
      plane('star', px, onShelf(sh)),
      plank('ledge', (lx + 64) / 2, ly, 64 - lx, 0),
      goal(lx + 1, ly + 0.5, 62 - lx, 5, 'star'),
    ];
    if (v) parts.push(wall('hedge', lx - R.int(10, 14), 0, R.int(6, 9)));
    const c = cand(`updraft-${seed}`, 'wind', 'The star is up high, higher than the plane\'s shelf! Launch the plane with the fan, and put the air vent where its rising air will lift the plane up there.', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'vent' }, count: 1 }],
      [
        { slot: 0, space: space(1, px - 2, sh, sh + 3, [0], 1), hint: { x: px - 4, y: sh + 1, rot: 0 } },
        { slot: 1, space: space(sl, lx + 4, 0, 0, [0], 1), hint: { x: Math.round((sl + lx) / 2) + 2, y: 0, rot: 0 } },
      ], { maxRandom: 0.15, sample: 30 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 15.5 Wind Power: wind turns into spinning =======================

const windPower: Family = {
  id: 'wind-power', set: 'wind', count: 2, seed0: 333000,
  titles: ['Pinwheel Power', 'Whirligig'],
  lessons: [
    { word: 'Wind power', text: 'The moving air spun the pinwheel, and the belt carried the spin to the conveyor. Wind from the other side would have spun it backwards! Windmills turn wind into work, just like that.', quiz: { q: 'What spun the pinwheel?', a: ['The wind', 'A motor', 'A hamster'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0, 2);
    // The belt waits for the pinwheel. Version 1: the conveyor carries the star off its right end
    // (wind from the left). Version 2: off its LEFT end, so the pinwheel must spin the other way:
    // the wind must come from the right, and the fan in the box faces the wrong way.
    const cy = R.int(10, 16), len = R.int(14, 18);
    const cx = v ? R.int(10, 16) : R.int(28, 36);
    if (cx + len > 58) return null;
    const wx = v ? R.int(cx + len + 6, 54) : R.int(12, cx - 10);
    if (v && wx < cx + len + 6) return null;
    const parts: PartDef[] = [
      { id: 'conveyor', type: 'conveyor', x: cx, y: cy, len },
      { id: 'star', type: 'crate', x: v ? cx + len - 4 : cx + 4, y: cy + 2, star: true },
      v ? goal(0, 0, cx, 7, 'star') : goal(cx + len, 0, 64 - cx - len, 7, 'star'),
    ];
    const fanAt = v ? wx + 5 : wx - 5, fanBack = v ? wx - 5 : wx + 5;
    const c = cand(`wind-power-${seed}`, 'wind', v
      ? 'The belt joins the pinwheel to the conveyor. Put up the pinwheel and blow on it with the fan, so the conveyor carries the star off its LEFT end! Which side should the wind come from? (Tap the fan to turn it round.)'
      : 'The belt joins the pinwheel to the conveyor. Put up the pinwheel and blow on it with the fan, so the conveyor carries the star off the end!', parts,
    [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'pinwheel' }, count: 1, ids: ['pinwheel'] }],
    [
      { slot: 0, space: space(1, 62, 0, 0, v ? [12] : [0], 1), hint: { x: fanAt, y: 0, rot: v ? 12 : 0 } },
      { slot: 1, space: space(2, 62, 4, 4, [0], 1), hint: { x: wx, y: 4, rot: 0 } },
    ], { maxRandom: 0.45, sample: 40, minNudge: 0.65 });
    c.links = [{ id: 'belt', type: 'belt', from: 'pinwheel', to: 'conveyor' }];
    // Blowing from the other side spins it backwards (and the conveyor too).
    c.wrong = [[{ slot: 0, x: fanBack, y: 0, rot: v ? 0 : 12 }, { slot: 1, x: wx, y: 4, rot: 0 }]];
    return c;
  },
};

// ======================= 15.4 Sail Away: a sail catches the wind =======================

const sailAway: Family = {
  id: 'sail-away', set: 'wind', count: 1, seed0: 334000,
  titles: ['Land Yacht'],
  lessons: [
    { word: 'Sails', text: 'The sail is big and flat, so it catches lots of moving air. The air\'s push on the sail rolled the cart along. Sailboats have crossed whole oceans pushed only by the wind.', quiz: { q: 'What does a sail catch?', a: ['The wind', 'Fish', 'Rain'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // a causeway with a gap in it: the plank bridges the gap, the fan sails the cart across
    const ty = R.int(6, 9), g0 = R.int(22, 28), gap = R.int(5, 7), g1 = g0 + gap;
    const cx = R.int(7, 10);
    const parts: PartDef[] = [
      plank('track1', g0 / 2, ty, g0, 0),
      plank('track2', (g1 + 64) / 2, ty, 64 - g1, 0),
      { id: 'cart', type: 'cart', x: cx, y: ty + 1.4 },
      wall('end', 63, ty + 0.5, 4),
      goal(54, ty + 0.5, 8, 5, 'cart'),
    ];
    const c = cand(`sail-away-${seed}`, 'wind', 'Sail the cart to the star at the end of the track! Blow on its sail with the fan, and bridge the gap with the plank.', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'plank', rot: 0, len: gap - 1 }, count: 1 }],
      [
        { slot: 0, space: space(1, g0, ty, ty + 4, [0], 1), hint: { x: cx - 5, y: ty + 1, rot: 0 } },
        { slot: 1, space: space(g0 - 4, g1 + 4, ty - 3, ty + 3, [0], 1), hint: { x: Math.round((g0 + g1) / 2), y: ty, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.4 });
    return c;
  },
};

// ======================= Air Mail: the plane is a messenger =======================

const airMail: Family = {
  id: 'air-mail', set: 'wind', count: 2, seed0: 336000,
  titles: ['Paper Post', 'Sky Letter'],
  lessons: [
    { word: 'Glide path', text: 'A gliding plane comes down slowly, in a long gentle slope called its glide path. You worked out where its path would end, and put the bowl right there to catch it.', quiz: { q: 'A gliding plane comes down…', a: ['Slowly, in a long slope', 'Straight down', 'Not at all'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0, 2);
    const sh = R.int(8, 11), sl = 14, px = 10;
    const W = Math.round(glideX(sh, 8.5));
    const parts: PartDef[] = [
      plank('shelf', sl / 2, sh, sl, 0),
      plane('plane', px, onShelf(sh)),
      // the post office wall hangs from the ceiling: the plane flies into it and drops; a bowl fits under it
      wall('wall', W, 4.6, 31.4),
    ];
    const links: LinkDef[] = [];
    let text: string;
    if (!v) {
      // the bowl opens a trapdoor high up: the star drops into its box
      const dx = W + R.int(5, 8), dy = R.int(24, 28);
      parts.push(
        plank('ledge', dx - 2.5, dy, 3, 0),
        { id: 'door', type: 'flapdoor', x: dx, y: dy, len: 6, rot: 0, openBy: 'bowl' },
        { id: 'star', type: 'crate', x: dx + 3, y: dy + 1.4, star: true },
        wall('binL', dx - 1, 0, 4),
        wall('binR', dx + 7, 0, 4),
        goal(dx - 0.5, 0, 7, 4, 'star'),
      );
      text = 'Fly the paper plane into the bowl! When something lands in the bowl, the trapdoor opens and the star drops.';
    } else {
      // the bowl snips the balloon's string: the star floats up to the sky
      const bx = W + R.int(7, 12);
      parts.push(
        { id: 'anchor', type: 'weight', x: bx, y: 1.05 },
        { id: 'star', type: 'balloon', x: bx, y: R.int(16, 20), colour: R.int(0, 3) },
        goal(bx - 4, 30, 8, 6, 'star'),
      );
      links.push({ id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'bowl' });
      text = 'Fly the paper plane into the bowl! When something lands in the bowl, the scissors snip the string and the balloon floats up.';
    }
    const bowlX = W - 1;
    const c = cand(`air-mail-${seed}`, 'wind', text, parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(1, px - 2, sh, sh + 3, [0], 1), hint: { x: px - 4, y: sh + 1, rot: 0 } },
        { slot: 1, space: space(sl + 4, 60, 0, 12, [0], 2), hint: { x: bowlX, y: 0, rot: 0 } },
      ], { maxRandom: 0.15 });
    c.links = links;
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Sail Switch: one wind starts another =======================

const sailSwitch: Family = {
  id: 'sail-switch', set: 'wind', count: 2, seed0: 337000,
  titles: ['Ding-Dong Breeze', 'Wind Relay'],
  lessons: [
    { word: 'Signal', text: 'The cart\'s sail rang the bell, and the bell\'s ring was a signal that switched on the plane\'s fan. One wind started another wind! A doorbell works the same way: a little push sends a signal far away.', quiz: { q: 'What switched on the plane\'s fan?', a: ['The bell ringing', 'The plane', 'The rain'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0, 2);
    // high on the left: the plane and its fan, which waits for the bell. The hangar is on the right
    // wall. The sail cart is on the floor; the player hangs the bell (a doorbell) where the cart's
    // sail will hit it, and places a fan to sail the cart. (A button on the floor would trip the
    // cart: its wheels are too small to roll over one.) Borrowed from the Music Room: the bell.
    const sh = R.int(19, 22), sl = 14, px = 10;
    const hx = R.int(51, 53);
    const hy = Math.max(7, Math.round(glideY(sh, hx + 3) - 2.5)), hh = 6;
    const cx = v ? R.int(40, 44) : R.int(8, 12);
    const parts: PartDef[] = [
      plank('shelf', sl / 2, sh, sl, 0),
      fanOn('fan', px - 4, sh, 1, { startBy: 'bell' }),
      plane('star', px, onShelf(sh)),
      plank('floor', (hx + 64) / 2, hy, 64 - hx, 0),
      plank('roof', (hx - 1 + 64) / 2, hy + hh, 65 - hx, 0),
      goal(hx + 1, hy + 0.5, 62 - hx, hh - 1.5, 'star'),
      { id: 'cart', type: 'cart', x: cx, y: 1 },
    ];
    // version 2: the cart is on the right and must sail left (turn the fan round), under the hangar
    const c = cand(`sail-switch-${seed}`, 'wind', v
      ? 'The plane\'s fan is switched off. It turns on when the bell rings! A bell rings when something bumps it. Hang the bell where the sail cart will bump it, and blow the cart along. (Tap the fan to turn it round.)'
      : 'The plane\'s fan is switched off. It turns on when the bell rings! A bell rings when something bumps it. Hang the bell where the sail cart will bump it, and blow the cart along.', parts,
    [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'bell', note: 3, hang: 1.5 }, count: 1, ids: ['bell'] }],
    [
      { slot: 0, space: space(1, 62, 0, 10, v ? [12] : [0], 2), hint: { x: v ? cx + 5 : cx - 5, y: 0, rot: v ? 12 : 0 } },
      { slot: 1, space: space(2, 62, 2, 20, [0], 2), hint: { x: v ? cx - 14 : cx + 14, y: 5, rot: 0 } },
    ], { maxRandom: 0.15, sample: 40, minNudge: 0.65 });
    if (v) c.wrong = [[{ slot: 0, x: cx + 5, y: 0, rot: 0 }, { slot: 1, x: cx - 14, y: 5, rot: 0 }]];
    return c;
  },
};

// ======================= Leaf Lift (crossover: the leaf from Wild Garden) =======================

const leafLift: Family = {
  id: 'leaf-lift', set: 'wind', count: 2, seed0: 338000,
  titles: ['Floating Leaf', 'Hover Craft'],
  lessons: [
    { word: 'Hovering', text: 'The vent\'s air rushed up hard enough to hold the light leaf in the air. Higher up the air was weaker, so the leaf floated where the push up matched its weight.', quiz: { q: 'What held the leaf up in the air?', a: ['Air rushing up', 'A string', 'Glue'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = variant(seed, this.seed0, 2);
    // Two leaves drift down from a little way up. A vent's air holds a leaf up about 15 cells above the
    // vent (where the push up matches its weight). One star is that high above the floor; the other
    // is higher, over a shelf: that vent must stand ON the shelf, so its leaf hovers higher.
    const ax = R.int(10, 16), bx = R.int(42, 50);
    const top = R.int(5, 7); // the shelf's top
    const lo = 15.3, hi = top + 15.3;
    const parts: PartDef[] = [
      { id: 'leafA', type: 'leaf', x: ax, y: R.int(8, 10) },
      { id: 'leafB', type: 'leaf', x: bx, y: top + R.int(4, 6) },
      plank('shelf', bx, top - 0.4, 10, 0),
      // the leaves start below their stars: drifting down, they never pass through one
      goalN('goal', ax - 2.5, lo - 2, 5, 4, 'leafA'),
      goalN('goal2', bx - 2.5, hi - 2, 5, 4, 'leafB'),
    ];
    const bin: Candidate['bin'] = [{ part: { type: 'vent' }, count: 2 }];
    if (v) bin.push({ part: { type: 'fan', dir: 1 }, count: 1 }); // version 2: a fan to tempt you
    const c = cand(`leaf-lift-${seed}`, 'wind', 'Leaves are so light that rising air can hold them up! Use the vents to make each leaf float in its star. Look how high each star is!', parts, bin,
      [
        { slot: 0, space: space(2, 62, 0, 20, [0], 2), hint: { x: ax, y: 0, rot: 0 } },
        { slot: 0, space: space(2, 62, 0, 20, [0], 2), hint: { x: bx, y: top, rot: 0 } },
      ], { maxRandom: 0.1 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= The Windy Hill Machine: everything at once =======================

const hillMachine: Family = {
  id: 'hill-machine', set: 'wind', count: 2, seed0: 339000,
  titles: ['Windy Hill Machine', 'Wind Works'],
  lessons: [
    { word: 'Chain reaction', text: 'Cart, bell, fan, plane, bowl, vent, pinwheel, winch! Each part passed the action on to the next, and the wind did all the work.', quiz: { q: 'What did all the work in this machine?', a: ['The wind', 'A hamster', 'A battery'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // floor, left to right: the sail cart rolls into the hanging bell; the bell starts the fan that
    // launches the plane off its shelf (top left); the plane glides into the player's bowl; the
    // bowl switches on the player's vent; the vent spins the pinwheel; the winch lifts the star.
    const sh = R.int(8, 10), sl = 14, px = 10;
    const btx = R.int(18, 22);
    const pwx = R.int(52, 58);
    const parts: PartDef[] = [
      { id: 'cart', type: 'cart', x: 7, y: 1 },
      { id: 'bell', type: 'bell', x: btx, y: 5, note: 3, hang: 1.5 },
      plank('shelf', sl / 2, sh, sl, 0),
      fanOn('fan', px - 4, sh, 1, { startBy: 'bell' }),
      plane('plane', px, onShelf(sh)),
      { id: 'pinwheel', type: 'pinwheel', x: pwx, y: 4 },
      { id: 'winch', type: 'winch', x: 40, y: 31 },
      { id: 'star', type: 'crate', x: 39.5, y: R.int(14, 18), star: true },
      goal(37, 25, 5, 5, 'star'),
    ];
    const bowlX = Math.round(16 + 2.5 * sh);
    const c = cand(`hill-machine-${seed}`, 'wind', 'Make the wind do ALL the work! When the bell rings, the plane\'s fan starts. When something lands in the bowl, the vent switches on. The vent can spin the pinwheel, and the pinwheel winds the winch.', parts,
      [{ part: { type: 'fan', dir: 1 }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }, { part: { type: 'vent', startBy: 'bowl' }, count: 1 }],
      [
        { slot: 0, space: space(1, btx - 4, 0, 6, [0], 1), hint: { x: 2, y: 0, rot: 0 } },
        { slot: 1, space: space(sl + 6, 50, 0, 10, [0], 2), hint: { x: bowlX, y: 0, rot: 0 } },
        { slot: 2, space: space(pwx - 8, 62, 0, 0, [0], 1), hint: { x: pwx - 3, y: 0, rot: 0 } },
      ], { maxRandom: 0.1 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'pinwheel', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 2 },
    ];
    return c;
  },
};

export const WIND_FAMILIES: Family[] = [takeOff, windShadow, windPower, sailAway, updraft, airMail, sailSwitch, leafLift, hillMachine];
