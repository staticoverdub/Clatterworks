// Windy Hill: puzzle families with paper planes, pinwheels, floor vents and sail carts.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import { rng } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const plane = (id: string, x: number, y: number, dir: 1 | -1 = 1): PartDef => ({ id, type: 'plane', x, y, dir });
/** A shelf's top is 0.4 cells above its centre line; a plane rests 0.18 cells above that. */
const onShelf = (sh: number) => sh + 0.6;

const takeOff: Family = {
  id: 'take-off', set: 'wind', count: 5, seed0: 60000,
  titles: ['Take Off!', 'Paper Pilot', 'Fly Away', 'Paper Post', 'First Flight', 'Up, Up and Away', 'Whoosh!', 'Glider'],
  lessons: [
    { word: 'Lift', text: 'As the plane rushed forward, the air pushed up under its wings. That push is called lift, and the faster a plane goes, the more lift it gets.' },
    { word: 'Gliding', text: 'A glider has no engine. It slides down through the air, slowly, trading a little height for a long way forward.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(10, 18), sl = R.int(12, 18);
    const px = sl - R.int(3, 5);
    const fx = R.int(24, 36), fh = R.int(4, 8); // a fence the plane must glide over
    const c = cand(`take-off-${seed}`, 'wind', 'The paper plane is ready to fly! Put the fan where it will blow the plane off the shelf, over the fence, to the star.', [
      plank('shelf', sl / 2, sh, sl, 0),
      plane('star', px, onShelf(sh)),
      wall('fence', fx, 0, fh),
      goal(fx + 1, 0, 63 - fx, 6, 'star'),
    ], [{ part: { type: 'fan', dir: 1 }, count: 1 }],
    [{ slot: 0, space: space(1, 63, 0, 34, [0, 12]), hint: { x: px - 4, y: sh + 1, rot: 0 } }], { maxRandom: 0.2 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const hangar: Family = {
  id: 'hangar', set: 'wind', count: 6, seed0: 60500,
  titles: ['Into the Hangar', 'Landing Strip', 'Safe Landing', 'Park the Plane', 'Home Base', 'Touchdown', 'Air Field', 'Bullseye'],
  lessons: [
    { word: 'Gliding', text: 'The plane fell at first, then the air caught its wings and it glided. The higher you let go, the further it flies.' },
    { word: 'Height', text: 'Height is a kind of stored-up energy. A glider spends its height a little at a time to keep flying forward.' },
  ],
  make(seed) {
    const R = rng(seed);
    // A hangar on the right wall: a floor and a roof with an open front.
    const hy = R.int(4, 18), hh = R.int(6, 8), hx = R.int(48, 54);
    const parts: PartDef[] = [
      plank('floor', (hx + 64) / 2, hy, 64 - hx, 0),
      plank('roof', (hx + 64) / 2, hy + hh, 64 - hx, 0),
      goal(hx + 1, hy + 0.5, 62 - hx, hh - 1, 'plane'),
    ];
    if (R.chance(0.5)) parts.push(wall('fence', R.int(26, 38), 0, R.int(6, Math.max(7, hy + 2))));
    const c = cand(`hangar-${seed}`, 'wind', 'Fly the paper plane into its hangar! Where should you let it go, so it glides right in?', parts,
      [{ part: { type: 'plane', dir: 1 }, count: 1, ids: ['plane'] }],
      [{ slot: 0, space: space(2, 22, hy, 34, [0], 1) }], { maxRandom: 0.2 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const updraft: Family = {
  id: 'updraft', set: 'wind', count: 6, seed0: 61000,
  titles: ['Ride the Breeze', 'Updraft', 'Lift Off', 'High Nest', 'Rising Air', 'Sky Elevator', 'Climb!'],
  lessons: [
    { word: 'Updraft', text: 'Air blowing upwards is called an updraft. Birds and gliders ride updrafts to climb high without flapping or engines.' },
    { word: 'Two pushes', text: 'The rising air pushed the plane up while it kept flying forward. Up plus forward carried it higher than where it started!' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(10, 16), sl = R.int(10, 14);
    const px = sl - 3;
    // the landing ledge is higher than the shelf the plane starts on: it has to climb
    const ly = sh + R.int(0, 3), lx = R.int(48, 54);
    const c = cand(`updraft-${seed}`, 'wind', 'The star is up high, higher than the plane can glide! Put the air vent where the rising air will lift the plane up to it.', [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'fan', type: 'fan', x: 2, y: sh + 1, dir: 1 },
      plane('star', px, onShelf(sh)),
      plank('ledge', (lx + 64) / 2, ly, 64 - lx, 0),
      goal(lx + 1, ly + 0.5, 62 - lx, 8, 'star'),
    ], [{ part: { type: 'vent' }, count: 1 }],
    [{ slot: 0, space: space(sl, lx + 4, 0, 0, [0], 1) }], { maxRandom: 0.3 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const sailAway: Family = {
  id: 'sail-away', set: 'wind', count: 4, seed0: 61500,
  titles: ['Sail Away', 'Land Yacht', 'Wind Wagon', 'Breezy Ride', 'Full Sail', 'Ship Ahoy', 'Cart Wheels'],
  lessons: [
    { word: 'Sails', text: 'The sail is big, so it catches lots of air. The more air pushes on it, the bigger the push on the cart.' },
    { word: 'Wheels', text: 'Wheels roll instead of scraping along, so the cart moves easily. That\'s why almost everything that travels has wheels!' },
  ],
  make(seed) {
    const R = rng(seed);
    const cx = R.int(6, 14);
    const flip = R.chance(0.5); // the fan in the box faces the wrong way: turn it round
    const parts: PartDef[] = [{ id: 'cart', type: 'cart', x: cx, y: 1 }];
    const links: LinkDef[] = [];
    let text: string;
    if (R.chance(0.5)) {
      // up a little ramp onto a dock
      const dx = R.int(40, 50);
      // a thin ramp (so the cart's wheels can roll onto its end) up to a low dock
      parts.push(
        { id: 'ramp', type: 'plank', x: dx - 6.3, y: 1.85, len: 13, rot: 1, thin: true },
        { id: 'dock', type: 'plank', x: (dx + 64) / 2, y: 3.4, len: 64 - dx, rot: 0, thin: true },
        goal(dx + 2, 4, 62 - dx - 2, 6, 'cart'),
      );
      text = 'Blow the sail cart up the ramp and onto the dock! The cart will only make it with a good strong push.';
    } else {
      // roll onto a button that snips the rope holding the star
      const btx = R.int(34, 46);
      parts.push(
        { id: 'button', type: 'button', x: btx, y: 0 },
        wall('stop', btx + 4, 0, 3),
        { id: 'hook', type: 'hook', x: btx + 12, y: 34 },
        { id: 'star', type: 'crate', x: btx + 12, y: 20, star: true },
        goal(btx + 8, 0, 64 - btx - 8, 7, 'star'),
      );
      links.push({ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' });
      text = 'Sail the cart onto the button, and the scissors will drop the star!';
    }
    if (flip) text += ' (Tap the fan to turn it round.)';
    const c = cand(`sail-away-${seed}`, 'wind', text, parts,
      [{ part: { type: 'fan', dir: flip ? -1 : 1 }, count: 1 }],
      [{ slot: 0, space: space(1, cx + 8, 0, 4, flip ? [12, 0] : [0, 12], 1) }], { maxRandom: 0.35 });
    c.links = links;
    return c;
  },
};

const windPower: Family = {
  id: 'wind-power', set: 'wind', count: 4, seed0: 62000,
  titles: ['Wind Power', 'Spin Me Round', 'Pinwheel Power', 'Breeze Machine', 'Whirligig', 'Windmill Works', 'Twirl'],
  lessons: [
    { word: 'Wind power', text: 'The moving air spun the pinwheel, and the belt carried the spin to the conveyor. Windmills turn wind into work, just like that!' },
    { word: 'Direction', text: 'Wind from one side turned the pinwheel one way. Wind from the other side would turn it backwards, and the conveyor too!' },
  ],
  make(seed) {
    const R = rng(seed);
    const wx = R.int(14, 24), wy = R.int(4, 12);
    const cy = R.int(10, 16), cx = wx + R.int(8, 12), len = R.int(14, 18);
    if (cx + len > 58) return null;
    const parts: PartDef[] = [
      { id: 'pinwheel', type: 'pinwheel', x: wx, y: wy },
      { id: 'conveyor', type: 'conveyor', x: cx, y: cy, len },
      { id: 'star', type: 'crate', x: cx + 4, y: cy + 2, star: true },
      goal(cx + len, 0, 64 - cx - len, 8, 'star'),
    ];
    if (wy > 4) parts.push(plank('stand', wx, wy - 4.4, 6, 0));
    const c = cand(`wind-power-${seed}`, 'wind', 'The belt joins the pinwheel to the conveyor. Spin the pinwheel with the fan so the conveyor carries the star off the end!', parts,
      [{ part: { type: 'fan', dir: R.chance(0.5) ? 1 : -1 }, count: 1 }],
      [{ slot: 0, space: space(1, cx + len, 0, cy + 2, [0, 12], 1) }], { maxRandom: 0.25 });
    c.links = [{ id: 'belt', type: 'belt', from: 'pinwheel', to: 'conveyor' }];
    // Blowing from the wrong side spins it backwards.
    c.wrong = [[{ slot: 0, x: wx + 5, y: Math.max(0, wy - 4), rot: c.bin[0].part.type === 'fan' && c.bin[0].part.dir === 1 ? 12 : 0 }]];
    return c;
  },
};

const grandWind: Family = {
  id: 'grand-wind', set: 'wind', count: 4, seed0: 62500,
  titles: ['Flight Control', 'Air Show', 'Mission Control', 'Paper Airport', 'Ready for Take-Off'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, button, fan, plane, star! Each part passed the action on to the next, and the last one flew.' },
    { word: 'Switch', text: 'The button switched the fan on from far away. Switches let one small push start something big.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 7), by = R.int(30, 33);
    const btx = R.int(14, 22);
    const sh = R.int(14, 20), x0 = btx + 6, sl = R.int(10, 14);
    const fx = x0 + sl + R.int(6, 12);
    if (fx > 52) return null;
    const c = cand(`grand-wind-${seed}`, 'wind', 'The button switches on the fan, and the fan launches the plane. Get the ball onto the button!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      plank('shelf', x0 + sl / 2, sh, sl, 0),
      { id: 'fan', type: 'fan', x: x0 + 1, y: sh + 1, dir: 1, startBy: 'button' },
      plane('star', x0 + 5, onShelf(sh)),
      wall('fence', fx, 0, R.int(4, 7)),
      goal(fx + 1, 0, 63 - fx, 6, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14]) }, count: 1 }],
    [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [20, 21, 22, 23]) }]);
    return c;
  },
};

export const WIND_FAMILIES: Family[] = [takeOff, hangar, updraft, sailAway, windPower, grandWind];
