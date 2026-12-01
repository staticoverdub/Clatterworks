// Level data: the only source of truth. Edit mode changes this; Go builds a fresh
// physics world from it. Positions are integer grid cells (1 cell = 0.25 m), y up.

import type { BallKind, BlockKind } from './geometry.ts';
export type { BallKind, BlockKind };

export const CELL = 0.25;
export const WORLD_W = 16; // metres
export const WORLD_H = 9;

/**
 * What sets something off: the id of a trigger source, or a list of ids that must ALL have fired.
 * Sources (each latches once it fires): a button (pressed), a bowl (something landed in it), a
 * bell, drum or xylophone bar (struck), a bulb (lit), a pail (full of water), a sand timer (run
 * out), a sun panel (lit, or dark if `whenDark`).
 */
export type Trigger = string | string[];

export type PartDef =
  | { id: string; type: 'plank'; x: number; y: number; rot: number; len: number; thin?: boolean; movable?: boolean }
  | { id: string; type: 'ball'; x: number; y: number; kind: BallKind; vx?: number; movable?: boolean }
  | { id: string; type: 'crate'; x: number; y: number; star?: boolean; movable?: boolean }
  | { id: string; type: 'weight'; x: number; y: number; movable?: boolean }
  | { id: string; type: 'bowl'; x: number; y: number; movable?: boolean } // origin: bottom centre
  | { id: string; type: 'hamster'; x: number; y: number; wakeBy: Trigger } // origin: wheel axle
  | { id: string; type: 'conveyor'; x: number; y: number; len: number } // origin: drive roller (left end)
  | { id: string; type: 'gear'; x: number; y: number }
  | { id: string; type: 'hook'; x: number; y: number }
  | { id: string; type: 'pulley'; x: number; y: number; big?: boolean } // big: a 1 m wheel (its plate is 0.75 m above the axle)
  // heavy: a wide iron plate that only goes down under 2 kg or more. origin: bottom centre.
  | { id: string; type: 'button'; x: number; y: number; heavy?: boolean; movable?: boolean }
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
  // Blows air: dir 1 = to the right, -1 = left. Runs from the start, or once `startBy` fires.
  // origin = bottom centre of its base.
  | { id: string; type: 'fan'; x: number; y: number; dir: 1 | -1; startBy?: Trigger; movable?: boolean }
  // ---- Splash Lab ----
  // A body of water (no walls of its own). origin = bottom-left corner; w × h cells.
  // fillTo: a tank that fills: while a running tap pours into it, the water rises (0.4 cells/s) until
  // it is fillTo cells deep (h is how deep it starts; 0 = empty).
  | { id: string; type: 'water'; x: number; y: number; w: number; h: number; fillTo?: number }
  // A floating wooden raft, len cells long. origin = centre.
  | { id: string; type: 'raft'; x: number; y: number; len: number; movable?: boolean }
  // A rubber duck: floats high, the star of many water puzzles. origin = centre of its body.
  | { id: string; type: 'duck'; x: number; y: number; movable?: boolean }
  // A tap that pours water straight down. Runs from the start, or once `startBy` fires.
  // origin = the nozzle's mouth.
  | { id: string; type: 'spout'; x: number; y: number; startBy?: Trigger; movable?: boolean }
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
  // An id may repeat (['drum', 'drum', 'drum']): each hit counts once, at least 10 ticks apart.
  | { id: string; type: 'tune'; x: number; y: number; notes: string[]; ordered?: boolean }
  // ---- Spark Factory ---- (wires are links: battery → switches → a device)
  | { id: string; type: 'battery'; x: number; y: number }
  // A bulb lights while its circuit is complete. need: the puzzle is solved by lighting it.
  | { id: string; type: 'bulb'; x: number; y: number; need?: boolean }
  | { id: string; type: 'motor'; x: number; y: number; movable?: boolean }
  | { id: string; type: 'magnet'; x: number; y: number; movable?: boolean }
  | { id: string; type: 'socket'; x: number; y: number; movable?: boolean }
  // ---- Wild Garden ----
  // A springy mushroom: things bounce high off its cap. origin = bottom centre.
  | { id: string; type: 'mushroom'; x: number; y: number; movable?: boolean }
  // A leaf: so light and flat that the air holds it up; it drifts down slowly. origin = centre.
  | { id: string; type: 'leaf'; x: number; y: number; movable?: boolean }
  // An apple tree. Bump it hard and its apples fall. dir: which way the branch reaches. origin = trunk bottom.
  | { id: string; type: 'tree'; x: number; y: number; dir: 1 | -1 }
  // An apple. on: the tree it hangs from (it falls when that tree is bumped). origin = centre.
  | { id: string; type: 'apple'; x: number; y: number; on?: string; movable?: boolean }
  // A flower pot. Water it and the sunflower grows up to `grow` cells, lifting whatever sits on it.
  // origin = bottom centre of the pot.
  | { id: string; type: 'pot'; x: number; y: number; grow: number; movable?: boolean }
  // ---- Windy Hill ----
  // A paper plane that glides. dir: which way its nose points. origin = centre.
  | { id: string; type: 'plane'; x: number; y: number; dir: 1 | -1; movable?: boolean }
  // A pinwheel on a stick: wind spins it, and a belt can carry the spin to a conveyor. origin = hub.
  | { id: string; type: 'pinwheel'; x: number; y: number; movable?: boolean }
  // A floor vent: blows air straight up (from the start, or once `startBy` fires). origin = bottom centre.
  | { id: string; type: 'vent'; x: number; y: number; startBy?: Trigger; movable?: boolean }
  // A sail cart: rolls easily, and its sail catches the wind. origin = centre of its deck.
  | { id: string; type: 'cart'; x: number; y: number; movable?: boolean }
  // ---- Hot Stuff ---- (ropes burn too)
  // A lit candle. origin = bottom centre.
  | { id: string; type: 'candle'; x: number; y: number; movable?: boolean }
  // A sheet of paper, held in place like a shelf; it burns away quickly. origin = centre.
  | { id: string; type: 'paper'; x: number; y: number; len: number; rot: number; movable?: boolean }
  // A wooden log, held in place; it burns slowly, and passes the fire on. origin = centre.
  | { id: string; type: 'log'; x: number; y: number; len: number; rot: number; movable?: boolean }
  // A firework rocket: light its fuse and it shoots straight up, then bangs. origin = centre.
  | { id: string; type: 'rocket'; x: number; y: number; movable?: boolean }
  // ---- Block Quarry ----
  // A 2 × 2-cell block. origin = centre.
  | { id: string; type: 'block'; x: number; y: number; kind: BlockKind; movable?: boolean }
  // A powder keg: a flame lights it, and its blast breaks dirt, sand and wood. origin = centre.
  | { id: string; type: 'keg'; x: number; y: number; movable?: boolean }
  // A mine cart on wheels. origin = centre of its floor.
  | { id: string; type: 'minecart'; x: number; y: number; movable?: boolean }
  // ---- Machine parts: trapdoors, winches and pails ----
  // A Flap Door: a wooden panel on a hinge, locked shut until `openBy` fires or the rope `heldBy`
  // is cut or burned (either one opens it); then it swings open by up to 90° and stays open.
  // origin = the hinge pin; the panel reaches `len` cells from it in direction `rot` (15° steps:
  // 0 = to the right, 6 = straight up, a drawbridge). swing: which way it opens, -1 = clockwise,
  // 1 = anticlockwise; default: the way its free end drops (clockwise if upright).
  | { id: string; type: 'flapdoor'; x: number; y: number; len: number; rot: number; swing?: 1 | -1; openBy?: Trigger; heldBy?: string; movable?: boolean }
  // A winch: a drum on a ceiling bracket. Belt something that turns (hamster, motor, paddle wheel,
  // pinwheel) to it and it winds in its rope (a `winch` link). Ratchet: it only winds, never unwinds.
  // dir 1: the rope hangs off the drum's left side and winds when the drum turns clockwise (the way a
  // hamster runs); -1: the mirror image. origin = the drum's axle; its bracket reaches 2 cells up.
  | { id: string; type: 'winch'; x: number; y: number; dir?: 1 | -1; movable?: boolean }
  // A pail (bucket): catches what drops in, hangs from ropes and pulleys by its handle, fills under a
  // running tap, spills when tipped over. It's a trigger source once full. origin = bottom centre.
  | { id: string; type: 'pail'; x: number; y: number; movable?: boolean }
  // ---- Clockwork toys ----
  // A one-way hinged gate. origin = the hinge. rot: 0, 6, 12 or 18 (quarter turns; 0 = the board
  // hangs down). dir 1: the board swings open counter-clockwise (at rot 0: things pass going right).
  | { id: string; type: 'flipflap'; x: number; y: number; rot: number; dir: 1 | -1; movable?: boolean }
  // A loaded spring under a plate: fires once when something touches its plate (or when button
  // `startBy` is pressed: then touching does nothing). It SETS the speed along its axis of what's on
  // the plate: 5, 6.5 or 8 m/s for 1, 2 or 3 coils. rot in 15° steps, −6…6 (stored 18…23, 0…6).
  // origin = bottom centre of the housing.
  | { id: string; type: 'spring'; x: number; y: number; rot: number; coils: 1 | 2 | 3; startBy?: Trigger; movable?: boolean }
  // A clockwork toy mouse: walks the way it faces (dir), turns round at walls, runs for 8 s.
  // A candle placed on (or up to 1 cell above) its back rides along. origin = bottom centre.
  | { id: string; type: 'mouse'; x: number; y: number; dir: 1 | -1; movable?: boolean }
  // ---- Version 2.0 themed parts: sand timer, water balloon, sunbeam kit, sky lantern ----
  // A Sand Timer (hourglass). Knock it (a hit at STRIKE or more) or fire its `startBy` and the sand
  // starts running; `secs` later it runs out and fires as a trigger. secs: 2, 4, 6 or 8 (the player
  // taps it to change). origin = bottom centre.
  | { id: string; type: 'timer'; x: number; y: number; secs: number; startBy?: Trigger; movable?: boolean }
  // A Water Balloon: heavy, rolls; bursts on a pin, a hard landing or a flame, and splashes.
  // origin = centre.
  | { id: string; type: 'waterballoon'; x: number; y: number; movable?: boolean }
  // A Sun Window: sunlight shines out of it in a straight beam, direction `rot` (15° steps, 0 = to the
  // right, 18 = straight down). origin = centre.
  | { id: string; type: 'sunwindow'; x: number; y: number; rot: number }
  // A Mirror: a thin silvered plank. Its silver face (the top at rot 0) bounces the beam; its back
  // blocks it. origin = centre.
  | { id: string; type: 'mirror'; x: number; y: number; rot: number; movable?: boolean }
  // A Sun Panel: lit while the beam reaches its face (the top at rot 0). Lit = a closed switch in a
  // wire's `via`, and a trigger the moment it's first lit. whenDark: the other way round (closed and
  // fired while it is NOT lit). origin = bottom centre (the panel's back).
  | { id: string; type: 'sunpanel'; x: number; y: number; rot?: number; whenDark?: boolean }
  // A Magnifier: a lens on a stand. A beam passing through it within 30° of its axis (direction
  // `rot`) is focused into a hot spot 1 m beyond it that lights burnables. Light passes the whole
  // magnifier. origin = bottom centre of its stand.
  | { id: string; type: 'magnifier'; x: number; y: number; rot: number; movable?: boolean }
  // A Sky Lantern: a paper lantern. Held over heat for 2 s it fills with hot air, floats up with a
  // little flame (lighting fuses and ropes it rises into), then cools and drifts down. origin = centre.
  | { id: string; type: 'lantern'; x: number; y: number; movable?: boolean };

