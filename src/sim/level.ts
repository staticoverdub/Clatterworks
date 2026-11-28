// Level data: the only source of truth. Edit mode changes this; Go builds a fresh
// physics world from it. Positions are integer grid cells (1 cell = 0.25 m), y up.

export const CELL = 0.25;
export const WORLD_W = 16; // metres
export const WORLD_H = 9;

export type BallKind = 'rubber' | 'bowling' | 'marble';

export type PartDef =
  | { id: string; type: 'plank'; x: number; y: number; rot: number; len: number; thin?: boolean; movable?: boolean }
  | { id: string; type: 'ball'; x: number; y: number; kind: BallKind; vx?: number; movable?: boolean }
  | { id: string; type: 'crate'; x: number; y: number; heavy?: boolean; movable?: boolean }
  | { id: string; type: 'bowl'; x: number; y: number; movable?: boolean }
  | { id: string; type: 'hamster'; x: number; y: number; wakeBy: string }
  | { id: string; type: 'wheel'; x: number; y: number; r: number; look: 'roller' | 'gear' | 'pinwheel' }
  | { id: string; type: 'conveyor'; x: number; y: number; len: number; drive: string }
  | { id: string; type: 'hook'; x: number; y: number }
  | { id: string; type: 'pulley'; x: number; y: number }
  | { id: string; type: 'button'; x: number; y: number }
  | { id: string; type: 'goal'; x: number; y: number; w: number; h: number; target: string };

export type LinkDef =
  | { id: string; type: 'rope'; a: string; b: string; cutBy?: string }
  | { id: string; type: 'pulleyRope'; pulley: string; a: string; b: string }
  | { id: string; type: 'belt'; from: string; to: string }
  | { id: string; type: 'mesh'; from: string; to: string };

export interface Level {
  name: string;
  parts: PartDef[];
  links: LinkDef[];
}

// The engineering test bench: every hard part in one chain.
// ball → ramp → bowl wakes hamster → belt → conveyor (+ meshed gear) → crate hits
// backstop and lands on button → scissors cut tether → pulley lifts the flag crate.
// A separate lane fires a fast marble at a thin wall to test tunnelling.
export const TEST_BENCH: Level = {
  name: 'Test bench',
  parts: [
    { id: 'ramp', type: 'plank', x: 10, y: 29, rot: 23, len: 13, movable: true },
    { id: 'ball', type: 'ball', x: 5, y: 33, kind: 'rubber', movable: true },
    { id: 'bowl', type: 'bowl', x: 23, y: 20, movable: true },
    { id: 'hamster', type: 'hamster', x: 31, y: 23, wakeBy: 'bowl' },
    { id: 'drive', type: 'wheel', x: 35, y: 16, r: 1, look: 'roller' },
    { id: 'pinwheel', type: 'wheel', x: 35, y: 14, r: 1, look: 'gear' },
    { id: 'conveyor', type: 'conveyor', x: 34, y: 16, len: 16, drive: 'drive' },
    { id: 'crate', type: 'crate', x: 38, y: 18 },
    { id: 'backstop', type: 'plank', x: 53, y: 9, rot: 6, len: 18 },
    { id: 'button', type: 'button', x: 51, y: 1 },
    { id: 'hookT', type: 'hook', x: 55, y: 34 },
    { id: 'pulley', type: 'pulley', x: 58, y: 32 },
    { id: 'weight', type: 'crate', x: 55, y: 22, heavy: true },
    { id: 'flag', type: 'crate', x: 60, y: 1 },
    { id: 'goal', type: 'goal', x: 58, y: 18, w: 5, h: 7, target: 'flag' },
    // fast-ball lane
    { id: 'marble', type: 'ball', x: 3, y: 2, kind: 'marble', vx: 30 },
    { id: 'thinwall', type: 'plank', x: 16, y: 3, rot: 6, len: 5, thin: true },
  ],
  links: [
    { id: 'belt1', type: 'belt', from: 'hamster', to: 'drive' },
    { id: 'mesh1', type: 'mesh', from: 'drive', to: 'pinwheel' },
    { id: 'tether', type: 'rope', a: 'hookT', b: 'weight', cutBy: 'button' },
    { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'flag' },
  ],
};

export function cloneLevel(l: Level): Level {
  return JSON.parse(JSON.stringify(l));
}
