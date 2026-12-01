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
  marble: { r: 0.1, density: 3, restitution: 0.4, friction: 0.3, rolling: 0.01 }, // glass
  steel: { r: 0.15, density: 7.8, restitution: 0.3, friction: 0.4, rolling: 0.01 }, // a ball bearing: conducts, and magnets pull it
  boulder: { r: 0.35, density: 5, restitution: 0.05, friction: 0.4, rolling: 0.01 }, // a round stone: rolls like a bowling ball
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
// A big pulley (big: true): its sides hang 1 m apart, so a pail and a weight can pass each other.
export const PULLEY_BIG = { r: 0.5, rodTop: 0.65, plate: { y: 0.7, hw: 0.24, hh: 0.05, r: 0.02 } };

export const HOOK = { plate: { hw: 0.18, hh: 0.05, r: 0.02 }, eye: { y: -0.13, r: 0.08 } };

export const BUTTON = {
  base: { y: 0.06, hw: 0.4, hh: 0.06, r: 0.03 }, // origin = floor contact point
  cap: { y: 0.19, hw: 0.28, hh: 0.07, r: 0.05 }, // plunger at rest
  travel: 0.08,
  pressedAt: 0.04, // pressed once pushed down this far
  springHz: 2,
  preload: 0.2, // spring target above the top stop, in metres
};

// The heavy plate (a button with heavy: true): a wide iron plate on a stiff spring. It only goes
// down (and stays down long enough to count) under about 2 kg: a bowling ball and a crate, a boulder
// and a crate, a full pail. Same travel and press depth as a button.
export const HEAVY = {
  base: { y: 0.06, hw: 0.62, hh: 0.06, r: 0.03 },
  cap: { y: 0.19, hw: 0.52, hh: 0.07, r: 0.05 },
  density: 2,
  mass: 2, // kg that holds it at the pressed depth
  hold: 30, // ticks it must stay down, so a bouncing hit doesn't count
  dampingRatio: 1,
};

// Seesaw (lever). origin = pivot pin. The frame is an A-frame 0.75 m tall; the beam is a plank.
export const SEESAW = {
  height: 0.75,
  beamHh: 0.1, beamR: 0.04,
  legTop: { x: 0.07, y: -0.14 }, legFoot: { x: 0.36, y: -0.69 }, legR: 0.05,
  base: { y: -0.72, hw: 0.46, hh: 0.03, r: 0.02 }, // bottom at exactly -0.75 m: pivot 3 cells above the floor
  limitSteps: 1, // the beam tips at most 15° either way
  lip: { hw: 0.05, hh: 0.09, r: 0.02 },
};

// One domino, standing. origin = bottom centre.
export const DOMINO = { hw: 0.06, hh: 0.25, r: 0.025, density: 1.2, friction: 0.45 };

// A balloon floats: gravity pulls it up (gravityScale -1) and air drag keeps it slow.
export const BALLOON = { r: 0.3, density: 0.4, damping: 4, gravityScale: -1, popReach: 0.03, knot: { y: -0.315, r: 0.04 } };

// A thumbtack. origin = the bottom of its head; point up at rot 0.
export const PIN = { head: { y: 0.045, hw: 0.15, hh: 0.045, r: 0.025 }, shaft: { y1: 0.09, y2: 0.3, r: 0.022 }, tip: 0.33 };

// A desk fan. origin = bottom centre of the base. Air blows from the head along dir.
export const FAN = {
  base: { y: 0.04, hw: 0.26, hh: 0.04, r: 0.02 },
  post: { y1: 0.08, y2: 0.3, r: 0.045 },
  head: { y: 0.52, r: 0.3 }, // low and squat, so it blows on balls sitting beside it
  reach: 4, // metres of air in front
  halfH: 0.7, // half-height of the air stream (reaches a ball beside a fan standing on the same shelf)
  push: 1.8, // newtons per metre of an object's width, right at the fan
  spinUp: 30, // ticks to full speed
};

// ---- Splash Lab ----
// Water pushes up on whatever is in it with the weight of the water it pushes aside
// (Archimedes), and drags on anything moving through it. Density in kg per m² (2D).
export const WATER = { density: 1, drag: 4, drag2: 6, spin: 0.6, right: 30, splashSpeed: 1.2 };

// A raft of lashed logs: light, so it floats with plenty to spare.
export const RAFT = { hh: 0.12, r: 0.06, density: 0.3, friction: 0.9 };

// A rubber duck. origin = centre of its body. It floats upright (rotation locked).
export const DUCK = { body: { r: 0.2 }, head: { x: 0.1, y: 0.2, r: 0.12 }, density: 0.3, friction: 0.3, restitution: 0.3 };

// A tap. origin = the mouth of the nozzle; the pipe runs up then off to the left.
export const SPOUT = {
  nozzle: { y1: 0.05, y2: 0.3, r: 0.07 },
  pipe: { x2: -0.4, y: 0.3, r: 0.07 },
  speed: 3, // m/s of the falling water
  push: 1.2, // N per m/s of water speed over an object's own speed
  wheelPush: 2.5, // the same for a paddle wheel's paddles
  spinUp: 20,
};

