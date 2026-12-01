// Players and their progress, saved on this device only (localStorage).

import type { Placement } from './levels.ts';
import { fixAvatar, type Avatar } from '../ui/avatar.ts';

export interface Player {
  id: string;
  name: string;
  colour: string;
  /** Their face (made in the avatar maker). Older saves get a random one. */
  avatar?: Avatar;
  solved: Record<string, { parts: number; at: number }>;
  /** What they had built in each level, so they can come back to it. */
  layouts: Record<string, Placement[]>;
}

/** era 2 = Clatterworks 2.0: the puzzles were all redone, so older stars and machines were cleared. */
interface Save { v: 1; era?: number; players: Player[]; current: string | null }
const ERA = 2;

const KEY = 'clatterworks.save.v1';
export const COLOURS = ['#E8553D', '#5B8C85', '#F2B33D', '#8A6BBF', '#4C9BD6', '#6BBF59'];

function read(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (s && s.v === 1 && Array.isArray(s.players)) {
      if ((s.era ?? 1) < ERA) {
        // Version 2.0: keep the builders (names and colours), start everyone's puzzles fresh.
        for (const p of s.players) { p.solved = {}; p.layouts = {}; }
        s.era = ERA;
        localStorage.setItem(KEY, JSON.stringify(s));
      }
      return s;
    }
  } catch {
    /* fall through to a fresh save */
  }
  return { v: 1, era: ERA, players: [], current: null };
}

let save = read();
const write = () => localStorage.setItem(KEY, JSON.stringify(save));

export const players = () => save.players;
export const current = () => save.players.find((p) => p.id === save.current) ?? null;

export function choose(id: string) {
  save.current = id;
  write();
}

/** A player's avatar (filled in if missing). */
export function avatarOf(p: Player): Avatar {
  return (p.avatar = fixAvatar(p.avatar, p.id));
}

export function updatePlayer(id: string, name: string, avatar: Avatar, colour: string) {
  const p = save.players.find((q) => q.id === id);
  if (!p) return;
  p.name = name.trim().slice(0, 16) || p.name;
  p.avatar = avatar;
  p.colour = colour;
  write();
}

export function addPlayer(name: string, avatar?: Avatar, colour?: string): Player {
  const used = new Set(save.players.map((p) => p.colour));
  const p: Player = {
    id: `p${Date.now().toString(36)}`,
    name: name.trim().slice(0, 16) || 'Builder',
    colour: colour ?? COLOURS.find((c) => !used.has(c)) ?? COLOURS[save.players.length % COLOURS.length],
    avatar,
    solved: {},
    layouts: {},
  };
  save.players.push(p);
  save.current = p.id;
  write();
  return p;
}

export function removePlayer(id: string) {
  save.players = save.players.filter((p) => p.id !== id);
  if (save.current === id) save.current = null;
  write();
}

export function saveLayout(levelId: string, placements: Placement[]) {
  const p = current();
  if (!p) return;
  p.layouts[levelId] = placements;
  write();
}

export function markSolved(levelId: string, parts: number) {
  const p = current();
  if (!p) return;
  const prev = p.solved[levelId];
  if (!prev || parts < prev.parts) p.solved[levelId] = { parts, at: Date.now() };
  write();
}

/**
 * Is puzzle i open? Kids shouldn't get stuck behind one hard puzzle, so:
 * a set opens once half of the set before it is solved, and inside a set the first two
 * puzzles are open and the rest open with at most two unsolved puzzles before them.
 */
export function unlocked(levels: { id: string; set: string }[], i: number, prereq?: (set: string) => string | undefined): boolean {
  const p = current();
  const solved = (id: string) => !!p?.solved[id];
  const set = levels[i].set;
  const order = [...new Set(levels.map((l) => l.set))];
  const si = order.indexOf(set);
  const before = prereq ? prereq(set) : si > 0 ? order[si - 1] : undefined;
  if (before) {
    const prev = levels.filter((l) => l.set === before);
    if (prev.filter((l) => solved(l.id)).length * 2 < prev.length) return false;
  }
  const mine = levels.filter((l) => l.set === set);
  const k = mine.findIndex((l) => l.id === levels[i].id);
  if (k < 2) return true;
  return mine.slice(0, k).filter((l) => !solved(l.id)).length <= 2;
}
