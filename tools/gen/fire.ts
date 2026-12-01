// Hot Stuff: puzzle families with fire. Fire that drops, jumps, launches, climbs, spins, lifts,
// races, is carried, is focused by sunlight and is stopped by water (docs/level-design.md §2.16).
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const paper = (id: string, x: number, y: number, len: number, rot = 0): PartDef => ({ id, type: 'paper', x, y, len, rot });
const log = (id: string, x: number, y: number, len: number, rot = 0): PartDef => ({ id, type: 'log', x, y, len, rot });
/** A standing strip of paper from y0 up, len cells tall. */
const fuse = (id: string, x: number, y0: number, len: number): PartDef => paper(id, x, y0 + len / 2, len, 6);
/** A bell hanging on a chain from the ceiling, its lip's bottom at `bottom` cells. */
function bell(id: string, x: number, bottom: number, note: number): PartDef {
  const y = bottom + 2.25;
  return { id, type: 'bell', x, y, note, hang: 35.9 - y };
}
const tune = (notes: string[], ordered = false): PartDef => ({ id: 'tune', type: 'tune', x: 0, y: 0, notes, ...(ordered ? { ordered } : {}) });
/** Mirror a candidate whose links name sides (pulley ropes): mirror() handles the parts. */
function flip(c: Candidate): Candidate {
  const m = mirror(c);
  m.links = (c.links ?? []).map((l) => (l.type === 'pulleyRope' ? { ...l, a: l.b, b: l.a } : l));
  return m;
}
/** The variant this seed makes: even offsets from seed0 are version A, odd ones version B. */
const variant = (seed: number, seed0: number) => (seed - seed0) % 2;

// ======================= 16.1 Candle Trap: the one "burn the support" =======================