// A paddle wheel on a stand, like the hamster wheel's. origin = axle; base 1 m below.
export const WATERWHEEL = {
  hubR: 0.22, // the belt pulley on its back
  disk: 0.4, // the solid wooden wheel
  r: 0.64, // to the paddle tips
  paddle: { hw: 0.14, hh: 0.05, r: 0.02 },
  paddles: 8,
  density: 0.5,
  friction: 0.15, // N·m of axle friction
  legTop: 0.3, legFoot: { x: 0.5, y: -0.94 }, legR: 0.05,
  base: { y: -0.96, hw: 0.62, hh: 0.04, r: 0.02 }, // bottom at exactly -1 m
};

// ---- Music Room ----
/** How hard a hit must be to make a part ring (m/s). */
export const STRIKE = 0.6;

// A brass bell hanging from a ceiling mount. origin = the mount (top).
export const BELL = {
  mount: { y: -0.03, hw: 0.14, hh: 0.03, r: 0.015 },
  stem: { y1: -0.05, y2: -0.14, r: 0.035 },
  dome: { y: -0.36, r: 0.22 },
  lip: { y: -0.5, hw: 0.3, hh: 0.06, r: 0.05 },
};

// A drum standing on the floor. origin = bottom centre. The skin on top is very springy.
export const DRUM = {
  shell: { y: 0.2, hw: 0.36, hh: 0.2, r: 0.05 },
  skin: { y: 0.42, hw: 0.4, hh: 0.035, r: 0.03 },
  bounce: 0.92, // restitution of the skin
};

// A xylophone bar. origin = centre.
export const BAR = { hh: 0.06, r: 0.03 };
/** A bar's pitch from its length in cells: shorter is higher (C4..C6 across 14..4 cells). */
export function barFreq(len: number): number {
  return 523.25 * (8 / len);
}
/** A bell's pitch: note 0 = a deep bell, higher numbers ring higher (semitones above G3). */
export function bellFreq(note: number): number {
  return 196 * Math.pow(2, note / 12);
}

// ---- Spark Factory ----
// A battery. origin = bottom centre.
export const BATTERY = { body: { y: 0.22, hw: 0.32, hh: 0.22, r: 0.05 }, nub: { x: 0.2, y: 0.48, hw: 0.06, hh: 0.04, r: 0.015 } };
// A light bulb on a little base. origin = bottom centre.
export const BULB = { base: { y: 0.09, hw: 0.09, hh: 0.09, r: 0.02 }, glass: { y: 0.34, r: 0.17 }, litTicks: 20 };
// An electric motor. origin = its axle; the feet are 0.3 m below. Belt it to a conveyor.
export const MOTOR = { housing: { y: 0, hw: 0.28, hh: 0.22, r: 0.05 }, feet: { y: -0.26, hw: 0.3, hh: 0.04, r: 0.02 }, pulleyR: 0.12, speed: -10, torque: 400 };
// An electromagnet: when switched on it pulls on steel and iron. origin = centre.
export const MAGNET = { core: { hw: 0.17, hh: 0.24, r: 0.04 }, reach: 2.2, pull: 14 };
// A socket: two brass prongs. A steel ball resting across them completes the circuit. origin = bottom centre.
// The prongs lean out like a V, so a ball dropped near the middle rolls in and settles between them.
export const SOCKET = { plate: { y: 0.03, hw: 0.36, hh: 0.03, r: 0.015 }, prong: { x1: 0.11, y1: 0.08, x2: 0.33, y2: 0.34, r: 0.035 }, catchHw: 0.1, catchTop: 0.5 };

// ---- Wild Garden ----
// A big spotty mushroom. origin = bottom centre.
export const MUSHROOM = { stem: { y: 0.2, hw: 0.11, hh: 0.2, r: 0.05 }, cap: { y: 0.5, hw: 0.42, hh: 0.13, r: 0.12 }, bounce: 0.88 };
// A leaf. Air drag (damping) is what makes it float down gently.
export const LEAF = { hw: 0.3, hh: 0.05, r: 0.045, density: 0.15, damping: 6, wind: 0.12 };
// An apple tree: trunk, a leafy crown, and one branch the apples hang from. origin = bottom of the trunk.
export const TREE = {
  trunk: { y: 1.1, hw: 0.13, hh: 1.1, r: 0.06 },
  crown: { y: 2.45, r: 0.62 },
  branch: { x: 0.6, y: 1.75, hw: 0.5, hh: 0.06, r: 0.04 },
};
export const APPLE = { r: 0.12, density: 0.9, restitution: 0.25, friction: 0.6, stem: 0.09 };
// A flower pot; its sunflower head is a little platform that rises while the pot is watered.
export const POT = {
  pot: { y: 0.18, hw: 0.56, hh: 0.18, r: 0.05 }, // wide, so there's soil to water beside the flower
  head: { hw: 0.22, hh: 0.05, r: 0.04 },
  start: 0.52, // the head starts this high above the pot's bottom (just above the soil)
  speed: 0.6, // m/s while watered
  wetTicks: 3, // keeps growing this long after the water stops
};

