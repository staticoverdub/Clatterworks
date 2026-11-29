// Hot Stuff: puzzle families with candles, paper, logs, burning ropes and firework rockets.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import { rng } from './judge.ts';
import { cand, catapultScene, goal, mirror, plank, space, wall, type Family } from './families.ts';

const paper = (id: string, x: number, y: number, len: number, rot = 0): PartDef => ({ id, type: 'paper', x, y, len, rot });
const log = (id: string, x: number, y: number, len: number, rot = 0): PartDef => ({ id, type: 'log', x, y, len, rot });
/** A standing strip of paper from y0 up, len cells tall. */
const fuse = (id: string, x: number, y0: number, len: number): PartDef => paper(id, x, y0 + len / 2, len, 6);
/** A star crate hanging on a rope from a ceiling hook; its bottom at `bottom` cells. */
function hanging(x: number, bottom: number): { parts: PartDef[]; links: LinkDef[] } {
  return {
    parts: [{ id: 'hook', type: 'hook', x, y: 34 }, { id: 'star', type: 'crate', x, y: bottom + 1, star: true }],
    links: [{ id: 'rope', type: 'rope', a: 'hook', b: 'star' }],
  };
}

const LESSON_TRIANGLE = { word: 'Fire', text: 'Fire needs three things: something to burn, heat, and air. Take any one away and the fire goes out. Real fire is hot and dangerous, so only grown-ups light it!' };

