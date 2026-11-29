// Judges a generated puzzle: finds where its parts-box pieces need to go (a search over the room),
// then checks it is fair the same way tools/level-check.mjs does (not pre-solved, wrong answers fail,
// the solution is forgiving), and that it isn't trivial (most random placements must fail).

/* eslint-disable @typescript-eslint/no-explicit-any */
import { Sim } from '../../src/sim/sim.ts';
import { assemble, placedPart, solutionPlacements, type LevelDef, type Placement } from '../../src/game/levels.ts';
import { overlapping } from '../../src/sim/placement.ts';

/** Where to look for one bin part: cells and rotations (rotations are 12 = flipped for seesaws and fans). */
export interface SearchSpace { x: [number, number]; y: [number, number]; rots: number[]; step?: number }

export interface Candidate extends Omit<LevelDef, 'solution'> {
  /** One search space per placed piece (in order of solution entries: slot per piece). */
  search: { slot: number; space: SearchSpace; hint?: { x: number; y: number; rot: number } }[];
  /** Easy levels may be easy: max share of random placements that may solve it. */
  maxRandom?: number;
  /** Share of one-cell nudges that must still work (dominoes need exact spacing, so they allow less). */
  minNudge?: number;
  /** Multi-piece puzzles: random whole layouts to try before the piece-by-piece search. */
  sample?: number;
  /** Placement grid in cells (blocks snap to 2): nudges and random spots use it. */
  grid?: number;
}

export interface Verdict {
  ok: boolean;
  reason?: string;
  level?: LevelDef;
  stats?: { solveTick: number; nudge: number; random: number; region: number; runs: number };
}

const MAX_SECONDS = 20;

export function run(b2: any, level: LevelDef, placements: Placement[], seconds = MAX_SECONDS): { success: boolean; tick: number } {
  const sim = new Sim(b2, assemble(level, placements));
  let still = 0;
  const max = seconds * 60;
  for (let i = 0; i < max && !sim.success; i++) {
    sim.step();
    // Everything at rest for a second: nothing more will happen.
    if (i > 60) {
      still = sim.maxSpeed() < 0.02 && !sim.busy() ? still + 1 : 0;
      if (still > 60) break;
    }
  }
  const out = { success: sim.success, tick: sim.successTick };
  sim.destroy();
  return out;
}

function fits(level: LevelDef, pl: Placement[]): boolean {
  const L = assemble(level, pl);
  for (const p of pl) {
    const d = placedPart(level, p);
    if (overlapping(L, L.parts.find((q) => q.id === d.id)!).length) return false;
  }
  return true;
}

function withN(pieces: { slot: number; x: number; y: number; rot: number }[]): Placement[] {
  const used = new Map<number, number>();
  return pieces.map((p) => {
    const n = used.get(p.slot) ?? 0;
    used.set(p.slot, n + 1);
    return { ...p, n };
  });
}