// ---- Windy Hill ----
// A paper plane. origin = centre. It never turns over: its nose follows its flight (drawn so),
// and the air holds it up in proportion to its speed squared (lift), as real wings do.
export const PLANE = {
  hw: 0.22, r: 0.045, density: 0.5, friction: 0.35,
  lift: 0.027, // N per (m/s)² of airspeed
  drag: 0.009, // N per (m/s)²: lift ÷ drag is the glide ratio (about 3 to 1)
  maxLift: 1.3, // lift never beats this many times its weight (so it climbs gently, never loops)
  wind: 0.1, // what a fan's air pushes on, side-on (m)
  planform: 0.03, // N per (m/s)² of air rising past the flat of its wings
  fanSlack: 0.3, // a fan's air reaches it this much further above or below the stream
  burn: 45,
};
// A pinwheel on a stick. origin = the hub; the base is 1 m below. Wind turns it; belt it to a conveyor.
export const PINWHEEL = {
  disk: 0.34, // the solid round face (its petals are drawn inside)
  hubR: 0.1, // the belt pulley
  stick: { y1: -0.3, y2: -0.92, r: 0.035 },
  base: { y: -0.96, hw: 0.3, hh: 0.04, r: 0.02 },
  speed: 12, // rad/s in a full-strength breeze
  torque: 60,
  friction: 0.3,
};
// A floor vent that blows air straight up; the column of air spreads out as it rises. origin = bottom centre.
export const VENT = { grate: { y: 0.06, hw: 0.4, hh: 0.06, r: 0.02 }, halfW: 0.42, spread: 0.25, reach: 6, push: 2.0, spinUp: 20, rise: 6.5 }; // rise: m/s of the rising air (planes fly in it)
// A little sail cart on wheels. origin = centre of its deck; the wheels' bottoms are 0.25 m below.
export const CART = {
  deck: { y: 0, hw: 0.45, hh: 0.07, r: 0.03 },
  wheel: { x: 0.3, y: -0.13, r: 0.12 },
  mast: { y1: 0.07, y2: 0.88, r: 0.025 },
  sail: { x: 0.04, y: 0.5, hw: 0.2, hh: 0.32, r: 0.05 },
  density: 0.4, rolling: 0.005,
  wind: 0.8, // the sail catches the breeze
};

// ---- Hot Stuff ----
// A candle on a saucer. origin = bottom centre. Its flame lights anything that burns.
export const CANDLE = {
  saucer: { y: 0.03, hw: 0.21, hh: 0.03, r: 0.015 },
  wax: { y: 0.27, hw: 0.1, hh: 0.21, r: 0.04 },
  flame: 0.6, // height of the flame's middle
  heat: { hw: 0.6, below: 0.5, above: 0.3 }, // the hot zone round the candle (generous: heat spreads)
};
// Burning: things catch when they touch a flame or something already burning.
export const FIRE = {
  margin: 0.3, // a burning thing lights what's this close to it…
  rise: 0.3, // …and more above it (heat rises)
  spreadAfter: 12, // ticks a thing burns before it can light its neighbours
  rope: 24, // ticks for a flame to burn through a rope
  // Along a strip (paper, log), fire creeps from where it started: fast uphill (heat rises),
  // slowly downhill. Speed along a slope = spread × (1 + up × climb fraction − down × fall fraction).
  up: 1.6,
  down: 0.65,
};
// A sheet of paper (static, like a thin shelf). It burns away fast. origin = centre.
export const PAPER = { hh: 0.05, r: 0.025, burn: 50, spread: 0.022 /* m per tick, level */ };
// A wooden log (static). It burns slowly. origin = centre.
export const LOG = { hh: 0.12, r: 0.11, burn: 240, spread: 0.006 };
// A firework rocket. origin = centre. Light its fuse and, after a moment, whoosh: straight up.
export const ROCKET = {
  body: { y: 0.06, hw: 0.12, hh: 0.29, r: 0.09 },
  fins: { y: -0.18, hw: 0.2, hh: 0.07, r: 0.035 },
  fuse: { x: 0.26, y: -0.1 }, // the fuse's tip, curling out from the fins
  density: 0.6,
  delay: 40, // ticks from lighting to lift-off
  thrust: 2.4, // N
  burnTicks: 80,
  damping: 1.5,
};

// ---- Block Quarry ----
// A building block, 0.5 m square. Dirt, stone and wood stay where they're put (even in mid-air);
// sand and crystal fall. A blast breaks dirt, sand and wood, but not stone. Wood burns. origin = centre.
export const BLOCK = { hw: 0.25, r: 0.025, sand: 1.6, crystal: 1.2, burn: 150 };
export type BlockKind = 'dirt' | 'stone' | 'sand' | 'wood' | 'crystal';
// A powder keg: light it (with a flame) and, after its fuse burns down, boom. origin = centre.
export const KEG = { hw: 0.2, hh: 0.24, r: 0.08, density: 0.8, fuse: 45, reach: 1.4, push: 1.6, chain: 6 };
// A mine cart: an iron tub on wheels. origin = centre of its floor.
export const MINECART = {
  floor: { y: 0, hw: 0.42, hh: 0.05, r: 0.03 },
  side: { x: 0.38, y: 0.2, hw: 0.05, hh: 0.22, r: 0.03 },
  wheel: { x: 0.26, y: -0.13, r: 0.11 },
  density: 1.5,
};

