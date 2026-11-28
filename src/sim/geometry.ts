// The single source of truth for every part's solid shape.
// The physics builds its colliders from these, the debug overlay draws them, and the
// art checker compares each SVG's silhouette against them. Rule: if it looks solid, it
// is solid, and the outer edge of the ink outline IS the collision boundary.
//
// Units: metres, y up, relative to the part's origin.

import { rotCos, rotSin } from './rot.ts';

export type Prim =
  | { k: 'circle'; x: number; y: number; r: number }
  | { k: 'rbox'; x: number; y: number; hw: number; hh: number; r: number; q?: [number, number] } // rounded box; q = [cos, sin] of its angle
  | { k: 'capsule'; x1: number; y1: number; x2: number; y2: number; r: number };

export const BALLS = {
  rubber: { r: 0.3, density: 0.6, restitution: 0.75, friction: 0.7, rolling: 0.02 },
  bowling: { r: 0.35, density: 5, restitution: 0.05, friction: 0.4, rolling: 0.01 },
  marble: { r: 0.1, density: 3, restitution: 0.4, friction: 0.3, rolling: 0.01 },
} as const;
export type BallKind = keyof typeof BALLS;

export const CRATE = { hw: 0.25, r: 0.04 };
export const PLANK = { hh: 0.1, r: 0.04, thinHh: 0.04, thinR: 0.03 };

export const WEIGHT = {
  block: { x: 0, y: -0.04, hw: 0.26, hh: 0.22, r: 0.05 },
  eye: { x: 0, y: 0.25, r: 0.08 },
};

// A flared pet bowl: flat floor, walls leaning out 15°. Origin = bottom centre.
export const BOWL = { floorHw: 0.7, t: 0.1, wallHh: 0.42, r: 0.03, wallH: 0.88, sensorHw: 0.55 };

export const HAMSTER = {
  wheelR: 0.8,
  hubR: 0.3, // belt pulley on the back of the wheel
  speed: -6, // rad/s once fully awake (clockwise)
  wakeTicks: 45,
  legTop: 0.5, // legs run from (±0.18, -legTop) …
  legFoot: { x: 0.55, y: -0.9 }, // … to here
  legR: 0.05,
  base: { y: -0.94, hw: 0.7, hh: 0.06, r: 0.03 }, // bottom at exactly -1 m: axle 4 cells above whatever it stands on
};

export const CONVEYOR = { r: 0.2, rollerR: 0.16 }; // origin = centre of the drive roller (left end)

export const GEAR = { core: 0.2, pitch: 0.25, teeth: 10, toothX: 0.235, toothHw: 0.045, toothHh: 0.06, toothR: 0.02 };

export const PULLEY = { r: 0.3, rod: { r: 0.03, top: 0.45 }, plate: { y: 0.5, hw: 0.2, hh: 0.05, r: 0.02 } };

export const HOOK = { plate: { hw: 0.18, hh: 0.05, r: 0.02 }, eye: { y: -0.13, r: 0.08 } };

export const BUTTON = {
  base: { y: 0.06, hw: 0.4, hh: 0.06, r: 0.03 }, // origin = floor contact point
  cap: { y: 0.19, hw: 0.28, hh: 0.07, r: 0.05 }, // plunger at rest
  travel: 0.08,
  pressedAt: 0.04, // pressed once pushed down this far
  springHz: 2,
  preload: 0.2, // spring target above the top stop, in metres
};

// ---------- primitives per part ----------

export function crateShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: CRATE.hw, hh: CRATE.hw, r: CRATE.r }];
}

export function weightShape(): Prim[] {
  const b = WEIGHT.block;
  return [{ k: 'rbox', ...b }, { k: 'circle', ...WEIGHT.eye }];
}

export function plankShape(lenM: number, thin = false): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: lenM / 2, hh: thin ? PLANK.thinHh : PLANK.hh, r: thin ? PLANK.thinR : PLANK.r }];
}

