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