export type LinkDef =
  | { id: string; type: 'rope'; a: string; b: string; cutBy?: Trigger; chain?: boolean } // chain: iron, so it won't burn
  | { id: string; type: 'pulleyRope'; pulley: string; a: string; b: string }
  | { id: string; type: 'belt'; from: string; to: string }
  | { id: string; type: 'mesh'; from: string; to: string }
  // Electricity flows from the battery to the device while every switch in `via` is closed
  // (a pressed button, or a socket with steel resting in it).
  | { id: string; type: 'wire'; from: string; to: string; via?: string[] }
  // A winch's rope, from its drum down to part b. It starts as long as the gap; the winch winds it
  // in until `stop` cells are left (default 2).
  | { id: string; type: 'winch'; winch: string; b: string; stop?: number; chain?: boolean };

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

// The seventh bench: the clockwork toys. A wind-up mouse topples dominoes; another carries a
// candle along a shelf and burns through a rope; a button lets a loaded spring go; a tilted spring
// throws a marble; balls go one way through a flip flap; a balloon rises through a flip-flap hatch.
export const TOY_BENCH: Level = {
  name: 'Toy bench',
  parts: [
    { id: 'mouse', type: 'mouse', x: 2, y: 0, dir: 1 },
    { id: 'row', type: 'dominoes', x: 8, y: 0, n: 5 },
    { id: 'button', type: 'button', x: 24, y: 0 },
    { id: 'drop', type: 'crate', x: 24, y: 8 },
    { id: 'loaded', type: 'spring', x: 30, y: 0, rot: 0, coils: 1, startBy: 'button' },
    { id: 'load', type: 'crate', x: 30, y: 2 },
    { id: 'pad', type: 'spring', x: 38, y: 0, rot: 22, coils: 2 },
    { id: 'marble', type: 'ball', x: 38, y: 10, kind: 'marble' },
    { id: 'gate', type: 'flipflap', x: 50, y: 4, rot: 0, dir: 1 },
    { id: 'roller', type: 'ball', x: 45, y: 1.2, kind: 'rubber', vx: 3 },
    { id: 'wall', type: 'plank', x: 61, y: 4, rot: 6, len: 8 },
    { id: 'shelf', type: 'plank', x: 14, y: 20, rot: 0, len: 24 },
    { id: 'carrier', type: 'mouse', x: 4, y: 21, dir: 1 },
    { id: 'candle', type: 'candle', x: 4, y: 23 },
    { id: 'hookA', type: 'hook', x: 16, y: 24.8 },
    { id: 'hookB', type: 'hook', x: 22, y: 24.8 },
    { id: 'hatch', type: 'flipflap', x: 52, y: 24, rot: 6, dir: 1 },
    { id: 'balloon', type: 'balloon', x: 54, y: 14 },
  ],
  links: [{ id: 'rope', type: 'rope', a: 'hookA', b: 'hookB' }],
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

// The fourth bench: electricity and garden parts (battery, wires, socket, bulb, motor, magnet,
// steel balls, mushroom, leaf, apple tree, growing sunflower).
export const LAB_BENCH: Level = {
  name: 'Lab bench',
  parts: [
    { id: 'steel', type: 'ball', x: 6, y: 20, kind: 'steel' },
    { id: 'socket', type: 'socket', x: 6, y: 0 },
    { id: 'battery', type: 'battery', x: 12, y: 0 },
    { id: 'bulb', type: 'bulb', x: 16, y: 0, need: true },
    { id: 'motor', type: 'motor', x: 20, y: 1.2 },
    { id: 'conveyor', type: 'conveyor', x: 24, y: 8, len: 12 },
    { id: 'box', type: 'crate', x: 26, y: 10 },
    { id: 'magnet', type: 'magnet', x: 39, y: 6 },
    { id: 'steel2', type: 'ball', x: 41, y: 14, kind: 'steel' },
    { id: 'mushroom', type: 'mushroom', x: 53, y: 0 },
    { id: 'bowling', type: 'ball', x: 53, y: 22, kind: 'bowling', vx: 0.4 },
    { id: 'leaf', type: 'leaf', x: 30, y: 32 },
    { id: 'tree', type: 'tree', x: 61, y: 0, dir: -1 },
    { id: 'apple', type: 'apple', x: 58.5, y: 6.2, on: 'tree' },
    { id: 'pot', type: 'pot', x: 46, y: 0, grow: 8 },
    { id: 'apple2', type: 'apple', x: 46, y: 3 },
    { id: 'tap', type: 'spout', x: 47, y: 30 },
  ],
  links: [
    { id: 'w1', type: 'wire', from: 'battery', to: 'bulb', via: ['socket'] },
    { id: 'w2', type: 'wire', from: 'battery', to: 'motor', via: ['socket'] },
    { id: 'w3', type: 'wire', from: 'battery', to: 'magnet' },
    { id: 'belt', type: 'belt', from: 'motor', to: 'conveyor' },
  ],
};

// The fifth bench: wind and fire (paper plane, fan, vent, pinwheel and belt, sail cart, candle,
// paper, logs, a burning rope, a rocket into a bell).
export const SKY_BENCH: Level = {
  name: 'Sky bench',
  parts: [
    { id: 'shelf', type: 'plank', x: 5, y: 14, len: 10, rot: 0 },
    { id: 'fan', type: 'fan', x: 1, y: 15, dir: 1 },
    { id: 'plane', type: 'plane', x: 6, y: 14.6, dir: 1 },
    { id: 'vent', type: 'vent', x: 18, y: 0 },
    { id: 'fan2', type: 'fan', x: 24, y: 0, dir: 1 },
    { id: 'pinwheel', type: 'pinwheel', x: 30, y: 4 },
    { id: 'conveyor', type: 'conveyor', x: 34, y: 9, len: 10 },
    { id: 'box', type: 'crate', x: 36, y: 11 },
    { id: 'fan3', type: 'fan', x: 38, y: 0, dir: 1 },
    { id: 'cart', type: 'cart', x: 42, y: 1 },
    { id: 'candle', type: 'candle', x: 49, y: 0 },
    { id: 'log', type: 'log', x: 53, y: 2.5, len: 6, rot: 0 },
    { id: 'fuse', type: 'paper', x: 57, y: 13, len: 20, rot: 6 },
    { id: 'candle2', type: 'candle', x: 60, y: 0 },
    { id: 'hook', type: 'hook', x: 58, y: 34 },
    { id: 'weight', type: 'weight', x: 58, y: 18 },
    { id: 'rocket', type: 'rocket', x: 62, y: 1 },
    { id: 'bell', type: 'bell', x: 62, y: 26, note: 2, hang: 9.9 },
  ],
  links: [
    { id: 'belt', type: 'belt', from: 'pinwheel', to: 'conveyor' },
    { id: 'rope', type: 'rope', a: 'hook', b: 'weight' },
  ],
};

// The sixth bench: Block Quarry (blocks of every kind, a candle-lit keg, a chain of kegs, a mine cart).
export const QUARRY_BENCH: Level = {
  name: 'Quarry bench',
  parts: [
    { id: 'candle', type: 'candle', x: 10, y: 0 },
    { id: 'keg', type: 'keg', x: 12, y: 1 },
    { id: 'd1', type: 'block', x: 15, y: 1, kind: 'dirt' },
    { id: 'd2', type: 'block', x: 15, y: 3, kind: 'dirt' },
    { id: 's1', type: 'block', x: 17, y: 1, kind: 'stone' },
    { id: 'sand', type: 'block', x: 15, y: 7, kind: 'sand' },
    { id: 'gem', type: 'block', x: 19, y: 5, kind: 'crystal' },
    { id: 'keg2', type: 'keg', x: 20, y: 1 },
    { id: 'w', type: 'block', x: 25, y: 1, kind: 'wood' },
    { id: 'boulder', type: 'ball', x: 28, y: 2, kind: 'boulder', vx: -1 },
    { id: 'rail', type: 'plank', x: 44, y: 6, len: 20, rot: 23, thin: true },
    { id: 'cart', type: 'minecart', x: 36, y: 10.5 },
    { id: 'gem2', type: 'block', x: 36, y: 12, kind: 'crystal' },
  ],
  links: [],
};

// The seventh bench: machine parts and triggers. A hamster's winch lifts a pail until it tips on a
// peg; a tap fills a pail on a heavy plate (heavy enough: snip!), a falling steel ball rings a bell,
// and the bell AND the full pail open a trapdoor; its crate lands in a bowl that switches on a fan;
// a candle burns the rope holding up a drawbridge.
export const MACHINE_BENCH: Level = {
  name: 'Machine bench',
  parts: [
    { id: 'bowl', type: 'bowl', x: 4, y: 0 },
    { id: 'marble', type: 'ball', x: 4, y: 12, kind: 'marble' },
    { id: 'hamster', type: 'hamster', x: 11, y: 4, wakeBy: 'bowl' },
    { id: 'winch', type: 'winch', x: 18, y: 33 },
    { id: 'pail0', type: 'pail', x: 17, y: 0 },
    { id: 'rider', type: 'ball', x: 17, y: 1.7, kind: 'rubber' },
    { id: 'peg', type: 'plank', x: 14, y: 29, rot: 0, len: 4 },
    { id: 'tap', type: 'spout', x: 26, y: 20 },
    { id: 'plate', type: 'button', x: 26, y: 0, heavy: true },
    { id: 'pail1', type: 'pail', x: 26, y: 1.05 },
    { id: 'hook', type: 'hook', x: 32, y: 34 },
    { id: 'steel', type: 'ball', x: 32, y: 29, kind: 'steel' },
    { id: 'bell', type: 'bell', x: 33, y: 24, note: 5, hang: 11.9 },
    { id: 'door', type: 'flapdoor', x: 35, y: 14, rot: 0, len: 6, openBy: ['bell', 'pail1'] },
    { id: 'shelf', type: 'plank', x: 31, y: 14, rot: 0, len: 6 },
    { id: 'crate', type: 'crate', x: 38, y: 15.4 },
    { id: 'bowl2', type: 'bowl', x: 39, y: 0 },
    { id: 'fan', type: 'fan', x: 43, y: 0, dir: 1, startBy: 'bowl2' },
    { id: 'rolly', type: 'ball', x: 47, y: 1.2, kind: 'rubber' },
    { id: 'hook2', type: 'hook', x: 53, y: 34 },
    { id: 'candle', type: 'candle', x: 52, y: 17 },
    { id: 'bridge', type: 'flapdoor', x: 51, y: 5, rot: 6, len: 10, heldBy: 'hold' },
    { id: 'pulley', type: 'pulley', x: 60, y: 31, big: true },
    { id: 'pail2', type: 'pail', x: 58, y: 18 },
    { id: 'lifted', type: 'weight', x: 62, y: 1.05 },
    { id: 'tap2', type: 'spout', x: 58, y: 28, startBy: 'pail1' },
  ],
  links: [
    { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
    { id: 'lift', type: 'winch', winch: 'winch', b: 'pail0' },
    { id: 'tether', type: 'rope', a: 'hook', b: 'steel', cutBy: 'plate' },
    { id: 'hold', type: 'rope', a: 'hook2', b: 'bridge' },
    { id: 'pull', type: 'pulleyRope', pulley: 'pulley', a: 'pail2', b: 'lifted' },
  ],
};

// The eighth bench: sunlight and warm air. The sun window's beam goes through a magnifier whose hot
// spot burns away a paper blind; then it bounces off a mirror onto a sun panel that runs a motor (and
// starts a fan). A leaf drifts down into a candle's warm air. A candle's warm air turns a pinwheel belted to a
// winch, and fills a sky lantern that floats up and lights a rocket on a high shelf.
export const SUN_BENCH: Level = {
  name: 'Sun bench',
  parts: [
    { id: 'win', type: 'sunwindow', x: 1, y: 24, rot: 0 },
    { id: 'lens', type: 'magnifier', x: 10, y: 22, rot: 0 },
    { id: 'blind', type: 'paper', x: 15.5, y: 24, len: 8, rot: 6 },
    { id: 'mirror', type: 'mirror', x: 30, y: 24, rot: 9 },
    { id: 'panel', type: 'sunpanel', x: 30, y: 0 },
    { id: 'battery', type: 'battery', x: 22, y: 0 },
    { id: 'motor', type: 'motor', x: 36, y: 1.2 },
    { id: 'conveyor', type: 'conveyor', x: 34, y: 8, len: 10 },
    { id: 'box', type: 'crate', x: 36, y: 10 },
    { id: 'fan', type: 'fan', x: 2, y: 0, dir: 1, startBy: 'panel' },
    { id: 'leaf', type: 'leaf', x: 13, y: 9 },
    { id: 'candle3', type: 'candle', x: 13, y: 0 },
    { id: 'candle', type: 'candle', x: 46, y: 0 },
    { id: 'pw', type: 'pinwheel', x: 49, y: 4 },
    { id: 'winch', type: 'winch', x: 52, y: 33 },
    { id: 'lifted', type: 'crate', x: 53, y: 1 },
    { id: 'candle2', type: 'candle', x: 60, y: 0 },
    { id: 'lantern', type: 'lantern', x: 60, y: 4 },
    { id: 'shelf', type: 'plank', x: 60, y: 26, len: 6, rot: 0 },
    { id: 'rocket', type: 'rocket', x: 62, y: 27.4 },
  ],
  links: [
    { id: 'w', type: 'wire', from: 'battery', to: 'motor', via: ['panel'] },
    { id: 'belt', type: 'belt', from: 'motor', to: 'conveyor' },
    { id: 'belt2', type: 'belt', from: 'pw', to: 'winch' },
    { id: 'lift', type: 'winch', winch: 'winch', b: 'lifted', stop: 8 },
  ],
};

// The ninth bench: timing and water. A crate knocks a sand timer that starts a tap filling a tank (the
// duck rises); a water balloon flies off a slide onto a pin and splashes into a pail; a keg's blast breaks dirt but not the wood behind a stone block; a rubber ball plays
// a drum roll (three hits of one drum).
export const SPLASH_BENCH: Level = {
  name: 'Splash bench',
  parts: [
    { id: 'drop', type: 'crate', x: 4, y: 8 },
    { id: 'timer', type: 'timer', x: 4, y: 0, secs: 2 },
    { id: 'tankL', type: 'plank', x: 7.5, y: 6, len: 12, rot: 6 },
    { id: 'tankR', type: 'plank', x: 18.5, y: 6, len: 12, rot: 6 },
    { id: 'water', type: 'water', x: 8, y: 0, w: 10, h: 1, fillTo: 9 },
    { id: 'duck', type: 'duck', x: 13, y: 2 },
    { id: 'tap', type: 'spout', x: 11, y: 22, startBy: 'timer' },
    { id: 'slide', type: 'plank', x: 26, y: 18, len: 10, rot: 22 },
    { id: 'wb', type: 'waterballoon', x: 23, y: 22 },
    { id: 'pin', type: 'pin', x: 36, y: 8, rot: 0 },
    { id: 'pail', type: 'pail', x: 36, y: 0 },
    { id: 'candle', type: 'candle', x: 41, y: 0 },
    { id: 'keg', type: 'keg', x: 43, y: 1 },
    { id: 'stone', type: 'block', x: 45, y: 1, kind: 'stone' },
    { id: 'wood', type: 'block', x: 47, y: 1, kind: 'wood' },
    { id: 'dirt', type: 'block', x: 43, y: 3, kind: 'dirt' },
    { id: 'drum', type: 'drum', x: 57, y: 0 },
    { id: 'wl', type: 'plank', x: 54, y: 8, len: 14, rot: 6 },
    { id: 'wr', type: 'plank', x: 60, y: 8, len: 14, rot: 6 },
    { id: 'rubber', type: 'ball', x: 57, y: 20, kind: 'rubber' },
    { id: 'tune', type: 'tune', x: 0, y: 0, notes: ['drum', 'drum', 'drum'] },
  ],
  links: [],
};