// ---- Machine parts ----
// A Flap Door: a wooden panel (as thick as a plank) on an iron hinge pin. origin = the hinge.
export const FLAPDOOR = {
  hh: 0.1, // half the panel's thickness: flush with a shelf plank at the same height
  pin: 0.1, // the hinge pin's radius
  density: 0.6,
  friction: 0.6,
  kick: 1.2, // rad/s it starts to swing with when it unlocks (so an upright drawbridge tips over)
  damping: 0.4, // N·m of hinge friction: it settles instead of swinging on and on
};
// A winch: a drum on a ceiling bracket, with a little belt pulley on its face. origin = the axle.
export const WINCH = {
  drum: 0.2, // radius: the rope comes off its side
  hubR: 0.09, // the belt pulley
  rod: { y1: 0.18, y2: 0.42, r: 0.035 },
  plate: { y: 0.45, hw: 0.22, hh: 0.05, r: 0.02 }, // its top is 2 cells above the axle
  gear: 0.45, // rope speed ÷ belt speed (a hamster's belt runs at 1.8 m/s: 0.8 m/s of rope)
  stop: 2, // cells of rope left when it's all wound in
};
// A pail. origin = bottom centre. Inner width 3 cells (a bowling ball fits), walls 2 cells tall.
export const PAIL = {
  inner: 0.375, // half the inside width
  t: 0.1, // wall and floor thickness
  wall: 0.5, // wall height (from the bottom)
  r: 0.03,
  density: 1.28, // 0.25 kg empty (a light tin pail: lighter than a weight, heavier than a crate)
  handle: 0.9, // the handle's top (where ropes tie on), above the bottom
  fill: 0.5, // kg of water per second while a tap pours into it
  full: 2.5, // kg of water it holds
  spill: 0.34, // tipped past 70° (cos 70°): the water pours out
};
// ---- Clockwork toys: Flip Flap, Pop-Up Spring, Wind-up Mouse ----
// A Flip Flap: a one-way gate. A thin board hangs from a hinge on a little bracket; its stop
// lets it swing open one way only, and it falls shut again after something passes.
// origin = the hinge pin. At rot 0 the board hangs straight down and opens to +x (dir 1);
// dir -1 opens the other way. It works the same in any of its four quarter-turns: turned, it
// is pulled shut exactly as hard as it would be hanging down (see Sim.flapsShut), so a
// floor hatch, a ceiling hatch and an upright gate all open just as easily.
export const FLIPFLAP = {
  len: 0.85, // the board reaches this far from the hinge: hung 4 cells up, it clears the floor by 0.15 m (too small for a marble)
  board: { hw: 0.045, r: 0.03 },
  knuckle: 0.06, // the hinge barrel
  plate: { y: 0.075, hw: 0.14, hh: 0.045, r: 0.02 }, // the bracket (top 0.12 m above the hinge)
  open: Math.PI / 2, // how far it can swing open: a quarter turn (then a bowling ball fits under a hinge 4 cells up)
  density: 0.25,
  friction: 0.02, // N·m of hinge friction (so it settles shut instead of swinging for ever)
};

// A Pop-Up Spring: a loaded spring under a plate. origin = bottom centre of the housing.
// Rotation in 15° steps (0 = plate up). When something touches the plate (or `startBy` fires)
// it springs once: whatever is on the plate gets its speed along the spring's axis SET to
// SPRING.speed[coils - 1], whatever it weighed and however it landed.
export const SPRING = {
  housing: { y: 0.085, hw: 0.25, hh: 0.085, r: 0.03 }, // 0 … 0.17
  plate: { hw: 0.25, hh: 0.04, r: 0.03 }, // plate body origin = plate centre
  rest: 0.21, // plate centre at rest: its top is exactly 1 cell up
  coil: { hw: 0.16, hh: 0.085 }, // the coil under the plate, hidden in the housing until it springs
  rise: 0.17, // how far the plate pops up
  riseTicks: 3,
  speed: [5, 6.5, 8], // m/s for 1, 2, 3 coils
  touch: 0.01, // a contact this close counts as touching the plate (m)
  facing: 0.5, // …if it's on the plate's face: contact normal within 60° of the spring's axis
};

// A Wind-up Mouse. origin = bottom centre (wheels on the ground); drawn facing +x, mirrored
// for dir -1. It drives itself along the ground like a little motor with a force cap, turns
// round when it bumps something fixed (or gets stuck), and runs down after MOUSE.run ticks.
export const MOUSE = {
  cy: 0.125, // the body's centre (its physics origin) above its bottom
  wheel: { x1: -0.12, x2: 0.1, y: 0.04, r: 0.04 },
  body: { x1: -0.11, x2: 0.03, y: 0.145, r: 0.105 }, // capsule: its flat back is exactly 1 cell up
  head: { x: 0.13, y: 0.2, r: 0.085 },
  // its nose is held high, above a domino's middle, so a push tips the domino over instead of sliding it
  snout: { x: 0.215, y: 0.26, r: 0.045 },
  ear: { x: 0.1, y: 0.29, r: 0.06 },
  back: 0.25, // a candle sits on its back at this height
  density: 4.6, // about 0.53 kg
  speed: 1.2, // m/s along the ground (relative to the ground: it adds to a moving belt)
  force: 2.4, // N: the most its wheels can push
  grip: 0.9, // its wheels slip on ground steeper than this (cos of ~25°): it climbs 15°, not 30°
  run: 480, // ticks it runs for once wound (8 s)
  turnGap: 10, // ticks between turns (so it doesn't jitter at a wall)
  stall: 40, // it's stuck if its wheels haven't carried it…
  progress: 0.1, // …this far (m, over the ground) in that many ticks: it gives up and turns round
  candle: { dx: -0.12, reach: 1 }, // a candle rides this far back from the middle; snaps on from up to 1 cell above
};