export function bowlShape(): Prim[] {
  const { floorHw, t, wallHh, r } = BOWL;
  // Each wall's bottom end sits on the floor's end; the wall leans out by 15°.
  const c = rotCos(1), s = rotSin(1);
  const bx = floorHw - t, by = t + 0.02;
  return [
    { k: 'rbox', x: 0, y: t, hw: floorHw, hh: t, r },
    { k: 'rbox', x: -bx - s * wallHh, y: by + c * wallHh, hw: t, hh: wallHh, r, q: [c, s] },
    { k: 'rbox', x: bx + s * wallHh, y: by + c * wallHh, hw: t, hh: wallHh, r, q: [c, -s] },
  ];
}

export function hamsterWheelShape(): Prim[] {
  return [{ k: 'circle', x: 0, y: 0, r: HAMSTER.wheelR }];
}

export function hamsterStandShape(): Prim[] {
  const H = HAMSTER;
  return [
    { k: 'capsule', x1: -0.18, y1: -H.legTop, x2: -H.legFoot.x, y2: H.legFoot.y, r: H.legR },
    { k: 'capsule', x1: 0.18, y1: -H.legTop, x2: H.legFoot.x, y2: H.legFoot.y, r: H.legR },
    { k: 'rbox', x: 0, ...H.base },
  ];
}

export function conveyorShape(lenM: number): Prim[] {
  return [{ k: 'capsule', x1: 0, y1: 0, x2: lenM - 2 * CONVEYOR.r, y2: 0, r: CONVEYOR.r }];
}

/** Gear teeth angles use exact 36° steps from a sqrt table, never Math.sin. */
export function gearShape(): Prim[] {
  const out: Prim[] = [{ k: 'circle', x: 0, y: 0, r: GEAR.core }];
  for (let i = 0; i < GEAR.teeth; i++) {
    const [c, s] = COS_SIN_36[i];
    out.push({ k: 'rbox', x: c * GEAR.toothX, y: s * GEAR.toothX, hw: GEAR.toothHw, hh: GEAR.toothHh, r: GEAR.toothR, q: [c, s] });
  }
  return out;
}

export function pulleyShape(): Prim[] {
  const P = PULLEY;
  return [
    { k: 'circle', x: 0, y: 0, r: P.r },
    { k: 'capsule', x1: 0, y1: P.r - 0.02, x2: 0, y2: P.rod.top, r: P.rod.r },
    { k: 'rbox', x: 0, ...P.plate },
  ];
}

export function hookShape(): Prim[] {
  return [
    { k: 'rbox', x: 0, y: 0, ...HOOK.plate },
    { k: 'circle', x: 0, y: HOOK.eye.y, r: HOOK.eye.r },
  ];
}

export function buttonBaseShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...BUTTON.base }];
}

export function buttonCapShape(): Prim[] {
  // relative to the plunger body's own origin
  return [{ k: 'rbox', x: 0, y: 0, hw: BUTTON.cap.hw, hh: BUTTON.cap.hh, r: BUTTON.cap.r }];
}

// cos/sin of k·36°, from exact radicals (sqrt is correctly rounded everywhere).
const S5 = Math.sqrt(5);
const C36 = (1 + S5) / 4;
const S36 = Math.sqrt(10 - 2 * S5) / 4;
const C72 = (S5 - 1) / 4;
const S72 = Math.sqrt(10 + 2 * S5) / 4;
const COS_SIN_36: [number, number][] = [
  [1, 0], [C36, S36], [C72, S72], [-C72, S72], [-C36, S36],
  [-1, 0], [-C36, -S36], [-C72, -S72], [C72, -S72], [C36, -S36],
];

/** Where a rope ties on, in part-local metres. */
export function ropePoint(type: string): [number, number] {
  switch (type) {
    case 'hook': return [0, HOOK.eye.y];
    case 'weight': return [WEIGHT.eye.x, WEIGHT.eye.y];
    case 'crate': return [0, CRATE.hw];
    default: return [0, 0];
  }
}
