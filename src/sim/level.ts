// Level data: the only source of truth. Edit mode changes this; Go builds a fresh
// physics world from it. Positions are integer grid cells (1 cell = 0.25 m), y up.

import type { BallKind } from './geometry.ts';
export type { BallKind };

export const CELL = 0.25;
export const WORLD_W = 16; // metres
export const WORLD_H = 9;

export type PartDef =
  | { id: string; type: 'plank'; x: number; y: number; rot: number; len: number; thin?: boolean; movable?: boolean }
  | { id: string; type: 'ball'; x: number; y: number; kind: BallKind; vx?: number; movable?: boolean }
  | { id: string; type: 'crate'; x: number; y: number; star?: boolean; movable?: boolean }
  | { id: string; type: 'weight'; x: number; y: number; movable?: boolean }
  | { id: string; type: 'bowl'; x: number; y: number; movable?: boolean } // origin: bottom centre
  | { id: string; type: 'hamster'; x: number; y: number; wakeBy: string } // origin: wheel axle
  | { id: string; type: 'conveyor'; x: number; y: number; len: number } // origin: drive roller (left end)
  | { id: string; type: 'gear'; x: number; y: number }
  | { id: string; type: 'hook'; x: number; y: number }
  | { id: string; type: 'pulley'; x: number; y: number }
  | { id: string; type: 'button'; x: number; y: number } // origin: bottom centre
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
// backstop and lands on button → scissors cut tether → pulley lifts the star crate.
// A separate lane fires a fast marble at a thin rod to test tunnelling.
export const TEST_BENCH: Level = {
  name: 'Test bench',
  parts: [
    { id: 'ramp', type: 'plank', x: 10, y: 29, rot: 23, len: 13, movable: true },
    { id: 'ball', type: 'ball', x: 5, y: 33, kind: 'rubber', movable: true },
    { id: 'bowl', type: 'bowl', x: 22, y: 20, movable: true },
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
    // fast-ball lane
    { id: 'marble', type: 'ball', x: 3, y: 2, kind: 'marble', vx: 30 },
    { id: 'thinwall', type: 'plank', x: 16, y: 3, rot: 6, len: 5, thin: true },
  ],
  links: [
    { id: 'belt1', type: 'belt', from: 'hamster', to: 'conveyor' },
    { id: 'mesh1', type: 'mesh', from: 'conveyor', to: 'gear' },
    { id: 'tether', type: 'rope', a: 'hookT', b: 'weight', cutBy: 'button' },
    { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'star' },
  ],
};

export function cloneLevel(l: Level): Level {
  return JSON.parse(JSON.stringify(l));
}
