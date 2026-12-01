// Puzzle families: each is a pattern (one idea, one lesson) that makes many different rooms.
// make(seed) builds a room and says where to search for the solution; judge.ts does the rest.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up. Planks are centred on (x, y).

import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import { flipDoor, type BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';

export type { Lesson } from '../../src/game/levels.ts';
import type { Lesson } from '../../src/game/levels.ts';
export interface Family {
  id: string;
  set: string;
  count: number;
  seed0: number;
  titles: string[];
  lessons: Lesson[];
  make(seed: number): Candidate | null;
}

// ---------- helpers ----------

export const plank = (id: string, x: number, y: number, len: number, rot = 0): PartDef => ({ id, type: 'plank', x, y, len, rot });
export const wall = (id: string, x: number, y0: number, len: number): PartDef => ({ id, type: 'plank', x, y: y0 + len / 2, len, rot: 6 });
export const goal = (x: number, y: number, w: number, h: number, target: string): PartDef => ({ id: 'goal', type: 'goal', x, y, w, h, target });
export const ROOM: SearchSpace = { x: [2, 62], y: [2, 34], rots: [0] };
export const space = (x0: number, x1: number, y0: number, y1: number, rots: number[], step = 2): SearchSpace => ({ x: [Math.max(0, x0), Math.min(64, x1)], y: [Math.max(0, y0), Math.min(36, y1)], rots, step });

/** Mirror a whole candidate left ↔ right (not for conveyors, hamsters or pulleys: they have a handedness). */
export function mirror(c: Candidate): Candidate {
  const fx = (x: number) => 64 - x;
  const fr = (r: number) => (24 - r) % 24;
  const parts = c.parts.map((p): PartDef => {
    switch (p.type) {
      case 'goal': case 'water': return { ...p, x: 64 - p.x - p.w };
      case 'plank': case 'pin': case 'bar': case 'paper': case 'log': return { ...p, x: fx(p.x), rot: fr(p.rot) };
      case 'plane': return { ...p, x: fx(p.x), dir: p.dir === 1 ? -1 : 1 };
      case 'seesaw': return { ...p, x: fx(p.x), pivot: p.len - p.pivot };
      case 'fan': return { ...p, x: fx(p.x), dir: p.dir === 1 ? -1 : 1 };
      case 'tree': return { ...p, x: fx(p.x), dir: p.dir === 1 ? -1 : 1 };
      case 'dominoes': return { ...p, x: 64 - p.x - (p.n - 1) };
      case 'ball': return { ...p, x: fx(p.x), vx: p.vx ? -p.vx : p.vx };
      case 'mouse': return { ...p, x: fx(p.x), dir: p.dir === 1 ? -1 : 1 };
      case 'flipflap': return { ...p, x: fx(p.x), rot: fr(p.rot), dir: p.dir === 1 ? -1 : 1 };
      case 'spring': return { ...p, x: fx(p.x), rot: fr(p.rot) };
      case 'winch': return { ...p, x: fx(p.x), dir: (p.dir ?? 1) === 1 ? -1 : 1 };
      case 'flapdoor': return { ...p, ...flipDoor(p, false), x: fx(p.x) };
      default: return { ...p, x: fx(p.x) };
    }
  });
  const bin = c.bin.map((s) => {
    const t = s.part;
    if (t.type === 'plank' || t.type === 'pin' || t.type === 'bar' || t.type === 'paper' || t.type === 'log') return { ...s, part: { ...t, rot: fr(t.rot) } };
    if (t.type === 'plane') return { ...s, part: { ...t, dir: (t.dir === 1 ? -1 : 1) as 1 | -1 } };
    if (t.type === 'seesaw') return { ...s, part: { ...t, pivot: t.len - t.pivot } };
    if (t.type === 'fan') return { ...s, part: { ...t, dir: (t.dir === 1 ? -1 : 1) as 1 | -1 } };
    if (t.type === 'mouse') return { ...s, part: { ...t, dir: (t.dir === 1 ? -1 : 1) as 1 | -1 } };
    if (t.type === 'flipflap') return { ...s, part: { ...t, rot: fr(t.rot), dir: (t.dir === 1 ? -1 : 1) as 1 | -1 } };
    if (t.type === 'spring') return { ...s, part: { ...t, rot: fr(t.rot) } };
    if (t.type === 'winch') return { ...s, part: { ...t, dir: ((t.dir ?? 1) === 1 ? -1 : 1) as 1 | -1 } };
    if (t.type === 'flapdoor') return { ...s, part: { ...t, ...flipDoor(t, false), x: t.x } };
    return s;
  });
  // planks etc. and springs store an absolute tilt; a flip flap a quarter turn (+24 if flipped);
  // everything else stores 0 or 12 (flipped from the bin), which mirroring leaves alone
  const rotOf = (type: string, r: number) => (type === 'plank' || type === 'pin' || type === 'bar' || type === 'paper' || type === 'log' || type === 'spring' ? fr(r)
    : type === 'flipflap' ? (r >= 24 ? 24 : 0) + fr(r % 24) : r);
  const search = c.search.map((s) => {
    const t = c.bin[s.slot].part;
    const type = t.type;
    // a row of dominoes is placed by its leftmost domino, so a mirrored row starts n-1 cells further left
    const w = type === 'dominoes' ? (t as { n: number }).n - 1 : 0;
    const xs: [number, number] = [fx(s.space.x[1]) - w, fx(s.space.x[0]) - w];
    return { ...s, space: { ...s.space, x: xs, rots: s.space.rots.map((r) => rotOf(type, r)) }, hint: s.hint && { x: fx(s.hint.x) - w, y: s.hint.y, rot: rotOf(type, s.hint.rot) } };
  });
  const wrong = c.wrong?.map((w) => w.map((p) => {
    const t = c.bin[p.slot].part;
    return { ...p, x: fx(p.x) - (t.type === 'dominoes' ? t.n - 1 : 0), rot: rotOf(t.type, p.rot) };
  }));
  return { ...c, parts, bin, search, wrong };
}

export function cand(id: string, set: string, goalText: string, parts: PartDef[], bin: BinSlot[], search: Candidate['search'], extra: Partial<Candidate> = {}): Candidate {
  return { id, set, title: '', goal: goalText, parts, links: [] as LinkDef[], bin, search, ...extra };
}

// ======================= The Workshop: ramps =======================

/** The hamster machine from "Wake Up, Hamster!": the conveyor carries the star crate to the goal. */
export function hamsterMachine(): { parts: PartDef[]; links: LinkDef[] } {
  return {
    parts: [
      { id: 'hamster', type: 'hamster', x: 36, y: 4, wakeBy: 'bowl' },
      { id: 'conveyor', type: 'conveyor', x: 42, y: 11, len: 17 },
      { id: 'star', type: 'crate', x: 46, y: 13, star: true },
      goal(58, 0, 6, 8, 'star'),
    ],
    links: [{ id: 'belt', type: 'belt', from: 'hamster', to: 'conveyor' }],
  };
}

/** Ball resting on the long end of a seesaw: where it sits (cells). */
export function catapultScene(R: ReturnType<typeof rng>) {
  const px = R.int(22, 34), len = R.pick([10, 11, 12]), pivot = 3; // long arm ≤ 9 cells, or it would reach the floor
  const arm = len - pivot; // long side to the right
  const bxx = px + arm - 2;
  // beam surface under the crate: pivot height 3 cells, tipped 15° down to the right
  const surf = 3 - (bxx - px) * 0.2588 / 0.9659 + 0.42;
  const by = Math.ceil(surf + 1.6);
  return { px, len, pivot, ball: { x: bxx, y: by } };
}

export function dominoShelf(R: ReturnType<typeof rng>) {
  const sh = R.int(8, 16);
  const x0 = R.int(14, 22), x1 = R.int(46, 54);
  const n = R.int(6, 9);
  const dx = R.int(x0 + 6, x1 - n - 4);
  const last = dx + n - 1;
  const starX = last + 2;
  const shelfEnd = starX + 0.5;
  return { sh, x0, shelfEnd, dx, n, last, starX };
}

export function pinsAbove(x0: number, x1: number): PartDef[] {
  const out: PartDef[] = [];
  for (let x = x0, i = 0; x <= x1; x += 3, i++) out.push({ id: `pin${i}`, type: 'pin', x, y: 36, rot: 12 });
  return out;
}