// ---- Version 2.0 themed parts: sand timer, water balloon, sunbeam kit, sky lantern ----
// A Sand Timer: an hourglass in a wooden frame. origin = bottom centre.
export const TIMER = {
  hw: 0.18, h: 0.62, r: 0.04, // 1.5 × 2.5 cells
  cap: 0.08, // the wooden top and bottom
  glassHw: 0.12, // half the glass's width (drawing only: the whole frame is solid)
  steps: [2, 4, 6, 8], // the settings, in seconds
};
// A Water Balloon. origin = centre.
export const WBALLOON = {
  r: 0.25, density: 1, restitution: 0.1, friction: 0.7, rolling: 0.02,
  burst: 6, // m/s: a landing this hard bursts it (a straight drop of about 1.8 m, 7 cells)
  pinReach: 0.03, // its skin reaching a pin's point
  splashDown: 3, // m: its water falls this far below where it burst (a splash 1.5 m wide)
};
// The sunbeam kit. A Sun Window (2 × 2 cells, on a wall) shines a beam along its rot.
export const SUNWINDOW = { hw: 0.25, r: 0.04, start: 0.37 /* the beam starts this far out from its middle */ };
export const BEAM = { bounces: 8, reach: 24 /* m per leg */ };
// A Mirror: a thin plank 4 cells long, silvered on one face. origin = centre.
export const MIRROR = { hw: 0.5, hh: 0.05, r: 0.03, face: 0 /* hit normal · face normal above this: the silver side (its rounded ends count too) */ };
// A Sun Panel: 4 cells wide. origin = the middle of its back.
export const SUNPANEL = { hw: 0.5, hh: 0.08, r: 0.03 };
// A Magnifier: a lens on a stand. The lens turns (rot = its axis); the stand stays upright. Light
// passes the whole magnifier (its shapes are on GLASS_BITS, which the beam ignores).
export const MAGNIFIER = {
  base: { y: 0.03, hw: 0.14, hh: 0.03, r: 0.015 },
  post: { y1: 0.06, y2: 0.3, r: 0.03 },
  lens: { y: 0.52, half: 0.2, r: 0.1 }, // a lens seen edge-on: a capsule across the axis
  accept: 2, // the beam must come within 2 steps (30°) of its axis
  catch: 0.36, // m: a beam passing this close to the lens's middle goes through it (a bit more than the lens)
  focus: 1, // m from the lens to the hot spot
  depth: 0.4, // …or, on a surface up to this much further, the spot is on that surface (a little out of focus is still hot)
  spot: 0.15, // half-size of the hot spot
  dwell: 30, // ticks the spot must stay put before it lights anything
  still: 0.02, // m: the spot counts as staying put if it moves less than this in a tick
};
export const GLASS_BITS = '2';
// A Sky Lantern: a paper lantern. origin = centre.
export const LANTERN = {
  hw: 0.19, hh: 0.25, r: 0.09,
  density: 0.27, // about 50 g
  damping: 12, // the air holds it back: it floats up at about 2 m/s, slides up a 30° ceiling at about 0.5 m/s, drifts down at 0.8 m/s
  warm: 120, // ticks of heat to fill it with hot air
  lift: 1.75, // N of hot-air lift while it rises (it can carry about 0.12 kg: a marble or a duck, not a crate)
  rise: 600, // ticks it rises for
  hover: 120, // then ticks it just floats
  heat: { side: 0.25, below: 0.25, above: 0.3 }, // its little flame's heat zone, round the lantern (more above: heat rises)
  pinReach: 0.03,
};
// T6 warm air: a candle (or anything burning) makes a weak column of rising air above its flame.
// Only light things feel it: pinwheels, sky lanterns, leaves and paper planes.
export const WARM = { hw: 0.4, spread: 0.8 /* it widens by this much per metre it rises… */, maxHw: 0.8 /* …up to this half-width */, reach: 1.5, push: 0.25, rise: 1.5, spin: 1 };
// T5 tanks: a water part with fillTo rises this fast while a tap pours into it.
export const TANK = { rate: 0.1 /* m/s = 0.4 cells/s */ };
// Tunes with repeats: hits of the same note count only this many ticks apart.
export const REPEAT_GAP = 10;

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

/** A pulley's wheel radius: a big pulley's two sides hang 1 m apart (room for a pail). */
export function pulleyR(big?: boolean): number {
  return big ? PULLEY_BIG.r : PULLEY.r;
}

