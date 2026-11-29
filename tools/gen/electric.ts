// Spark Factory: puzzle families with batteries, wires, bulbs, sockets, motors and electromagnets.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up.

import type { LinkDef, PartDef } from '../../src/sim/level.ts';
import { rng, type Candidate } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

const MOTOR_Y = 1.2; // a motor's axle sits 1.2 cells above whatever its feet stand on
const wire = (id: string, from: string, to: string, via: string[] = []): LinkDef => ({ id, type: 'wire', from, to, via });

const lightIt: Family = {
  id: 'light-it', set: 'electric', count: 6, seed0: 40000,
  titles: ['Light It Up', 'Close the Gap', 'Let There Be Light', 'Spark!', 'Bright Idea', 'Switch On', 'Glow'],
  lessons: [
    { word: 'Circuit', text: 'Electricity only flows round a complete loop, called a circuit. The steel ball closed the gap, so the bulb lit up!' },
    { word: 'Electricity', text: 'Electricity flows out of the battery, along the wires, through the bulb, and back again. Any gap stops it.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 8), by = R.int(29, 33);
    const sx = R.int(22, 44);
    const batX = R.int(52, 58), bulbX = R.int(sx + 6, Math.min(sx + 14, 48));
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'steel' },
      { id: 'socket', type: 'socket', x: sx, y: 0 },
      { id: 'battery', type: 'battery', x: batX, y: 0 },
      { id: 'bulb', type: 'bulb', x: bulbX, y: 0, need: true },
    ];
    if (R.chance(0.6)) parts.push(wall('backstop', sx + 2, 0, 3));
    const c = cand(`light-it-${seed}`, 'electric', 'The bulb needs a complete circuit. Roll the steel ball into the socket to close the gap!', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
      [{ slot: 0, space: space(2, sx, 3, by - 3, [20, 21, 22, 23, 1]) }]);
    c.links = [wire('w1', 'battery', 'bulb', ['socket'])];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const conductor: Family = {
  id: 'conductor', set: 'electric', count: 6, seed0: 40500,
  titles: ['Metal Detector', 'Which One Conducts?', 'Steel Deal', 'Conductor', 'Make the Connection', 'Bulb Test', 'Pick the Metal'],
  lessons: [
    { word: 'Conductors', text: 'Metals like steel let electricity flow through them. They\'re called conductors. Glass and rubber don\'t, so they\'re called insulators.' },
    { word: 'Insulators', text: 'Wires are metal inside and wrapped in plastic outside, so the electricity stays in the wire where it belongs.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sx = R.int(16, 40), sh = R.chance(0.5) ? 0 : R.int(6, 12);
    const parts: PartDef[] = [
      { id: 'socket', type: 'socket', x: sx, y: sh ? sh + 0.4 : 0 },
      { id: 'battery', type: 'battery', x: R.int(52, 58), y: 0 },
      { id: 'bulb', type: 'bulb', x: R.int(44, 50), y: 0, need: true },
    ];
    if (sh) parts.push(plank('stand', sx, sh, 6, 0));
    const c = cand(`conductor-${seed}`, 'electric', 'Only one of these balls will let electricity through. Drop it on the socket to light the bulb!', parts,
      [{ part: { type: 'ball', kind: 'steel' }, count: 1 }, { part: { type: 'ball', kind: 'marble' }, count: 1 }, { part: { type: 'ball', kind: 'rubber' }, count: 1 }],
      [{ slot: 0, space: space(sx - 2, sx + 2, sh + 4, 30, [0], 1) }], { maxRandom: 0.8 });
    c.links = [wire('w1', 'battery', 'bulb', ['socket'])];
    (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [0, 1];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

/** A motor belted to a conveyor carrying the star crate to a goal at its right end. */
function motorLine(R: ReturnType<typeof rng>, mx: number) {
  const cx = mx + R.int(4, 8), cy = R.int(8, 14), len = R.int(14, 18);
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
  id: 'motor-run', set: 'electric', count: 5, seed0: 41000,
  titles: ['Motor Mouth', 'Power Up', 'Vroom', 'Spin Up', 'Electric Belt'],
  lessons: [
    { word: 'Motor', text: 'A motor turns electricity into spinning. Close the circuit, and round it goes!' },
    { word: 'Switch', text: 'The button was a switch. Pressing it closed the circuit, so electricity could reach the motor.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 7), by = R.int(29, 33);
    const btx = R.int(14, 20);
    const batX = R.int(btx + 7, btx + 10);
    const mx = R.int(batX + 6, 36);
    const ml = motorLine(R, mx);
    if (ml.end > 58) return null;
    const c = cand(`motor-run-${seed}`, 'electric', 'The button switches on the motor. Roll the ball onto the button to run the conveyor!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'battery', type: 'battery', x: batX, y: 0 },
      ...ml.parts,
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14]) }, count: 1 }],
    [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }]);
    c.links = [...ml.links, wire('w1', 'battery', 'motor', ['button'])];
    return c;
  },
};

