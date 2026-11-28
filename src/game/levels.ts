// Puzzle levels. A level has fixed parts (already in the room), a parts bin the player
// drags from, and a known solution that CI runs to prove the level can be solved.
// Positions are grid cells (1 cell = 0.25 m), y up, room 64 × 36 cells.

import type { Level, LinkDef, PartDef } from '../sim/level.ts';
import { TEST_BENCH } from '../sim/level.ts';

type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** Parts a player can place from the bin: loose things and planks. */
export type Placeable = Extract<PartDef, { type: 'plank' | 'ball' | 'crate' | 'weight' | 'bowl' }>;
export type PartTemplate = DistOmit<Placeable, 'id' | 'x' | 'y' | 'movable'>;

export interface BinSlot {
  part: PartTemplate;
  count: number;
  /** Fixed ids for the placed copies, when other parts refer to them (a hamster's bowl). */
  ids?: string[];
}

/** One part the player has put in the room: copy n of bin slot `slot`. */
export interface Placement { slot: number; n: number; x: number; y: number; rot: number }

export interface LevelDef {
  id: string;
  title: string;
  /** What to do, in words a 6-year-old can follow. */
  goal: string;
  parts: PartDef[];
  links: LinkDef[];
  bin: BinSlot[];
  /** A placement that solves it (checked by tools/level-check.mjs). */
  solution: Omit<Placement, 'n'>[];
  /** Tempting answers that must NOT work, so the lesson stays true (also checked). */
  wrong?: Omit<Placement, 'n'>[][];
  /** Level set it belongs to (decides the music later). */
  set: string;
}

export function partId(level: LevelDef, slot: number, n: number): string {
  return level.bin[slot].ids?.[n] ?? `bin${slot}-${n}`;
}

export function placedPart(level: LevelDef, p: Placement): PartDef {
  const t = level.bin[p.slot].part;
  const d = { ...t, id: partId(level, p.slot, p.n), x: p.x, y: p.y, movable: true } as PartDef;
  if (d.type === 'plank') d.rot = p.rot;
  return d;
}

/** The physics level: fixed parts plus everything the player placed. */
export function assemble(level: LevelDef, placements: Placement[]): Level {
  return {
    name: level.title,
    parts: [...structuredClone(level.parts), ...placements.map((p) => placedPart(level, p))],
    links: structuredClone(level.links),
  };
}

/** The solution as placements (copy numbers assigned in order). */
export function solutionPlacements(level: LevelDef): Placement[] {
  const used = new Map<number, number>();
  return level.solution.map((s) => {
    const n = used.get(s.slot) ?? 0;
    used.set(s.slot, n + 1);
    return { ...s, n };
  });
}

// ---------- the levels ----------

const wall = (id: string, x: number, y: number, len: number): PartDef => ({ id, type: 'plank', x, y, rot: 6, len });
const shelf = (id: string, x: number, y: number, len: number, rot = 0): PartDef => ({ id, type: 'plank', x, y, rot, len });

