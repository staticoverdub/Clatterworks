// Puzzle levels. A level has fixed parts (already in the room), a parts bin the player
// drags from, and a known solution that CI runs to prove the level can be solved.
// Positions are grid cells (1 cell = 0.25 m), y up, room 64 × 36 cells.

import type { Level, LinkDef, PartDef } from '../sim/level.ts';
import { TEST_BENCH } from '../sim/level.ts';
import { defaultSwing, TIMER } from '../sim/geometry.ts';
import { normRot, rotCos } from '../sim/rot.ts';
import { GENERATED } from './levels-gen.ts';

type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** Parts a player can place from the bin: loose things and planks. */
export type Placeable = Extract<PartDef, { type: 'plank' | 'ball' | 'crate' | 'weight' | 'bowl' | 'seesaw' | 'dominoes' | 'balloon' | 'pin' | 'fan' | 'raft' | 'duck' | 'spout' | 'waterwheel' | 'bell' | 'drum' | 'bar' | 'motor' | 'magnet' | 'socket' | 'mushroom' | 'leaf' | 'apple' | 'pot' | 'plane' | 'pinwheel' | 'vent' | 'cart' | 'candle' | 'paper' | 'log' | 'rocket' | 'block' | 'keg' | 'minecart' | 'button' | 'flapdoor' | 'winch' | 'pail' | 'timer' | 'waterballoon' | 'mirror' | 'magnifier' | 'lantern' }> | ClockworkPlaceable;
/**
 * The clockwork toys. How the player sets them (Placement.rot):
 * - Flip Flap: rot 0, 6, 12 or 18 is its quarter turn (⟲ ⟳); add 24 when it's flipped (⇆) from how
 *   the bin gives it, i.e. opening the other way. So rot 30 = a quarter turn, flipped.
 * - Pop-Up Spring: tilts in 15° steps from −90° to +90° (rot 18…23, 0…6), like a plank. How hard
 *   it throws (1, 2 or 3 coils) comes with the bin slot: give the bin a template per strength.
 * - Wind-up Mouse: only flips, like a fan (rot 12 = facing the other way from the bin).
 */
type ClockworkPlaceable = Extract<PartDef, { type: 'flipflap' | 'spring' | 'mouse' }>;
export type PartTemplate = DistOmit<Placeable, 'id' | 'x' | 'y' | 'movable'>;

export interface BinSlot {
  part: PartTemplate;
  count: number;
  /**
   * Fixed ids for the placed copies, when other parts or links refer to them: a hamster's bowl, a
   * button a fan starts by, a balloon or pail tied by a rope, a pinwheel or motor belted to a winch…
   */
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
  /** Level set it belongs to (decides the music). */
  set: string;
  /** The science idea the puzzle shows, read out on the win card. */
  lesson?: Lesson;
}

export interface Lesson {
  word: string;
  text: string;
  /** One question about it, answered before the puzzle counts. a[0] is right (buttons are shuffled). */
  quiz?: { q: string; a: string[] };
}