export function pulleyShape(big = false): Prim[] {
  const P = PULLEY;
  if (big) {
    const B = PULLEY_BIG;
    return [
      { k: 'circle', x: 0, y: 0, r: B.r },
      { k: 'capsule', x1: 0, y1: B.r - 0.02, x2: 0, y2: B.rodTop, r: P.rod.r },
      { k: 'rbox', x: 0, ...B.plate },
    ];
  }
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

export function buttonBaseShape(heavy = false): Prim[] {
  return [{ k: 'rbox', x: 0, ...(heavy ? HEAVY : BUTTON).base }];
}

export function buttonCapShape(heavy = false): Prim[] {
  // relative to the plunger body's own origin
  const C = (heavy ? HEAVY : BUTTON).cap;
  return [{ k: 'rbox', x: 0, y: 0, hw: C.hw, hh: C.hh, r: C.r }];
}

export function seesawFrameShape(): Prim[] {
  const S = SEESAW;
  return [
    { k: 'capsule', x1: -S.legTop.x, y1: S.legTop.y, x2: -S.legFoot.x, y2: S.legFoot.y, r: S.legR },
    { k: 'capsule', x1: S.legTop.x, y1: S.legTop.y, x2: S.legFoot.x, y2: S.legFoot.y, r: S.legR },
    { k: 'rbox', x: 0, ...S.base },
  ];
}

/** The beam in its own frame (origin = pivot, beam level). lenM long, pivotM from its left end. */
export function seesawBeamShape(lenM: number, pivotM: number): Prim[] {
  const L = SEESAW.lip;
  const beam: Prim = { k: 'rbox', x: lenM / 2 - pivotM, y: 0, hw: lenM / 2, hh: SEESAW.beamHh, r: SEESAW.beamR };
  // A lip at the end of each long arm, so a ball resting there waits to be launched.
  const lip = (x: number): Prim => ({ k: 'rbox', x, y: SEESAW.beamHh + L.hh - 0.03, hw: L.hw, hh: L.hh, r: L.r });
  const left = -pivotM + L.hw, right = lenM - pivotM - L.hw;
  const long = 2 * pivotM < lenM ? [lip(right)] : 2 * pivotM > lenM ? [lip(left)] : [lip(left), lip(right)];
  return [beam, ...long];
}

/** Which way an off-centre seesaw starts tipped, in 15° steps: the long side rests down. */
export function seesawTilt(len: number, pivot: number): number {
  return 2 * pivot < len ? -SEESAW.limitSteps : 2 * pivot > len ? SEESAW.limitSteps : 0;
}

export function dominoShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: DOMINO.hh, hw: DOMINO.hw, hh: DOMINO.hh, r: DOMINO.r }];
}

/** The balloon and its little tied knot underneath (it floats knot-down: rotation is locked). */
export function balloonShape(): Prim[] {
  return [{ k: 'circle', x: 0, y: 0, r: BALLOON.r }, { k: 'circle', x: 0, y: BALLOON.knot.y, r: BALLOON.knot.r }];
}

export function pinShape(): Prim[] {
  const P = PIN;
  return [
    { k: 'rbox', x: 0, ...P.head },
    { k: 'capsule', x1: 0, y1: P.shaft.y1, x2: 0, y2: P.shaft.y2, r: P.shaft.r },
  ];
}

export function fanShape(): Prim[] {
  const F = FAN;
  return [
    { k: 'rbox', x: 0, ...F.base },
    { k: 'capsule', x1: 0, y1: F.post.y1, x2: 0, y2: F.post.y2, r: F.post.r },
    { k: 'circle', x: 0, y: F.head.y, r: F.head.r },
  ];
}

export function raftShape(lenM: number): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: lenM / 2, hh: RAFT.hh, r: RAFT.r }];
}

export function duckShape(): Prim[] {
  const D = DUCK;
  return [{ k: 'circle', x: 0, y: 0, r: D.body.r }, { k: 'circle', x: D.head.x, y: D.head.y, r: D.head.r }];
}

export function spoutShape(): Prim[] {
  const S = SPOUT;
  return [
    { k: 'capsule', x1: 0, y1: S.nozzle.y1, x2: 0, y2: S.nozzle.y2, r: S.nozzle.r },
    { k: 'capsule', x1: 0, y1: S.pipe.y, x2: S.pipe.x2, y2: S.pipe.y, r: S.pipe.r },
  ];
}

/** hangM: a chain this long runs up from the mount (solid, so balls can't pass through it). */
export function bellShape(hangM = 0): Prim[] {
  const B = BELL;
  const chain: Prim[] = hangM > 0 ? [{ k: 'capsule', x1: 0, y1: 0, x2: 0, y2: hangM, r: 0.02 }] : [];
  return [...chain,
    { k: 'rbox', x: 0, ...B.mount },
    { k: 'capsule', x1: 0, y1: B.stem.y1, x2: 0, y2: B.stem.y2, r: B.stem.r },
    { k: 'circle', x: 0, y: B.dome.y, r: B.dome.r },
    { k: 'rbox', x: 0, ...B.lip },
  ];
}

export function drumShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...DRUM.shell }, { k: 'rbox', x: 0, ...DRUM.skin }];
}

export function barShape(lenM: number): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: lenM / 2, hh: BAR.hh, r: BAR.r }];
}

export function batteryShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...BATTERY.body }, { k: 'rbox', ...BATTERY.nub }];
}
export function bulbShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...BULB.base }, { k: 'circle', x: 0, y: BULB.glass.y, r: BULB.glass.r }];
}
export function motorShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...MOTOR.housing }, { k: 'rbox', x: 0, ...MOTOR.feet }];
}
export function magnetShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, ...MAGNET.core }];
}
export function socketShape(): Prim[] {
  const P = SOCKET.prong;
  return [
    { k: 'rbox', x: 0, ...SOCKET.plate },
    { k: 'capsule', x1: -P.x1, y1: P.y1, x2: -P.x2, y2: P.y2, r: P.r },
    { k: 'capsule', x1: P.x1, y1: P.y1, x2: P.x2, y2: P.y2, r: P.r },
  ];
}