const paperTrap: Family = {
  id: 'paper-trap', set: 'fire', count: 2, seed0: 300000,
  titles: ['Hot Seat', 'Floor Is Lava'],
  lessons: [
    { word: 'Burning', text: 'The flame heated the paper until it caught fire. Paper burns quickly, and with nothing left to hold it up, down went the ball!', quiz: { q: 'What happened to the paper in the flame?', a: ['It burned away', 'It got wet', 'It grew'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // a raised floor with a hole, covered by a sheet of paper; the ball sits on the paper
    const fy = plus ? R.int(11, 13) : R.int(8, 12), hx = plus ? R.int(18, 30) : R.int(26, 42), hw = 8;
    const side = plus ? true : R.chance(0.5); // which wall of the hole the candle's ledge is on
    const lx = side ? hx + 1.5 : hx + hw - 1.5;
    const parts: PartDef[] = [
      plank('floorL', hx / 2, fy, hx, 0),
      plank('floorR', (hx + hw + 64) / 2, fy, 64 - hx - hw, 0),
      paper('paper', hx + hw / 2, fy + 0.6, hw + 1),
      { id: 'star', type: 'ball', x: hx + hw / 2, y: fy + 2, kind: plus ? 'marble' : 'rubber' },
      plank('ledge', lx, fy - 2.4, 3, 0),
    ];
    if (!plus) {
      parts.push(goal(hx - 2, 0, hw + 4, fy - 3, 'star'));
      const c = cand(`paper-trap-${seed}`, 'fire', 'The ball is sitting on a sheet of paper. Stand the candle on the little ledge to burn the paper away, so the ball drops into the star!', parts,
        [{ part: { type: 'candle' }, count: 1 }],
        [{ slot: 0, space: space(2, 62, 0, 34, [0]), hint: { x: Math.round(lx), y: fy - 2, rot: 0 } }], { maxRandom: 0.15, minNudge: 0.55 });
      return R.chance(0.5) ? mirror(c) : c;
    }
    // Version 2: the star is off to the side, past a low wall: a plank must catch the falling ball.
    const gx = hx + hw + R.int(6, 8);
    parts.push(
      wall('kerb', gx - 1, 0, 4),
      wall('back', gx + 7, 0, 5),
      goal(gx - 0.5, 0, 7, 6, 'star'),
    );
    const c = cand(`paper-trap-${seed}`, 'fire', 'Burn the paper floor with the candle, so the ball drops. Then put the plank under the hole to roll the ball over to the star!', parts,
      [{ part: { type: 'candle' }, count: 1 }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(Math.round(lx) - 1, Math.round(lx) + 1, fy - 2, fy - 2, [0], 1), hint: { x: Math.round(lx), y: fy - 2, rot: 0 } },
        { slot: 1, space: space(hx, gx, 3, fy - 4, [21, 22, 23]), hint: { x: hx + hw / 2 + 5, y: 7, rot: 23 } },
      ], { maxRandom: 0.15, minNudge: 0.55 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 16.2 Fire Relay: the one "jump the gap" =======================

const fireRelay: Family = {
  id: 'fire-relay', set: 'fire', count: 2, seed0: 302000,
  titles: ['Gap Jumper', 'Pass the Flame'],
  lessons: [
    { word: 'Spreading', text: 'Fire spreads from one thing that burns to the next one touching it. Your paper filled the gap, so the fire could keep on going.', quiz: { q: 'Why did the fire stop at the gap?', a: ['Nothing to burn there', 'It got tired', 'It was too dark'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // candle → a log → a gap → a second log, whose far end is by the string of a balloon tied
    // down to a weight. The string burns, the balloon (the star) floats up into the sky.
    // Version 2: two gaps, a narrow one and a wide one, and a short and a long strip of paper.
    const cx = R.int(4, 7);
    const lx0 = cx + 2, lx1 = lx0 + R.int(plus ? 5 : 7, plus ? 6 : 9);
    const gap = R.int(plus ? 3 : 5, plus ? 4 : 8);
    const l2 = lx1 + gap, l3 = l2 + R.int(plus ? 5 : 6, plus ? 6 : 9);
    const gap2 = plus ? gap + R.int(8, 9) : 0;
    const l4 = l3 + gap2, l5 = plus ? l4 + R.int(4, 6) : l3;
    const bx = l5 + 1;
    if (bx > 58) return null;
    const ly = 2.5;
    const parts: PartDef[] = [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      log('log', (lx0 + lx1) / 2, ly, lx1 - lx0),
      log('log2', (l2 + l3) / 2, ly, l3 - l2),
      { id: 'anchor', type: 'weight', x: bx, y: 1.05 },
      { id: 'star', type: 'balloon', x: bx, y: R.int(12, 16), colour: R.int(0, 3) },
      goal(bx - 6, 28, 12, 8, 'star'),
    ];
    if (plus) parts.push(log('log3', (l4 + l5) / 2, ly, l5 - l4));
    const bin: Candidate['bin'] = [{ part: { type: 'paper', len: gap + 4, rot: 0 }, count: 1 }];
    const search: Candidate['search'] = [{ slot: 0, space: space(lx0, l2 + 6, 4, 7, [0, 1, 23], 1), hint: { x: Math.round(lx1 + gap / 2), y: 4, rot: 0 } }];
    if (plus) {
      bin.push({ part: { type: 'paper', len: gap2 + 4, rot: 0 }, count: 1 });
      search.push({ slot: 1, space: space(l3 - 6, l4 + 6, 4, 7, [0, 1, 23], 1), hint: { x: Math.round(l3 + gap2 / 2), y: 4, rot: 0 } });
    }
    const c = cand(`fire-relay-${seed}`, 'fire', plus
      ? 'The string holds the balloon down. Fire can\'t jump a gap! Lay the papers so the flame can cross both gaps. Which paper fits which gap?'
      : 'The string holds the balloon down. The fire can\'t jump the gap! Lay the paper where it will carry the flame from one log to the other.', parts, bin, search,
    { maxRandom: 0.2, minNudge: 0.6 });
    c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'star' }];
    if (plus) c.wrong = [[{ slot: 1, x: Math.round(lx1 + gap / 2), y: 4, rot: 0 }, { slot: 0, x: Math.round(l3 + gap2 / 2), y: 4, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 16.3 Rocket Ding =======================

const rocketDing: Family = {
  id: 'rocket-ding', set: 'fire', count: 2, seed0: 304000,
  titles: ['Ding Dong Whoosh', 'Firework Fanfare'],
  lessons: [
    { word: 'Thrust', text: 'The rocket\'s burning fuel blasted hot gas down, and that pushed the rocket up. That push is called thrust.', quiz: { q: 'The rocket pushed hot gas down. Which way did the rocket go?', a: ['Up', 'Down', 'Sideways'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    const n = R.int(2, 3);
    const xs: number[] = [];
    let x = R.int(8, 16);
    for (let i = 0; i < n; i++) {
      xs.push(x);
      x += R.int(10, 14);
    }
    if (x - 10 > 58) return null;
    const pick = R.int(0, n - 1);
    const kb = R.int(18, 24);
    const parts: PartDef[] = xs.map((rx, i) => ({ id: `rocket${i + 1}`, type: 'rocket', x: rx, y: 1 }));
    if (!plus) {
      parts.push(bell('bell', xs[pick], kb, R.int(0, 7)), tune(['bell']));
      const c = cand(`rocket-ding-${seed}`, 'fire', 'Ring the bell! Light the right rocket with the candle. Which one is under the bell?', parts,
        [{ part: { type: 'candle' }, count: 1 }],
        [{ slot: 0, space: space(2, 62, 0, 0, [0], 1), hint: { x: xs[pick] + 2, y: 0, rot: 0 } }], { maxRandom: 0.4, minNudge: 0.55 });
      c.wrong = xs.filter((_, i) => i !== pick).map((rx) => [{ slot: 0, x: rx + 2, y: 0, rot: 0 }]);
      return R.chance(0.5) ? mirror(c) : c;
    }
    // Version 2: no bell yet. Two bells in the box; only the one with the note on the tune card counts.
    // A shelf over the other rockets: only one rocket has a clear way up.
    const good = R.int(0, 7);
    const bad = (good + R.int(2, 5)) % 8;
    for (let i = 0; i < n; i++) if (i !== pick) parts.push(plank(`roof${i}`, xs[i], R.int(8, 12), 5, 0));
    parts.push(tune(['bell']));
    const c = cand(`rocket-ding-${seed}`, 'fire', 'Play the note on the card! Hang the bell with that note over a rocket that has a clear way up, then light the rocket with the candle.', parts,
      [{ part: { type: 'bell', note: good, hang: 3 }, count: 1, ids: ['bell'] }, { part: { type: 'bell', note: bad, hang: 3 }, count: 1, ids: ['wrongbell'] }, { part: { type: 'candle' }, count: 1 }],
      [
        { slot: 0, space: space(xs[pick] - 3, xs[pick] + 3, kb - 2, kb + 6, [0], 1), hint: { x: xs[pick], y: kb + 2, rot: 0 } },
        { slot: 2, space: space(2, 62, 0, 0, [0], 1), hint: { x: xs[pick] + 2, y: 0, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.55 });
    (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [0, 1];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 16.4 Counterweight Burn =======================

const counterweight: Family = {
  id: 'counterweight-burn', set: 'fire', count: 2, seed0: 306000,
  titles: ['Burn to Lift', 'Flame Climber'],
  lessons: [
    { word: 'Heat rises', text: 'Hot air rises, so flames climb upward. The fire ran up your paper to the rope, and once the rope burned, the heavy weight pulled the star up.', quiz: { q: 'Which way does fire climb?', a: ['Up', 'Down', 'It doesn\'t move'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const decoy = variant(seed, this.seed0) === 1;
    const L = 14; // both strips
    const cx = R.int(8, 18);
    const tx = cx + 2 + L - 1; // the tether's x
    const px = tx + 3; // pulley
    if (px > 54) return null;
    const wy = R.int(11, 13);
    const parts: PartDef[] = [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      { id: 'hook', type: 'hook', x: tx, y: 34 },
      { id: 'pulley', type: 'pulley', x: px, y: 32 },
      { id: 'weight', type: 'weight', x: tx, y: wy },
      { id: 'star', type: 'crate', x: px + 1, y: 1, star: true },
      goal(px - 1, wy - 4, 6, 8, 'star'),
    ];
    const links: LinkDef[] = [
      { id: 'tether', type: 'rope', a: 'hook', b: 'weight' },
      { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'star' },
    ];
    let text = 'The rope holds the heavy weight up. Burn it, and the weight drops and pulls the star up! Fire climbs, so stand one paper up by the candle, and lay the other across to the rope.';
    const wrong: Candidate['wrong'] = [];
    if (decoy) {
      // an iron chain hangs a sandbag right by the candle: burning near it does nothing
      const dx = cx + R.int(8, 9);
      parts.push({ id: 'hook2', type: 'hook', x: dx, y: 34 }, { id: 'sandbag', type: 'weight', x: dx, y: 10 });
      links.push({ id: 'chain', type: 'rope', a: 'hook2', b: 'sandbag', chain: true });
      text = 'The rope holds the heavy weight up. Burn it, and the weight drops and pulls the star up! Iron chain won\'t burn. Fire climbs: stand one paper up by the candle, and lay the other across to the rope.';
      wrong.push([{ slot: 0, x: cx + 2, y: 8, rot: 6 }, { slot: 0, x: dx - 7, y: 16, rot: 0 }]);
    }
    const c = cand(`counterweight-burn-${seed}`, 'fire', text, parts,
      [{ part: { type: 'paper', len: L, rot: 0 }, count: 2 }],
      [
        { slot: 0, space: space(cx - 4, cx + 4, 6, 10, [6, 5, 7], 1), hint: { x: cx + 2, y: 8, rot: 6 } },
        { slot: 0, space: space(cx + 3, tx + 2, 12, 20, [0, 1, 23], 1), hint: { x: cx + 2 + L / 2, y: 16, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.6, sample: 60 });
    c.links = links;
    c.wrong = [...wrong, [{ slot: 0, x: cx + 2 + L / 2, y: 1, rot: 0 }, { slot: 0, x: cx + 2 + L + 2, y: 1, rot: 0 }]];
    return R.chance(0.5) ? flip(c) : c;
  },
};

// ======================= 16.5 Angel Chimes: a candle makes wind =======================

const angelChimes: Family = {
  id: 'angel-chimes', set: 'fire', count: 2, seed0: 308000,
  titles: ['Angel Chimes', 'Candle Wind'],
  lessons: [
    { word: 'Warm air', text: 'Warm air is lighter than cold air, so it rises. Rising air can spin things, like the little angel chimes some families light at holiday time.', quiz: { q: 'Warm air is lighter, so it…', a: ['Rises', 'Sinks', 'Freezes'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const two = variant(seed, this.seed0) === 1;
    // The winch's belt goes to the pinwheel (still in the box). No fans, no vents: only a candle.
    // Version 2: two winches, two stars, two pinwheels and ONE candle: its warm air can spin both.
    const parts: PartDef[] = [];
    const links: LinkDef[] = [];
    const winch = (n: string, wx: number, sy: number) => {
      parts.push(
        { id: `winch${n}`, type: 'winch', x: wx, y: 33 },
        plank(`perch${n}`, wx - 1, sy - 0.4, 4, 0),
        { id: `star${n}`, type: 'crate', x: wx - 1, y: sy + 1, star: true },
        { ...goal(wx - 4, sy + 12, 6, 8, `star${n}`), id: `goal${n}` },
      );
      links.push(
        { id: `belt${n}`, type: 'belt', from: `pin${n}`, to: `winch${n}` },
        { id: `lift${n}`, type: 'winch', winch: `winch${n}`, b: `star${n}`, stop: 2 },
      );
    };
    const wR = R.int(46, 54);
    winch('R', wR, R.int(6, 9));
    let cx: number;
    if (two) {
      const wL = R.int(10, 16);
      winch('L', wL, R.int(6, 9));
      cx = R.int(wL + 10, wR - 10);
    } else cx = R.int(10, wR - 14);
    const flip12 = !two && R.chance(0.5); // version 1: the pinwheel on either side of the candle
    // version 2 searches near the middle (three pieces over the whole room is slow to judge)
    const [sx0, sx1] = two ? [cx - 8, cx + 8] : [2, wR - 5];
    const search: Candidate['search'] = [
      { slot: 0, space: space(sx0, sx1, 0, two ? 6 : 16, [0], 1), hint: { x: cx, y: 0, rot: 0 } },
      { slot: 1, space: space(sx0, sx1, 4, two ? 10 : 20, [0], 1), hint: { x: flip12 ? cx - 3 : cx + 3, y: 4, rot: 0 } },
    ];
    if (two) search.push({ slot: 1, space: space(sx0, sx1, 4, 10, [0], 1), hint: { x: cx - 3, y: 4, rot: 0 } });
    const c = cand(`angel-chimes-${seed}`, 'fire', two
      ? 'Each belt joins a winch to a pinwheel. A candle warms the air, and warm air rises! Lift BOTH stars with just one candle.'
      : 'The belt joins the winch to the pinwheel. There\'s no fan here, but a candle warms the air, and warm air rises! Make the pinwheel spin so the winch lifts the star.', parts,
    [{ part: { type: 'candle' }, count: 1 }, { part: { type: 'pinwheel' }, count: two ? 2 : 1, ids: two ? ['pinR', 'pinL'] : ['pinR'] }],
    search, { maxRandom: two ? 0.1 : 0.25, minNudge: 0.6, sample: two ? 80 : undefined });
    c.links = links;
    return c;
  },
};

// ======================= 16.6 Light the Sky: the Sky Lantern carries fire up =======================

const lightTheSky: Family = {
  id: 'light-the-sky', set: 'fire', count: 2, seed0: 310000,
  titles: ['Light the Sky', 'Lantern Post'],
  lessons: [
    { word: 'Hot air lifts', text: 'Heating the air inside the lantern makes it lighter than the air outside, so the lantern floats up, just like a hot-air balloon.', quiz: { q: 'What makes a hot-air balloon rise?', a: ['Hot air inside it', 'Cold water', 'Heavy sand'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // candle on the floor; a rocket on a high shelf off to one side, a bell above it. The lantern
    // fills over the candle, floats up, slides along the player's slanted plank to the shelf's edge,
    // and its little flame lights the rocket.
    const cx = R.int(8, 22);
    const sx = cx + R.int(8, 11);
    const hy = R.int(19, 23);
    if (sx + 6 > 62) return null;
    const parts: PartDef[] = [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      plank('shelf', sx + 2.5, hy - 0.4, 6, 0),
      { id: 'rocket', type: 'rocket', x: sx, y: hy + 1.05 },
      bell('bell', sx, hy + 7, R.int(0, 7)),
      tune(['bell']),
    ];
    const c = cand(`light-the-sky-${seed}`, 'fire', 'Ring the bell! The rocket up on the shelf needs a flame. A sky lantern fills with hot air over a candle and floats up, carrying a little flame. Use the plank to steer it to the rocket!', parts,
      [{ part: { type: 'lantern' }, count: 1, ids: ['lantern'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(2, 60, 2, 12, [0], 1), hint: { x: cx, y: 3, rot: 0 } },
        { slot: 1, space: space(cx - 4, sx, hy - 10, hy + 2, [1, 2, 3]), hint: { x: cx + 4, y: hy - 4, rot: 2 } },
      ], { maxRandom: 0.1, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 16.7 Keep It Warm: slow fuel for a long heat =======================

const keepItWarm: Family = {
  id: 'keep-it-warm', set: 'fire', count: 2, seed0: 312000,
  titles: ['Keep It Warm', 'Slow Burn'],
  lessons: [
    { word: 'Slow and fast fuel', text: 'Paper burns fast and is gone in a flash. A log burns slowly and gives off heat for a long time. That\'s why campfires use logs.', quiz: { q: 'Which burns longer?', a: ['A log', 'A sheet of paper', 'They\'re the same'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // a far candle lights a long paper fuse along the floor to a stone hearth with a lantern on it.
    // The player's fuel goes on the hearth between the fuse and the lantern. A log keeps the lantern
    // warm long enough to fill; paper flares and is gone. The lantern rises to the roof, and the
    // player's slanted plank steers it to the chimney and out into the sky.
    const cx = R.int(4, 8);
    const hx = R.int(26, 36); // the hearth's left end
    const ry = R.int(17, 21); // the roof
    const ch = hx + 4 + R.int(7, 10); // the chimney gap's left side
    if (ch + 4 > 60) return null;
    const parts: PartDef[] = [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      paper('fuse', (cx + 1.5 + hx - 0.5) / 2, 0.5, hx - 0.5 - cx - 1.5),
      plank('hearth', hx + 3, 0.6, 6, 0),
      { id: 'lantern', type: 'lantern', x: hx + 5, y: 2.05 },
      plank('roofL', ch / 2, ry, ch, 0),
      plank('roofR', (ch + 4 + 64) / 2, ry, 64 - ch - 4, 0),
      { ...goal(ch - 4, ry + 3, 12, 33 - ry, 'lantern'), id: 'goal' },
    ];
    const c = cand(`keep-it-warm-${seed}`, 'fire', 'Send the lantern up the chimney and into the sky! It needs about two seconds of heat to fill with hot air. Put fuel on the hearth, the little shelf by the lantern, that will burn long enough, and a plank to steer the lantern to the chimney.', parts,
      [{ part: { type: 'log', len: 3, rot: 0 }, count: 1 }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }, { part: { type: 'paper', len: 3, rot: 0 }, count: 1 }],
      [
        { slot: 0, space: space(hx, hx + 4, 1, 4, [0], 1), hint: { x: hx + 2, y: 2, rot: 0 } },
        { slot: 1, space: space(hx, ch + 2, ry - 8, ry - 1, [1, 2, 3]), hint: { x: ch - 4, y: ry - 3, rot: 2 } },
      ], { maxRandom: 0.1, minNudge: 0.6 });
    (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [0, 2];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 16.8 Fire Fork (crossover: the tap) =======================

const fireFork: Family = {
  id: 'fire-fork', set: 'fire', count: 2, seed0: 314000,
  titles: ['Fire Fork', 'Which Way, Fire?'],
  lessons: [
    { word: 'Water stops fire', text: 'Water cools things down, and soaked things won\'t burn. That\'s why firefighters spray water: it takes away the heat a fire needs.', quiz: { q: 'Why does water put out fire?', a: ['It cools it down', 'It\'s blue', 'It\'s heavy'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // candle → a fuse that forks. The long branch runs along the floor to a rocket under a bell. The
    // short branch climbs to the rope holding up a lid: if that rope burns, the lid slams down over
    // the rocket. A ball rolls off a high shelf; the player's plank sends it onto the button, the
    // button starts the player's tap, and the tap soaks the short branch before the fire gets there.
    const cx = R.int(3, 9), F = cx + R.int(10, 13), ty = R.int(25, 29);
    const rx = F + R.int(20, 24);
    const hy = 7, L = 9;
    const bx = F + R.int(12, 14), by = R.int(19, 21); // the button's ledge, out past where the ball would land
    if (rx + L > 62) return null;
    const parts: PartDef[] = [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      paper('fuse', (cx + 1.5 + F - 0.5) / 2, 0.5, F - 0.5 - cx - 1.5),
      paper('long', (F + 0.5 + rx - 1) / 2, 0.5, rx - 1.5 - F),
      paper('short', F + 3, 6.4, 12, 4),
      { id: 'hook', type: 'hook', x: F + 5, y: 12 },
      { id: 'lid', type: 'flapdoor', x: rx - 4, y: hy, len: L, rot: 5, heldBy: 'hold' },
      { id: 'rocket', type: 'rocket', x: rx + 1, y: 1 },
      bell('bell', rx + 1, R.int(22, 25), R.int(0, 7)),
      tune(['bell']),
      plank('chute', cx + 6, ty, 12, 23),
      { id: 'ball', type: 'ball', x: cx + 1, y: ty + 3.3, kind: 'bowling' },
      plank('ledge', bx, by - 0.4, 5, 0),
      { id: 'button', type: 'button', x: bx, y: by },
      wall('ledgeEnd', bx + 2.9, by, 3),
    ];
    const c = cand(`fire-fork-${seed}`, 'fire', 'Ring the bell with the rocket! But if the short fuse burns the rope, the lid slams shut. Use the plank to roll the ball onto the button: it turns on your tap. Wet paper won\'t burn!', parts,
      [{ part: { type: 'spout', startBy: 'button' }, count: 1 }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(F - 2, F + 8, 10, 16, [0], 1), hint: { x: F + 3, y: 13, rot: 0 } },
        { slot: 1, space: space(cx + 9, bx, by, ty - 1, [21, 22, 23]), hint: { x: Math.round((cx + 12 + bx - 2) / 2), y: Math.round((ty - 2 + by) / 2) - 1, rot: 22 } },
      ], { maxRandom: 0.15, minNudge: 0.6 });
    c.links = [{ id: 'hold', type: 'rope', a: 'hook', b: 'lid' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 16.9 Sunspot: the Magnifier =======================

const sunspot: Family = {
  id: 'sunspot', set: 'fire', count: 2, seed0: 316000,
  titles: ['Sunspot', 'Burn a Window'],
  lessons: [
    { word: 'Lens', text: 'A magnifying glass is a lens. It bends sunlight so it all meets at one tiny spot, and that spot gets very hot. Never try this without a grown-up!', quiz: { q: 'What does a magnifying glass do to sunlight?', a: ['Bends it to one spot', 'Makes it cold', 'Turns it blue'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // Sunlight comes in high on the left. The player's mirror turns it down, through the player's
    // magnifier, whose hot spot burns away the paper lid of a box. Now the light reaches the sun
    // panel in the box, and the panel opens the trapdoor under the star ball.
    const wy = R.int(26, 30);
    const mx = R.int(16, 30); // the box's middle
    const ly = R.int(6, 10); // the paper lid's height
    const dx = R.int(mx + 12, 50), dy = R.int(12, 18); // the trapdoor's hinge (on its left)
    const parts: PartDef[] = [
      { id: 'win', type: 'sunwindow', x: 1, y: wy, rot: 0 },
      { id: 'panel', type: 'sunpanel', x: mx, y: 0 },
      wall('boxL', mx - 3.5, 0, ly - 0.2),
      wall('boxR', mx + 3.5, 0, ly - 0.2),
      paper('blind', mx, ly, 8, 0),
      plank('shelf', (dx - 8 + dx - 1) / 2, dy - 0.4, 7, 0),
      { id: 'door', type: 'flapdoor', x: dx, y: dy, len: 6, rot: 0, openBy: 'panel' },
      { id: 'star', type: 'ball', x: dx + 3, y: dy + 1.6, kind: 'rubber' },
      wall('stopR', dx + 6.5, dy, 3),
      goal(dx - 1, 0, 10, 6, 'star'),
      wall('binL', dx - 1.5, 0, 3), wall('binR', dx + 8.5, 0, 3),
    ];
    const c = cand(`sunspot-${seed}`, 'fire', 'The sun panel in the box opens the trapdoor, but a paper lid keeps the sunshine out. Turn the mirror to send the sunlight down, and use the magnifier to burn a hole! (A magnifier bends sunlight into one hot spot. Only grown-ups should ever try this!)', parts,
      [{ part: { type: 'mirror', rot: 0 }, count: 1 }, { part: { type: 'magnifier', rot: 0 }, count: 1 }],
      [
        { slot: 0, space: space(mx - 4, mx + 4, wy - 1, wy + 1, [9, 8, 10], 1), hint: { x: mx, y: wy, rot: 9 } },
        { slot: 1, space: space(mx - 4, mx + 4, ly + 1, wy - 5, [6, 5, 7], 1), hint: { x: mx, y: ly + 2, rot: 6 } },
      ], { maxRandom: 0.1, minNudge: 0.5 });
    c.wrong = [[{ slot: 0, x: mx, y: wy, rot: 9 }, { slot: 1, x: mx, y: ly + 2, rot: 0 }]];
    return c;
  },
};

// ======================= 16.10 Torch Mouse: fire that is carried =======================

const torchMouse: Family = {
  id: 'torch-mouse', set: 'fire', count: 2, seed0: 318000,
  titles: ['Torch Mouse', 'Little Torchbearer'],
  lessons: [
    { word: 'Carrying fire', text: 'Long ago, people carried fire from place to place with torches and lanterns. Your mouse carried one little flame to both strings.', quiz: { q: 'How did one flame reach both strings?', a: ['The mouse carried it', 'It jumped', 'The wind blew it'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // A walkway with two balloons tied to two hooks above it, far apart. One candle can only burn
    // one string, unless it rides the wind-up mouse past both. The mouse comes facing the wrong way.
    const sh = R.int(8, 13);
    const x0 = R.int(4, 12);
    const xa = x0 + R.int(9, 11), xb = xa + R.int(11, 15);
    const x1 = xb + 0.5;
    if (x1 > 60) return null;
    const hy = sh + 4.7;
    const parts: PartDef[] = [
      plank('walk', (x0 + x1) / 2, sh - 0.4, x1 - x0, 0),
      { id: 'hookA', type: 'hook', x: xa, y: hy },
      { id: 'hookB', type: 'hook', x: xb, y: hy },
      { id: 'starA', type: 'balloon', x: xa, y: hy + R.int(6, 9), colour: 0 },
      { id: 'starB', type: 'balloon', x: xb, y: hy + R.int(6, 9), colour: 2 },
      { ...goal(xa - 4, 30, 8, 6, 'starA'), id: 'goalA' },
      { ...goal(xb - 4, 30, 8, 6, 'starB'), id: 'goalB' },
    ];
    const c = cand(`torch-mouse-${seed}`, 'fire', 'Free both balloons! You only have one candle, and each string is far from the other. Stand the candle on the wind-up mouse\'s back, and send the mouse the right way (⇆ turns it round).', parts,
      [{ part: { type: 'mouse', dir: -1 }, count: 1 }, { part: { type: 'candle' }, count: 1 }],
      [
        { slot: 0, space: space(x0 + 1, x1 - 1, sh, sh, [0, 12], 1), hint: { x: x0 + 3, y: sh, rot: 12 } },
        { slot: 1, space: space(x0, x1, sh, sh + 3, [0], 1), hint: { x: x0 + 3, y: sh + 1, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.5, sample: 40 });
    c.links = [{ id: 'stringA', type: 'rope', a: 'hookA', b: 'starA' }, { id: 'stringB', type: 'rope', a: 'hookB', b: 'starB' }];
    c.wrong = [[{ slot: 0, x: x0 + 3, y: sh, rot: 0 }, { slot: 1, x: x0 + 3, y: sh + 1, rot: 0 }], [{ slot: 1, x: xa, y: sh, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 16.11 Rocket Race: fast fuse, slow fuse =======================

const rocketRace: Family = {
  id: 'rocket-race', set: 'fire', count: 2, seed0: 320000,
  titles: ['Rocket Race', 'Fast Fuse, Slow Fuse'],
  lessons: [
    { word: 'Race', text: 'The paper fuse burned faster than the log, so its rocket launched first. Fast fuel and slow fuel are a way to make things happen in order.', quiz: { q: 'Which fuse burned faster?', a: ['The paper one', 'The log one', 'They tied'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // One candle lights a paper fuse one way and a log fuse the other way, each to a rocket. The
    // player hangs the two bells: the tune's first note must go over the rocket that goes first.
    const cx = R.int(28, 36);
    const rP = cx + R.int(9, 12), rL = cx - R.int(8, 10);
    const lowFirst = R.chance(0.5);
    const bb = R.int(19, 22);
    const parts: PartDef[] = [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      paper('fast', (cx + 1.5 + rP - 1) / 2, 0.5, rP - 1 - cx - 1.5),
      log('slow', (cx - 1.5 + rL + 1) / 2, 0.6, cx - 1.5 - rL - 1),
      { id: 'rocketP', type: 'rocket', x: rP, y: 1 },
      { id: 'rocketL', type: 'rocket', x: rL, y: 1 },
      tune(lowFirst ? ['low', 'high'] : ['high', 'low'], true),
    ];
    const first = lowFirst ? 0 : 1; // the bin slot that must go over the paper fuse's rocket
    const c = cand(`rocket-race-${seed}`, 'fire', 'Play the tune on the card, in order! Hang one bell over each rocket. The candle lights both fuses at once: which rocket will go first?', parts,
      [{ part: { type: 'bell', note: 1, hang: 3 }, count: 1, ids: ['low'] }, { part: { type: 'bell', note: 6, hang: 3 }, count: 1, ids: ['high'] }],
      [
        { slot: first, space: space(rL - 3, rP + 3, bb - 3, bb + 5, [0], 1), hint: { x: rP, y: bb, rot: 0 } },
        { slot: 1 - first, space: space(rL - 3, rP + 3, bb - 3, bb + 5, [0], 1), hint: { x: rL, y: bb, rot: 0 } },
      ], { maxRandom: 0.1, minNudge: 0.6 });
    c.wrong = [[{ slot: 1 - first, x: rP, y: bb, rot: 0 }, { slot: first, x: rL, y: bb, rot: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 16.12 Grand Fireworks =======================

const grandFireworks: Family = {
  id: 'grand-fireworks', set: 'fire', count: 2, seed0: 322000,
  titles: ['Grand Fireworks', 'The Big Show'],
  lessons: [
    { word: 'Fireworks', text: 'Fireworks are rockets packed with special powder. Real fireworks are dangerous, and only trained grown-ups set them off.', quiz: { q: 'Who should set off real fireworks?', a: ['Trained grown-ups', 'Kids', 'Hamsters'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // rocket (by the candle) → the player's bell → the bell opens a trapdoor → a bowling ball drops
    // onto the player's plank → rolls into a pail on a pulley → the pail sinks, the star weight rises.
    const cx = R.int(5, 10);
    const dx = cx + R.int(12, 16), dy = R.int(26, 29); // trapdoor hinge (its left end)
    const px = dx + R.int(16, 20); // big pulley
    if (px + 4 > 62) return null;
    const py = R.int(10, 12); // the pail's bottom
    const bb = R.int(18, 21);
    const parts: PartDef[] = [
      { id: 'candle', type: 'candle', x: cx, y: 0 },
      plank('shelf', dx - 3, dy - 0.4, 5, 0),
      { id: 'door', type: 'flapdoor', x: dx, y: dy, len: 6, rot: 0, openBy: 'bell' },
      { id: 'ball', type: 'ball', x: dx + 3, y: dy + 1.85, kind: 'bowling' },
      wall('stopL', dx - 1.2, dy, 3),
      { id: 'pulley', type: 'pulley', x: px, y: 31, big: true },
      { id: 'pail', type: 'pail', x: px - 2, y: py },
      wall('back', px - 0.2, py + 3, 9),
      { id: 'star', type: 'weight', x: px + 2, y: 1.05 },
      goal(px, py - 3, 6, 8, 'star'),
    ];
    const c = cand(`grand-fireworks-${seed}`, 'fire', 'The big show! Light a rocket to ring the bell. The bell opens the trapdoor, and the heavy ball must land in the pail. When the pail goes down, the star goes up!', parts,
      [{ part: { type: 'rocket' }, count: 1 }, { part: { type: 'bell', note: R.int(0, 7), hang: 3 }, count: 1, ids: ['bell'] }, { part: { type: 'plank', rot: 0, len: 14 }, count: 1 }],
      [
        { slot: 0, space: space(cx - 3, cx + 3, 1, 1, [0], 1), hint: { x: cx + 2, y: 1, rot: 0 } },
        { slot: 1, space: space(cx - 2, cx + 5, bb - 3, bb + 4, [0], 1), hint: { x: cx + 2, y: bb, rot: 0 } },
        { slot: 2, space: space(dx, px - 3, py + 3, dy - 7, [21, 22, 23]), hint: { x: Math.round((dx + 1 + px) / 2) - 3, y: Math.round((dy + py - 3.5) / 2), rot: 23 } },
      ], { maxRandom: 0.15, minNudge: 0.6 });
    c.links = [{ id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'pail', b: 'star' }];
    return R.chance(0.5) ? flip(c) : c;
  },
};

export const FIRE_FAMILIES: Family[] = [paperTrap, fireRelay, rocketDing, counterweight, angelChimes, lightTheSky, keepItWarm, fireFork, sunspot, torchMouse, rocketRace, grandFireworks];
