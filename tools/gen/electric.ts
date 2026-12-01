// Spark Factory: circuits (a loop, series, parallel), conductors, motors, electromagnets and light
// (the Sunbeam kit: Sun Window, Mirror, Sun Panel). docs/level-design.md §2.13.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { LinkDef, PartDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const MOTOR_Y = 1.2; // a motor's axle sits 1.2 cells above whatever its feet stand on
const wire = (id: string, from: string, to: string, via: string[] = []): LinkDef => ({ id, type: 'wire', from, to, via });
/** The variant this seed makes: even offsets from seed0 are version A, odd ones version B. */
const variant = (seed: number, seed0: number) => (seed - seed0) % 2;
const steel = (id: string, x: number, y: number, vx?: number): PartDef => ({ id, type: 'ball', x, y, kind: 'steel', ...(vx ? { vx } : {}) });
const win = (x: number, y: number, rot = 0): PartDef => ({ id: 'window', type: 'sunwindow', x, y, rot });
const panel = (x: number, y: number, rot = 0, whenDark = false): PartDef => ({ id: 'panel', type: 'sunpanel', x, y, rot, ...(whenDark ? { whenDark } : {}) });
const MIRROR_BIN = { part: { type: 'mirror' as const, rot: 0 }, count: 1 };

// ======================= 13.1 Light It: a circuit needs a complete loop =======================