/** Deterministic answer order for a question (so the narrator's recording matches the buttons). */
export function quizOrder(n: number, key: string): number[] {
  let h = 0;
  for (const ch of key) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  const order = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const j = h % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** What the narrator says for a question: the question, then the answers in button order. */
export function quizScript(l: Lesson): string {
  const qz = l.quiz!;
  const a = quizOrder(qz.a.length, quizKey(l)).map((i) => qz.a[i]);
  const tidy = (t: string) => t.replace(/[.!?]+$/, '');
  const last = tidy(a[a.length - 1]);
  const lower = /^[A-Z][a-z]/.test(last) && !/^I\b/.test(last) ? last[0].toLowerCase() + last.slice(1) : last;
  // a question ending "called a…" runs straight into its answers
  return `${qz.q}${/…$/.test(qz.q) ? '' : ' Is it…'} ${a.slice(0, -1).map(tidy).join('? ')}? Or ${lower}?`;
}

/** The narrator file for a lesson's question (question, then the answers in button order). */
export function quizKey(l: Lesson): string {
  return `quiz-${lessonKey(l).slice(7)}`;
}

/** The narrator file for a lesson: many puzzles share a lesson, so it's keyed by the words. */
export function lessonKey(l: Lesson): string {
  let h = 0x811c9dc5;
  for (const ch of l.text) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return `lesson-${h.toString(16).padStart(8, '0')}`;
}

export function partId(level: LevelDef, slot: number, n: number): string {
  return level.bin[slot].ids?.[n] ?? `bin${slot}-${n}`;
}

export function placedPart(level: LevelDef, p: Placement): PartDef {
  const t = level.bin[p.slot].part;
  const d = { ...t, id: partId(level, p.slot, p.n), x: p.x, y: p.y, movable: true } as PartDef;
  if (d.type === 'plank' || d.type === 'pin' || d.type === 'bar' || d.type === 'paper' || d.type === 'log') d.rot = p.rot;
  // Seesaws and fans only flip: rot 12 (half a turn) means the mirror image.
  if (d.type === 'seesaw' && p.rot === 12) d.pivot = d.len - d.pivot;
  if ((d.type === 'fan' || d.type === 'plane') && p.rot === 12) d.dir = d.dir === 1 ? -1 : 1;
  if (d.type === 'winch' && p.rot === 12) d.dir = d.dir === -1 ? 1 : -1;
  if (d.type === 'flapdoor' && p.rot === 12) Object.assign(d, flipDoor(d, false));
  // Clockwork toys (see ClockworkPlaceable)
  if (d.type === 'spring') d.rot = p.rot;
  if (d.type === 'mouse' && p.rot === 12) d.dir = d.dir === 1 ? -1 : 1;
  if (d.type === 'flipflap') {
    d.rot = p.rot % 24;
    if (p.rot >= 24) d.dir = d.dir === 1 ? -1 : 1;
  }
  if (d.type === 'mirror' || d.type === 'magnifier') d.rot = p.rot;
  if (d.type === 'timer') d.secs = timerSecs(d.secs, p.rot);
  return d;
}

/** A sand timer's setting after `taps` taps from `secs` (2 → 4 → 6 → 8 → 2…). */
export function timerSecs(secs: number, taps: number): number {
  const i = TIMER.steps.indexOf(secs);
  return TIMER.steps[(((i < 0 ? 0 : i) + taps) % TIMER.steps.length + TIMER.steps.length) % TIMER.steps.length];
}

/**
 * A flap door's mirror image: hinged at the other end, opening the other way. The panel stays
 * where it is when it lies flat (`shift`: move the hinge to the other end); an upright door
 * just opens the other way.
 */
export function flipDoor(d: Extract<PartDef, { type: 'flapdoor' }>, shift = true): { x: number; rot: number; swing: 1 | -1 } {
  const swing = d.swing ?? defaultSwing(d.rot);
  return { x: shift ? d.x + Math.round(d.len * rotCos(d.rot)) : d.x, rot: normRot(12 - d.rot), swing: swing === 1 ? -1 : 1 };
}

/** How a placed part is stored: its rotation, or 12 for a flipped seesaw or fan. */
export function placementRot(level: LevelDef, slot: number, d: PartDef): number {
  const t = level.bin[slot].part;
  if (d.type === 'plank' || d.type === 'pin' || d.type === 'bar' || d.type === 'paper' || d.type === 'log') return d.rot;
  if (d.type === 'seesaw' && t.type === 'seesaw') return d.pivot !== t.pivot ? 12 : 0;
  if (d.type === 'fan' && t.type === 'fan') return d.dir !== t.dir ? 12 : 0;
  if (d.type === 'plane' && t.type === 'plane') return d.dir !== t.dir ? 12 : 0;
  if (d.type === 'winch' && t.type === 'winch') return (d.dir ?? 1) !== (t.dir ?? 1) ? 12 : 0;
  if (d.type === 'flapdoor' && t.type === 'flapdoor') return d.rot !== t.rot || (d.swing ?? defaultSwing(d.rot)) !== (t.swing ?? defaultSwing(t.rot)) ? 12 : 0;
  if (d.type === 'spring') return d.rot;
  if (d.type === 'mouse' && t.type === 'mouse') return d.dir !== t.dir ? 12 : 0;
  if (d.type === 'flipflap' && t.type === 'flipflap') return d.rot + (d.dir !== t.dir ? 24 : 0);
  if (d.type === 'mirror' || d.type === 'magnifier') return d.rot;
  if (d.type === 'timer' && t.type === 'timer') {
    const n = TIMER.steps.length;
    return (((TIMER.steps.indexOf(d.secs) - Math.max(0, TIMER.steps.indexOf(t.secs))) % n) + n) % n; // taps from the bin's setting
  }
  return 0;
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

const HANDMADE: LevelDef[] = [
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

// What each hand-made puzzle shows. Short, true, and said the way you'd say it to a six-year-old.
const HANDMADE_LESSONS: Record<string, Lesson> = {
  'roll-away': { word: 'Gravity', text: 'Gravity pulls everything down. A ramp turns that falling into rolling, and sends the ball sideways, right where you want it.', quiz: { q: 'Which way does gravity pull things?', a: ['Down', 'Up', 'Sideways'] } },
  'zig-zag': { word: 'Changing direction', text: 'A moving ball keeps going the same way until something pushes it a new way. Each ramp gave it a push and turned it around.', quiz: { q: 'What made the ball change direction?', a: ['A push from each ramp', 'It got tired', 'The wind'] } },
  'bounce-house': { word: 'Bounce', text: 'When the rubber ball hit the plank, it squashed like a spring, then sprang back. That stored-up squish is what bounced it over the wall.', quiz: { q: 'Why did the rubber ball bounce so high?', a: ['It squashed like a spring', 'It was very heavy', 'It was painted red'] } },
  'mind-the-gap': { word: 'Momentum', text: 'Whoosh! The ball was going so fast it flew right over the gap. A moving thing wants to keep on moving. That\'s called momentum.', quiz: { q: 'A moving thing wants to keep on moving. What is that called?', a: ['Momentum', 'Gravity', 'Friction'] } },
  'pick-a-ball': { word: 'Mass', text: 'The bowling ball is heavy, so it hits hard. A heavy thing moving has more push than a light thing going the same speed.', quiz: { q: 'Which hits harder, going the same speed?', a: ['A heavy ball', 'A light ball', 'They hit the same'] } },
  'wake-up': { word: 'Trigger', text: 'One little ball started a whole machine! A small push that sets off something much bigger is called a trigger.', quiz: { q: 'A small push that starts something bigger is called a\u2026', a: ['Trigger', 'Pulley', 'Belt'] } },
  'snack-slide': { word: 'Push back', text: 'When the ball hit your plank, the plank pushed back just as hard and sent the ball into the bowl. Every push gets a push back.', quiz: { q: 'When the ball pushed the plank, what did the plank do?', a: ['Pushed back', 'Nothing at all', 'Pulled the ball'] } },
  'hamster-express': { word: 'Belts', text: 'The hamster\'s running went round the belt and into the conveyor. A belt carries a spin from one wheel to another, like the chain on a bike.', quiz: { q: 'What does a belt do?', a: ['Carries a spin to another wheel', 'Makes things heavier', 'Stops the wheels'] } },
  'snip': { word: 'Tension', text: 'A rope can only pull, never push. When the scissors cut it, nothing held the star up any more, and gravity took over.', quiz: { q: 'What can a rope do?', a: ['Only pull', 'Only push', 'Push and pull'] } },
  'up-we-go': { word: 'Pulley', text: 'The weight went down, so the star went up! A pulley changes which way a pull goes: pull down on one side and the other side rises.', quiz: { q: 'The weight went down. What did the star do?', a: ['Went up', 'Went down too', 'Stayed still'] } },
  'big-machine': { word: 'Chain reaction', text: 'Ball, bowl, hamster, belt, crate, button, scissors, pulley! Each part passed its push to the next. That\'s a chain reaction, and you built it.', quiz: { q: 'Each part passing its push to the next is called a\u2026', a: ['Chain reaction', 'Lucky guess', 'Seesaw'] } },
};

/** The level sets, in order. Each plays `set:<id>` music, or borrows `borrow` until it has its own track. */
export const SETS: { id: string; name: string; borrow?: string; after?: string }[] = [
  { id: 'workshop', name: 'The Workshop' },
  { id: 'hamster', name: 'Hamster House' },
  { id: 'pulleys', name: 'Up and Away' },
  { id: 'bounce', name: 'Boing Boing' },
  { id: 'levers', name: 'Tip and Toss' },
  { id: 'dominoes', name: 'Domino Alley' },
  { id: 'balloons', name: 'Balloon Sky' },
  { id: 'fans', name: 'Breezy Workshop' },
  { id: 'grand', name: 'Grand Machines' },
  { id: 'advanced', name: 'Brain Busters' },
  // Themed packs: each opens once Grand Machines is half done, so they can be played in any order.
  { id: 'water', name: 'Splash Lab', after: 'grand' },
  { id: 'music', name: 'Music Room', after: 'grand' },
  { id: 'electric', name: 'Spark Factory', after: 'grand' },
  { id: 'garden', name: 'Wild Garden', after: 'grand' },
  { id: 'wind', name: 'Windy Hill', after: 'grand' },
  { id: 'fire', name: 'Hot Stuff', after: 'grand' },
  // Builds on Hot Stuff (kegs are lit with candles), so it opens once that is half done.
  { id: 'mine', name: 'Block Quarry', after: 'fire' },
];

/** Every puzzle in play order: each set's hand-made puzzles, then its generated ones. */
/** The set that must be half solved before this one opens (by default the one before it). */
export function prereqOf(set: string): string | undefined {
  const i = SETS.findIndex((s) => s.id === set);
  return i <= 0 ? undefined : SETS[i].after ?? SETS[i - 1].id;
}

/**
 * A set's generated puzzles, interleaved: each family (idea) starts in turn, in the order the
 * families are listed (simple ideas first), and then overlaps the next, so new ideas keep
 * arriving and no idea repeats six times in a row.
 */
function interleave(set: string): LevelDef[] {
  const fams = Object.values(GENERATED).filter((ls) => ls.length && ls[0].set === set);
  const keyed = fams.flatMap((ls, f) => ls.map((l, i) => ({ l, k: f * 1.5 + i * 1.7 + (i ? 0.5 : 0) })));
  return keyed.sort((a, b) => a.k - b.k).map((x) => x.l);
}

export const LEVELS: LevelDef[] = SETS.flatMap((set) => [
  ...HANDMADE.filter((l) => l.set === set.id).map((l) => ({ ...l, lesson: l.lesson ?? HANDMADE_LESSONS[l.id] })),
  ...interleave(set.id),
]);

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