/** A small deterministic random generator (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    chance: (p: number) => next() < p,
  };
}

export function judge(b2: any, c: Candidate): Verdict {
  let runs = 0;
  const level: LevelDef = { ...c, solution: [] } as LevelDef;
  delete (level as any).search;
  delete (level as any).maxRandom;
  delete (level as any).minNudge;
  delete (level as any).sample;
  delete (level as any).grid;
  const G = c.grid ?? 1;
  const snap = (v: number) => (G === 1 ? v : G * Math.round((v - 1) / G) + 1);
  const tryRun = (pl: Placement[], s = MAX_SECONDS) => { runs++; return run(b2, level, pl, s); };

  // Fixed parts must not overlap each other or leave the room.
  const L0 = assemble(level, []);
  for (const d of level.parts) {
    const o = overlapping(L0, d).filter((id) => id === 'room' || level.parts.some((q) => q.id === id));
    if (o.length) return { ok: false, reason: `fixed ${d.id} overlaps ${o.join(',')}` };
  }
  if (tryRun([]).success) return { ok: false, reason: 'solves itself' };

  // Search: each piece over its space (coarse grid), the others held at their current guess.
  const pieces = c.search.map((s) => ({ slot: s.slot, x: s.hint?.x ?? Math.round((s.space.x[0] + s.space.x[1]) / 2), y: s.hint?.y ?? Math.round((s.space.y[0] + s.space.y[1]) / 2), rot: s.hint?.rot ?? s.space.rots[0] }));
  // Multi-piece puzzles: sample whole layouts at random until one works, and search from there
  // (searching one piece at a time from a guess fails when no piece works alone).
  if (c.sample && pieces.length > 1) {
    const S = rng(c.id.length * 104729 + c.id.charCodeAt(c.id.length - 1));
    for (let t = 0; t < c.sample; t++) {
      const trial = c.search.map((s, i) => ({ slot: pieces[i].slot, x: snap(S.int(s.space.x[0], s.space.x[1])), y: snap(S.int(s.space.y[0], s.space.y[1])), rot: S.pick(s.space.rots) }));
      const pl = withN(trial);
      if (!fits(level, pl)) continue;
      if (tryRun(pl).success) { trial.forEach((p, i) => { pieces[i] = p; }); break; }
    }
  }
  let solvedMap: Map<string, boolean> | null = null;
  const rounds = pieces.length === 1 ? 1 : 2;
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < pieces.length; i++) {
      const sp = c.search[i].space, step = sp.step ?? 2;
      const map = new Map<string, boolean>();
      let best: { x: number; y: number; rot: number; score: number } | null = null;
      for (const rot of sp.rots) {
        for (let x = sp.x[0]; x <= sp.x[1]; x += step) {
          for (let y = sp.y[0]; y <= sp.y[1]; y += step) {
            const trial = pieces.map((p, j) => (j === i ? { ...p, x, y, rot } : p));
            const pl = withN(trial);
            if (!fits(level, pl)) continue;
            const ok = tryRun(pl).success;
            map.set(`${x},${y},${rot}`, ok);
          }
        }
      }
      // Best = a solving spot with the most solving neighbours (the middle of a big region).
      for (const [k, ok] of map) {
        if (!ok) continue;
        const [x, y, rot] = k.split(',').map(Number);
        let score = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          if (map.get(`${x + dx * step},${y + dy * step},${rot}`)) score++;
        }
        if (!best || score > best.score) best = { x, y, rot, score };
      }
      if (!best) {
        if (round === rounds - 1 || pieces.length === 1) return { ok: false, reason: `no spot solves piece ${i}`, stats: { solveTick: 0, nudge: 0, random: 0, region: 0, runs } };
        continue;
      }
      // Refine on the fine grid around it: the cell whose one-cell nudges all still work.
      const fine = new Map<string, boolean>();
      const at = (x: number, y: number) => {
        const k = `${x},${y}`;
        if (!fine.has(k)) {
          const trial = pieces.map((p, j) => (j === i ? { ...p, x, y, rot: best!.rot } : p));
          const pl = withN(trial);
          fine.set(k, fits(level, pl) && tryRun(pl).success);
        }
        return fine.get(k)!;
      };
      let pick = { x: best.x, y: best.y, score: -1 };
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const x = best.x + dx * G, y = best.y + dy * G;
          // stay inside the search space (a domino row must stay on its shelf)
          if (x < sp.x[0] || x > sp.x[1] || y < sp.y[0] || y > sp.y[1]) continue;
          if (!at(x, y)) continue;
          let sc = 0;
          for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (at(x + ex * G, y + ey * G)) sc++;
          if (sc > pick.score) pick = { x, y, score: sc };
          if (sc === 8) break;
        }
        if (pick.score === 8) break;
      }
      pieces[i] = { ...pieces[i], x: pick.x, y: pick.y, rot: best.rot };
      if (pieces.length === 1) solvedMap = map;
    }
  }
  const sol = withN(pieces);
  const solved = tryRun(sol);
  if (!solved.success) return { ok: false, reason: 'search result does not solve', stats: { solveTick: 0, nudge: 0, random: 0, region: 0, runs } };

  // Every piece must be needed: take any one away and it must fail.
  if (pieces.length > 1) {
    for (let i = 0; i < pieces.length; i++) {
      if (tryRun(withN(pieces.filter((_, j) => j !== i))).success) return { ok: false, reason: `piece ${i} is not needed` };
    }
  }
  // Wrong answers must fail. wrongSwap [a, b]: the same spot with bin slot b instead of a (the lesson is in the choice).
  const wrong = [...(c.wrong ?? [])];
  const swap = (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap;
  if (swap) wrong.push(pieces.map((p) => (p.slot === swap[0] ? { ...p, slot: swap[1] } : p)));
  for (const w of wrong) if (tryRun(withN(w)).success) return { ok: false, reason: 'a wrong answer works' };

  // Forgiveness: one-cell nudges of each piece (same as level-check).
  let ok = 0, tried = 0;
  for (let i = 0; i < sol.length; i++) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const moved = sol.map((p, j) => (j === i ? { ...p, x: p.x + dx * G, y: p.y + dy * G } : p));
      if (!fits(level, moved)) continue;
      tried++;
      if (tryRun(moved).success) ok++;
    }
  }
  const nudge = tried ? ok / tried : 1;
  if (nudge < (c.minNudge ?? 0.75)) return { ok: false, reason: `fiddly (${Math.round(nudge * 100)}% of nudges work)` };

  // Not trivial: drop the pieces at random spots (within their search spaces).
  const R = rng(c.id.length * 7919 + 17);
  let rTried = 0, rOk = 0;
  for (let t = 0; t < 40 && rTried < 20; t++) {
    const trial = c.search.map((s, i) => ({ slot: pieces[i].slot, x: snap(R.int(s.space.x[0], s.space.x[1])), y: snap(R.int(s.space.y[0], s.space.y[1])), rot: R.pick(s.space.rots) }));
    const pl = withN(trial);
    if (!fits(level, pl)) continue;
    rTried++;
    if (tryRun(pl).success) rOk++;
  }
  const random = rTried ? rOk / rTried : 0;
  if (random > (c.maxRandom ?? 0.35)) return { ok: false, reason: `too easy (${Math.round(random * 100)}% of random spots work)` };

  let region = 0;
  if (solvedMap) for (const v of solvedMap.values()) if (v) region++;
  level.solution = pieces.map((p) => ({ slot: p.slot, x: p.x, y: p.y, rot: p.rot }));
  level.wrong = wrong.length ? wrong.map((w) => w.map((p) => ({ slot: p.slot, x: p.x, y: p.y, rot: p.rot }))) : undefined;
  delete (level as any).wrongSwap;
  void solutionPlacements;
  return { ok: true, level, stats: { solveTick: solved.tick, nudge, random, region, runs } };
}