export function mushroomShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...MUSHROOM.stem }, { k: 'rbox', x: 0, ...MUSHROOM.cap }];
}
export function leafShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: LEAF.hw, hh: LEAF.hh, r: LEAF.r }];
}
export function treeShape(dir: 1 | -1 = 1): Prim[] {
  const T = TREE;
  return [
    { k: 'rbox', x: 0, ...T.trunk },
    { k: 'circle', x: 0, y: T.crown.y, r: T.crown.r },
    { k: 'rbox', ...T.branch, x: dir * T.branch.x },
  ];
}
export function appleShape(): Prim[] {
  return [{ k: 'circle', x: 0, y: 0, r: APPLE.r }];
}
export function potShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...POT.pot }];
}
export function potHeadShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, ...POT.head }];
}

export function planeShape(): Prim[] {
  return [{ k: 'capsule', x1: -(PLANE.hw - PLANE.r), y1: 0, x2: PLANE.hw - PLANE.r, y2: 0, r: PLANE.r }];
}
export function pinwheelShape(): Prim[] {
  const P = PINWHEEL;
  return [
    { k: 'circle', x: 0, y: 0, r: P.disk },
    { k: 'capsule', x1: 0, y1: P.stick.y1, x2: 0, y2: P.stick.y2, r: P.stick.r },
    { k: 'rbox', x: 0, ...P.base },
  ];
}
export function ventShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...VENT.grate }];
}
export function cartShape(): Prim[] {
  const C = CART;
  return [
    { k: 'rbox', x: 0, ...C.deck },
    { k: 'circle', x: -C.wheel.x, y: C.wheel.y, r: C.wheel.r },
    { k: 'circle', x: C.wheel.x, y: C.wheel.y, r: C.wheel.r },
    { k: 'capsule', x1: 0, y1: C.mast.y1, x2: 0, y2: C.mast.y2, r: C.mast.r },
    { k: 'rbox', ...C.sail },
  ];
}
export function candleShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...CANDLE.saucer }, { k: 'rbox', x: 0, ...CANDLE.wax }];
}
export function paperShape(lenM: number): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: lenM / 2, hh: PAPER.hh, r: PAPER.r }];
}
export function logShape(lenM: number): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: lenM / 2, hh: LOG.hh, r: LOG.r }];
}
export function rocketShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...ROCKET.body }, { k: 'rbox', x: 0, ...ROCKET.fins }];
}

export function blockShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: BLOCK.hw, hh: BLOCK.hw, r: BLOCK.r }];
}
export function kegShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: KEG.hw, hh: KEG.hh, r: KEG.r }];
}
/** The tub (floor and two sides); the wheels are separate bodies. */
export function minecartShape(): Prim[] {
  const M = MINECART;
  return [
    { k: 'rbox', x: 0, ...M.floor },
    { k: 'rbox', ...M.side, x: -M.side.x },
    { k: 'rbox', ...M.side },
  ];
}

/** Which way a flap door opens unless it says: so its free end drops (clockwise when upright). */
export function defaultSwing(rot: number): 1 | -1 {
  return rotCos(rot) < -1e-9 ? 1 : -1;
}

/** The Flap Door's hinge pin (static). */
export function flapdoorPinShape(): Prim[] {
  return [{ k: 'circle', x: 0, y: 0, r: FLAPDOOR.pin }];
}
/** The panel in its own frame: from the hinge along +x, lenM long (its round tip at lenM). */
export function flapdoorPanelShape(lenM: number): Prim[] {
  return [{ k: 'capsule', x1: 0, y1: 0, x2: lenM - FLAPDOOR.hh, y2: 0, r: FLAPDOOR.hh }];
}

/** The winch: drum, rod and ceiling plate (all static; the belt pulley is drawn on the drum). */
export function winchShape(): Prim[] {
  const W = WINCH;
  return [
    { k: 'circle', x: 0, y: 0, r: W.drum },
    { k: 'capsule', x1: 0, y1: W.rod.y1, x2: 0, y2: W.rod.y2, r: W.rod.r },
    { k: 'rbox', x: 0, ...W.plate },
  ];
}

/** A pail: floor and two walls (the handle is drawn, not solid, so things drop in past it). */
export function pailShape(): Prim[] {
  const P = PAIL;
  const wx = P.inner + P.t / 2;
  return [
    { k: 'rbox', x: 0, y: P.t / 2, hw: P.inner + P.t, hh: P.t / 2, r: P.r },
    { k: 'rbox', x: -wx, y: P.wall / 2, hw: P.t / 2, hh: P.wall / 2, r: P.r },
    { k: 'rbox', x: wx, y: P.wall / 2, hw: P.t / 2, hh: P.wall / 2, r: P.r },
  ];
}

