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
  | { id: string; type: 'goal'; x: number; y: number; w: number; h: number; target: string }
  // A lever: a plank on a pivot. origin = the pivot pin; `pivot` = cells from the plank's left end.
  // An off-centre plank starts tipped 15° onto its heavier (longer) side, where its stop is.
  | { id: string; type: 'seesaw'; x: number; y: number; len: number; pivot: number; movable?: boolean }
  // A row of n dominoes, one cell apart. origin = bottom centre of the leftmost domino.
  | { id: string; type: 'dominoes'; x: number; y: number; n: number; movable?: boolean }
  // Floats up. Pops on a pin. origin = centre.
  | { id: string; type: 'balloon'; x: number; y: number; colour?: number; movable?: boolean }
  // A sharp pin; rot in 15° steps (0 = point up). origin = the base of the pin.
  | { id: string; type: 'pin'; x: number; y: number; rot: number; movable?: boolean }
  // Blows air: dir 1 = to the right, -1 = left. Runs from the start, or once button `startBy` is pressed.
  // origin = bottom centre of its base.
  | { id: string; type: 'fan'; x: number; y: number; dir: 1 | -1; startBy?: string; movable?: boolean }
  // ---- Splash Lab ----
  // A body of water (no walls of its own). origin = bottom-left corner; w × h cells.
  | { id: string; type: 'water'; x: number; y: number; w: number; h: number }
  // A floating wooden raft, len cells long. origin = centre.
  | { id: string; type: 'raft'; x: number; y: number; len: number; movable?: boolean }
  // A rubber duck: floats high, the star of many water puzzles. origin = centre of its body.
  | { id: string; type: 'duck'; x: number; y: number; movable?: boolean }
  // A tap that pours water straight down. Runs from the start, or once button `startBy` is pressed.
  // origin = the nozzle's mouth.
  | { id: string; type: 'spout'; x: number; y: number; startBy?: string; movable?: boolean }
  // A paddle wheel turned by pouring water; belt it to a conveyor. origin = axle.
  | { id: string; type: 'waterwheel'; x: number; y: number; movable?: boolean }
  // ---- Music Room ----
  // A bell hanging from its mount. Rings when something hits it hard enough. origin = the mount.
  | { id: string; type: 'bell'; x: number; y: number; note: number; hang?: number; movable?: boolean } // hang: cells of chain up to its mount
  // A drum: its skin is very springy, so things bounce high off it. origin = bottom centre.
  | { id: string; type: 'drum'; x: number; y: number; movable?: boolean }
  // A xylophone bar: plays a note when hit; shorter bars play higher notes. origin = centre.
  | { id: string; type: 'bar'; x: number; y: number; len: number; rot: number; movable?: boolean }
  // The tune to play: these parts must be struck, in this order if `ordered`. Not a solid part.
  | { id: string; type: 'tune'; x: number; y: number; notes: string[]; ordered?: boolean };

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

// The second test bench: every newer part (seesaw, dominoes, balloons, pins, fan) in one room.
export const PARTS_BENCH: Level = {
  name: 'Parts bench',
  parts: [
    // a crate drops on the button, which switches the fan on; the fan blows the rubber ball along
    { id: 'button', type: 'button', x: 6, y: 0 },
    { id: 'crate', type: 'crate', x: 6, y: 6 },
    { id: 'fan', type: 'fan', x: 10, y: 0, dir: 1, startBy: 'button' },
    { id: 'rubber', type: 'ball', x: 14, y: 2, kind: 'rubber' },
    // the rubber ball knocks the dominoes
    { id: 'row', type: 'dominoes', x: 20, y: 0, n: 6 },
    // a bowling ball drops on a seesaw and tosses a crate
    { id: 'saw', type: 'seesaw', x: 40, y: 3, len: 12, pivot: 3 },
    { id: 'toss', type: 'crate', x: 47, y: 3 },
    { id: 'bowling', type: 'ball', x: 38, y: 20, kind: 'bowling' },
    // a balloon floats up to a pin and pops; another lifts a crate on a rope
    { id: 'b1', type: 'balloon', x: 58, y: 6 },
    { id: 'pin', type: 'pin', x: 58, y: 36, rot: 12 },
    { id: 'b2', type: 'balloon', x: 28, y: 14, colour: 1 },
    { id: 'b3', type: 'balloon', x: 32, y: 14, colour: 2 },
    { id: 'lifted', type: 'crate', x: 30, y: 8 },
    { id: 'goal', type: 'goal', x: 26, y: 24, w: 8, h: 12, target: 'lifted' },
  ],
  links: [{ id: 'tie', type: 'rope', a: 'lifted', b: 'b2' }, { id: 'tie2', type: 'rope', a: 'lifted', b: 'b3' }],
};

export function cloneLevel(l: Level): Level {
  return JSON.parse(JSON.stringify(l));
}

// The third bench: the themed packs' parts (water, raft, duck, tap, paddle wheel, drum, bar, bell).
export const THEMES_BENCH: Level = {
  name: 'Themes bench',
  parts: [
    { id: 'water', type: 'water', x: 2, y: 0, w: 26, h: 10 },
    { id: 'tankR', type: 'plank', x: 28.5, y: 6.5, len: 13, rot: 6 },
    { id: 'rubber', type: 'ball', x: 5, y: 20, kind: 'rubber' },
    { id: 'bowling', type: 'ball', x: 10, y: 22, kind: 'bowling' },
    { id: 'crate', type: 'crate', x: 15, y: 18 },
    { id: 'duck', type: 'duck', x: 19, y: 24 },
    { id: 'raft', type: 'raft', x: 24, y: 14, len: 6 },
    { id: 'rider', type: 'ball', x: 24, y: 20, kind: 'rubber' },
    { id: 'tap', type: 'spout', x: 36, y: 30 },
    { id: 'wheel', type: 'waterwheel', x: 37.5, y: 4 },
    { id: 'conveyor', type: 'conveyor', x: 42, y: 12, len: 12 },
    { id: 'box', type: 'crate', x: 44, y: 14 },
    { id: 'bar', type: 'bar', x: 50, y: 24, len: 8, rot: 22 },
    { id: 'marble', type: 'ball', x: 48, y: 30, kind: 'marble' },
    { id: 'drum', type: 'drum', x: 58, y: 0 },
    { id: 'bouncer', type: 'ball', x: 58, y: 28, kind: 'rubber' },
    { id: 'bell', type: 'bell', x: 61, y: 20, note: 4, hang: 15.9 },
    { id: 'tune', type: 'tune', x: 0, y: 0, notes: ['bar', 'drum'], ordered: true },
  ],
  links: [{ id: 'belt', type: 'belt', from: 'wheel', to: 'conveyor' }],
};