const magnetGrab: Family = {
  id: 'magnet-grab', set: 'electric', count: 6, seed0: 41500,
  titles: ['Magnetic!', 'Pull It In', 'Iron Grip', 'Attraction', 'Steel Catcher', 'The Pull', 'Sticky Situation'],
  lessons: [
    { word: 'Electromagnet', text: 'When electricity flows through the coil of wire, the iron inside turns into a magnet. That\'s an electromagnet!' },
    { word: 'Magnetism', text: 'Magnets pull on iron and steel, even through the air. They don\'t pull on wood, rubber or glass.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(16, 26), sl = R.int(8, 14);
    const gx = sl + R.int(10, 16), gw = R.int(6, 9), wh = R.int(3, 6);
    if (gx + gw > 60) return null;
    const c = cand(`magnet-grab-${seed}`, 'electric', 'The steel ball will fall short! Put the electromagnet where it will pull the ball into the star.', [
      plank('shelf', sl / 2, sh, sl, 0),
      { id: 'star', type: 'ball', x: 2, y: sh + 1, kind: 'steel', vx: R.pick([1.5, 2]) },
      wall('wall', gx - 0.5, 0, wh),
      goal(gx, 0, gw, 8, 'star'),
      { id: 'battery', type: 'battery', x: R.int(gx + gw + 2, 61), y: 0 },
    ], [{ part: { type: 'magnet' }, count: 1, ids: ['magnet'] }],
    [{ slot: 0, space: space(sl, 60, 2, 30, [0]) }], { maxRandom: 0.3 });
    c.links = [wire('w1', 'battery', 'magnet')];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const grandSpark: Family = {
  id: 'grand-spark', set: 'electric', count: 5, seed0: 42000,
  titles: ['Spark Plug', 'Power Station', 'Live Wire', 'The Generator', 'Full Circuit', 'Electric Avenue'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, socket, circuit, motor, belt, conveyor! Electricity carried the push all the way across the room.' },
    { word: 'Circuit', text: 'Electricity only flows round a complete loop, called a circuit. The steel ball closed the gap, so the bulb lit up!' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 7), by = R.int(29, 33);
    const batX = R.int(20, 26);
    const mx = R.int(batX + 6, 34);
    const ml = motorLine(R, mx);
    if (ml.end > 58) return null;
    const c = cand(`grand-spark-${seed}`, 'electric', 'Two jobs: put the socket where the steel ball will land, and steer the ball there. Then the motor will run!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'steel' },
      { id: 'battery', type: 'battery', x: batX, y: 0 },
      ...ml.parts,
    ], [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }, { part: { type: 'socket' }, count: 1, ids: ['socket'] }],
    [
      { slot: 0, space: space(2, batX - 2, 3, by - 3, [20, 21, 22, 23]), hint: { x: bx + 4, y: by - 8, rot: 22 } },
      { slot: 1, space: space(4, batX - 3, 0, 0, [0], 1), hint: { x: bx + 10, y: 0, rot: 0 } },
    ], { maxRandom: 0.1, sample: 2000 });
    c.links = [...ml.links, wire('w1', 'battery', 'motor', ['socket'])];
    return c;
  },
};

const series: Family = {
  id: 'series', set: 'electric', count: 5, seed0: 42500,
  titles: ['Two Switches', 'Both or Nothing', 'In a Row', 'Double Trouble', 'Series Circuit'],
  lessons: [
    { word: 'Series circuit', text: 'When switches are in a row on one wire, every one must be closed for electricity to flow. That\'s called a series circuit.' },
    { word: 'Circuit', text: 'Electricity flows out of the battery, along the wires, through the bulb, and back again. Any gap stops it.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh1 = R.int(26, 30), sh2 = R.int(14, 19), sl = R.int(6, 10);
    const s1 = R.int(sl + 10, 30), s2 = R.int(s1 + 8, 46);
    const c = cand(`series-${seed}`, 'electric', 'This bulb has two sockets in a row. Steer both steel balls into the sockets to light it!', [
      plank('shelf1', sl / 2, sh1, sl, 0),
      plank('shelf2', sl / 2, sh2, sl, 0),
      { id: 'ball1', type: 'ball', x: 2, y: sh1 + 1, kind: 'steel', vx: 1.8 },
      { id: 'ball2', type: 'ball', x: 2, y: sh2 + 1, kind: 'steel', vx: 1.8 },
      { id: 'socket1', type: 'socket', x: s1, y: 0 },
      { id: 'socket2', type: 'socket', x: s2, y: 0 },
      { id: 'battery', type: 'battery', x: R.int(56, 60), y: 0 },
      { id: 'bulb', type: 'bulb', x: R.int(s2 + 5, 52), y: 0, need: true },
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12]) }, count: 2 }],
    [
      { slot: 0, space: space(sl, s2 + 2, sh2 + 2, sh1 - 2, [20, 21, 22, 23]), hint: { x: sl + 6, y: sh1 - 5, rot: 22 } },
      { slot: 0, space: space(sl, s2 + 2, 3, sh2 - 2, [20, 21, 22, 23]), hint: { x: sl + 6, y: sh2 - 5, rot: 22 } },
    ], { maxRandom: 0.1, sample: 2000 });
    c.links = [wire('w1', 'battery', 'bulb', ['socket1', 'socket2'])];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const ELECTRIC_FAMILIES: Family[] = [lightIt, conductor, motorRun, magnetGrab, grandSpark, series];