export const LEVELS: LevelDef[] = [
  // ======================= The Workshop: ramps and balls =======================
  {
    id: 'roll-away',
    set: 'workshop',
    title: 'Roll Away',
    goal: 'Put the plank under the ball so it rolls over to the star.',
    parts: [
      { id: 'ball', type: 'ball', x: 8, y: 32, kind: 'bowling' },
      { id: 'goal', type: 'goal', x: 46, y: 0, w: 18, h: 8, target: 'ball' },
    ],
    links: [],
    bin: [{ part: { type: 'plank', rot: 22, len: 16 }, count: 1 }],
    solution: [{ slot: 0, x: 11, y: 20, rot: 22 }],
  },
  {
    id: 'zig-zag',
    set: 'workshop',
    title: 'Zig Zag',
    goal: 'The shelf is in the way! Use two planks to get the ball to the star.',
    parts: [
      { id: 'ball', type: 'ball', x: 6, y: 33, kind: 'bowling' },
      shelf('roof', 30, 22, 26),
      wall('pitwall', 50, 4, 8),
      { id: 'goal', type: 'goal', x: 51, y: 0, w: 13, h: 9, target: 'ball' },
    ],
    links: [],
    bin: [{ part: { type: 'plank', rot: 0, len: 14 }, count: 2 }],
    solution: [
      { slot: 0, x: 10, y: 27, rot: 22 },
      { slot: 0, x: 26, y: 14, rot: 22 },
    ],
  },
  {
    id: 'bounce-house',
    set: 'workshop',
    title: 'Bounce House',
    goal: 'Rubber balls bounce! Tilt a plank so the ball bounces over the wall.',
    parts: [
      { id: 'ball', type: 'ball', x: 10, y: 34, kind: 'rubber' },
      wall('wall', 30, 5, 10),
      { id: 'goal', type: 'goal', x: 32, y: 0, w: 32, h: 10, target: 'ball' },
    ],
    links: [],
    bin: [{ part: { type: 'plank', rot: 0, len: 8 }, count: 1 }],
    solution: [{ slot: 0, x: 8, y: 12, rot: 22 }],
  },
  {
    id: 'mind-the-gap',
    set: 'workshop',
    title: 'Mind the Gap',
    goal: 'Build a bridge so the bowling ball can roll across and knock the star off the shelf.',
    parts: [
      { id: 'ball', type: 'ball', x: 6, y: 33, kind: 'bowling' },
      shelf('slide', 12, 26, 16, 22),
      shelf('shelf', 48, 16, 24),
      { id: 'star', type: 'crate', x: 54, y: 18, star: true },
      { id: 'goal', type: 'goal', x: 58, y: 0, w: 6, h: 12, target: 'star' },
    ],
    links: [],
    bin: [{ part: { type: 'plank', rot: 0, len: 16 }, count: 1 }],
    solution: [{ slot: 0, x: 27, y: 19, rot: 23 }],
  },
  {
    id: 'pick-a-ball',
    set: 'workshop',
    title: 'Pick a Ball',
    goal: 'Which ball is strong enough to push the star off the end? Try them!',
    parts: [
      shelf('slide', 17, 21, 24, 23),
      shelf('shelf', 44, 17, 30),
      { id: 'star', type: 'crate', x: 50, y: 19, star: true },
      { id: 'goal', type: 'goal', x: 59, y: 0, w: 5, h: 14, target: 'star' },
    ],
    links: [],
    bin: [
      { part: { type: 'ball', kind: 'marble' }, count: 1 },
      { part: { type: 'ball', kind: 'rubber' }, count: 1 },
      { part: { type: 'ball', kind: 'bowling' }, count: 1 },
    ],
    solution: [{ slot: 2, x: 9, y: 30, rot: 0 }],
    wrong: [[{ slot: 0, x: 9, y: 30, rot: 0 }], [{ slot: 1, x: 9, y: 30, rot: 0 }]],
  },

  // ======================= Hamster House: wheels and belts =======================
  {
    id: 'wake-up',
    set: 'hamster',
    title: 'Wake Up, Hamster!',
    goal: 'Put the snack bowl where the ball will land. A snack wakes the hamster, and its wheel runs the belt!',
    parts: [
      { id: 'ball', type: 'ball', x: 20, y: 33, kind: 'rubber' },
      { id: 'hamster', type: 'hamster', x: 36, y: 4, wakeBy: 'bowl' },
      { id: 'conveyor', type: 'conveyor', x: 42, y: 11, len: 17 },
      { id: 'star', type: 'crate', x: 46, y: 13, star: true },
      { id: 'goal', type: 'goal', x: 58, y: 0, w: 6, h: 8, target: 'star' },
    ],
    links: [{ id: 'belt', type: 'belt', from: 'hamster', to: 'conveyor' }],
    bin: [{ part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
    solution: [{ slot: 0, x: 20, y: 0, rot: 0 }],
  },
  {
    id: 'snack-slide',
    set: 'hamster',
    title: 'Snack Slide',
    goal: 'The ball flies right over the bowl! Put a plank in the way so it drops in.',
    parts: [
      { id: 'ball', type: 'ball', x: 7, y: 34, kind: 'bowling' },
      shelf('slide', 12, 28, 16, 22),
      { id: 'bowl', type: 'bowl', x: 22, y: 0 },
      { id: 'hamster', type: 'hamster', x: 40, y: 4, wakeBy: 'bowl' },
      { id: 'conveyor', type: 'conveyor', x: 46, y: 11, len: 16 },
      { id: 'star', type: 'crate', x: 50, y: 13, star: true },
      { id: 'goal', type: 'goal', x: 58, y: 0, w: 6, h: 8, target: 'star' },
    ],
    links: [{ id: 'belt', type: 'belt', from: 'hamster', to: 'conveyor' }],
    bin: [{ part: { type: 'plank', rot: 0, len: 10 }, count: 1 }],
    solution: [{ slot: 0, x: 25, y: 20, rot: 6 }],
  },
  {
    id: 'hamster-express',
    set: 'hamster',
    title: 'Hamster Express',
    goal: 'Wake the hamster. Its conveyor carries the bowling ball. Build it a ramp to knock the star off!',
    parts: [
      { id: 'ball', type: 'ball', x: 4, y: 16, kind: 'rubber' },
      { id: 'hamster', type: 'hamster', x: 14, y: 4, wakeBy: 'bowl' },
      { id: 'conveyor', type: 'conveyor', x: 8, y: 26, len: 20 },
      { id: 'cargo', type: 'ball', x: 12, y: 29, kind: 'bowling' },
      shelf('shelf', 50, 12, 16),
      { id: 'star', type: 'crate', x: 52, y: 14, star: true },
      { id: 'goal', type: 'goal', x: 59, y: 0, w: 5, h: 9, target: 'star' },
    ],
    links: [{ id: 'belt', type: 'belt', from: 'hamster', to: 'conveyor' }],
    bin: [
      { part: { type: 'bowl' }, count: 1, ids: ['bowl'] },
      { part: { type: 'plank', rot: 0, len: 16 }, count: 1 },
    ],
    solution: [
      { slot: 0, x: 4, y: 0, rot: 0 },
      { slot: 1, x: 34, y: 20, rot: 23 },
    ],
  },

  // ======================= Up and Away: buttons, ropes, pulleys =======================
  {
    id: 'snip',
    set: 'pulleys',
    title: 'Snip!',
    goal: 'The button works the scissors! Drop something on it to cut the rope.',
    parts: [
      { id: 'button', type: 'button', x: 14, y: 0 },
      { id: 'hook', type: 'hook', x: 46, y: 33 },
      { id: 'star', type: 'crate', x: 46, y: 18, star: true },
      { id: 'goal', type: 'goal', x: 40, y: 0, w: 12, h: 8, target: 'star' },
    ],
    links: [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' }],
    bin: [
      { part: { type: 'ball', kind: 'marble' }, count: 1 },
      { part: { type: 'crate' }, count: 1 },
    ],
    solution: [{ slot: 1, x: 14, y: 8, rot: 0 }],
  },
  {
    id: 'up-we-go',
    set: 'pulleys',
    title: 'Up We Go',
    goal: 'Get the bowling ball rolling onto the button. The weight drops, and the pulley lifts the star up high!',
    parts: [
      { id: 'ball', type: 'ball', x: 6, y: 34, kind: 'bowling' },
      shelf('chute', 19, 4, 12, 23),
      { id: 'button', type: 'button', x: 28, y: 0 },
      wall('backstop', 31, 3, 6),
      { id: 'hookT', type: 'hook', x: 47, y: 34 },
      { id: 'pulley', type: 'pulley', x: 50, y: 32 },
      { id: 'weight', type: 'weight', x: 47, y: 22 },
      { id: 'star', type: 'crate', x: 53, y: 1, star: true },
      { id: 'goal', type: 'goal', x: 51, y: 18, w: 6, h: 8, target: 'star' },
    ],
    links: [
      { id: 'tether', type: 'rope', a: 'hookT', b: 'weight', cutBy: 'button' },
      { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'star' },
    ],
    bin: [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
    solution: [{ slot: 0, x: 8, y: 20, rot: 22 }],
  },
  {
    id: 'big-machine',
    set: 'pulleys',
    title: 'The Big Machine',
    goal: 'Everything at once! Ball, bowl, hamster, conveyor, button, pulley. Can you make the whole machine go?',
    parts: [
      { id: 'ball', type: 'ball', x: 5, y: 33, kind: 'rubber' },
      { id: 'hamster', type: 'hamster', x: 31, y: 23, wakeBy: 'bowl' },
      { id: 'conveyor', type: 'conveyor', x: 35, y: 16, len: 16 },
      { id: 'gear', type: 'gear', x: 35, y: 14 },
      { id: 'crate', type: 'crate', x: 38, y: 18 },
      { id: 'backstop', type: 'plank', x: 53, y: 9, rot: 6, len: 18 },
      { id: 'button', type: 'button', x: 51, y: 0 },
      { id: 'hookT', type: 'hook', x: 55, y: 34 },
      { id: 'pulley', type: 'pulley', x: 58, y: 32 },
      { id: 'weight', type: 'weight', x: 55, y: 22 },
      { id: 'star', type: 'crate', x: 60, y: 1, star: true },
      { id: 'goal', type: 'goal', x: 58, y: 18, w: 5, h: 7, target: 'star' },
    ],
    links: [
      { id: 'belt1', type: 'belt', from: 'hamster', to: 'conveyor' },
      { id: 'mesh1', type: 'mesh', from: 'conveyor', to: 'gear' },
      { id: 'tether', type: 'rope', a: 'hookT', b: 'weight', cutBy: 'button' },
      { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'star' },
    ],
    bin: [
      { part: { type: 'plank', rot: 0, len: 13 }, count: 1 },
      { part: { type: 'bowl' }, count: 1, ids: ['bowl'] },
    ],
    solution: [
      { slot: 0, x: 10, y: 29, rot: 23 },
      { slot: 1, x: 22, y: 20, rot: 0 },
    ],
  },
];

/** The engineering test bench as a level: everything fixed, the original movable parts draggable. */
export const BENCH_LEVEL: LevelDef = {
  id: 'bench',
  set: 'workshop',
  title: 'Test bench',
  goal: 'Drag the outlined parts. Tap one to tilt it. Then press Go.',
  parts: structuredClone(TEST_BENCH.parts),
  links: structuredClone(TEST_BENCH.links),
  bin: [],
  solution: [],
};