const lightIt: Family = {
  id: 'light-it', set: 'electric', count: 2, seed0: 280000,
  titles: ['Light It Up', 'Close the Gap'],
  lessons: [
    { word: 'Circuit', text: 'Electricity only flows round a complete loop, called a circuit. The steel ball closed the gap in the loop, so the bulb lit up!', quiz: { q: 'What does electricity need to flow?', a: ['A complete loop', 'A broken wire', 'A bell'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const plus = variant(seed, this.seed0) === 1;
    // Version 2: the ball sits still on a high shelf. The wind-up mouse pushes it off.
    const bx = R.int(3, 7), by = R.int(29, 33);
    const sx = bx + R.int(13, 18);
    const sl = R.int(8, 10), sh = by - 3;
    const parts: PartDef[] = [
      { id: 'socket', type: 'socket', x: plus ? sx + 3 : sx, y: 0 },
      wall('backstop', (plus ? sx + 3 : sx) + 2, 0, 3), // stops a rolling ball right over the prongs
      { id: 'battery', type: 'battery', x: R.int(54, 58), y: 0 },
      { id: 'bulb', type: 'bulb', x: R.int(sx + 9, Math.min(sx + 13, 50)), y: 0, need: true },
    ];
    if (plus) parts.push(plank('shelf', sl / 2, sh, sl, 0), steel('ball', sl - 2, sh + 1));
    else parts.push(steel('ball', bx, by));
    const bin: Candidate['bin'] = [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }];
    const search: Candidate['search'] = [plus
      ? { slot: 0, space: space(2, sx + 4, 3, sh - 2, [20, 21, 22, 23, 0]), hint: { x: sl + 6, y: sh - 6, rot: 22 } }
      : { slot: 0, space: space(2, sx, 3, by - 3, [20, 21, 22, 23, 1]), hint: { x: bx + 6, y: by - 9, rot: 22 } }];
    if (plus) {
      bin.unshift({ part: { type: 'mouse', dir: 1 }, count: 1 });
      search[0].slot = 1;
      search.unshift({ slot: 0, space: space(2, sl - 5, sh + 1, sh + 1, [0], 1), hint: { x: 2, y: sh + 1, rot: 0 } });
    }
    const c = cand(`light-it-${seed}`, 'electric', plus
      ? 'The bulb needs a complete circuit. Wind up the mouse to push the steel ball off its shelf, and roll it into the socket to close the gap!'
      : 'The bulb needs a complete circuit. Roll the steel ball into the socket to close the gap!', parts, bin, search,
    { minNudge: 0.6, maxRandom: 0.2, ...(plus ? { sample: 200 } : {}) });
    c.links = [wire('w1', 'battery', 'bulb', ['socket'])];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 13.2 Conductor: which ball lets electricity through? =======================

const conductor: Family = {
  id: 'conductor', set: 'electric', count: 1, seed0: 281000,
  titles: ['Metal Detector'],
  lessons: [
    { word: 'Conductors', text: 'Metals like steel let electricity flow through them: they are conductors. Glass and rubber don\'t, so they are called insulators.', quiz: { q: 'Which ball let electricity through?', a: ['The steel one', 'The glass one', 'The rubber one'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sx = R.int(18, 38), sh = R.int(6, 12);
    const parts: PartDef[] = [
      plank('stand', sx, sh, 6, 0),
      { id: 'socket', type: 'socket', x: sx, y: sh + 0.4 },
      { id: 'battery', type: 'battery', x: R.int(52, 58), y: 0 },
      { id: 'bulb', type: 'bulb', x: R.int(44, 50), y: 0, need: true },
    ];
    const c = cand(`conductor-${seed}`, 'electric', 'Only one of these balls will let electricity through. Drop it on the socket to light the bulb!', parts,
      [{ part: { type: 'ball', kind: 'marble' }, count: 1 }, { part: { type: 'ball', kind: 'steel' }, count: 1 }, { part: { type: 'ball', kind: 'rubber' }, count: 1 }],
      [{ slot: 1, space: space(sx - 2, sx + 2, sh + 3, sh + 12, [0], 1), hint: { x: sx, y: sh + 5, rot: 0 } }], { maxRandom: 0.8 });
    c.links = [wire('w1', 'battery', 'bulb', ['socket'])];
    (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [1, 0];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 13.3 Motor Run: a switch turns on a motor =======================

/** A motor belted to a conveyor carrying the star crate to a goal at its right end. */
function motorLine(R: ReturnType<typeof rng>, mx: number) {
  const cx = mx + R.int(4, 6), cy = R.int(8, 12), len = R.int(14, 16);
  const end = cx + len;
  return {
    parts: [
      { id: 'motor', type: 'motor', x: mx, y: MOTOR_Y } as PartDef,
      { id: 'conveyor', type: 'conveyor', x: cx, y: cy, len } as PartDef,
      { id: 'star', type: 'crate', x: cx + 3, y: cy + 2, star: true } as PartDef,
      goal(end, 0, 64 - end, 8, 'star'),
    ],
    links: [{ id: 'belt', type: 'belt', from: 'motor', to: 'conveyor' } as LinkDef],
    end,
  };
}

const motorRun: Family = {
  id: 'motor-run', set: 'electric', count: 1, seed0: 282000,
  titles: ['Motor Mouth'],
  lessons: [
    { word: 'Motor', text: 'A motor turns electricity into spinning. The button you placed closed the circuit, the motor spun, and its belt ran the conveyor.', quiz: { q: 'What does a motor do with electricity?', a: ['Makes it spin', 'Makes it light', 'Makes it cold'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // The ball rolls off a high shelf onto a slide that takes it into the corner. Place the button (the
    // switch) and a plank that carries the ball onto it.
    const sh = R.int(22, 26), sl = R.int(8, 10);
    const batX = R.int(32, 34);
    const mx = batX + 5;
    const ml = motorLine(R, mx);
    if (ml.end > 60) return null;
    const btx = R.int(20, 26);
    const c = cand(`motor-run-${seed}`, 'electric', 'The motor needs a switch! Put the button down, then steer the bowling ball onto it to run the motor and the conveyor.', [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.8, kind: 'bowling', vx: 1.5 },
      plank('slide', (sl + 4.3) / 2, sh - 6 - (sl + 3.7) / 2, Math.floor((sl + 3.4) / 0.707), 3), // the wrong way: down into the corner by the wall
      wall('stop', btx + 3.5, 0, 8),
      { id: 'battery', type: 'battery', x: batX, y: 0 },
      ...ml.parts,
    ], [{ part: { type: 'button' }, count: 1, ids: ['button'] }, { part: { type: 'plank', rot: 0, len: 14 }, count: 1 }],
    [
      { slot: 0, space: space(sl + 6, btx + 2, 0, 0, [0], 1), hint: { x: btx, y: 0, rot: 0 } },
      { slot: 1, space: space(sl, btx, sh - 7, sh - 2, [22, 23, 0, 1]), hint: { x: sl + 4, y: sh - 4, rot: 0 } },
    ], { maxRandom: 0.25, sample: 300 });
    c.links = [...ml.links, wire('w1', 'battery', 'motor', ['button'])];
    return c;
  },
};

// ======================= 13.4 Magnet Grab: an electromagnet catches steel =======================

const magnetGrab: Family = {
  id: 'magnet-grab', set: 'electric', count: 2, seed0: 283000,
  titles: ['Iron Grip', 'Steel Catcher'],
  lessons: [
    { word: 'Magnetic', text: 'When electricity flows through its coil of wire, the electromagnet pulls on iron and steel, even through the air. It caught the steel ball as it flew past!', quiz: { q: 'What does a magnet pull on?', a: ['Iron and steel', 'Glass', 'Wood'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // The steel ball drops off a shelf into the corner. The star is a hoop in mid-air: nothing can
    // stop there, except a ball held by a magnet. The plank sends the ball flying past the hoop; the
    // magnet in the hoop catches it and holds it there.
    const sh = R.int(24, 28), sl = R.int(6, 9);
    const gy = R.int(9, 13), gx = sl + R.int(14, 18), gw = 6;
    const c = cand(`magnet-grab-${seed}`, 'electric', 'The star is up in the air, where nothing can stay! Steer the steel ball with the plank, and put the magnet in the star to catch it as it flies past.', [
      plank('shelf', sl / 2, sh, sl, 0),
      steel('star', 2, sh + 1, 1),
      goal(gx, gy, gw, gw, 'star'),
      { id: 'battery', type: 'battery', x: R.int(52, 58), y: 0 },
    ], [{ part: { type: 'magnet' }, count: 1, ids: ['magnet'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
    [
      { slot: 0, space: space(gx - 4, gx + gw + 4, gy - 4, gy + gw + 4, [0]), hint: { x: gx + 3, y: gy + 3, rot: 0 } },
      { slot: 1, space: space(sl - 2, gx - 2, 4, sh - 4, [20, 21, 22, 23]), hint: { x: sl + 5, y: sh - 9, rot: 22 } },
    ], { maxRandom: 0.15, minNudge: 0.6, sample: 400 });
    c.links = [wire('w1', 'battery', 'magnet')];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 13.7 Sunbeam: a tilted mirror turns light round a corner =======================

/** A motor on the floor belted to a winch that lifts the star crate off the floor into a goal. */
function motorWinch(R: ReturnType<typeof rng>, mx: number, wx: number) {
  return {
    parts: [
      { id: 'motor', type: 'motor', x: mx, y: MOTOR_Y } as PartDef,
      { id: 'winch', type: 'winch', x: wx, y: 33 } as PartDef,
      { id: 'star', type: 'crate', x: wx - 0.8, y: 1, star: true } as PartDef,
      goal(wx - 4, 13, 8, 10, 'star'),
    ],
    links: [
      { id: 'belt', type: 'belt', from: 'motor', to: 'winch' } as LinkDef,
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 4 } as LinkDef,
    ],
  };
}

const sunbeam: Family = {
  id: 'sunbeam', set: 'electric', count: 2, seed0: 284000,
  titles: ['Sunbeam', 'Bounce the Light'],
  lessons: [
    { word: 'Reflection', text: 'Light travels in straight lines until it hits something. A mirror bounces it off at the same angle it came in, so a tilted mirror turns the light.', quiz: { q: 'What does a mirror do to light?', a: ['Bounces it', 'Eats it', 'Paints it'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const up = variant(seed, this.seed0) === 1; // version 2: the panel is on the ceiling
    const h = up ? R.int(8, 14) : R.int(16, 24);
    const px = R.int(18, 28);
    const mx = px + R.int(6, 9), batX = mx + 4;
    const wx = R.int(Math.max(batX + 6, 46), 56);
    const mw = motorWinch(R, mx, wx);
    const c = cand(`sunbeam-${seed}`, 'electric', up
      ? 'Sunlight makes the sun panel switch on the motor. The panel is on the ceiling! Turn the mirror so it bounces the light up onto it.'
      : 'Sunlight makes the sun panel switch on the motor. Turn the mirror so it bounces the light down onto the panel!', [
      win(1, h),
      up ? panel(px, 36, 12) : panel(px, 0),
      { id: 'battery', type: 'battery', x: batX, y: 0 },
      ...mw.parts,
    ], [MIRROR_BIN],
    [{ slot: 0, space: space(px - 10, px + 10, h - 8, h + 8, [up ? 3 : 9], 2), hint: { x: px, y: h, rot: up ? 3 : 9 } }],
    { maxRandom: 0.15, minNudge: 0.6 });
    c.links = [...mw.links, wire('w1', 'battery', 'motor', ['panel'])];
    c.wrong = [[{ slot: 0, x: px, y: h, rot: up ? 9 : 3 }], [{ slot: 0, x: px, y: h, rot: up ? 15 : 21 }]];
    return c;
  },
};

// ======================= 13.6 Either Way: a parallel circuit =======================

const eitherWay: Family = {
  id: 'either-way', set: 'electric', count: 2, seed0: 285000,
  titles: ['Either Way', 'Two Roads'],
  lessons: [
    { word: 'Parallel', text: 'This bulb had two paths for the electricity, side by side. Closing either path is enough. That\'s called a parallel circuit.', quiz: { q: 'In a parallel circuit, how many paths need closing?', a: ['Just one', 'All of them', 'None'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // One steel ball, two sockets wired side by side. The near socket is under a lid; the far one
    // is up on a desk, too far for one plank: the ball zig-zags down two.
    const bx = R.int(3, 6), by = R.int(29, 33);
    const dx = bx + R.int(20, 23), dh = by - R.int(15, 17); // desk: a shelf from dx-4 to dx+4
    const parts: PartDef[] = [
      steel('ball', bx, by),
      { id: 'socketA', type: 'socket', x: bx + 2, y: 0 },
      plank('lid', bx + 2, 3.5, 7, 1),
      plank('desk', dx, dh, 9, 0),
      { id: 'socketB', type: 'socket', x: dx, y: dh + 0.4 },
      wall('backstop', dx + 2, dh + 0.4, 3),
      { id: 'battery', type: 'battery', x: R.int(54, 58), y: 0 },
      { id: 'bulb', type: 'bulb', x: R.int(44, 50), y: 0, need: true },
    ];
    const c = cand(`either-way-${seed}`, 'electric', 'This bulb has two sockets, side by side, each with its own wire. One is covered up! Roll the steel ball down both planks into the other one.', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 2 }],
      [
        { slot: 0, space: space(bx, bx + 8, by - 9, by - 3, [21, 22, 23]), hint: { x: bx + 4, y: by - 5, rot: 22 } },
        { slot: 0, space: space(bx + 8, dx - 4, dh + 2, by - 8, [21, 22, 23]), hint: { x: bx + 15, y: by - 11, rot: 22 } },
      ], { minNudge: 0.6, maxRandom: 0.15, sample: 300 });
    c.links = [wire('wA', 'battery', 'bulb', ['socketA']), wire('wB', 'battery', 'bulb', ['socketB'])];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 13.5 Series: every switch in a row must close =======================

const series: Family = {
  id: 'series', set: 'electric', count: 1, seed0: 286003,
  titles: ['Both or Nothing'],
  lessons: [
    { word: 'Series circuit', text: 'When switches are in a row on one wire, every one must be closed for electricity to flow. That\'s called a series circuit.', quiz: { q: 'The bulb had two sockets in a row. How many needed a ball?', a: ['Both', 'One', 'None'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh1 = R.int(26, 30), sh2 = R.int(14, 19), sl = R.int(6, 10);
    const s1 = sl + R.int(10, 13), s2 = s1 + R.int(7, 10);
    const c = cand(`series-${seed}`, 'electric', 'This bulb has two sockets in a row, on one wire. Steer both steel balls into the sockets to light it!', [
      plank('shelf1', sl / 2, sh1, sl, 0),
      plank('shelf2', sl / 2, sh2, sl, 0),
      steel('ball1', 2, sh1 + 1, 1.8),
      steel('ball2', 2, sh2 + 1, 1.8),
      { id: 'socket1', type: 'socket', x: s1, y: 0 },
      { id: 'socket2', type: 'socket', x: s2, y: 0 },
      wall('stop1', s1 + 2, 0, 3),
      wall('stop2', s2 + 2, 0, 3),
      { id: 'battery', type: 'battery', x: R.int(56, 60), y: 0 },
      { id: 'bulb', type: 'bulb', x: R.int(s2 + 5, 52), y: 0, need: true },
    ], [{ part: { type: 'plank', rot: 0, len: 12 }, count: 2 }],
    [
      { slot: 0, space: space(sl, s2 + 2, sh2 + 2, sh1 - 2, [21, 22, 23, 0]), hint: { x: sl + 9, y: sh1 - 6, rot: 22 } },
      { slot: 0, space: space(sl, s2 + 2, 3, sh2 - 2, [21, 22, 23, 0]), hint: { x: sl + 9, y: sh2 - 4, rot: 22 } },
    ], { maxRandom: 0.1, sample: 600 });
    c.links = [wire('w1', 'battery', 'bulb', ['socket1', 'socket2'])];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

/** Mirror a sunbeam room: windows, panels and mirrors turn the other way too. */
function flipLight(c: Candidate): Candidate {
  const m = mirror(c);
  const fr = (r: number) => (24 - r) % 24;
  m.parts = m.parts.map((p): PartDef => (p.type === 'sunwindow' ? { ...p, rot: (36 - p.rot) % 24 }
    : p.type === 'sunpanel' ? { ...p, rot: fr(p.rot ?? 0) }
      : p.type === 'mirror' || p.type === 'magnifier' ? { ...p, rot: fr(p.rot) } : p));
  const isM = (slot: number) => c.bin[slot].part.type === 'mirror';
  m.search = m.search.map((s) => (isM(s.slot) ? { ...s, space: { ...s.space, rots: s.space.rots.map(fr) }, hint: s.hint && { ...s.hint, rot: fr(s.hint.rot) } } : s));
  m.wrong = m.wrong?.map((w) => w.map((p) => (isM(p.slot) ? { ...p, rot: fr(p.rot) } : p)));
  return m;
}

// ======================= 13.8 Periscope: two mirrors take light up and over =======================

const periscope: Family = {
  id: 'periscope', set: 'electric', count: 2, seed0: 287000,
  titles: ['Periscope', 'Over the Wall'],
  lessons: [
    { word: 'Periscope', text: 'A periscope uses two mirrors to see over walls. Submarines use one to look above the water while they stay hidden below.', quiz: { q: 'How many mirrors does a periscope use?', a: ['Two', 'One', 'Ten'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // The sunbeam runs low, into a tall wall. The sun panel is high on the far wall: mirror 1 turns
    // the light up, mirror 2 turns it across, over the wall. The panel switches on the magnet,
    // which lifts the steel star ball out of its well.
    const h1 = R.int(5, 9), H = R.int(20, 24), h2 = R.int(H + 4, 31);
    const wx = R.int(30, 38), m1 = R.int(14, wx - 8);
    const mgx = R.int(wx + 8, 54), my = 5;
    const parts: PartDef[] = [
      win(1, h1),
      wall('tall', wx, 0, H),
      panel(64, h2, 6),
      { id: 'magnet', type: 'magnet', x: mgx, y: my },
      steel('star', mgx, 0.6),
      wall('wellL', mgx - 1.6, 0, 2.5),
      wall('wellR', mgx + 1.6, 0, 2.5),
      goal(mgx - 3, 2.8, 6, 4, 'star'),
      { id: 'battery', type: 'battery', x: R.int(wx + 3, mgx - 4), y: 0 },
    ];
    const c = cand(`periscope-${seed}`, 'electric', 'The wall is in the way of the sunlight! Use two mirrors to send it up and over the wall onto the sun panel. It switches on the magnet.', parts,
      [{ part: { type: 'mirror', rot: 0 }, count: 2 }],
      [
        { slot: 0, space: space(m1 - 10, m1 + 10, h1 - 4, h1 + 8, [3], 2), hint: { x: m1, y: h1, rot: 3 } },
        { slot: 0, space: space(m1 - 10, m1 + 10, h2 - 8, h2 + 4, [15], 2), hint: { x: m1, y: h2, rot: 15 } },
      ], { maxRandom: 0.1, minNudge: 0.6 });
    c.links = [wire('w1', 'battery', 'magnet', ['panel'])];
    c.wrong = [[{ slot: 0, x: m1, y: h1, rot: 3 }, { slot: 0, x: m1, y: h2, rot: 3 }]];
    return R.chance(0.5) ? flipLight(c) : c;
  },
};

// ======================= 13.9 Shadow Switch: blocking light switches a night light on =======================

const shadowSwitch: Family = {
  id: 'shadow-switch', set: 'electric', count: 2, seed0: 288000,
  titles: ['Night Light', 'Balloon Shadow'],
  lessons: [
    { word: 'Shadows', text: 'Light can\'t go through solid things, so they make a shadow behind them. The balloon\'s shadow made the sun panel go dark, and the night light came on.', quiz: { q: 'What is a shadow?', a: ['Where light is blocked', 'A dark balloon', 'Black paint'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // Sunlight shines along the ceiling onto a "night light" panel: the bulb comes on only in the
    // dark. A balloon is tied down under a roof. Plank 1 rolls the ball onto the button that cuts
    // the string; plank 2, slanted, steers the rising balloon out from under the roof into the beam.
    const sh = R.int(13, 16), sl = R.int(7, 9);
    const btx = sl + R.int(9, 11);
    const bx = btx + R.int(6, 8), rx = bx + R.int(5, 6);
    const parts: PartDef[] = [
      win(1, 34),
      panel(64, 34, 6, true),
      plank('roof', rx / 2 + 1.5, 28, rx - 3, 0),
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'ball', type: 'ball', x: 2, y: sh + 1.8, kind: 'bowling', vx: 1.5 },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 3.5, 0, 4),
      { id: 'anchor', type: 'weight', x: bx, y: 1.05 },
      { id: 'balloon', type: 'balloon', x: bx, y: 18, colour: R.int(0, 3) },
      { id: 'battery', type: 'battery', x: R.int(46, 50), y: 0 },
      { id: 'bulb', type: 'bulb', x: R.int(54, 58), y: 0, need: true },
    ];
    const c = cand(`shadow-switch-${seed}`, 'electric', 'This night light only switches on in the dark! Cut the balloon free with the button, and steer it up into the sunbeam to make a shadow on the panel.', parts,
      [{ part: { type: 'plank', rot: 0, len: 12 }, count: 2 }],
      [
        { slot: 0, space: space(sl, btx, 3, sh - 3, [21, 22, 23]), hint: { x: sl + 4, y: sh - 5, rot: 22 } },
        { slot: 0, space: space(bx - 2, rx + 4, 20, 26, [2, 3]), hint: { x: bx + 4, y: 23, rot: 2 } },
      ], { maxRandom: 0.1, minNudge: 0.6, sample: 300 });
    c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'balloon', cutBy: 'button' }, wire('w1', 'battery', 'bulb', ['panel'])];
    return R.chance(0.5) ? flipLight(c) : c;
  },
};

// ======================= 13.10 Magnet Sorter: a magnet tells steel from glass =======================

/** A slide at the top left that throws balls off its end to the right; slots for two balls on it. */
function topSlide(R: ReturnType<typeof rng>) {
  const y = R.int(25, 28); // centre of the slide (rot 23: 15° down to the right, 14 long, x 2..15.5)
  const at = (x: number, r: number) => ({ x, y: y + (8.75 - x) * 0.268 + 0.45 + r + 0.1 });
  return { part: plank('slide', 8.75, y, 14, 23), at, end: { x: 15.5, y: y - 1.8 } };
}

const magnetSorter: Family = {
  id: 'magnet-sorter', set: 'electric', count: 2, seed0: 289000,
  titles: ['Magnet Sorter', 'Steel or Glass?'],
  lessons: [
    { word: 'Magnetic', text: 'Magnets only pull on some metals, like iron and steel. Glass, wood and rubber don\'t feel the pull at all, so the glass marble flew straight on.', quiz: { q: 'Will a magnet pull a glass marble?', a: ['No', 'Yes', 'Only on Sundays'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const steelFirst = variant(seed, this.seed0) === 0;
    // A steel ball and a glass marble roll down the same track, which has a gap they jump. The magnet,
    // under the socket's little desk below the gap, pulls the steel ball down into the socket; the
    // marble jumps on, and a plank carries it over the fence into the basket. Bulb AND basket.
    const T = 0.2679; // tan 15°
    const y1 = R.int(23, 28), gap = 4, ox = R.int(0, 4); // ox: the whole track shifts right
    const e1 = ox + 11 + 7.79, ey1 = y1 - 4.5; // slide 1: centre (ox + 11, y1), 18 long, 30° down
    const s2 = e1 + gap, sy2 = ey1 - 3; // slide 2 starts lower, past the gap
    const e2 = s2 + 11.6, ey2 = sy2 - 11.6 * T;
    const dh = Math.round(ey1 - 5); // the steel bin's floor, under the gap
    const fx = Math.round(e2) + R.int(15, 17);
    if (fx + 9.5 > 63) return null;
    const kinds = steelFirst ? ['steel', 'marble'] as const : ['marble', 'steel'] as const;
    const r = (k: string) => (k === 'steel' ? 0.6 : 0.4);
    const onSlide = (x: number, k: string) => y1 + (ox + 11 - x) * 0.577 + 0.5 + r(k) * 1.15;
    const [steelId, marbleId] = steelFirst ? ['b1', 'b2'] : ['b2', 'b1'];
    const parts: PartDef[] = [
      plank('slide1', ox + 11, y1, 18, 22),
      plank('slide2', (s2 + e2) / 2, (sy2 + ey2) / 2, 12, 23),
      { id: 'b1', type: 'ball', kind: kinds[0], x: ox + 8, y: onSlide(ox + 8, kinds[0]) },
      { id: 'b2', type: 'ball', kind: kinds[1], x: ox + 4, y: onSlide(ox + 4, kinds[1]) },
      plank('bin', (e1 + s2) / 2 + 0.3, dh, s2 - e1 + 2.2, 0),
      wall('binL', e1 - 0.6, dh + 0.7, ey1 - dh - 1.7),
      { id: 'goalSteel', type: 'goal', x: e1, y: dh + 0.2, w: s2 - e1, h: 2.5, target: steelId },
      wall('fence', fx, 0, 7),
      wall('basketR', fx + 9, 0, 3),
      goal(fx + 0.5, 0, 8, 5, marbleId),
      { id: "battery", type: "battery", x: R.int(3, 6), y: 0 },
    ];
    const c = cand(`magnet-sorter-${seed}`, 'electric', 'Sort the balls! The steel ball goes in the little bin under the gap, the glass marble goes in the basket. The magnet only pulls on steel. The plank helps the marble over the fence.', parts,
      [{ part: { type: 'magnet' }, count: 1, ids: ['magnet'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(Math.round(e1) - 2, Math.round(s2) + 2, dh - 4, dh - 2, [0], 1), hint: { x: Math.round((e1 + s2) / 2), y: dh - 2, rot: 0 } },
        { slot: 1, space: space(e2 - 2, fx - 2, 3, ey2 - 3, [21, 22, 23]), hint: { x: Math.round(e2) + 5, y: Math.round(ey2) - 6, rot: 22 } },
      ], { maxRandom: 0.1, minNudge: 0.6, sample: 400 });
    c.links = [wire('w2', 'battery', 'magnet')];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Pull the Plug: switch something OFF by opening its circuit =======================

const pullPlug: Family = {
  id: 'pull-the-plug', set: 'electric', count: 2, seed0: 290000,
  titles: ['Pull the Plug', 'Switch It Off'],
  lessons: [
    { word: 'Switching off', text: 'The big magnet only held the star while electricity flowed. Your magnet pulled the steel ball out of the socket, the circuit broke, and the big magnet let go.', quiz: { q: 'Why did the big magnet let go?', a: ['The circuit broke', 'It got tired', 'The star was too heavy'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const high = variant(seed, this.seed0) === 1; // version 2: the plug's socket is up on a shelf
    // The star steel ball hangs under a big electromagnet, powered through a socket with a steel
    // "plug" ball in it. Place a second magnet (always on) to pull the plug out: the big magnet
    // switches off, the star drops, and a plank rolls it into the basket.
    const sx = R.int(6, 10), sy = high ? R.int(10, 14) : 0;
    const ax = R.int(28, 33), ay = R.int(24, 28);
    const gx = ax + R.int(8, 11);
    const parts: PartDef[] = [
      { id: 'socket', type: 'socket', x: sx, y: sy ? sy + 0.4 : 0 },
      steel('plug', sx, (sy ? sy + 0.4 : 0) + 1.1),
      { id: 'bigMagnet', type: 'magnet', x: ax, y: ay },
      steel('star', ax, ay - 1.6),
      wall('basketL', gx, 0, 4),
      wall('basketR', gx + 8, 0, 3),
      goal(gx + 0.5, 0, 7, 5, 'star'),
      { id: 'battery', type: 'battery', x: R.int(16, 20), y: 0 },
    ];
    if (sy) parts.push(plank('shelf', sx, sy, 6, 0));
    const c = cand(`pull-the-plug-${seed}`, 'electric', 'The big magnet holds the star while electricity flows through the socket. Pull the steel plug out with your magnet to switch it off! Then catch the star with the plank.', parts,
      [{ part: { type: 'magnet' }, count: 1, ids: ['magnet'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(sx - 8, sx + 10, sy + 3, sy + 13, [0], 2), hint: { x: sx, y: sy + 5, rot: 0 } },
        { slot: 1, space: space(ax - 2, gx, 4, ay - 6, [21, 22, 23]), hint: { x: ax + 4, y: 8, rot: 22 } },
      ], { maxRandom: 0.15, minNudge: 0.6, sample: 300 });
    c.links = [wire('w1', 'battery', 'bigMagnet', ['socket']), wire('w2', 'battery', 'magnet')];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 13.12 Blocked Beam: move the thing in the way, then aim the light =======================

const blockedBeam: Family = {
  id: 'blocked-beam', set: 'electric', count: 2, seed0: 291000,
  titles: ['Blocked Beam', 'Make Way for Sunshine'],
  lessons: [
    { word: 'Light blocked', text: 'Light can\'t go through a crate. When the mouse pushed the crate away, the light could shine through to the mirror.', quiz: { q: 'Why couldn\'t the light reach the mirror at first?', a: ['The crate blocked it', 'It was night', 'The mirror was asleep'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // A crate on a shelf sits in the sunbeam, right by the window. The mouse pushes it off the
    // shelf; the mirror turns the light down onto the sun panel, which runs the motor and conveyor.
    const h = R.int(15, 21), ys = h - 1.4; // the shelf's top is 1 cell under the beam
    const E = R.int(16, 20), cx = 8;
    const px = E + R.int(9, 11);
    const mx = px + R.int(7, 9);
    const ml = motorLine(R, mx);
    if (ml.end > 61) return null;
    const parts: PartDef[] = [
      win(1, h),
      plank('shelf', (2.4 + E) / 2, ys, E - 2.4, 0),
      plank('guard', 4.75, h + 1.7, 4.5, 0), // over the gap by the window: no room for a mirror there
      { id: 'crate', type: 'crate', x: cx, y: h + 0.05 },
      wall('kerb', E + 5.5, 0, 3),
      panel(px, 0),
      { id: 'battery', type: 'battery', x: mx - 3.5, y: 0 },
      ...ml.parts,
    ];
    const c = cand(`blocked-beam-${seed}`, 'electric', 'A crate is blocking the sunlight! Wind up the mouse to push it off the shelf, then turn the mirror to bounce the light onto the sun panel.', parts,
      [{ part: { type: 'mouse', dir: 1 }, count: 1 }, MIRROR_BIN],
      [
        { slot: 0, space: space(4, 5, h - 1, h - 1, [0], 1), hint: { x: 4, y: h - 1, rot: 0 } },
        { slot: 1, space: space(E + 2, px + 8, h - 6, h + 6, [9], 2), hint: { x: px, y: h, rot: 9 } },
      ], { maxRandom: 0.1, minNudge: 0.5, sample: 200 });
    c.links = [...ml.links, wire('w1', 'battery', 'motor', ['panel'])];
    c.wrong = [[{ slot: 0, x: 4, y: h - 1, rot: 0 }, { slot: 1, x: px, y: h, rot: 3 }]];
    return c;
  },
};

// ======================= 13.13 Chain of Sparks: one circuit switches on another =======================

const chainOfSparks: Family = {
  id: 'chain-of-sparks', set: 'electric', count: 2, seed0: 292000,
  titles: ['Chain of Sparks', 'Relay Race'],
  lessons: [
    { word: 'Electromagnet', text: 'An electromagnet is only a magnet while electricity flows through it. The first ball switched it on, and then it pulled the second ball into its socket.', quiz: { q: 'When does an electromagnet pull?', a: ['When electricity flows', 'Always', 'Never'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // Ball A (on the right) needs a plank into socket 1, which switches on the magnet. Ball B rolls
    // down the long track and jumps a gap. Under the gap is a funnel with socket 2 at its bottom: if
    // the magnet under it is on by then, it pulls B down the funnel into socket 2, and the bulb
    // lights. If not, B sails over the gap.
    const y1 = R.int(22, 27), gap = 4;
    const tc = R.int(9, 13), e1 = tc + 5.8, ey1 = y1 - 1.55; // track 1: centre (tc, y1), 12 long, 15° down
    const s2 = e1 + gap, sy2 = ey1 - 3;
    const e2 = s2 + 11.6, ey2 = sy2 - 11.6 * 0.2679;
    const dx = Math.round(e1 + gap / 2), dh = Math.round(ey1 - 5);
    const ah = R.int(9, 11), s1 = R.int(46, 50);
    const parts: PartDef[] = [
      plank('track1', tc, y1, 12, 23),
      plank('track2', (s2 + e2) / 2, (sy2 + ey2) / 2, 12, 23),
      steel('ballB', tc - 5, y1 + 1.34 + 0.45 + 0.65),
      plank('funnelL', dx - 2.4, dh + 3, 3.2, 21),
      plank('desk', dx, dh - 0.4, 6, 0),
      { id: 'socket2', type: 'socket', x: dx, y: dh },
      plank('shelfA', 59.5, ah, 9, 0),
      steel('ballA', 62, ah + 1, -3),
      { id: 'socket1', type: 'socket', x: s1, y: 0 },
      wall('backstop', s1 - 2, 0, 3),
      { id: 'battery', type: 'battery', x: R.int(3, 6), y: 0 },
      { id: 'bulb', type: 'bulb', x: R.int(10, 14), y: 0, need: true },
    ];
    const c = cand(`chain-of-sparks-${seed}`, 'electric', 'The low steel ball switches on the magnet when it lands in its socket. Then the magnet can pull the high ball into the other socket as it flies past, and light the bulb! Place the plank and the magnet.', parts,
      [{ part: { type: 'magnet' }, count: 1, ids: ['magnet'] }, { part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
      [
        { slot: 0, space: space(dx - 3, dx + 3, dh - 4, dh - 2, [0], 1), hint: { x: dx, y: dh - 2, rot: 0 } },
        { slot: 1, space: space(s1 + 2, 60, 3, ah - 2, [0, 1, 2, 3]), hint: { x: s1 + 7, y: ah - 5, rot: 2 } },
      ], { maxRandom: 0.1, minNudge: 0.6, sample: 300 });
    c.links = [wire('w1', 'battery', 'magnet', ['socket1']), wire('w2', 'battery', 'bulb', ['socket2'])];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= 13.14 Bright Idea: light → electricity → motion → light → wind =======================

const brightIdea: Family = {
  id: 'bright-idea', set: 'electric', count: 2, seed0: 293000,
  titles: ['Bright Idea', 'Power Station'],
  lessons: [
    { word: 'Energy changes', text: 'Energy keeps changing form: sunlight became electricity, electricity became movement, and movement turned the bulb on. It never disappears; it just changes.', quiz: { q: 'What happens to energy?', a: ['It changes form', 'It disappears', 'It gets heavier'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // Sunlight → mirror 1 (down) → mirror 2 (right, under the hanging wall) → the sun panel runs the
    // motor → the conveyor carries a steel ball and throws it off its end → the plank drops it into
    // the socket → the bulb lights → the bulb starts the fan → the fan blows the star balloon out
    // from under its roof → up into the goal.
    const h1 = R.int(28, 31), h2 = R.int(6, 8);
    const wx = R.int(19, 22), m1 = R.int(9, wx - 6);
    const cx = wx + R.int(4, 6), cy = R.int(14, 16), len = R.int(12, 14);
    const sx = cx + len + R.int(9, 10), dh = cy - 4;
    const fx = sx + R.int(4, 5), bx = fx + 4.5;
    if (bx + 5 > 62) return null;
    const parts: PartDef[] = [
      win(1, h1),
      wall('hanging', wx, 12, 24),
      panel(64, h2, 6),
      { id: 'motor', type: 'motor', x: cx - 2, y: MOTOR_Y },
      { id: 'conveyor', type: 'conveyor', x: cx, y: cy, len },
      steel('ballB', cx + 2, cy + 1.4),
      { id: 'battery', type: 'battery', x: cx + 3, y: 0 },
      plank('desk', sx + 0.5, dh, 5, 0),
      { id: 'socket', type: 'socket', x: sx, y: dh + 0.4 },
      wall('deskStop', sx + 2.6, dh + 0.4, 2.5),
      { id: 'bulb', type: 'bulb', x: cx + 7, y: 0 },
      { id: 'fan', type: 'fan', x: fx, y: 0, dir: 1, startBy: 'bulb' },
      plank('roof', bx, 4.6, 6, 0),
      { id: 'star', type: 'balloon', x: bx, y: 2.6, colour: R.int(0, 3) },
      goal(56, 26, 8, 10, 'star'),
    ];
    const c = cand(`bright-idea-${seed}`, 'electric', 'Sunlight runs the motor, the conveyor drops the steel ball in the socket, the bulb starts the fan, and the fan frees the balloon! Use two mirrors to get the light under the wall, and a plank to catch the ball.', parts,
      [{ part: { type: 'mirror', rot: 0 }, count: 2 }, { part: { type: 'plank', rot: 0, len: 8 }, count: 1 }],
      [
        { slot: 0, space: space(m1 - 6, wx - 3, h1 - 4, h1 + 3, [9], 2), hint: { x: m1, y: h1, rot: 9 } },
        { slot: 0, space: space(m1 - 6, wx - 3, h2 - 3, h2 + 6, [21], 2), hint: { x: m1, y: h2, rot: 21 } },
        { slot: 1, space: space(cx + len - 4, sx, dh + 1, cy, [22, 23, 0], 1), hint: { x: sx - 6, y: cy - 2, rot: 0 } },
      ], { maxRandom: 0.1, minNudge: 0.6, sample: 300 });
    c.links = [{ id: 'belt', type: 'belt', from: 'motor', to: 'conveyor' }, wire('w1', 'battery', 'motor', ['panel']), wire('w2', 'battery', 'bulb', ['socket'])];
    return c;
  },
};

export const ELECTRIC_FAMILIES: Family[] = [lightIt, conductor, motorRun, magnetGrab, sunbeam, eitherWay, series, periscope, shadowSwitch, magnetSorter, pullPlug, blockedBeam, chainOfSparks, brightIdea];