/** The Flip Flap's fixed bracket and hinge barrel (origin = hinge, rot 0). */
export function flipflapFrameShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...FLIPFLAP.plate }, { k: 'circle', x: 0, y: 0, r: FLIPFLAP.knuckle }];
}
/** The swinging board, in its own frame (origin = hinge; hangs down at rot 0). */
export function flipflapBoardShape(): Prim[] {
  const L = FLIPFLAP.len;
  return [{ k: 'rbox', x: 0, y: -L / 2 - 0.01, hw: FLIPFLAP.board.hw, hh: L / 2 - 0.01, r: FLIPFLAP.board.r }];
}

export function springHousingShape(): Prim[] {
  return [{ k: 'rbox', x: 0, ...SPRING.housing }];
}
/** The plate and the coil under it, in the plate body's frame (origin = plate centre). */
export function springPlateShape(): Prim[] {
  const P = SPRING.plate, C = SPRING.coil;
  return [{ k: 'rbox', x: 0, y: 0, ...P }, { k: 'rbox', x: 0, y: -P.hh - C.hh, hw: C.hw, hh: C.hh, r: 0.02 }];
}

/** The mouse's solid shape, relative to its bottom centre, facing dir. */
export function mouseShape(dir: 1 | -1 = 1): Prim[] {
  const M = MOUSE;
  return [
    { k: 'circle', x: dir * M.wheel.x1, y: M.wheel.y, r: M.wheel.r },
    { k: 'circle', x: dir * M.wheel.x2, y: M.wheel.y, r: M.wheel.r },
    { k: 'capsule', x1: dir * M.body.x1, y1: M.body.y, x2: dir * M.body.x2, y2: M.body.y, r: M.body.r },
    { k: 'circle', x: dir * M.head.x, y: M.head.y, r: M.head.r },
    { k: 'circle', x: dir * M.snout.x, y: M.snout.y, r: M.snout.r },
    { k: 'circle', x: dir * M.ear.x, y: M.ear.y, r: M.ear.r },
  ];
}

// 45° steps from sqrt (correctly rounded everywhere).
const H = Math.sqrt(0.5);
const COS_SIN_45: [number, number][] = [[1, 0], [H, H], [0, 1], [-H, H], [-1, 0], [-H, -H], [0, -1], [H, -H]];

export function waterwheelShape(): Prim[] {
  const W = WATERWHEEL;
  const out: Prim[] = [{ k: 'circle', x: 0, y: 0, r: W.disk }];
  const mid = W.r - W.paddle.hw;
  for (const [c, s] of COS_SIN_45) out.push({ k: 'rbox', x: c * mid, y: s * mid, hw: W.paddle.hw, hh: W.paddle.hh, r: W.paddle.r, q: [c, s] });
  return out;
}

export function waterwheelStandShape(): Prim[] {
  const W = WATERWHEEL;
  return [
    { k: 'capsule', x1: -0.08, y1: -W.legTop, x2: -W.legFoot.x, y2: W.legFoot.y, r: W.legR },
    { k: 'capsule', x1: 0.08, y1: -W.legTop, x2: W.legFoot.x, y2: W.legFoot.y, r: W.legR },
    { k: 'rbox', x: 0, ...W.base },
  ];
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
    case 'balloon': return [0, BALLOON.knot.y - BALLOON.knot.r + 0.01];
    case 'pail': return [0, PAIL.handle];
    case 'lantern': return [0, -LANTERN.hh + 0.02];
    default: return [0, 0];
  }
}

// ---- Version 2.0 themed parts ----

/** The Sand Timer: one solid box (frame, glass and all). */
export function timerShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: TIMER.h / 2, hw: TIMER.hw, hh: TIMER.h / 2, r: TIMER.r }];
}
export function waterballoonShape(): Prim[] {
  return [{ k: 'circle', x: 0, y: 0, r: WBALLOON.r }];
}
export function sunwindowShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: SUNWINDOW.hw, hh: SUNWINDOW.hw, r: SUNWINDOW.r }];
}
/** The mirror in its own frame (the silver face is +y). */
export function mirrorShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: MIRROR.hw, hh: MIRROR.hh, r: MIRROR.r }];
}
/** The sun panel in its own frame (the face is +y, the origin is its back). */
export function sunpanelShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: SUNPANEL.hh, hw: SUNPANEL.hw, hh: SUNPANEL.hh, r: SUNPANEL.r }];
}
/** The magnifier's stand (upright whatever the lens's rot). */
export function magnifierStandShape(): Prim[] {
  const M = MAGNIFIER;
  return [{ k: 'rbox', x: 0, ...M.base }, { k: 'capsule', x1: 0, y1: M.post.y1, x2: 0, y2: M.post.y2, r: M.post.r }];
}
/** The lens, edge-on, turned so its axis points along rot (rot 0: axis level, lens upright). */
export function magnifierLensShape(rot: number): Prim[] {
  const L = MAGNIFIER.lens;
  const px = -rotSin(rot) * L.half, py = rotCos(rot) * L.half; // along the lens, square to its axis
  return [{ k: 'capsule', x1: -px, y1: L.y - py, x2: px, y2: L.y + py, r: L.r }];
}
export function lanternShape(): Prim[] {
  return [{ k: 'rbox', x: 0, y: 0, hw: LANTERN.hw, hh: LANTERN.hh, r: LANTERN.r }];
}
