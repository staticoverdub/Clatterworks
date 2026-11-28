// Players and their progress, saved on this device only (localStorage).

import type { Placement } from './levels.ts';

export interface Player {
  id: string;
  name: string;
  colour: string;
  solved: Record<string, { parts: number; at: number }>;
  /** What they had built in each level, so they can come back to it. */
  layouts: Record<string, Placement[]>;
}

interface Save { v: 1; players: Player[]; current: string | null }

const KEY = 'clatterworks.save.v1';
export const COLOURS = ['#E8553D', '#5B8C85', '#F2B33D', '#8A6BBF', '#4C9BD6', '#6BBF59'];

function read(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (s && s.v === 1 && Array.isArray(s.players)) return s;
  } catch {
    /* fall through to a fresh save */
  }
  return { v: 1, players: [], current: null };
}

let save = read();
const write = () => localStorage.setItem(KEY, JSON.stringify(save));

export const players = () => save.players;
export const current = () => save.players.find((p) => p.id === save.current) ?? null;

export function choose(id: string) {
  save.current = id;
  write();
}

export function addPlayer(name: string): Player {
  const used = new Set(save.players.map((p) => p.colour));
  const p: Player = {
    id: `p${Date.now().toString(36)}`,
    name: name.trim().slice(0, 16) || 'Builder',
    colour: COLOURS.find((c) => !used.has(c)) ?? COLOURS[save.players.length % COLOURS.length],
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

/** Level i is open once the level before it is solved (the first few are always open). */
export function unlocked(levelIds: string[], i: number): boolean {
  const p = current();
  if (i < 2) return true;
  return !!p && levelIds.slice(0, i).filter((id) => !p.solved[id]).length <= 1;
}