const paperTrap: Family = {
  id: 'paper-trap', set: 'fire', count: 4, seed0: 70000,
  titles: ['Hot Seat', 'Trap Door', 'Paper Floor', 'Burn the Bridge', 'Drop Zone', 'Floor Is Lava'],
  lessons: [
    { word: 'Burning', text: 'The flame heated the paper until it caught fire. Paper burns quickly, and with nothing left to hold it up, down went the ball!' },
    LESSON_TRIANGLE,
  ],
  make(seed) {
    const R = rng(seed);
    // a raised floor with a hole, covered by a sheet of paper; the ball sits on the paper
    const fy = R.int(8, 12), hx = R.int(26, 42), hw = 8;
    const side = R.chance(0.5); // which wall of the hole the candle's ledge is on
    const lx = side ? hx + 1.5 : hx + hw - 1.5;
    const parts: PartDef[] = [
      plank('floorL', hx / 2, fy, hx, 0),
      plank('floorR', (hx + hw + 64) / 2, fy, 64 - hx - hw, 0),
      paper('paper', hx + hw / 2, fy + 0.6, hw + 1),
      { id: 'star', type: 'ball', x: hx + hw / 2, y: fy + 2, kind: 'rubber' },
      plank('ledge', lx, fy - 2.4, 3, 0),
      goal(hx - 2, 0, hw + 4, fy - 3, 'star'),
    ];
    const c = cand(`paper-trap-${seed}`, 'fire', 'The ball is sitting on a sheet of paper. Stand the candle on the little ledge to burn the paper away, so the ball drops into the star!', parts,
      [{ part: { type: 'candle' }, count: 1 }],
      [{ slot: 0, space: space(2, 62, 0, 34, [0]), hint: { x: Math.round(lx), y: fy - 2, rot: 0 } }], { maxRandom: 0.15, minNudge: 0.55 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const fireClimb: Family = {
  id: 'fire-climb', set: 'fire', count: 6, seed0: 70500,
  titles: ['Fire Climbs', 'Up in Flames', 'Hot Air Rises', 'The Fuse', 'Which Fuse?', 'Burning Up', 'Flame Ladder', 'Sizzle'],
  lessons: [
    { word: 'Heat rises', text: 'Hot air rises, so fire climbs upwards. The flame ran up the paper all the way to the rope and burned right through it.' },
    { word: 'Fuse', text: 'A fuse is a long strip that carries fire from one place to another, slowly, so you can light it from far away.' },
  ],
  make(seed) {
    const R = rng(seed);
    const xr = R.int(30, 50), bottom = R.int(8, 14);
    const h = hanging(xr, bottom);
    const top = bottom + R.int(6, 10); // where the fuse's arm meets the rope
    const fx = xr - R.int(5, 7);
    const parts: PartDef[] = [
      ...h.parts,
      fuse('fuse', fx, 0, top),
      paper('arm', (fx + xr - 0.4) / 2, top + 0.2, xr - 0.4 - fx),
      goal(xr - 3, 0, 6, 6, 'star'),
      wall('basketL', xr - 3.5, 0, 2), wall('basketR', xr + 3.5, 0, 2),
    ];
    // decoy fuses that lead nowhere
    const n = R.int(1, 2);
    const used = [fx];
    for (let i = 0; i < n; i++) {
      const dx = R.int(8, 26 - i * 4);
      const x = fx - dx;
      if (x < 4 || used.some((u) => Math.abs(u - x) < 7)) continue;
      used.push(x);
      parts.push(fuse(`decoy${i}`, x, 0, R.int(8, top)));
    }
    const c = cand(`fire-climb-${seed}`, 'fire', 'Burn through the rope to drop the star! Which paper fuse leads to the rope? Light it with the candle.', parts,
      [{ part: { type: 'candle' }, count: 1 }],
      [{ slot: 0, space: space(2, xr + 6, 0, 0, [0], 1) }], { maxRandom: 0.3, minNudge: 0.55 });
    c.links = h.links;
    c.wrong = used.slice(1).map((x) => [{ slot: 0, x: x - 2, y: 0, rot: 0 }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const fireRelay: Family = {
  id: 'fire-relay', set: 'fire', count: 5, seed0: 71000,
  titles: ['Pass the Flame', 'Fire Relay', 'Mind the Gap', 'Bridge the Fire', 'Burning Path', 'Spark Trail', 'Domino Fire'],
  lessons: [
    { word: 'Spreading', text: 'Fire spreads from one thing that burns to the next one touching it. Your paper filled the gap, so the fire could keep on going.' },
    { word: 'Fuel', text: 'Things that burn, like paper and wood, are called fuel. No fuel in the way, no fire: that\'s why the gap stopped it.' },
  ],
  make(seed) {
    const R = rng(seed);
    const xr = R.int(42, 54), bottom = R.int(8, 14);
    const h = hanging(xr, bottom);
    const top = bottom + R.int(6, 9);
    const cx = R.int(4, 8);
    // candle → a log along the floor → a gap → a standing fuse up to an arm that touches the rope
    // candle → a log → a gap → a second log → a standing fuse up to an arm that touches the rope
    const lx0 = cx + 2, lx1 = lx0 + R.int(8, 12);
    const gap = R.int(5, 8);
    const l2 = lx1 + gap, fx = l2 + R.int(4, 6);
    if (fx > xr - 5) return null;
    const parts: PartDef[] = [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      log('log', (lx0 + lx1) / 2, 2.5, lx1 - lx0),
      log('log2', (l2 + fx - 0.5) / 2, 2.5, fx - 0.5 - l2),
      ...h.parts,
      fuse('fuse', fx, 3, top - 3),
      paper('arm', (fx + xr - 0.4) / 2, top + 0.2, xr - 0.4 - fx),
      goal(xr - 3, 0, 6, 6, 'star'),
      wall('basketL', xr - 3.5, 0, 2), wall('basketR', xr + 3.5, 0, 2),
    ];
    const c = cand(`fire-relay-${seed}`, 'fire', 'The fire can\'t jump the gap! Lay the paper where it will carry the flame from one log to the other.', parts,
      [{ part: { type: 'paper', len: gap + 4, rot: 0 }, count: 1 }],
      [{ slot: 0, space: space(lx0, l2 + 6, 3, 10, [0, 1, 23], 1) }], { maxRandom: 0.25, minNudge: 0.6 });
    c.links = h.links;
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const rocketDing: Family = {
  id: 'rocket-ding', set: 'fire', count: 6, seed0: 71500,
  titles: ['Rocket Bell', 'Ding Dong Whoosh', 'Sky Chime', 'Blast Off!', 'Lift-Off Bell', 'Firework Fanfare', '3, 2, 1, Ding!'],
  lessons: [
    { word: 'Thrust', text: 'The rocket\'s burning fuel blasted hot gas down, and that pushed the rocket up. That push is called thrust.' },
    { word: 'Push back', text: 'The rocket pushed the hot gas down, and the gas pushed the rocket up just as hard. Every push gets a push back!' },
  ],
  make(seed) {
    const R = rng(seed);
    const n = R.int(2, 3);
    const xs: number[] = [];
    let x = R.int(8, 16);
    for (let i = 0; i < n; i++) {
      xs.push(x);
      x += R.int(9, 14);
    }
    if (x - 9 > 58) return null;
    const pick = R.int(0, n - 1);
    const kb = R.int(18, 24);
    const parts: PartDef[] = xs.map((rx, i) => ({ id: `rocket${i + 1}`, type: 'rocket', x: rx, y: 1 }));
    parts.push(
      { id: 'bell', type: 'bell', x: xs[pick], y: kb + 2.25, note: R.int(0, 7), hang: 35.9 - kb - 2.25 },
      { id: 'tune', type: 'tune', x: 0, y: 0, notes: ['bell'] },
    );
    const c = cand(`rocket-ding-${seed}`, 'fire', 'Ring the bell! Light the right rocket with the candle. Which one is under the bell?', parts,
      [{ part: { type: 'candle' }, count: 1 }],
      [{ slot: 0, space: space(2, 62, 0, 0, [0], 1) }], { maxRandom: 0.4, minNudge: 0.55 });
    c.wrong = xs.filter((_, i) => i !== pick).map((rx) => [{ slot: 0, x: rx + 2, y: 0, rot: 0 }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const rocketApple: Family = {
  id: 'rocket-apple', set: 'fire', count: 4, seed0: 72000,
  titles: ['Apple Rocket', 'Shake It Up', 'Orchard Launch', 'Bump the Tree', 'Space Apple'],
  lessons: [
    { word: 'Thrust', text: 'The rocket\'s burning fuel blasted hot gas down, and that pushed the rocket up. That push is called thrust.' },
    { word: 'Chain reaction', text: 'Candle, fuse, rocket, tree, apple! Fire started a chain that ended with gravity pulling the apple down.' },
  ],
  make(seed) {
    const R = rng(seed);
    const tx = R.int(28, 44);
    const cx = tx - R.int(4, 5);
    const c = cand(`rocket-apple-${seed}`, 'fire', 'Shake the apple out of the tree! Stand the rocket by the candle, right under the leafy top of the tree.', [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      { id: 'tree', type: 'tree', x: tx, y: 0, dir: 1 },
      { id: 'star', type: 'apple', x: tx + R.int(2, 3), y: 6.2, on: 'tree' },
      goal(tx + 1.5, 0, 5, 3, 'star'),
      wall('basketL', tx + 1, 0, 2),
      wall('basketR', tx + 7, 0, 2),
    ], [{ part: { type: 'rocket' }, count: 1 }],
    [{ slot: 0, space: space(2, tx + 8, 1, 6, [0], 1) }], { maxRandom: 0.25, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const grandFire: Family = {
  id: 'grand-fire', set: 'fire', count: 3, seed0: 72500,
  titles: ['Hot Shot', 'Fire Catapult', 'Burn and Fling', 'Flaming Lever', 'Fire Starter'],
  lessons: [
    { word: 'Chain reaction', text: 'Candle, logs, paper, bowling ball, seesaw! Fire started it, and gravity and a lever did the rest.' },
    { word: 'Burning', text: 'Burning turns paper and wood into heat, light, smoke and ash. Once it\'s burnt, it can\'t hold anything up any more!' },
  ],
  make(seed) {
    const R = rng(seed);
    const s = catapultScene(R);
    // A weight hangs over the seesaw's short (left) end. Fire runs from a candle on the right,
    // along a log, across a gap the player fills, and up a fuse whose arm reaches the rope.
    const wx = s.px - 2;
    const beamEnd = s.px + s.len - s.pivot;
    const fx = beamEnd + R.int(3, 5);
    const l2 = fx + 0.5 + R.int(4, 5); // second log: its left end touches the fuse
    const gap = R.int(5, 7);
    const lx0 = l2 + gap, cx = R.int(59, 61), lx1 = cx - 2;
    if (lx1 - lx0 < 4) return null;
    const top = R.int(14, 20);
    const sy = R.int(12, 18), shL = R.int(12, 16);
    const c = cand(`grand-fire-${seed}`, 'fire', 'Burn the paper shelf to drop the bowling ball on the seesaw, and fling the ball up to the star. Fill the gap so the fire can get there!', [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      log('log', (lx0 + lx1) / 2, 2.5, lx1 - lx0),
      log('log2', (fx + 0.5 + l2) / 2, 2.5, l2 - fx - 0.5),
      fuse('fuse', fx, 3, top - 3),
      paper('arm', (fx + wx - 2) / 2, top + 0.2, fx - wx + 2),
      { id: 'drop', type: 'ball', x: wx, y: top + 1.9, kind: 'bowling' },
      { id: 'saw', type: 'seesaw', x: s.px, y: 3, len: s.len, pivot: s.pivot },
      { id: 'star', type: 'ball', x: s.ball.x, y: s.ball.y, kind: 'rubber' },
      plank('shelf', shL / 2, sy, shL, 0),
      wall('lip', shL - 1, sy + 1, 3),
      goal(0, sy + 1, shL - 2, 8, 'star'),
    ], [{ part: { type: 'paper', len: gap + 4, rot: 0 }, count: 1 }],
    [{ slot: 0, space: space(Math.floor(l2 - 6), lx1, 3, 10, [0, 1, 23], 1) }], { maxRandom: 0.25, minNudge: 0.6 });
    return c;
  },
};

export const FIRE_FAMILIES: Family[] = [paperTrap, fireClimb, fireRelay, rocketDing, rocketApple, grandFire];
