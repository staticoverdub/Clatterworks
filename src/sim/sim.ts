// Builds a Box2D world from level data and steps it at a fixed 60 Hz.
// Everything here must be deterministic: no Math.random, no Math.sin/cos,
// no wall-clock time. Game logic (triggers, couplings, pulleys) runs inside step().
// Every collider comes from geometry.ts, the same shapes the art is checked against.

/* eslint-disable @typescript-eslint/no-explicit-any */
import { CELL, type Level, type LinkDef, type PartDef, type Trigger } from './level.ts';
import { ROT_STEP_RAD, rotCos, rotSin } from './rot.ts';
import { hashFloats } from './determinism-scene.ts';
import { partPrims, mountOf } from './placement.ts';
import { FLIPFLAP, SPRING, MOUSE, flipflapFrameShape, flipflapBoardShape, springHousingShape, springPlateShape, mouseShape } from './geometry.ts';
import {
  BALLS, BALLOON, BOWL, BUTTON, CRATE, DOMINO, FAN, PIN, SEESAW, WEIGHT, CONVEYOR, GEAR, HAMSTER, PULLEY,
  BLOCK, KEG, MINECART, blockShape, kegShape, minecartShape,
  HEAVY, FLAPDOOR, WINCH, PAIL, defaultSwing, flapdoorPinShape, flapdoorPanelShape, winchShape, pailShape,
  PLANE, PINWHEEL, VENT, CART, CANDLE, FIRE, PAPER, LOG, ROCKET, planeShape, pinwheelShape, ventShape, cartShape, candleShape, paperShape, logShape, rocketShape,
  MUSHROOM, LEAF, APPLE, POT, mushroomShape, leafShape, treeShape, appleShape, potShape, potHeadShape,
  WATER, RAFT, DUCK, SPOUT, WATERWHEEL, DRUM, STRIKE, BULB, MOTOR, MAGNET, SOCKET, batteryShape, bulbShape, motorShape, magnetShape, socketShape, bellShape, drumShape, barShape, raftShape, duckShape, spoutShape, waterwheelShape, waterwheelStandShape,
  balloonShape, dominoShape, fanShape, pinShape, seesawBeamShape, seesawFrameShape, seesawTilt, bowlShape, buttonBaseShape, buttonCapShape, conveyorShape, crateShape, gearShape,
  hamsterStandShape, hamsterWheelShape, hookShape, plankShape, pulleyShape, pulleyR, ropePoint, weightShape,
  TIMER, WBALLOON, SUNWINDOW, BEAM, MIRROR, MAGNIFIER, GLASS_BITS, LANTERN, WARM, TANK, REPEAT_GAP,
  timerShape, waterballoonShape, sunwindowShape, mirrorShape, sunpanelShape, magnifierStandShape, magnifierLensShape, lanternShape,
  type Prim,
} from './geometry.ts';

type B2 = any;
type Id = any;

export const DT = 1 / 60;
// Physics advances in STEPS_PER_TICK small steps per 60 Hz game tick, each with SUBSTEPS
// solver sub-steps. Box2D only creates a contact once two shapes are within 2 cm, so a step
// must be short enough that nothing moves much further than that between checks.
export const STEPS_PER_TICK = 8;
export const SUBSTEPS = 4;
// Continuous-collision threshold: sweep ahead once a body moves more than this fraction of
// its own size in one step. Box2D's default (0.5) let a falling crate sink 2 cm into a button.
const SAFETY = 0.1;
// Every loose object (ball, crate, weight) is a Box2D "bullet": swept collision against
// moving parts as well as static ones, so a fast crate cannot pass into a light plunger.

interface Mat { friction?: number; restitution?: number; density?: number; rolling?: number; group?: number; ghost?: boolean; glass?: boolean }

export interface PartRuntime {
  def: PartDef;
  body?: Id; // the main body (static or dynamic)
  rotor?: Id; // the spinning body for hamster wheel, conveyor roller, gear
  cap?: Id; // button plunger
  joint?: Id; // the rotor's axle joint
  shapes: Id[];
  awake?: boolean; // hamster
  wakeTick?: number;
  pressed?: boolean; // button
  occupied?: boolean; // bowl
  beltSpeed?: number; // conveyor surface speed, m/s
  beltDist?: number; // how far the belt surface has travelled (for drawing)
  bodies?: Id[]; // dominoes: one body each
  beam?: Id; // seesaw
  popped?: boolean; // balloon
  popTick?: number;
  lastPose?: BodyPose; // balloon: where it was when it popped
  on?: boolean; // fan, spout
  onTick?: number;
  streamEnd?: number; // spout: where its water lands (world y, metres)
  wet?: boolean; // loose things: in the water right now
  rungTick?: number; // bell, drum, bar: when it was last struck
  strikes?: number; // how many times
  inside?: number; // goal: ticks the target has been inside
  done?: boolean; // goal or tune: finished
  played?: string[]; // tune: the notes played so far
  powered?: boolean; // bulb, motor, magnet: electricity is flowing to it
  litFor?: number; // bulb: ticks it has been lit
  closed?: boolean; // socket: steel is resting across its prongs
  head?: Id; // pot: the sunflower's rising head (a kinematic body)
  wetTick?: number; // pot: last tick the tap's water reached it
  dropped?: boolean; // apple: has fallen from its tree
  mass?: number; // plane: its mass (kg), for the lift limit
  fireTick?: number; // burnable things: when it caught fire
  soaked?: boolean; // put out by water: it won't burn again
  box?: [number, number, number, number]; // paper, log: x0, x1, y0, y1 (static, so worked out once)
  litTick?: number; // rocket: when its fuse was lit
  front?: FireFront; // paper, log: how far along it the fire has crept
  fired?: boolean; // trigger sources: has it gone off (latches: see Sim.fired)
  heldTicks?: number; // heavy plate: ticks it has been held down
  panel?: Id; // flap door: the swinging panel
  opened?: boolean; // flap door: unlocked
  latched?: boolean; // flap door: swung (nearly) all the way open, and stays there
  openTick?: number;
  water?: number; // pail: kg of water in it
  pourTick?: number; // pail: last tick a tap's stream went into it
  baseMass?: { m: number; cx: number; cy: number; I: number }; // pail: its own mass (empty)
  wound?: number; // winch: metres of rope wound in so far
  // ---- clockwork toys ----
  leaf?: Id; // flip flap: the swinging board
  plate?: Id; // spring: the plate (a kinematic body that pops up when it fires)
  sprungTick?: number; // spring: when it fired
  facing?: 1 | -1; // mouse: which way it's walking now
  ground?: [number, number, number, number]; // mouse: ground normal (into the mouse) and the ground's velocity, from the last tick
  turnTick?: number; // mouse: when it last turned round
  stallFor?: number; // mouse: ticks it has been stuck
  pace?: number; // mouse: where its odometer stood when it last made progress (to tell when it's stuck)
  turnNow?: boolean; // mouse: turning round at the end of this tick
  odo?: number; // mouse: how far its wheels have rolled (for drawing)
  riders?: string[]; // mouse: candles riding on its back
  mount?: string; // candle: the mouse it rides on
  startTick?: number; // sand timer: when its sand started running
  hardHit?: boolean; // water balloon: hit something hard enough to burst
  burst?: string; // water balloon: why it is bursting now ('pin', 'hit', 'heat')
  lit?: boolean; // sun panel: the beam is on its face now
  spot?: { x: number; y: number; dwell: number }; // magnifier: its hot spot, and ticks it has stayed put
  warmth?: number; // sky lantern: ticks of heat so far
  liftTick?: number; // sky lantern: when it filled with hot air
  depth?: number; // a filling tank (water with fillTo): how deep it is now (m)
  streamHit?: string; // tap: the part its stream lands on
  noteTick?: Record<string, number>; // tune: when each note last counted (for repeats)
}

/** The sunbeam as it is now: its straight legs, and where magnifiers focus it. */
export interface BeamView {
  legs: { ax: number; ay: number; bx: number; by: number; from: string }[];
  spots: { id: string; x: number; y: number; hot: boolean }[];
  lit: string[]; // sun panels whose face it reaches
}

/**
 * Fire creeping along a strip (paper, log), as fractions of its length from end A (t = 0) to B (t = 1).
 * It starts at `from` and spreads `upRate` per tick towards B and `downRate` towards A.
 */
export interface FireFront { from: number; lo: number; hi: number; upRate: number; downRate: number; full?: number }

/** A strip's ends (m): A = t 0, B = t 1, plus its half thickness. */
export function stripOf(d: PartDef): { ax: number; ay: number; bx: number; by: number; hh: number; len: number } | null {
  if (d.type !== 'paper' && d.type !== 'log') return null;
  const len = d.len * CELL, c = rotCos(d.rot), s = rotSin(d.rot);
  const x = d.x * CELL, y = d.y * CELL;
  return { ax: x - (c * len) / 2, ay: y - (s * len) / 2, bx: x + (c * len) / 2, by: y + (s * len) / 2, hh: d.type === 'paper' ? PAPER.hh : LOG.hh, len };
}

interface Loose { id: string; body: Id; reach: number; width: number; up: number; area: number; round: boolean; floats: boolean; metal: boolean }

/** A rope joint: a plain rope (a ↔ b), or a winch's rope (a = the winch). */
interface RopeRt {
  link: LinkDef & { type: 'rope' | 'winch' };
  a: string;
  b: string;
  joint: Id;
  len: number; // its current longest length (a winch shortens it)
  cut: boolean;
  cutTick?: number;
  popped?: boolean;
  burnt?: boolean;
  heat?: number;
  minLen?: number; // winch: wound in this far, it stops
}

/** A splash of water (a pail spilling): wets what's in the box for a moment. */
interface Splash { x0: number; x1: number; y0: number; y1: number; tick: number; from: string; gave: Set<string> }
const SPLASH = { ticks: 30, hw: 0.75, up: 0.25, down: 0.75, water: 1, wet: 120 };

export interface RopeView {
  id: string;
  ax: number; ay: number; bx: number; by: number;
  maxLen: number;
  cut: boolean;
  cutTick?: number;
  popped?: boolean; // its balloon burst (no scissors)
  burnt?: boolean; // a flame burned through it
  heat?: number; // ticks a flame has been on it
  winch?: string; // a winch's rope: the winch's id (end a is on its drum)
}

export interface BodyPose { x: number; y: number; a: number }
/** Something bumped into something: for sounds only, never fed back into the physics. */
export interface Hit { a: string; b: string; speed: number; x: number; y: number }
export type SimEvent = { tick: number; text: string };

interface PulleyRt {
  link: LinkDef & { type: 'pulleyRope' };
  ga: [number, number];
  gb: [number, number];
  la: [number, number]; // local tie-on points
  lb: [number, number];
  A: Id; // the bodies they're on
  B: Id;
  total: number;
}

/** How far below its centre a loose object reaches (its radius, roughly). */
function lowReach(d: PartDef): number {
  if (d.type === 'ball') return BALLS[d.kind].r;
  if (d.type === 'crate') return CRATE.hw;
  if (d.type === 'weight') return -(WEIGHT.block.y - WEIGHT.block.hh);
  if (d.type === 'balloon') return BALLOON.r;
  if (d.type === 'duck') return DUCK.body.r;
  if (d.type === 'raft') return RAFT.hh;
  if (d.type === 'leaf') return LEAF.hh;
  if (d.type === 'apple') return APPLE.r;
  if (d.type === 'plane') return PLANE.r;
  if (d.type === 'cart') return -(CART.wheel.y - CART.wheel.r);
  if (d.type === 'rocket') return -(ROCKET.fins.y - ROCKET.fins.hh);
  if (d.type === 'block') return BLOCK.hw;
  if (d.type === 'keg') return KEG.hh;
  if (d.type === 'minecart') return -(MINECART.wheel.y - MINECART.wheel.r);
  if (d.type === 'mouse') return MOUSE.cy;
  if (d.type === 'waterballoon') return WBALLOON.r;
  if (d.type === 'lantern') return LANTERN.hh;
  return 0; // (a pail's origin is its bottom)
}

/** Solid area (m²) of a loose thing, for buoyancy, and whether it is roundish. */
function areaOf(d: PartDef): { area: number; round: boolean } {
  if (d.type === 'ball') return { area: Math.PI * BALLS[d.kind].r * BALLS[d.kind].r, round: true };
  if (d.type === 'crate') return { area: 4 * CRATE.hw * CRATE.hw, round: false };
  if (d.type === 'weight') return { area: 4 * WEIGHT.block.hw * WEIGHT.block.hh, round: false };
  if (d.type === 'dominoes') return { area: 4 * DOMINO.hw * DOMINO.hh, round: false };
  if (d.type === 'duck') return { area: Math.PI * (DUCK.body.r * DUCK.body.r + DUCK.head.r * DUCK.head.r), round: true };
  if (d.type === 'raft') return { area: 2 * d.len * CELL * RAFT.hh, round: false };
  if (d.type === 'leaf') return { area: 4 * LEAF.hw * LEAF.hh, round: false };
  if (d.type === 'apple') return { area: Math.PI * APPLE.r * APPLE.r, round: true };
  if (d.type === 'plane') return { area: 4 * PLANE.hw * PLANE.r, round: false };
  if (d.type === 'cart') return { area: 4 * CART.deck.hw * CART.deck.hh * 2, round: false };
  if (d.type === 'rocket') return { area: 4 * ROCKET.body.hw * ROCKET.body.hh, round: false };
  if (d.type === 'block') return { area: 4 * BLOCK.hw * BLOCK.hw, round: false };
  if (d.type === 'keg') return { area: 4 * KEG.hw * KEG.hh, round: false };
  if (d.type === 'minecart') return { area: 0.12, round: false };
  if (d.type === 'mouse') return { area: 0.09, round: false };
  if (d.type === 'waterballoon') return { area: Math.PI * WBALLOON.r * WBALLOON.r, round: true };
  if (d.type === 'lantern') return { area: 4 * LANTERN.hw * LANTERN.hh, round: false };
  return { area: 0, round: true };
}

/** How wide a loose object is to the wind (air pushes on its width). */
function windWidth(d: PartDef): number {
  if (d.type === 'ball') return 2 * BALLS[d.kind].r;
  if (d.type === 'crate') return 2 * CRATE.hw;
  if (d.type === 'weight') return 2 * WEIGHT.block.hh;
  if (d.type === 'balloon') return 2 * BALLOON.r;
  if (d.type === 'dominoes') return 2 * DOMINO.hh;
  if (d.type === 'duck') return 2 * DUCK.body.r;
  if (d.type === 'raft') return 2 * RAFT.hh;
  if (d.type === 'leaf') return LEAF.wind; // so light that a breeze would fling it: its drag does the rest
  if (d.type === 'apple') return 2 * APPLE.r;
  if (d.type === 'plane') return PLANE.wind;
  if (d.type === 'cart') return CART.wind;
  if (d.type === 'rocket') return 2 * ROCKET.body.hh;
  if (d.type === 'block') return 2 * BLOCK.hw;
  if (d.type === 'keg') return 2 * KEG.hh;
  if (d.type === 'minecart') return 2 * MINECART.side.hh;
  if (d.type === 'pail') return PAIL.wall;
  if (d.type === 'mouse') return 2 * MOUSE.body.r;
  if (d.type === 'waterballoon') return 2 * WBALLOON.r;
  if (d.type === 'lantern') return 2 * LANTERN.hh;
  return 0;
}

/** A prim moved by (dx, dy). */
function shifted(p: Prim, dx: number, dy: number): Prim {
  if (p.k === 'capsule') return { ...p, x1: p.x1 + dx, y1: p.y1 + dy, x2: p.x2 + dx, y2: p.y2 + dy };
  return { ...p, x: p.x + dx, y: p.y + dy };
}

/** How wide a loose thing is to air blowing up from below. */
function upWidth(d: PartDef): number {
  if (d.type === 'plane') return 0; // its wings ride the rising air instead (see glide)
  if (d.type === 'ball') return 2 * BALLS[d.kind].r;
  if (d.type === 'rocket') return 2 * ROCKET.fins.hw;
  if (d.type === 'cart') return 2 * CART.deck.hw;
  return windWidth(d);
}

/** Does the segment (ax, ay)–(bx, by) pass through the box [x0, x1, y0, y1]? (Liang–Barsky clipping) */
function segHitsBox(ax: number, ay: number, bx: number, by: number, z: [number, number, number, number]): boolean {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  const clip = (p: number, q: number) => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, ax - z[0]) && clip(dx, z[1] - ax) && clip(-dy, ay - z[2]) && clip(dy, z[3] - ay) && t0 <= t1;
}

/** Axis-aligned box round a part's start shapes (arithmetic only). */
function primsBox(prims: Prim[]): [number, number, number, number] {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const pt = (x: number, y: number, r: number) => {
    if (x - r < x0) x0 = x - r;
    if (x + r > x1) x1 = x + r;
    if (y - r < y0) y0 = y - r;
    if (y + r > y1) y1 = y + r;
  };
  for (const p of prims) {
    if (p.k === 'circle') pt(p.x, p.y, p.r);
    else if (p.k === 'capsule') { pt(p.x1, p.y1, p.r); pt(p.x2, p.y2, p.r); }
    else {
      const c = p.q ? p.q[0] : 1, sn = p.q ? p.q[1] : 0;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pt(p.x + c * u * p.hw - sn * v * p.hh, p.y + sn * u * p.hw + c * v * p.hh, 0);
    }
  }
  return [x0, x1, y0, y1];
}

export class Sim {
  readonly b2: B2;
  readonly level: Level;
  world: Id;
  tick = 0;
  parts = new Map<string, PartRuntime>();
  events: SimEvent[] = [];
  success = false;
  successTick = -1;
  /** Deepest overlap seen between any two touching shapes, in metres (≤ 0). */
  worstSeparation = 0;
  worstSeparationTick = -1;
  worstSeparationPair: [string, string] = ['', ''];
  private worstPair: [string, string] = ['', ''];
  private owners = new Map<number, string>();
  private ropes = new Map<string, RopeRt>();
  private splashList: Splash[] = [];
  private pulleys: PulleyRt[] = [];
  private loose: Loose[] = []; // free-moving objects that can trigger things and feel the wind
  private dynamics: Id[] = []; // every dynamic body, in build order
  private groups = new Map<string, number>();
  /** Impacts since the renderer last drained them (capped, so headless runs don't grow it). */
  private hits: Hit[] = [];

  constructor(b2: B2, level: Level) {
    this.b2 = b2;
    this.level = level;
    const wd = b2.b2DefaultWorldDef();
    wd.gravity.Set(0, -10);
    wd.enableSleep = false; // sleeping bodies would ignore conveyors and couplings
    // Stiff contacts that push apart quickly keep objects from visibly sinking into each
    // other, even a bowling ball landing on a light crate (tested in tools/physics-tests.mjs).
    wd.contactHertz = 240;
    wd.contactSpeed = 10;
    wd.hitEventThreshold = 0.5; // m/s: slower touches are silent
    this.world = b2.b2CreateWorld(wd);
    wd.delete();
    this.assignGroups();
    this.buildBounds();
    const parts = [...level.parts].sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const p of parts) this.buildPart(p);
    const links = [...level.links].sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const l of links) this.buildLink(l);
    this.hangApples();
    this.mountCandles();
  }

  /** Apples start fixed to their tree (a weld), until the tree is bumped. */
  private hangApples() {
    const b2 = this.b2;
    for (const rt of [...this.parts.values()].sort((a, b) => (a.def.id < b.def.id ? -1 : 1))) {
      const d = rt.def;
      if (d.type !== 'apple' || !d.on) continue;
      const tree = this.parts.get(d.on);
      if (!tree?.body) continue;
      const jd = b2.b2DefaultWeldJointDef();
      jd.base.bodyIdA = tree.body;
      jd.base.bodyIdB = rt.body;
      const [ax, ay] = this.pos(rt.body);
      const [tx, ty] = this.pos(tree.body);
      jd.base.localFrameA.p.Set(ax - tx, ay - ty);
      jd.base.localFrameB.p.Set(0, 0);
      rt.joint = b2.b2CreateWeldJoint(this.world, jd);
      jd.delete();
    }
  }

  destroy() {
    this.b2.b2DestroyWorld(this.world);
  }

  /** Parts joined by a gear mesh share a negative collision group so their teeth can touch. */
  private assignGroups() {
    let next = 1;
    const meshes = [...this.level.links].filter((l) => l.type === 'mesh').sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const l of meshes) {
      if (l.type !== 'mesh') continue;
      const g = this.groups.get(l.from) ?? this.groups.get(l.to) ?? -next++;
      this.groups.set(l.from, g);
      this.groups.set(l.to, g);
    }
    for (const p of [...this.level.parts].sort((a, b) => (a.id < b.id ? -1 : 1))) {
      if ((p.type === 'hamster' || p.type === 'waterwheel') && !this.groups.has(p.id)) this.groups.set(p.id, -next++);
    }
  }

  // ---------- building ----------

  private makeBody(kind: 'static' | 'dynamic' | 'kinematic', x: number, y: number, rot = 0, bullet = false, opt: { gravityScale?: number; damping?: number; lockRotation?: boolean } = {}) {
    const b2 = this.b2;
    const def = b2.b2DefaultBodyDef();
    def.type = kind === 'static' ? b2.b2BodyType.b2_staticBody : kind === 'kinematic' ? b2.b2BodyType.b2_kinematicBody : b2.b2BodyType.b2_dynamicBody;
    def.position.Set(x, y);
    const q = new b2.b2Rot();
    q.c = rotCos(rot);
    q.s = rotSin(rot);
    def.rotation = q;
    q.delete();
    if (bullet) {
      def.isBullet = true;
      def.safetyFactor = SAFETY;
    }
    if (opt.gravityScale !== undefined) def.gravityScale = opt.gravityScale;
    if (opt.lockRotation) {
      const ml = def.motionLocks;
      ml.angularZ = true;
      def.motionLocks = ml;
    }
    if (opt.damping !== undefined) {
      def.linearDamping = opt.damping;
      def.angularDamping = opt.damping;
    }
    const id = b2.b2CreateBody(this.world, def);
    def.delete();
    if (kind !== 'static') this.dynamics.push(id);
    this.owners.set(id.index1, this.building);
    return id;
  }

  private addPrims(body: Id, prims: Prim[], m: Mat = {}): Id[] {
    const b2 = this.b2;
    const out: Id[] = [];
    for (const p of prims) {
      const sd = b2.b2DefaultShapeDef();
      if (m.friction !== undefined) sd.material.friction = m.friction;
      if (m.restitution !== undefined) sd.material.restitution = m.restitution;
      if (m.rolling !== undefined) sd.material.rollingResistance = m.rolling;
      if (m.density !== undefined) sd.density = m.density;
      if (m.group) sd.filter.groupIndex = m.group;
      if (m.ghost) sd.filter.setMaskBits64('0');
      if (m.glass) sd.filter.setCategoryBits64(GLASS_BITS); // sunlight passes it
      sd.enableHitEvents = true;
      if (p.k === 'circle') {
        const c = new b2.b2Circle();
        c.center.Set(p.x, p.y);
        c.radius = p.r;
        out.push(b2.b2CreateCircleShape(body, sd, c));
        c.delete();
      } else if (p.k === 'capsule') {
        const c = new b2.b2Capsule();
        c.center1.Set(p.x1, p.y1);
        c.center2.Set(p.x2, p.y2);
        c.radius = p.r;
        out.push(b2.b2CreateCapsuleShape(body, sd, c));
        c.delete();
      } else {
        // Box2D's rounded box takes the inner half-extents plus a radius.
        const centre = new b2.b2Vec2(p.x, p.y);
        const q = new b2.b2Rot();
        q.c = p.q ? p.q[0] : 1;
        q.s = p.q ? p.q[1] : 0;
        const poly = b2.b2MakeOffsetRoundedBox(p.hw - p.r, p.hh - p.r, centre, q, p.r);
        out.push(b2.b2CreatePolygonShape(body, sd, poly));
        poly.delete();
        q.delete();
        centre.delete();
      }
      sd.delete();
    }
    return out;
  }

  private axle(anchor: Id, rotor: Id, torque: number) {
    const b2 = this.b2;
    const jd = b2.b2DefaultRevoluteJointDef();
    jd.base.bodyIdA = anchor;
    jd.base.bodyIdB = rotor;
    jd.enableMotor = true;
    jd.motorSpeed = 0;
    jd.maxMotorTorque = torque;
    const j = b2.b2CreateRevoluteJoint(this.world, jd);
    jd.delete();
    return j;
  }

  private buildBounds() {
    const floor = this.makeBody('static', 8, -0.5);
    this.addPrims(floor, [{ k: 'rbox', x: 0, y: 0, hw: 9, hh: 0.5, r: 0 }], { friction: 0.8 });
    const left = this.makeBody('static', -0.5, 6);
    this.addPrims(left, [{ k: 'rbox', x: 0, y: 0, hw: 0.5, hh: 7, r: 0 }]);
    const right = this.makeBody('static', 16.5, 6);
    this.addPrims(right, [{ k: 'rbox', x: 0, y: 0, hw: 0.5, hh: 7, r: 0 }]);
    // A ceiling, wherever the newer parts are (older levels keep their exact behaviour):
    // balloons float up to it and a seesaw can fling a ball that high.
    if (this.level.parts.some((p) => ['balloon', 'seesaw', 'fan', 'dominoes', 'pin', 'plane', 'vent', 'pinwheel', 'cart', 'rocket', 'candle', 'paper', 'log', 'block', 'keg', 'minecart', 'flapdoor', 'winch', 'pail', 'flipflap', 'spring', 'mouse', 'timer', 'waterballoon', 'sunwindow', 'mirror', 'sunpanel', 'magnifier', 'lantern'].includes(p.type))) {
      const top = this.makeBody('static', 8, 9.5);
      this.addPrims(top, [{ k: 'rbox', x: 0, y: 0, hw: 9, hh: 0.5, r: 0 }]);
    }
  }

  private building = 'bounds';

  private ownerOf(body: Id): string {
    return this.owners.get(body.index1) ?? '?';
  }

  private buildPart(p: PartDef) {
    this.building = p.id;
    const rt: PartRuntime = { def: p, shapes: [] };
    this.parts.set(p.id, rt);
    const x = p.x * CELL;
    const y = p.y * CELL;
    const group = this.groups.get(p.id);
    switch (p.type) {
      case 'plank':
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shapes = this.addPrims(rt.body, plankShape(p.len * CELL, p.thin), { friction: 0.6 });
        break;
      case 'ball': {
        const k = BALLS[p.kind];
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, [{ k: 'circle', x: 0, y: 0, r: k.r }], k);
        if (p.vx) {
          const v = new this.b2.b2Vec2(p.vx, 0);
          this.b2.b2Body_SetLinearVelocity(rt.body, v);
          v.delete();
        }
        this.addLoose(p, rt.body);
        break;
      }
      case 'crate':
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, crateShape(), { density: 0.6, friction: 0.7 });
        this.addLoose(p, rt.body);
        break;
      case 'weight':
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, weightShape(), { density: 2.2, friction: 0.6 });
        this.addLoose(p, rt.body);
        break;
      case 'bowl':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, bowlShape(), { friction: 0.9, restitution: 0 });
        break;
      case 'hamster': {
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, hamsterStandShape(), { group });
        rt.rotor = this.makeBody('dynamic', x, y);
        this.addPrims(rt.rotor, hamsterWheelShape(), { density: 1, friction: 0.5, group });
        rt.joint = this.axle(rt.body, rt.rotor, 1000); // held still while the hamster sleeps (an uneven wheel would swing and creep the belt)
        rt.awake = false;
        break;
      }
      case 'conveyor': {
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, conveyorShape(p.len * CELL), { friction: 0.9, group });
        rt.rotor = this.makeBody('dynamic', x, y);
        this.addPrims(rt.rotor, [{ k: 'circle', x: 0, y: 0, r: CONVEYOR.rollerR }], { ghost: true, density: 1 });
        rt.joint = this.axle(rt.body, rt.rotor, 1000);
        rt.beltSpeed = 0;
        rt.beltDist = 0;
        break;
      }
      case 'gear': {
        rt.body = this.makeBody('static', x, y);
        rt.rotor = this.makeBody('dynamic', x, y);
        rt.shapes = this.addPrims(rt.rotor, gearShape(), { density: 1, friction: 0.5, group });
        rt.joint = this.axle(rt.body, rt.rotor, 1000); // held still until driven
        break;
      }
      case 'hook':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, hookShape());
        break;
      case 'pulley':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, pulleyShape(p.big), { friction: 0.5 });
        break;
      case 'button': {
        const b2 = this.b2;
        const C = p.heavy ? HEAVY : BUTTON;
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, buttonBaseShape(p.heavy), { friction: 0.7 });
        rt.cap = this.makeBody('dynamic', x, y + C.cap.y);
        this.addPrims(rt.cap, buttonCapShape(p.heavy), { density: p.heavy ? HEAVY.density : 0.5, friction: 0.8, restitution: 0 });
        // A springy plunger that slides straight down.
        const jd = b2.b2DefaultPrismaticJointDef();
        jd.base.bodyIdA = rt.body;
        jd.base.bodyIdB = rt.cap;
        jd.base.localFrameA.p.Set(0, C.cap.y);
        const up = new b2.b2Rot();
        up.c = 0;
        up.s = 1; // slide axis points up
        jd.base.localFrameA.q = up;
        jd.base.localFrameB.q = up;
        up.delete();
        jd.enableLimit = true;
        jd.lowerTranslation = -BUTTON.travel;
        jd.upperTranslation = 0;
        // A soft spring aimed above the top stop gives a preload: the cap stays up until
        // something heavier than about a marble sits on it, then it goes all the way down.
        jd.enableSpring = true;
        jd.hertz = BUTTON.springHz;
        jd.dampingRatio = 0.6;
        jd.targetTranslation = BUTTON.preload;
        if (p.heavy) {
          // Stiff enough that HEAVY.mass (plus the plate itself) holds it just at the pressed depth:
          // k (preload + pressedAt) = weight, and a Box2D spring's stiffness is mass × (2π·hertz)².
          const mc = this.massOf(rt.cap);
          const k = ((HEAVY.mass + mc) * 10) / (BUTTON.preload + BUTTON.pressedAt);
          jd.hertz = Math.sqrt(k / mc) / (2 * Math.PI);
          jd.dampingRatio = HEAVY.dampingRatio;
        }
        rt.joint = b2.b2CreatePrismaticJoint(this.world, jd);
        jd.delete();
        rt.pressed = false;
        rt.heldTicks = 0;
        break;
      }
      case 'seesaw': {
        const b2 = this.b2;
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, seesawFrameShape(), { friction: 0.6 });
        rt.beam = this.makeBody('dynamic', x, y, seesawTilt(p.len, p.pivot));
        rt.shapes.push(...this.addPrims(rt.beam, seesawBeamShape(p.len * CELL, p.pivot * CELL), { density: 0.6, friction: 0.7 }));
        const jd = b2.b2DefaultRevoluteJointDef();
        jd.base.bodyIdA = rt.body;
        jd.base.bodyIdB = rt.beam;
        jd.enableLimit = true;
        jd.lowerAngle = -SEESAW.limitSteps * ROT_STEP_RAD;
        jd.upperAngle = SEESAW.limitSteps * ROT_STEP_RAD;
        rt.joint = b2.b2CreateRevoluteJoint(this.world, jd);
        jd.delete();
        break;
      }
      case 'dominoes': {
        rt.bodies = [];
        for (let i = 0; i < p.n; i++) {
          const b = this.makeBody('dynamic', x + i * CELL, y, 0, true);
          rt.shapes.push(...this.addPrims(b, dominoShape(), { density: DOMINO.density, friction: DOMINO.friction, restitution: 0 }));
          rt.bodies.push(b);
          this.addLoose(p, b);
        }
        rt.body = rt.bodies[0];
        break;
      }
      case 'balloon':
        rt.body = this.makeBody('dynamic', x, y, 0, true, { gravityScale: BALLOON.gravityScale, damping: BALLOON.damping, lockRotation: true });
        rt.shapes = this.addPrims(rt.body, balloonShape(), { density: BALLOON.density, friction: 0.1, restitution: 0.3 }); // slippery: slides along a ceiling
        this.addLoose(p, rt.body);
        break;
      case 'pin':
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shapes = this.addPrims(rt.body, pinShape(), { friction: 0.5 });
        break;
      case 'fan':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, fanShape(), { friction: 0.5 });
        rt.on = !p.startBy;
        rt.onTick = 0;
        break;
      case 'water':
      case 'tune':
        rt.played = [];
        break;
      case 'bell':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, bellShape((p.hang ?? 0) * CELL), { friction: 0.4, restitution: 0.3 });
        break;
      case 'drum': {
        rt.body = this.makeBody('static', x, y);
        const [shell, skin] = drumShape();
        rt.shapes = [...this.addPrims(rt.body, [shell], { friction: 0.6, restitution: 0.2 }), ...this.addPrims(rt.body, [skin], { friction: 0.6, restitution: DRUM.bounce })];
        break;
      }
      case 'bar':
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shapes = this.addPrims(rt.body, barShape(p.len * CELL), { friction: 0.5, restitution: 0.35 });
        break;
      case 'mushroom': {
        rt.body = this.makeBody('static', x, y);
        const [stem, cap] = mushroomShape();
        rt.shapes = [...this.addPrims(rt.body, [stem], { friction: 0.6, restitution: 0.2 }), ...this.addPrims(rt.body, [cap], { friction: 0.6, restitution: MUSHROOM.bounce })];
        break;
      }
      case 'leaf':
        rt.body = this.makeBody('dynamic', x, y, 0, true, { damping: LEAF.damping });
        rt.shapes = this.addPrims(rt.body, leafShape(), { density: LEAF.density, friction: 0.8 });
        this.addLoose(p, rt.body);
        break;
      case 'tree':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, treeShape(p.dir), { friction: 0.6, restitution: 0.2 });
        break;
      case 'apple':
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, appleShape(), { density: APPLE.density, friction: APPLE.friction, restitution: APPLE.restitution, rolling: 0.03 });
        this.addLoose(p, rt.body);
        break;
      case 'pot':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, potShape(), { friction: 0.7 });
        rt.head = this.makeBody('kinematic', x, y + POT.start);
        rt.shapes.push(...this.addPrims(rt.head, potHeadShape(), { friction: 0.9 }));
        rt.wetTick = -99;
        break;
      case 'battery':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, batteryShape(), { friction: 0.6 });
        break;
      case 'bulb':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, bulbShape(), { friction: 0.4, restitution: 0.2 });
        rt.litFor = 0;
        break;
      case 'magnet':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, magnetShape(), { friction: 0.6 });
        break;
      case 'socket':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, socketShape(), { friction: 0.6, restitution: 0.05 });
        break;
      case 'motor': {
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, motorShape(), { friction: 0.6 });
        rt.rotor = this.makeBody('dynamic', x, y);
        this.addPrims(rt.rotor, [{ k: 'circle', x: 0, y: 0, r: MOTOR.pulleyR }], { ghost: true, density: 1 });
        rt.joint = this.axle(rt.body, rt.rotor, MOTOR.torque);
        break;
      }
      case 'raft':
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, raftShape(p.len * CELL), { density: RAFT.density, friction: RAFT.friction });
        this.addLoose(p, rt.body);
        break;
      case 'duck':
        rt.body = this.makeBody('dynamic', x, y, 0, true, { lockRotation: true });
        rt.shapes = this.addPrims(rt.body, duckShape(), { density: DUCK.density, friction: DUCK.friction, restitution: DUCK.restitution });
        this.addLoose(p, rt.body);
        break;
      case 'spout':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, spoutShape(), { friction: 0.5 });
        rt.on = !p.startBy;
        rt.onTick = 0;
        rt.streamEnd = y;
        break;
      case 'waterwheel': {
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, waterwheelStandShape(), { group });
        rt.rotor = this.makeBody('dynamic', x, y);
        this.addPrims(rt.rotor, waterwheelShape(), { density: WATERWHEEL.density, friction: 0.6, group });
        rt.joint = this.axle(rt.body, rt.rotor, WATERWHEEL.friction);
        break;
      }
      case 'plane':
        rt.body = this.makeBody('dynamic', x, y, 0, true, { lockRotation: true });
        rt.shapes = this.addPrims(rt.body, planeShape(), { density: PLANE.density, friction: PLANE.friction, restitution: 0.1 });
        rt.mass = this.massOf(rt.body);
        this.addLoose(p, rt.body);
        break;
      case 'pinwheel':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, pinwheelShape(), { friction: 0.5 });
        rt.rotor = this.makeBody('dynamic', x, y);
        this.addPrims(rt.rotor, [{ k: 'circle', x: 0, y: 0, r: PINWHEEL.hubR }], { ghost: true, density: 1 });
        rt.joint = this.axle(rt.body, rt.rotor, PINWHEEL.friction);
        break;
      case 'vent':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, ventShape(), { friction: 0.6 });
        rt.on = !p.startBy;
        rt.onTick = 0;
        break;
      case 'cart': {
        // A body with real wheels on axles, so it rolls rather than slides.
        const b2 = this.b2;
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        const [deck, , , mast, sail] = cartShape();
        rt.shapes = this.addPrims(rt.body, [deck, mast, sail], { density: CART.density, friction: 0.6 });
        rt.bodies = [];
        for (const sx of [-1, 1]) {
          const w = this.makeBody('dynamic', x + sx * CART.wheel.x, y + CART.wheel.y, 0, true);
          rt.shapes.push(...this.addPrims(w, [{ k: 'circle', x: 0, y: 0, r: CART.wheel.r }], { density: CART.density, friction: 0.9, restitution: 0.1, rolling: CART.rolling }));
          const jd = b2.b2DefaultRevoluteJointDef();
          jd.base.bodyIdA = rt.body;
          jd.base.bodyIdB = w;
          jd.base.localFrameA.p.Set(sx * CART.wheel.x, CART.wheel.y);
          b2.b2CreateRevoluteJoint(this.world, jd);
          jd.delete();
          rt.bodies.push(w);
        }
        this.addLoose(p, rt.body);
        break;
      }
      case 'candle':
        // A candle on a mouse's back rides along: it's added to the mouse's body (mountCandles).
        rt.mount = mountOf(this.level.parts, p)?.id;
        if (rt.mount) break;
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, candleShape(), { friction: 0.6 });
        break;
      case 'paper':
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shapes = this.addPrims(rt.body, paperShape(p.len * CELL), { friction: 0.6 });
        rt.box = primsBox(partPrims(p));
        break;
      case 'log':
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shapes = this.addPrims(rt.body, logShape(p.len * CELL), { friction: 0.7 });
        rt.box = primsBox(partPrims(p));
        break;
      case 'rocket':
        rt.body = this.makeBody('dynamic', x, y, 0, true, { lockRotation: true, damping: ROCKET.damping });
        rt.shapes = this.addPrims(rt.body, rocketShape(), { density: ROCKET.density, friction: 0.5, restitution: 0.1 });
        this.addLoose(p, rt.body);
        break;
      case 'block': {
        const fall = p.kind === 'sand' || p.kind === 'crystal';
        if (fall) {
          rt.body = this.makeBody('dynamic', x, y, 0, true);
          rt.shapes = this.addPrims(rt.body, blockShape(), { density: p.kind === 'sand' ? BLOCK.sand : BLOCK.crystal, friction: 0.7, restitution: 0.05 });
          this.addLoose(p, rt.body);
        } else {
          rt.body = this.makeBody('static', x, y);
          rt.shapes = this.addPrims(rt.body, blockShape(), { friction: 0.7 });
          rt.box = primsBox(partPrims(p));
        }
        break;
      }
      case 'keg':
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, kegShape(), { density: KEG.density, friction: 0.6, restitution: 0.1 });
        this.addLoose(p, rt.body);
        break;
      case 'minecart': {
        const b2 = this.b2;
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, minecartShape(), { density: MINECART.density, friction: 0.6 });
        rt.bodies = [];
        for (const sx of [-1, 1]) {
          const w = this.makeBody('dynamic', x + sx * MINECART.wheel.x, y + MINECART.wheel.y, 0, true);
          rt.shapes.push(...this.addPrims(w, [{ k: 'circle', x: 0, y: 0, r: MINECART.wheel.r }], { density: MINECART.density, friction: 0.9, restitution: 0.05, rolling: CART.rolling }));
          const jd = b2.b2DefaultRevoluteJointDef();
          jd.base.bodyIdA = rt.body;
          jd.base.bodyIdB = w;
          jd.base.localFrameA.p.Set(sx * MINECART.wheel.x, MINECART.wheel.y);
          b2.b2CreateRevoluteJoint(this.world, jd);
          jd.delete();
          rt.bodies.push(w);
        }
        this.addLoose(p, rt.body);
        break;
      }
      case 'flapdoor': {
        // The pin is fixed; the panel is fixed too while the door is locked (so it can't sag or
        // rattle), and becomes a swinging body on a hinge when it opens (see openDoor).
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, flapdoorPinShape(), { friction: FLAPDOOR.friction });
        rt.panel = this.makeBody('static', x, y, p.rot);
        rt.shapes.push(...this.addPrims(rt.panel, flapdoorPanelShape(p.len * CELL), { density: FLAPDOOR.density, friction: FLAPDOOR.friction }));
        rt.opened = false;
        break;
      }
      case 'winch':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, winchShape(), { friction: 0.5 });
        rt.rotor = this.makeBody('dynamic', x, y);
        this.addPrims(rt.rotor, [{ k: 'circle', x: 0, y: 0, r: WINCH.hubR }], { ghost: true, density: 1 });
        rt.joint = this.axle(rt.body, rt.rotor, 1000); // held still until a belt drives it
        rt.wound = 0;
        break;
      case 'pail': {
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, pailShape(), { density: PAIL.density, friction: 0.7, restitution: 0.05 });
        const md = this.b2.b2Body_GetMassData(rt.body);
        rt.baseMass = { m: md.mass, cx: md.center.x, cy: md.center.y, I: md.rotationalInertia };
        md.delete();
        rt.water = 0;
        this.addLoose(p, rt.body);
        break;
      }
      case 'flipflap': {
        // A fixed bracket and a board on a hinge. The board can only swing open one way (its
        // limits); it falls shut as if it hung straight down, whichever way up it is (flapsShut).
        const b2 = this.b2;
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shapes = this.addPrims(rt.body, flipflapFrameShape(), { friction: 0.5 });
        rt.leaf = this.makeBody('dynamic', x, y, p.rot);
        rt.shapes.push(...this.addPrims(rt.leaf, flipflapBoardShape(), { density: FLIPFLAP.density, friction: 0.4, restitution: 0.1 }));
        const jd = b2.b2DefaultRevoluteJointDef();
        jd.base.bodyIdA = rt.body;
        jd.base.bodyIdB = rt.leaf;
        jd.enableLimit = true;
        jd.lowerAngle = p.dir === 1 ? 0 : -FLIPFLAP.open;
        jd.upperAngle = p.dir === 1 ? FLIPFLAP.open : 0;
        jd.enableMotor = true; // a motor held at zero speed with a tiny torque = hinge friction
        jd.motorSpeed = 0;
        jd.maxMotorTorque = FLIPFLAP.friction;
        rt.joint = b2.b2CreateRevoluteJoint(this.world, jd);
        jd.delete();
        rt.mass = this.massOf(rt.leaf);
        break;
      }
      case 'spring': {
        // The housing is fixed; the plate is a kinematic body that stays put until it fires.
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shapes = this.addPrims(rt.body, springHousingShape(), { friction: 0.6 });
        const [ax, ay] = this.springAxis(p);
        rt.plate = this.makeBody('kinematic', x + ax * SPRING.rest, y + ay * SPRING.rest, p.rot);
        rt.shapes.push(...this.addPrims(rt.plate, springPlateShape(), { friction: 0.6, restitution: 0 }));
        break;
      }
      case 'mouse':
        rt.facing = p.dir === -1 ? -1 : 1;
        rt.body = this.makeBody('dynamic', x, y + MOUSE.cy, 0, true, { lockRotation: true });
        rt.shapes = this.addPrims(rt.body, this.mousePrims(rt.facing), { density: MOUSE.density, friction: 0, restitution: 0 });
        rt.mass = this.massOf(rt.body);
        rt.turnTick = -99;
        rt.stallFor = 0;
        rt.odo = 0;
        rt.pace = 0;
        rt.riders = [];
        this.addLoose(p, rt.body);
        break;
      case 'timer':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, timerShape(), { friction: 0.6, restitution: 0.1 });
        break;
      case 'waterballoon':
        rt.body = this.makeBody('dynamic', x, y, 0, true);
        rt.shapes = this.addPrims(rt.body, waterballoonShape(), { density: WBALLOON.density, friction: WBALLOON.friction, restitution: WBALLOON.restitution, rolling: WBALLOON.rolling });
        this.addLoose(p, rt.body);
        break;
      case 'sunwindow':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, sunwindowShape(), { friction: 0.5 });
        break;
      case 'mirror':
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shapes = this.addPrims(rt.body, mirrorShape(), { friction: 0.3 });
        break;
      case 'sunpanel':
        rt.body = this.makeBody('static', x, y, p.rot ?? 0);
        rt.shapes = this.addPrims(rt.body, sunpanelShape(), { friction: 0.6 });
        rt.lit = false;
        rt.closed = !!p.whenDark;
        break;
      case 'magnifier':
        rt.body = this.makeBody('static', x, y);
        rt.shapes = this.addPrims(rt.body, [...magnifierStandShape(), ...magnifierLensShape(p.rot)], { friction: 0.5, glass: true });
        break;
      case 'lantern':
        rt.body = this.makeBody('dynamic', x, y, 0, true, { damping: LANTERN.damping, lockRotation: true });
        rt.shapes = this.addPrims(rt.body, lanternShape(), { density: LANTERN.density, friction: 0.1, restitution: 0.1 });
        rt.warmth = 0;
        rt.mass = this.massOf(rt.body);
        this.addLoose(p, rt.body);
        break;
      case 'goal':
        break;
    }
  }

  // ---------- clockwork toys: flip flap, pop-up spring, wind-up mouse ----------

  /** The way a spring pushes (unit vector): straight up at rot 0, turned with it. */
  private springAxis(d: PartDef & { rot: number }): [number, number] {
    return [-rotSin(d.rot), rotCos(d.rot)];
  }

  /** The mouse's shapes about its body origin (the middle of its body). */
  private mousePrims(dir: 1 | -1): Prim[] {
    return mouseShape(dir).map((p) => shifted(p, 0, -MOUSE.cy));
  }

  /** Where a riding candle sits on its mouse, in the mouse body's frame. */
  private candleOffset(m: PartRuntime): [number, number] {
    return [m.facing! * MOUSE.candle.dx, MOUSE.back - MOUSE.cy];
  }

  /** Candles riding a mouse become part of the mouse's body, so they go where it goes. */
  private mountCandles() {
    for (const rt of [...this.parts.values()].sort((a, b) => (a.def.id < b.def.id ? -1 : 1))) {
      if (rt.def.type !== 'candle' || !rt.mount) continue;
      const m = this.parts.get(rt.mount)!;
      const [dx, dy] = this.candleOffset(m);
      this.building = rt.def.id;
      rt.shapes = this.addPrims(m.body, candleShape().map((p) => shifted(p, dx, dy)), { density: 0.5, friction: 0.6 });
      m.riders!.push(rt.def.id);
      m.mass = this.massOf(m.body);
    }
  }

  /** Bottom centre of a candle, in metres (it moves if it rides a mouse). */
  candleAt(id: string): [number, number] {
    const rt = this.parts.get(id)!;
    const d = rt.def;
    if (!rt.mount) return [d.x * CELL, d.y * CELL];
    const m = this.parts.get(rt.mount)!;
    const [px, py] = this.pos(m.body);
    const [dx, dy] = this.candleOffset(m);
    return [px + dx, py + dy];
  }

  /**
   * Contacts this body is actually touching (not just about to): the other body, and the
   * contact normal pointing INTO this body.
   */
  private touching(body: Id, within: number): { other: Id; nx: number; ny: number }[] {
    const b2 = this.b2;
    const out: { other: Id; nx: number; ny: number }[] = [];
    const cap = b2.b2Body_GetContactCapacity(body);
    if (!cap) return out;
    const data = b2.b2Body_GetContactData(body, cap);
    const n = data.length ?? data.size?.() ?? 0;
    for (let i = 0; i < n; i++) {
      const cd = data.get ? data.get(i) : data[i];
      const m = cd.manifold;
      let sep = Infinity;
      for (let k = 0; k < m.pointCount; k++) {
        const mp = m.GetPoint(k);
        if (mp.separation < sep) sep = mp.separation;
        mp.delete?.();
      }
      if (sep <= within) {
        const ba = b2.b2Shape_GetBody(cd.shapeIdA), bb = b2.b2Shape_GetBody(cd.shapeIdB);
        const mine = ba.index1 === body.index1;
        const s = mine ? -1 : 1; // the manifold normal points from A to B
        out.push({ other: mine ? bb : ba, nx: s * m.normal.x, ny: s * m.normal.y });
      }
      cd.delete?.();
    }
    data.delete?.();
    return out;
  }

  private isLoose(body: Id): boolean {
    return this.loose.some((l) => l.body.index1 === body.index1);
  }

  /** Velocities of loose things near a loaded spring, just before each physics step (see fireSpring). */
  private nearSpring = new Map<number, [number, number]>();

  private springPrime() {
    this.nearSpring.clear();
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'spring' || d.startBy || rt.sprungTick !== undefined) continue;
      const sx = d.x * CELL, sy = d.y * CELL;
      for (const l of this.loose) {
        const [px, py] = this.pos(l.body);
        if ((px - sx) * (px - sx) + (py - sy) * (py - sy) > 2.25) continue;
        const v = this.b2.b2Body_GetLinearVelocity(l.body);
        this.nearSpring.set(l.body.index1, [v.x, v.y]);
        v.delete();
      }
    }
  }

  /**
   * After every physics step: a spring with no `startBy` fires the moment something touches the
   * face of its plate (checked every step, so even a fast bouncy ball can't hit and leave unseen).
   */
  private springWatch() {
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'spring' || d.startBy || rt.sprungTick !== undefined) continue;
      const [ax, ay] = this.springAxis(d);
      // n points into the plate, so something on its face pushes it along -axis
      if (this.touching(rt.plate, SPRING.touch).some((c) => -(c.nx * ax + c.ny * ay) >= SPRING.facing && this.isLoose(c.other))) this.fireSpring(rt);
    }
  }

  /** Boing: SET the speed along the spring's axis of everything on the plate, then pop the plate up. */
  private fireSpring(rt: PartRuntime) {
    const b2 = this.b2;
    const d = rt.def as Extract<PartDef, { type: 'spring' }>;
    const [ax, ay] = this.springAxis(d);
    const speed = SPRING.speed[Math.max(1, Math.min(3, d.coils ?? 1)) - 1];
    rt.sprungTick = this.tick;
    const on = this.touching(rt.plate, SPRING.touch).filter((c) => -(c.nx * ax + c.ny * ay) >= SPRING.facing && this.isLoose(c.other));
    const seen = new Set<number>();
    const bodies = on.map((c) => c.other).filter((b) => !seen.has(b.index1) && !!seen.add(b.index1));
    bodies.sort((a, b) => (this.ownerOf(a) < this.ownerOf(b) ? -1 : this.ownerOf(a) > this.ownerOf(b) ? 1 : a.index1 - b.index1));
    for (const body of bodies) {
      // Keep the sideways part of how it was moving just before it touched the plate (the landing
      // itself scrubs that unevenly), and SET the part along the axis.
      const v = b2.b2Body_GetLinearVelocity(body);
      const [vx, vy] = this.nearSpring.get(body.index1) ?? [v.x, v.y];
      v.delete();
      const k = speed - (vx * ax + vy * ay);
      const nv = new b2.b2Vec2(vx + k * ax, vy + k * ay);
      b2.b2Body_SetLinearVelocity(body, nv);
      b2.b2Body_SetAngularVelocity(body, 0); // and no spin left over from before: every launch the same
      nv.delete();
    }
    this.log('Boing! The spring popped');
  }

  /**
   * Every physics step: a turned flip flap is pulled shut just as a hanging one is by gravity.
   * The extra torque swaps real gravity (straight down) for gravity along the board's resting
   * direction: τ = m·g·(r × (d + ŷ)), r = hinge → the board's middle, d = the way it rests.
   * At rot 0, d = −ŷ and this is exactly nothing.
   */
  private flapsShut() {
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'flipflap' || d.rot % 24 === 0) continue;
      const dx = rotSin(d.rot), dy = -rotCos(d.rot); // (0, −1) turned by rot
      const [cx, cy] = this.worldPoint(rt.leaf, [0, -FLIPFLAP.len / 2 - 0.01]);
      const rx = cx - d.x * CELL, ry = cy - d.y * CELL;
      const mg = rt.mass! * 10;
      this.b2.b2Body_ApplyTorque(rt.leaf, mg * (rx * (dy + 1) - ry * dx), true);
    }
  }

  /** Once a tick, before the physics: pop-up plates rise. */
  private clockwork() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'spring' || rt.sprungTick === undefined) continue;
      const t = this.tick - rt.sprungTick;
      if (t > SPRING.riseTicks + 1) continue;
      const [ax, ay] = this.springAxis(d);
      const s = t <= SPRING.riseTicks ? SPRING.rise / (SPRING.riseTicks * DT) : 0;
      const v = new b2.b2Vec2(ax * s, ay * s);
      b2.b2Body_SetLinearVelocity(rt.plate, v);
      v.delete();
    }
  }

  /**
   * Every physics step: each mouse's wheels push it along the ground towards its walking speed
   * (measured against the ground, so on a moving belt the speeds add), never harder than
   * MOUSE.force. Wound down, the same wheels brake. In the air, or on ground too steep to grip,
   * they do nothing.
   */
  private drive() {
    const b2 = this.b2;
    const h = DT / STEPS_PER_TICK;
    for (const rt of this.parts.values()) {
      if (rt.def.type !== 'mouse' || !rt.ground) continue;
      const [nx, ny, gvx, gvy] = rt.ground;
      if (ny < MOUSE.grip) continue;
      const tx = ny, ty = -nx; // along the ground, towards +x
      const v = b2.b2Body_GetLinearVelocity(rt.body);
      const along = (v.x - gvx) * tx + (v.y - gvy) * ty;
      v.delete();
      const want = this.tick < MOUSE.run ? rt.facing! * MOUSE.speed : 0;
      const cap = MOUSE.force * h;
      const J = Math.max(-cap, Math.min(cap, rt.mass! * (want - along)));
      const I = new b2.b2Vec2(J * tx, J * ty);
      b2.b2Body_ApplyLinearImpulseToCenter(rt.body, I, true);
      I.delete();
    }
  }

  /** After the physics: what is the mouse standing on, has it bumped into something, is it stuck? */
  private mouseThink(rt: PartRuntime) {
    const b2 = this.b2;
    const touch = this.touching(rt.body, 0.01);
    let ground: [number, number, number, number] | undefined;
    let wall = false;
    for (const c of touch) {
      if (c.ny >= 0.5 && (!ground || c.ny > ground[1])) {
        let gvx = 0, gvy = 0;
        const owner = this.parts.get(this.ownerOf(c.other));
        if (owner?.def.type === 'conveyor' && c.other.index1 === owner.body.index1) gvx = owner.beltSpeed ?? 0;
        else if (this.dynamics.some((b) => b.index1 === c.other.index1)) {
          const v = b2.b2Body_GetLinearVelocity(c.other);
          gvx = v.x;
          gvy = v.y;
          v.delete();
        }
        ground = [c.nx, c.ny, gvx, gvy];
      }
      // A bump on its nose, within 30° of level, from something fixed, another mouse, or a domino:
      // it turns round. (A domino is knocked over by the bump, the way a ball knocks one; pushing
      // on and on would only shove the row along the floor.) Anything else it pushes ahead of it.
      if (c.nx * rt.facing! <= -0.866) {
        const fixed = !this.dynamics.some((b) => b.index1 === c.other.index1);
        const t = this.parts.get(this.ownerOf(c.other))?.def.type;
        if (fixed || t === 'mouse' || t === 'dominoes') wall = true;
      }
    }
    rt.ground = ground;
    const running = this.tick < MOUSE.run;
    if (this.tick === MOUSE.run) this.log('The mouse wound down');
    if (!ground) {
      rt.stallFor = 0; // in the air: start afresh when it lands
      rt.pace = rt.odo;
      return;
    }
    const v = b2.b2Body_GetLinearVelocity(rt.body);
    const along = (v.x - ground[2]) * ground[1] - (v.y - ground[3]) * ground[0];
    v.delete();
    rt.odo! += along * DT;
    if (!running) return;
    // Stuck (pushing something too heavy, a slope too steep, jammed): its wheels haven't carried
    // it MOUSE.progress further over the ground in the last MOUSE.stall ticks.
    if ((rt.odo! - rt.pace!) * rt.facing! >= MOUSE.progress) {
      rt.pace = rt.odo;
      rt.stallFor = 0;
    } else rt.stallFor! += 1;
    if ((wall || rt.stallFor! >= MOUSE.stall) && this.tick - rt.turnTick! >= MOUSE.turnGap) rt.turnNow = true;
  }

  /** Mice that bumped or got stuck turn round (all together, so two mice that meet both turn). */
  private turnMice() {
    for (const rt of this.parts.values()) {
      if (rt.def.type !== 'mouse' || !rt.turnNow) continue;
      rt.turnNow = false;
      this.turnMouse(rt);
    }
  }

  /** Turn round: face the other way (its shape, and any candle on its back, turn with it). */
  private turnMouse(rt: PartRuntime) {
    const b2 = this.b2;
    rt.facing = rt.facing === 1 ? -1 : 1;
    rt.turnTick = this.tick;
    rt.stallFor = 0;
    rt.pace = rt.odo;
    for (const s of rt.shapes) b2.b2DestroyShape(s, true);
    this.building = rt.def.id;
    rt.shapes = this.addPrims(rt.body, this.mousePrims(rt.facing), { density: MOUSE.density, friction: 0, restitution: 0 });
    for (const id of rt.riders!) {
      const c = this.parts.get(id)!;
      for (const s of c.shapes) b2.b2DestroyShape(s, true);
      const [dx, dy] = this.candleOffset(rt);
      this.building = id;
      c.shapes = this.addPrims(rt.body, candleShape().map((p) => shifted(p, dx, dy)), { density: 0.5, friction: 0.6 });
    }
    rt.mass = this.massOf(rt.body);
    this.log('The mouse turned round');
  }

  private massOf(body: Id): number {
    const md = this.b2.b2Body_GetMassData(body);
    const mass = md.mass;
    md.delete();
    return mass;
  }

  private addLoose(d: PartDef, body: Id) {
    const a = areaOf(d);
    const metal = (d.type === 'ball' && d.kind === 'steel') || d.type === 'weight';
    this.loose.push({ id: d.id, body, reach: lowReach(d), width: windWidth(d), up: upWidth(d), area: a.area, round: a.round, floats: d.type !== 'balloon' && d.type !== 'dominoes', metal });
  }

  /**
   * Where a rope ties on to a part: the body and the point on it (body-local). Most parts tie on at
   * ropePoint(type) on their main body; a seesaw at the end of its long arm, a flap door near its
   * free end, a winch at the side of its drum the rope comes off.
   */
  private ropeEnd(id: string): [Id, [number, number]] {
    const rt = this.parts.get(id)!;
    const d = rt.def;
    if (d.type === 'seesaw') {
      const L = d.len * CELL, P = d.pivot * CELL;
      return [rt.beam, 2 * d.pivot < d.len ? [L - P - SEESAW.lip.hw, SEESAW.beamHh] : [-P + SEESAW.lip.hw, SEESAW.beamHh]];
    }
    if (d.type === 'flapdoor') return [rt.panel, [d.len * CELL - 2 * FLAPDOOR.hh, 0]];
    if (d.type === 'winch') return [rt.body, [-(d.dir ?? 1) * WINCH.drum, 0]];
    return [rt.body, ropePoint(d.type)];
  }

  private buildLink(l: LinkDef) {
    const b2 = this.b2;
    if (l.type === 'rope' || l.type === 'winch') {
      // A part still in the parts box: no rope yet.
      const ida = l.type === 'rope' ? l.a : l.winch;
      if (!this.parts.has(ida) || !this.parts.has(l.b)) return;
      const [bodyA, la] = this.ropeEnd(ida), [bodyB, lb] = this.ropeEnd(l.b);
      const [ax, ay] = this.worldPoint(bodyA, la);
      const [bx, by] = this.worldPoint(bodyB, lb);
      const len = l.type === 'rope' ? Math.hypot(bx - ax, by - ay) : Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
      const jd = b2.b2DefaultDistanceJointDef();
      jd.base.bodyIdA = bodyA;
      jd.base.bodyIdB = bodyB;
      jd.base.localFrameA.p.Set(la[0], la[1]);
      jd.base.localFrameB.p.Set(lb[0], lb[1]);
      jd.base.collideConnected = true;
      jd.length = len;
      jd.enableSpring = true; // a spring with hertz 0 has no force: the rope can go slack
      jd.hertz = 0;
      jd.enableLimit = true;
      jd.minLength = 0;
      jd.maxLength = len;
      const joint = b2.b2CreateDistanceJoint(this.world, jd);
      jd.delete();
      const r: RopeRt = { link: l, a: ida, b: l.b, joint, len, cut: false };
      if (l.type === 'winch') r.minLen = Math.min(len, (l.stop ?? WINCH.stop) * CELL);
      this.ropes.set(l.id, r);
    } else if (l.type === 'pulleyRope') {
      if (!this.parts.has(l.pulley) || !this.parts.has(l.a) || !this.parts.has(l.b)) return;
      const p = this.parts.get(l.pulley)!.def as Extract<PartDef, { type: 'pulley' }>;
      const px = p.x * CELL, py = p.y * CELL, pr = pulleyR(p.big);
      const [bodyA, la] = this.ropeEnd(l.a), [bodyB, lb] = this.ropeEnd(l.b);
      const ga: [number, number] = [px - pr, py];
      const gb: [number, number] = [px + pr, py];
      const [ax, ay] = this.worldPoint(bodyA, la);
      const [bx, by] = this.worldPoint(bodyB, lb);
      // A little slack so the rope starts relaxed instead of fighting other ropes.
      const total = Math.hypot(ga[0] - ax, ga[1] - ay) + Math.hypot(gb[0] - bx, gb[1] - by) + 0.05;
      this.pulleys.push({ link: l, ga, gb, la, lb, A: bodyA, B: bodyB, total });
      if (this.parts.get(l.a)!.def.type === 'pail' || this.parts.get(l.b)!.def.type === 'pail') {
        // A pail is wider than the pulley: the two sides pass each other (one in front of the other).
        const fd = b2.b2DefaultFilterJointDef();
        fd.base.bodyIdA = bodyA;
        fd.base.bodyIdB = bodyB;
        b2.b2CreateFilterJoint(this.world, fd);
        fd.delete();
      }
    }
  }

  // ---------- helpers ----------

  pos(body: Id): [number, number] {
    const p = this.b2.b2Body_GetPosition(body);
    const r: [number, number] = [p.x, p.y];
    p.delete();
    return r;
  }

  worldPoint(body: Id, local: [number, number]): [number, number] {
    const v = new this.b2.b2Vec2(local[0], local[1]);
    const w = this.b2.b2Body_GetWorldPoint(body, v);
    const r: [number, number] = [w.x, w.y];
    v.delete();
    w.delete();
    return r;
  }

  poseOf(body: Id): BodyPose {
    const p = this.b2.b2Body_GetPosition(body);
    const q = this.b2.b2Body_GetRotation(body);
    const out = { x: p.x, y: p.y, a: this.b2.b2Rot_GetAngle(q) };
    p.delete();
    q.delete();
    return out;
  }

  pose(id: string): BodyPose | null {
    const rt = this.parts.get(id);
    if (rt?.popped) return null;
    return rt?.body ? this.poseOf(rt.body) : null;
  }

  /** How fast a part's spinning bit turns, rad/s (0 if it has none). */
  omega(id: string): number {
    const rt = this.parts.get(id);
    return rt?.rotor ? this.b2.b2Body_GetAngularVelocity(rt.rotor) : 0;
  }

  /** Radius at which a belt or gear touches this part. */
  private driveRadius(id: string): number {
    const d = this.parts.get(id)!.def;
    if (d.type === 'hamster') return HAMSTER.hubR;
    if (d.type === 'conveyor') return CONVEYOR.r;
    if (d.type === 'gear') return GEAR.pitch;
    if (d.type === 'waterwheel') return WATERWHEEL.hubR;
    if (d.type === 'motor') return MOTOR.pulleyR;
    if (d.type === 'pinwheel') return PINWHEEL.hubR;
    if (d.type === 'winch') return WINCH.hubR;
    return 0.25;
  }

  /** A loose thing's velocity (m/s), or [0, 0] once it's gone. For drawing. */
  vel(id: string): [number, number] {
    const rt = this.parts.get(id);
    if (!rt?.body || rt.popped) return [0, 0];
    const v = this.b2.b2Body_GetLinearVelocity(rt.body);
    const out: [number, number] = [v.x, v.y];
    v.delete();
    return out;
  }

  private log(text: string) {
    this.events.push({ tick: this.tick, text });
  }

  /**
   * Has this trigger source gone off? Latches: once fired, always fired. A button is pressed; a bowl
   * has had something land in it; a bell, drum or bar has been struck; a bulb has lit; a pail has
   * filled up with water. A part that isn't in the room (still in the parts box) never fires.
   */
  fired(id: string): boolean {
    return !!this.parts.get(id)?.fired;
  }

  /** A trigger: one source, or a list that must all have fired. */
  firedAll(t: Trigger): boolean {
    return typeof t === 'string' ? this.fired(t) : t.length > 0 && t.every((id) => this.fired(id));
  }

  /** Has any loose object dipped into the bowl: centre between the walls and its bottom below the rim? */
  private anyLooseInBowl(bx: number, by: number): boolean {
    for (const l of this.loose) {
      if (this.parts.get(l.id)!.popped) continue;
      const [px, py] = this.pos(l.body);
      if (Math.abs(px - bx) <= BOWL.sensorHw && py - l.reach <= by + BOWL.wallH && py >= by) return true;
    }
    return false;
  }

  // ---------- stepping ----------

  step() {
    this.preStep();
    this.clockwork();
    const h = DT / STEPS_PER_TICK;
    for (let k = 0; k < STEPS_PER_TICK; k++) {
      // Pulley tension goes in before each step so the contact solver sees it too.
      this.solvePulleys(h);
      this.blow();
      this.float();
      this.pour();
      this.attract();
      this.glide();
      this.thrust();
      this.drive();
      this.flapsShut();
      this.springPrime();
      this.loft();
      this.warmAir();
      this.b2.b2World_Step(this.world, h, SUBSTEPS);
      this.collectHits();
      this.springWatch();
    }
    this.postStep();
    this.tick++;
  }

  private collectHits() {
    const b2 = this.b2;
    const ev = b2.b2World_GetContactEvents(this.world);
    for (let i = 0; i < ev.hitCount; i++) {
      const h = ev.GetHitEvent(i);
      const a = this.ownerOf(b2.b2Shape_GetBody(h.shapeIdA));
      const b = this.ownerOf(b2.b2Shape_GetBody(h.shapeIdB));
      const p = h.point;
      this.hits.push({ a, b, speed: h.approachSpeed, x: p.x, y: p.y });
      if (h.approachSpeed >= STRIKE) {
        this.strike(a);
        this.strike(b);
      }
      if (h.approachSpeed >= WBALLOON.burst) {
        for (const id of [a, b]) if (this.parts.get(id)?.def.type === 'waterballoon') this.parts.get(id)!.hardHit = true;
      }
      h.delete?.();
    }
    ev.delete?.();
    if (this.hits.length > 64) this.hits.splice(0, this.hits.length - 64);
  }

  /** A bell, drum or xylophone bar was hit hard enough to sound. Tunes listen for their notes. */
  private strike(id: string) {
    const rt = this.parts.get(id);
    const t = rt?.def.type;
    if (rt && t === 'tree') return this.shake(rt);
    if (rt && t === 'timer') return this.startTimer(rt);
    if (!rt || (t !== 'bell' && t !== 'bar' && t !== 'drum' && t !== 'mushroom')) return;
    if (rt.rungTick === this.tick) return; // one note per tick, however many contact points
    rt.rungTick = this.tick;
    rt.strikes = (rt.strikes ?? 0) + 1;
    if (t !== 'mushroom') rt.fired = true;
    if (t === 'bell' && rt.strikes === 1) this.log('Ding! The bell rang');
    for (const tr of this.parts.values()) {
      const d = tr.def;
      if (d.type !== 'tune' || tr.done) continue;
      const played = tr.played!;
      // A note that repeats counts once per hit, the hits at least REPEAT_GAP ticks apart.
      const last = tr.noteTick?.[id];
      if (last !== undefined && this.tick - last < REPEAT_GAP) continue;
      const before = played.length;
      if (d.ordered) {
        if (d.notes[played.length] === id) played.push(id);
      } else if (d.notes.includes(id) && played.filter((q) => q === id).length < d.notes.filter((q) => q === id).length) played.push(id);
      if (played.length > before) (tr.noteTick ??= {})[id] = this.tick;
      if (played.length === d.notes.length) {
        tr.done = true;
        this.log(d.notes.length > 1 ? 'The tune is played!' : 'Rang it!');
      }
    }
  }

  /** The tree was bumped hard: its apples let go. */
  private shake(tree: PartRuntime) {
    tree.rungTick = this.tick;
    for (const rt of [...this.parts.values()].sort((a, b) => (a.def.id < b.def.id ? -1 : 1))) {
      const d = rt.def;
      if (d.type !== 'apple' || d.on !== tree.def.id || rt.dropped || !rt.joint) continue;
      this.b2.b2DestroyJoint(rt.joint);
      rt.joint = undefined;
      rt.dropped = true;
      this.log('An apple fell!');
    }
  }

  /** Impacts since last call (for sound). */
  drainHits(): Hit[] {
    const out = this.hits;
    this.hits = [];
    return out;
  }

  private preStep() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      if (rt.def.type === 'hamster' && rt.awake) {
        // Ramp up so the start looks like a hamster getting going.
        const t = Math.min(1, (this.tick - rt.wakeTick!) / HAMSTER.wakeTicks);
        b2.b2RevoluteJoint_SetMaxMotorTorque(rt.joint, 400);
        b2.b2RevoluteJoint_SetTargetMotorSpeed(rt.joint, HAMSTER.speed * t);
      }
    }
    for (const rt of this.parts.values()) {
      if (rt.def.type === 'motor') b2.b2RevoluteJoint_SetTargetMotorSpeed(rt.joint, rt.powered ? MOTOR.speed : 0);
      else if (rt.def.type === 'pot') this.grow(rt);
      else if (rt.def.type === 'pinwheel') this.spinPinwheel(rt);
    }
    // Belts turn the same way, gears turn the opposite way. In id order.
    const links = [...this.level.links].sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const l of links) {
      if (l.type !== 'belt' && l.type !== 'mesh') continue;
      if (!this.parts.has(l.from) || !this.parts.has(l.to)) continue; // a wheel still in the parts box
      const surface = this.omega(l.from) * this.driveRadius(l.from);
      const sign = l.type === 'belt' ? 1 : -1;
      b2.b2RevoluteJoint_SetTargetMotorSpeed(this.parts.get(l.to)!.joint, (sign * surface) / this.driveRadius(l.to));
    }
    this.wind();
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'conveyor') continue;
      // A clockwise roller (negative ω) moves the top surface right (positive tangent speed).
      // Box2D copies tangent speed into contacts when they are created, so the belt surface
      // is rebuilt when its speed changes (quantised to 0.1 m/s, so only during spin-up).
      const raw = -this.omega(d.id) * CONVEYOR.r;
      const speed = Math.round(raw * 10) / 10;
      if (speed !== rt.beltSpeed) {
        rt.beltSpeed = speed;
        for (const s of rt.shapes) b2.b2DestroyShape(s, false);
        const sd = b2.b2DefaultShapeDef();
        sd.material.friction = 0.9;
        sd.material.tangentSpeed = speed;
        const g = this.groups.get(d.id);
        if (g) sd.filter.groupIndex = g;
        const prim = conveyorShape(d.len * CELL)[0] as Extract<Prim, { k: 'capsule' }>;
        const c = new b2.b2Capsule();
        c.center1.Set(prim.x1, prim.y1);
        c.center2.Set(prim.x2, prim.y2);
        c.radius = prim.r;
        rt.shapes = [b2.b2CreateCapsuleShape(rt.body, sd, c)];
        c.delete();
        sd.delete();
      }
      rt.beltDist! += speed * DT;
    }
  }

  /**
   * Winches turned by a belt wind their rope in (ratchet: only one way, and never back out), at the
   * belt's speed geared down, until only `stop` is left.
   */
  private wind() {
    for (const r of this.ropes.values()) {
      if (r.link.type !== 'winch' || r.cut) continue;
      const w = this.parts.get(r.a)!;
      const dir = w.def.type === 'winch' ? (w.def.dir ?? 1) : 1;
      const v = Math.max(0, -dir * this.omega(r.a) * WINCH.hubR) * WINCH.gear;
      if (v < 0.01 || r.len <= r.minLen!) continue; // (a sleeping hamster's wheel only trembles)
      if (!w.wound) this.log('The winch is winding!');
      const next = Math.max(r.minLen!, r.len - v * DT);
      w.wound = (w.wound ?? 0) + (r.len - next);
      r.len = next;
      this.b2.b2DistanceJoint_SetLimits(r.joint, 0, next);
      if (next === r.minLen) this.log('The winch is all wound up');
    }
  }

  /**
   * Fans push everything in their air stream. The push is the same for the same width, so
   * light things fly and heavy things barely notice (F = m·a). Solid parts block the air.
   */
  private blow() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'fan' || !rt.on) continue;
      const ramp = Math.min(1, (this.tick - rt.onTick! + 1) / FAN.spinUp);
      const hx = d.x * CELL, hy = d.y * CELL + FAN.head.y;
      const x0 = hx + d.dir * FAN.head.r;
      for (const l of this.loose) {
        if (this.parts.get(l.id)!.popped) continue;
        const [px, py] = this.pos(l.body);
        const dist = (px - x0) * d.dir;
        // (a paper plane's wings stick up and out, so the air catches it a little further off)
        if (dist < 0 || dist > FAN.reach || Math.abs(py - hy) > FAN.halfH + (this.parts.get(l.id)!.def.type === 'plane' ? PLANE.fanSlack : 0)) continue;
        if (this.airBlocked(x0 + d.dir * 0.03, hy, px, py, l.body)) continue;
        const f = FAN.push * l.width * (1 - dist / FAN.reach) * ramp * d.dir;
        const v = new b2.b2Vec2(f, 0);
        b2.b2Body_ApplyForceToCenter(l.body, v, true);
        v.delete();
      }
    }
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'vent' || !rt.on) continue;
      const ramp = Math.min(1, (this.tick - rt.onTick! + 1) / VENT.spinUp);
      const cx = d.x * CELL, y0 = d.y * CELL + 2 * VENT.grate.hh;
      for (const l of this.loose) {
        if (this.parts.get(l.id)!.popped) continue;
        const [px, py] = this.pos(l.body);
        const h = py - y0;
        if (h < 0 || h > VENT.reach || Math.abs(px - cx) > VENT.halfW + VENT.spread * h) continue;
        if (this.airBlocked(px, y0 + 0.03, px, py, l.body)) continue;
        const v = new b2.b2Vec2(0, VENT.push * l.up * (1 - h / VENT.reach) * ramp);
        b2.b2Body_ApplyForceToCenter(l.body, v, true);
        v.delete();
      }
    }
  }

  /** How hard the wind blows on a point, from fans (+ = to the right) and vents (counted as +). */
  private breezeAt(px: number, py: number, target: Id): number {
    let s = 0;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (!rt.on) continue;
      if (d.type === 'fan') {
        const ramp = Math.min(1, (this.tick - rt.onTick! + 1) / FAN.spinUp);
        const hx = d.x * CELL, hy = d.y * CELL + FAN.head.y;
        const x0 = hx + d.dir * FAN.head.r;
        const dist = (px - x0) * d.dir;
        if (dist < 0 || dist > FAN.reach || Math.abs(py - hy) > FAN.halfH) continue;
        if (this.airBlocked(x0 + d.dir * 0.03, hy, px, py, target)) continue;
        s += d.dir * (1 - dist / FAN.reach) * ramp;
      } else if (d.type === 'vent') {
        const ramp = Math.min(1, (this.tick - rt.onTick! + 1) / VENT.spinUp);
        const cx = d.x * CELL, y0 = d.y * CELL + 2 * VENT.grate.hh;
        const h = py - y0;
        if (h < 0 || h > VENT.reach || Math.abs(px - cx) > VENT.halfW + VENT.spread * h + PINWHEEL.disk) continue;
        if (this.airBlocked(cx, y0 + 0.03, px, py, target)) continue;
        s += (1 - h / VENT.reach) * ramp;
      }
    }
    // T6: warm air rising above flames turns a pinwheel too (gently).
    for (const c of this.warmColumns()) {
      const h = py - c.y;
      if (h < 0 || h > WARM.reach || Math.abs(px - c.x) > Math.min(WARM.maxHw, c.hw + WARM.spread * h) + PINWHEEL.disk) continue;
      if (this.airBlocked(px, c.y + 0.03, px, py, target)) continue;
      s += WARM.spin * (1 - h / WARM.reach);
    }
    return s;
  }

  /** The wind spins a pinwheel; with no wind it coasts to a stop. */
  private spinPinwheel(rt: PartRuntime) {
    const b2 = this.b2;
    const d = rt.def;
    let s = this.breezeAt(d.x * CELL, d.y * CELL, rt.body);
    s = Math.max(-1.5, Math.min(1.5, s));
    if (s > 0.01 || s < -0.01) {
      b2.b2RevoluteJoint_SetMaxMotorTorque(rt.joint, PINWHEEL.torque);
      b2.b2RevoluteJoint_SetTargetMotorSpeed(rt.joint, -PINWHEEL.speed * s);
      if (!rt.on) {
        rt.on = true;
        this.log('The pinwheel is spinning!');
      }
    } else {
      b2.b2RevoluteJoint_SetMaxMotorTorque(rt.joint, PINWHEEL.friction);
      b2.b2RevoluteJoint_SetTargetMotorSpeed(rt.joint, 0);
    }
  }

  /**
   * Paper planes: the air pushes up on the wings in proportion to speed squared (lift),
   * square to the way it's flying, and pushes back against its motion (drag).
   */
  private glide() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'plane' || rt.popped) continue;
      const v = b2.b2Body_GetLinearVelocity(rt.body);
      // Flying through rising air is like falling faster through still air: more lift.
      // And the rising air pushes up on the flat of the wings, carrying the plane up with it.
      const w = this.updraftAt(rt);
      const vx = v.x, vy = v.y - w;
      v.delete();
      const s2 = vx * vx + vy * vy;
      if (s2 < 1e-6) continue;
      const s = Math.sqrt(s2);
      const L = Math.min(PLANE.lift * s2, PLANE.maxLift * rt.mass! * 10) / s;
      const nx = d.dir > 0 ? -vy : vy, ny = d.dir > 0 ? vx : -vx; // square to the flight, on the wings' upper side
      const carry = w > 0 ? PLANE.planform * vy * (vy < 0 ? -vy : vy) : 0; // vy here is the plane's speed up through the air
      const F = new b2.b2Vec2(L * nx - PLANE.drag * s * vx, L * ny - PLANE.drag * s * vy - carry);
      b2.b2Body_ApplyForceToCenter(rt.body, F, true);
      F.delete();
    }
  }

  /** How fast the air is rising where this plane is (m/s), from vents below it. */
  private updraftAt(rt: PartRuntime): number {
    let w = 0;
    const [px, py] = this.pos(rt.body);
    for (const vt of this.parts.values()) {
      const d = vt.def;
      if (d.type !== 'vent' || !vt.on) continue;
      const cx = d.x * CELL, y0 = d.y * CELL + 2 * VENT.grate.hh;
      const h = py - y0;
      if (h < 0 || h > VENT.reach || Math.abs(px - cx) > VENT.halfW + VENT.spread * h) continue;
      if (this.airBlocked(px, y0 + 0.03, px, py, rt.body)) continue;
      w += VENT.rise * (1 - h / VENT.reach) * Math.min(1, (this.tick - vt.onTick! + 1) / VENT.spinUp);
    }
    // T6: warm air rising above flames carries a plane up too (gently).
    for (const c of this.warmColumns()) {
      const h = py - c.y;
      if (h < 0 || h > WARM.reach || Math.abs(px - c.x) > Math.min(WARM.maxHw, c.hw + WARM.spread * h)) continue;
      if (this.airBlocked(px, c.y + 0.03, px, py, rt.body)) continue;
      w += WARM.rise * (1 - h / WARM.reach);
    }
    return w;
  }

  /** Lit rockets push straight up for a while. */
  private thrust() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      if (rt.def.type !== 'rocket' || rt.popped || rt.litTick === undefined) continue;
      const t = this.tick - rt.litTick;
      if (t < ROCKET.delay || t >= ROCKET.delay + ROCKET.burnTicks) continue;
      const F = new b2.b2Vec2(0, ROCKET.thrust);
      b2.b2Body_ApplyForceToCenter(rt.body, F, true);
      F.delete();
    }
  }

  /** Is there a solid thing between the fan and this body? */
  private airBlocked(x0: number, y0: number, x1: number, y1: number, target: Id): boolean {
    const b2 = this.b2;
    const o = new b2.b2Vec2(x0, y0);
    const t = new b2.b2Vec2(x1 - x0, y1 - y0);
    const f = b2.b2DefaultQueryFilter();
    const r = b2.b2World_CastRayClosest(this.world, o, t, f);
    let blocked = false;
    if (r.hit) {
      const body = b2.b2Shape_GetBody(r.shapeId);
      blocked = body.index1 !== target.index1;
    }
    r.delete?.();
    f.delete?.();
    o.delete();
    t.delete();
    return blocked;
  }

  /**
   * Water pushes up on anything in it with the weight of the water it pushes aside, so light
   * things float and heavy things sink. It also drags on things moving through it.
   */
  private float() {
    const b2 = this.b2;
    for (const w of this.level.parts) {
      if (w.type !== 'water') continue;
      const x0 = w.x * CELL, x1 = (w.x + w.w) * CELL, y0 = w.y * CELL, top = this.waterTop(w);
      for (const l of this.loose) {
        if (!l.floats || this.parts.get(l.id)!.popped) continue;
        const [px, py] = this.pos(l.body);
        if (px < x0 || px > x1) continue;
        // How far the thing reaches up and down from its centre, as it is turned now.
        let e = l.reach;
        let tilt = 0; // sin of how far a flat thing leans off level (for righting it)
        if (!l.round) {
          const q = b2.b2Body_GetRotation(l.body);
          const c = Math.abs(q.c), s = Math.abs(q.s);
          tilt = q.c * q.s >= 0 ? s : -s; // nearest flat side down, either way up
          if (s > c) tilt = q.c * q.s >= 0 ? -c : c;
          q.delete();
          const hw = l.area / (4 * l.reach);
          e = c * l.reach + s * hw;
        }
        if (py + e < y0) continue;
        const t = Math.max(0, Math.min(1, (top - (py - e)) / (2 * e)));
        if (t <= 0) continue;
        const f = l.round ? t * t * (3 - 2 * t) : t; // share of it under water
        const v = b2.b2Body_GetLinearVelocity(l.body);
        const k = (WATER.drag + WATER.drag2 * Math.sqrt(v.x * v.x + v.y * v.y)) * l.area * f; // slow things gently, fast things hard
        const F = new b2.b2Vec2(-k * v.x, WATER.density * 10 * l.area * f - k * v.y);
        v.delete();
        b2.b2Body_ApplyForceToCenter(l.body, F, true);
        F.delete();
        // A floating flat thing (a raft, a crate) rights itself: the water pushes up harder
        // under its lower side. Long things are pushed hardest.
        const om = b2.b2Body_GetAngularVelocity(l.body);
        const right = l.round ? 0 : -WATER.right * l.area * (l.area / (4 * l.reach)) * f * tilt;
        if (om || right) b2.b2Body_ApplyTorque(l.body, right - WATER.spin * l.area * f * om, true);
      }
    }
  }

  /** Taps pour water straight down. It pushes whatever it lands on, and turns paddle wheels. */
  private pour() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'spout' || !rt.on) continue;
      const ramp = Math.min(1, (this.tick - rt.onTick! + 1) / SPOUT.spinUp);
      const x = d.x * CELL, y = d.y * CELL - 0.01;
      const o = new b2.b2Vec2(x, y);
      const t = new b2.b2Vec2(0, -(y + 1));
      const f = b2.b2DefaultQueryFilter();
      const r = b2.b2World_CastRayClosest(this.world, o, t, f);
      rt.streamEnd = 0;
      rt.streamHit = undefined;
      if (r.hit) {
        rt.streamEnd = r.point.y;
        this.intoPail(r.point.x, r.point.y);
        const body = b2.b2Shape_GetBody(r.shapeId);
        const owner = this.ownerOf(body);
        rt.streamHit = owner;
        const target = this.parts.get(owner);
        const vw = SPOUT.speed * ramp;
        if (target?.def.type === 'pot') {
          target.wetTick = this.tick;
        } else if (target?.def.type === 'waterwheel' && target.rotor && body.index1 === target.rotor.index1) {
          const [ax] = this.pos(target.rotor);
          const lever = r.point.x - ax;
          const om = b2.b2Body_GetAngularVelocity(target.rotor);
          const F = SPOUT.wheelPush * Math.max(0, vw + om * lever);
          b2.b2Body_ApplyTorque(target.rotor, -F * lever, true);
        } else if (this.loose.some((l) => l.body.index1 === body.index1)) {
          const v = b2.b2Body_GetLinearVelocity(body);
          const F = new b2.b2Vec2(0, -SPOUT.push * Math.max(0, vw + v.y));
          v.delete();
          b2.b2Body_ApplyForceToCenter(body, F, true);
          F.delete();
        }
      }
      r.delete?.();
      f.delete?.();
      o.delete();
      t.delete();
    }
  }

  /** Is this point inside the mouth of an upright pail? Then the tap is filling it. */
  private intoPail(px: number, py: number) {
    for (const rt of this.parts.values()) {
      if (rt.def.type !== 'pail' || rt.popped) continue;
      const [lx, ly, c] = this.pailLocal(rt, px, py);
      if (c > PAIL.spill && lx > -PAIL.inner && lx < PAIL.inner && ly > 0 && ly < PAIL.wall + 0.05) rt.pourTick = this.tick;
    }
  }

  /** A world point in a pail's own frame, and the cosine of how far the pail is tipped. */
  private pailLocal(rt: PartRuntime, px: number, py: number): [number, number, number] {
    const p = this.b2.b2Body_GetPosition(rt.body);
    const q = this.b2.b2Body_GetRotation(rt.body);
    const dx = px - p.x, dy = py - p.y, c = q.c, s = q.s;
    p.delete();
    q.delete();
    return [c * dx + s * dy, -s * dx + c * dy, c];
  }

  /**
   * Pails: fill while a tap pours in, spill when tipped past 70° (a splash), catch splashes, and
   * fire (as a trigger) once full. Water is mass: the pail's mass and balance follow it.
   */
  private pails() {
    const b2 = this.b2;
    this.splashList = this.splashList.filter((sp) => this.tick - sp.tick < SPLASH.ticks);
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'pail' || rt.popped) continue;
      const q = b2.b2Body_GetRotation(rt.body);
      const c = q.c, s = q.s;
      q.delete();
      const [px, py] = this.pos(rt.body);
      const mx = px - s * PAIL.wall, my = py + c * PAIL.wall; // the middle of its mouth
      let w = rt.water!;
      if (c < PAIL.spill) {
        if (w > 0) {
          w = 0;
          this.splashList.push({ x0: mx - SPLASH.hw, x1: mx + SPLASH.hw, y0: my - SPLASH.down, y1: my + SPLASH.up, tick: this.tick, from: d.id, gave: new Set() });
          this.log('Splash! The pail spilled');
        }
      } else {
        if (rt.pourTick === this.tick) w = Math.min(PAIL.full, w + PAIL.fill * DT);
        for (const sp of this.splashList) {
          if (sp.from === d.id || sp.gave.has(d.id) || mx < sp.x0 || mx > sp.x1 || my < sp.y0 || my > sp.y1) continue;
          sp.gave.add(d.id);
          w = Math.min(PAIL.full, w + SPLASH.water);
        }
      }
      if (w !== rt.water) {
        rt.water = w;
        this.setPailMass(rt);
      }
      if (w >= PAIL.full && !rt.fired) {
        rt.fired = true;
        this.log('The pail is full!');
      }
    }
    // A splash waters flower pots for a while.
    for (const sp of this.splashList) {
      if (sp.tick !== this.tick) continue;
      for (const rt of this.parts.values()) {
        const d = rt.def;
        if (d.type !== 'pot') continue;
        const x = d.x * CELL, y = d.y * CELL;
        if (x + POT.pot.hw < sp.x0 || x - POT.pot.hw > sp.x1 || y > sp.y1 || y + POT.start + d.grow * CELL < sp.y0) continue;
        rt.wetTick = Math.max(rt.wetTick!, this.tick + SPLASH.wet - POT.wetTicks);
      }
    }
  }

  /** The pail's mass: itself plus its water (a block of water sitting on its floor). */
  private setPailMass(rt: PartRuntime) {
    const b2 = this.b2;
    const B = rt.baseMass!, w = rt.water!;
    const md = new b2.b2MassData();
    const at = (x: number, y: number) => {
      const v = new b2.b2Vec2(x, y);
      md.center = v;
      v.delete();
    };
    if (w <= 0) {
      md.mass = B.m;
      at(B.cx, B.cy);
      md.rotationalInertia = B.I;
    } else {
      const W = 2 * PAIL.inner, h = (w / PAIL.full) * (PAIL.wall - PAIL.t), wy = PAIL.t + h / 2;
      const m = B.m + w, cx = (B.m * B.cx) / m, cy = (B.m * B.cy + w * wy) / m;
      const I = B.I + B.m * ((B.cx - cx) * (B.cx - cx) + (B.cy - cy) * (B.cy - cy)) + (w * (W * W + h * h)) / 12 + w * (cx * cx + (wy - cy) * (wy - cy));
      md.mass = m;
      at(cx, cy);
      md.rotationalInertia = I;
    }
    b2.b2Body_SetMassData(rt.body, md);
    md.delete();
  }

  /** The water in each pail (kg), and the splashes happening now (for drawing). */
  splashViews(): Splash[] {
    return this.splashList;
  }

  /** A watered sunflower grows: its head rises (pushing up whatever sits on it) until full height. */
  private grow(rt: PartRuntime) {
    const b2 = this.b2;
    const d = rt.def as Extract<PartDef, { type: 'pot' }>;
    const [, hy] = this.pos(rt.head);
    const top = d.y * CELL + POT.start + d.grow * CELL;
    let v = 0;
    if (this.tick - rt.wetTick! <= POT.wetTicks && hy < top) v = Math.min(POT.speed, (top - hy) / DT);
    if (v > 0 && !rt.on) {
      rt.on = true;
      this.log('The sunflower is growing!');
    }
    const vel = new b2.b2Vec2(0, v);
    b2.b2Body_SetLinearVelocity(rt.head, vel);
    vel.delete();
  }

  /** Switched-on electromagnets pull steel and iron towards them (through anything: magnetism isn't blocked). */
  private attract() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'magnet' || !rt.powered) continue;
      const mx = d.x * CELL, my = d.y * CELL;
      for (const l of this.loose) {
        if (!l.metal) continue;
        const [px, py] = this.pos(l.body);
        const dx = mx - px, dy = my - py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > MAGNET.reach || dist < 1e-6) continue;
        const f = MAGNET.pull * (1 - dist / MAGNET.reach) * (l.area / 0.0707); // a steel ball's area is 0.0707 m²
        const F = new b2.b2Vec2((f * dx) / dist, (f * dy) / dist);
        b2.b2Body_ApplyForceToCenter(l.body, F, true);
        F.delete();
      }
    }
  }

  /** Which sockets have steel across their prongs, and so which wires carry current. */
  private circuits() {
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'socket') continue;
      const sx0 = d.x * CELL, sy0 = d.y * CELL;
      rt.closed = this.loose.some((l) => {
        if (!l.metal) return false;
        const [px, py] = this.pos(l.body);
        return Math.abs(px - sx0) <= SOCKET.catchHw && py >= sy0 && py <= sy0 + SOCKET.catchTop;
      });
    }
    const was = new Map<string, boolean>();
    for (const rt of this.parts.values()) {
      if (rt.def.type === 'bulb' || rt.def.type === 'motor' || rt.def.type === 'magnet') {
        was.set(rt.def.id, !!rt.powered);
        rt.powered = false;
      }
    }
    const links = [...this.level.links].sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const l of links) {
      if (l.type !== 'wire') continue;
      const dev = this.parts.get(l.to);
      if (!dev || !this.parts.has(l.from)) continue;
      const on = (l.via ?? []).every((id) => {
        const sw = this.parts.get(id);
        return !!sw && (sw.def.type === 'button' ? !!sw.pressed : !!sw.closed);
      });
      if (on) dev.powered = true;
    }
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'bulb' && d.type !== 'motor' && d.type !== 'magnet') continue;
      if (rt.powered && !was.get(d.id)) this.log(d.type === 'bulb' ? 'Light on!' : d.type === 'motor' ? 'Motor running' : 'Magnet on');
      if (rt.powered && d.type === 'bulb') rt.fired = true;
      if (d.type === 'bulb') {
        rt.litFor = rt.powered ? (rt.litFor ?? 0) + 1 : 0;
        if (d.need && rt.litFor! >= BULB.litTicks) rt.done = true;
      }
    }
  }

  /** Two bodies hanging either side of a pulley: lenA + lenB ≤ total. The rope only pulls. */
  private solvePulleys(h: number) {
    for (const p of this.pulleys) {
      const A = p.A, B = p.B;
      const [ax, ay] = this.worldPoint(A, p.la);
      const [bx, by] = this.worldPoint(B, p.lb);
      let uax = p.ga[0] - ax, uay = p.ga[1] - ay;
      let ubx = p.gb[0] - bx, uby = p.gb[1] - by;
      const lenA = Math.hypot(uax, uay), lenB = Math.hypot(ubx, uby);
      if (lenA < 1e-6 || lenB < 1e-6) continue;
      uax /= lenA; uay /= lenA; ubx /= lenB; uby /= lenB;
      const C = lenA + lenB - p.total; // > 0: over-stretched
      if (C < -0.005) continue; // slack
      const va = this.pointVel(A, p.la), vb = this.pointVel(B, p.lb);
      const cdot = -(va[0] * uax + va[1] * uay) - (vb[0] * ubx + vb[1] * uby);
      const kA = this.invEffMass(A, ax, ay, uax, uay);
      const kB = this.invEffMass(B, bx, by, ubx, uby);
      const bias = C > 0 ? (0.2 * C) / h : 0;
      const T = (cdot + bias) / (kA + kB);
      if (T <= 0) continue;
      this.impulseAt(A, T * uax, T * uay, ax, ay);
      this.impulseAt(B, T * ubx, T * uby, bx, by);
    }
  }

  private pointVel(body: Id, local: [number, number]): [number, number] {
    const v = new this.b2.b2Vec2(local[0], local[1]);
    const w = this.b2.b2Body_GetLocalPointVelocity(body, v);
    const r: [number, number] = [w.x, w.y];
    v.delete();
    w.delete();
    return r;
  }

  /** 1/m + (r × u)² / I for an impulse along u applied at world point (px, py). */
  private invEffMass(body: Id, px: number, py: number, ux: number, uy: number): number {
    const b2 = this.b2;
    const md = b2.b2Body_GetMassData(body);
    const m = md.mass;
    const cl: [number, number] = [md.center.x, md.center.y];
    md.delete();
    const [cx, cy] = this.worldPoint(body, cl);
    const I = b2.b2Body_GetRotationalInertia(body);
    const rx = px - cx, ry = py - cy;
    const rxu = rx * uy - ry * ux;
    return 1 / m + (I > 0 ? (rxu * rxu) / I : 0);
  }

  private impulseAt(body: Id, ix: number, iy: number, px: number, py: number) {
    const b2 = this.b2;
    const i = new b2.b2Vec2(ix, iy);
    const p = new b2.b2Vec2(px, py);
    b2.b2Body_ApplyLinearImpulse(body, i, p, true);
    i.delete();
    p.delete();
  }

  private postStep() {
    const b2 = this.b2;
    this.splashes();
    this.sunbeams();
    this.circuits();
    this.burn();
    this.waterBalloons();
    this.pails();
    this.timers();
    this.fillTanks();
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type === 'bowl') {
        const x = d.x * CELL, y = d.y * CELL;
        const occ = this.anyLooseInBowl(x, y);
        if (occ && !rt.occupied) this.log('Something landed in the bowl');
        rt.occupied = occ;
        if (occ) rt.fired = true;
      } else if (d.type === 'hamster' && !rt.awake) {
        if (this.firedAll(d.wakeBy)) {
          rt.awake = true;
          rt.wakeTick = this.tick;
          this.log('Hamster woke up!');
        }
      } else if (d.type === 'button' && !rt.pressed) {
        const [, capY] = this.pos(rt.cap);
        const depth = d.y * CELL + (d.heavy ? HEAVY : BUTTON).cap.y - capY;
        let down = depth >= BUTTON.pressedAt;
        if (d.heavy) {
          // A heavy plate has to stay down a moment: a hard bump doesn't count, only real weight.
          rt.heldTicks = down ? rt.heldTicks! + 1 : 0;
          down = rt.heldTicks >= HEAVY.hold;
        }
        if (down) {
          rt.pressed = true;
          rt.fired = true;
          this.log('Button pressed');
          for (const r of this.ropes.values()) {
            if (r.link.type === 'rope' && r.link.cutBy === d.id && !r.cut) this.snip(r);
          }
        }
      } else if (d.type === 'flapdoor' && !rt.opened) {
        if ((d.openBy !== undefined && this.firedAll(d.openBy)) || (d.heldBy !== undefined && this.ropes.get(d.heldBy)?.cut)) this.openDoor(rt);
      } else if (d.type === 'flapdoor' && rt.opened && !rt.latched && rt.joint) {
        // Once it has swung most of the way, it latches open (a hatch that opens upward would
        // otherwise fall shut again): from then on it can only move between 67.5° and 90°.
        const q = this.b2.b2Body_GetRotation(rt.panel!);
        const cosSwing = q.c * rotCos(d.rot) + q.s * rotSin(d.rot);
        if (cosSwing < 0.38) {
          rt.latched = true;
          const swing = d.swing ?? defaultSwing(d.rot);
          if (swing < 0) this.b2.b2RevoluteJoint_SetLimits(rt.joint, -6 * ROT_STEP_RAD, -4.5 * ROT_STEP_RAD);
          else this.b2.b2RevoluteJoint_SetLimits(rt.joint, 4.5 * ROT_STEP_RAD, 6 * ROT_STEP_RAD);
        }
      } else if (d.type === 'fan' && !rt.on && d.startBy) {
        if (this.firedAll(d.startBy)) {
          rt.on = true;
          rt.onTick = this.tick;
          this.log('Fan switched on');
        }
      } else if (d.type === 'vent' && !rt.on && d.startBy) {
        if (this.firedAll(d.startBy)) {
          rt.on = true;
          rt.onTick = this.tick;
          this.log('Vent switched on');
        }
      } else if (d.type === 'spout' && !rt.on && d.startBy) {
        if (this.firedAll(d.startBy)) {
          rt.on = true;
          rt.onTick = this.tick;
          this.log('Tap turned on');
        }
      } else if (d.type === 'spring' && rt.sprungTick === undefined && d.startBy) {
        if (this.firedAll(d.startBy)) this.fireSpring(rt);
      } else if (d.type === 'mouse') {
        this.mouseThink(rt);
      } else if (d.type === 'balloon' && !rt.popped) {
        this.checkPop(rt);
      } else if (d.type === 'goal' && !rt.done) {
        const tr = this.parts.get(d.target);
        const t = tr?.popped ? undefined : tr?.body;
        if (!t) continue;
        const [px, py] = this.pos(t);
        const x0 = d.x * CELL, y0 = d.y * CELL;
        const inside = px >= x0 && px <= x0 + d.w * CELL && py >= y0 && py <= y0 + d.h * CELL;
        rt.inside = inside ? (rt.inside ?? 0) + 1 : 0;
        if (rt.inside >= 20) rt.done = true;
      }
    }
    // Scissors on ropes cut by anything other than one button (a bowl, a bell, a list of triggers…).
    for (const r of this.ropes.values()) {
      if (r.cut || r.link.type !== 'rope' || r.link.cutBy === undefined || typeof r.link.cutBy === 'string' && this.parts.get(r.link.cutBy)?.def.type === 'button') continue;
      if (this.firedAll(r.link.cutBy)) this.snip(r);
    }
    this.turnMice();
    // Solved when every goal is met: each star reached (held there a moment) and each tune played.
    if (!this.success) {
      let any = false, all = true;
      for (const rt of this.parts.values()) {
        const d = rt.def;
        if (d.type !== 'goal' && d.type !== 'tune' && !(d.type === 'bulb' && d.need)) continue;
        any = true;
        if (!rt.done) all = false;
      }
      if (any && all) {
        this.success = true;
        this.successTick = this.tick;
        this.log('Goal reached!');
      }
    }
  }

  /** The part of a strip that's on fire (x0, x1, y0, y1). */
  private frontBox(rt: PartRuntime): [number, number, number, number] | null {
    const st = stripOf(rt.def), f = rt.front;
    if (!st || !f || rt.popped || rt.soaked) return null;
    const x0 = st.ax + (st.bx - st.ax) * f.lo, y0 = st.ay + (st.by - st.ay) * f.lo;
    const x1 = st.ax + (st.bx - st.ax) * f.hi, y1 = st.ay + (st.by - st.ay) * f.hi;
    return [Math.min(x0, x1) - st.hh, Math.max(x0, x1) + st.hh, Math.min(y0, y1) - st.hh, Math.max(y0, y1) + st.hh];
  }

  /** Scissors cut a rope. */
  private snip(r: RopeRt) {
    this.b2.b2DestroyJoint(r.joint);
    r.cut = true;
    r.cutTick = this.tick;
    this.log('Snip! Rope cut');
  }

  /** A flap door unlocks: its panel turns into a swinging body on its hinge, and swings open. */
  private openDoor(rt: PartRuntime) {
    const b2 = this.b2;
    const d = rt.def as Extract<PartDef, { type: 'flapdoor' }>;
    const swing = d.swing ?? defaultSwing(d.rot);
    rt.opened = true;
    rt.openTick = this.tick;
    b2.b2Body_SetType(rt.panel, b2.b2BodyType.b2_dynamicBody);
    this.dynamics.push(rt.panel);
    const jd = b2.b2DefaultRevoluteJointDef();
    jd.base.bodyIdA = rt.body;
    jd.base.bodyIdB = rt.panel;
    const q = new b2.b2Rot();
    q.c = rotCos(d.rot);
    q.s = rotSin(d.rot);
    jd.base.localFrameA.q = q; // the hinge's frame lines up with the panel, so the angle starts at 0
    q.delete();
    jd.enableLimit = true;
    jd.lowerAngle = swing < 0 ? -6 * ROT_STEP_RAD : 0;
    jd.upperAngle = swing < 0 ? 0 : 6 * ROT_STEP_RAD;
    jd.enableMotor = true; // hinge friction
    jd.motorSpeed = 0;
    jd.maxMotorTorque = FLAPDOOR.damping;
    rt.joint = b2.b2CreateRevoluteJoint(this.world, jd);
    jd.delete();
    b2.b2Body_SetAngularVelocity(rt.panel, swing * FLAPDOOR.kick);
    this.log(d.rot % 12 === 6 ? 'The drawbridge came down!' : 'The trapdoor swung open!');
  }

  /** Where a burnable thing is (x0, x1, y0, y1), or null if it can't burn now. */
  private burnBox(rt: PartRuntime): [number, number, number, number] | null {
    const d = rt.def;
    if (rt.popped || rt.soaked) return null;
    if (d.type === 'paper' || d.type === 'log' || (d.type === 'block' && d.kind === 'wood')) return rt.box!;
    if (d.type === 'keg' && rt.litTick === undefined) {
      const [px, py] = this.pos(rt.body);
      return [px - KEG.hw, px + KEG.hw, py - KEG.hh, py + KEG.hh + 0.08];
    }
    if (d.type === 'plane') {
      const [px, py] = this.pos(rt.body);
      return [px - PLANE.hw, px + PLANE.hw, py - PLANE.r, py + PLANE.r];
    }
    if (d.type === 'rocket' && rt.litTick === undefined) {
      // its fuse curls round the fins: a flame anywhere near the rocket lights it
      const [px, py] = this.pos(rt.body);
      return [px - ROCKET.fins.hw, px + ROCKET.fuse.x + 0.1, py + ROCKET.fins.y - ROCKET.fins.hh, py + ROCKET.body.y + ROCKET.body.hh];
    }
    return null;
  }

  /**
   * Fire: candle flames and burning things light whatever burnable thing touches them
   * (more easily above them: heat rises). Paper burns away fast, logs slowly, ropes snap.
   * Water puts fire out, and wet things won't burn.
   */
  private burn() {
    const b2 = this.b2;
    const zones: [number, number, number, number][] = [];
    const lanternZones = new Map<number, string>(); // zone index → lantern (it doesn't warm itself)
    const ordered = [...this.parts.values()].sort((a, b) => (a.def.id < b.def.id ? -1 : 1));
    for (const rt of ordered) {
      const d = rt.def;
      if (d.type === 'candle') {
        const [fx, fy] = this.candleFlame(rt), H = CANDLE.heat;
        zones.push([fx - H.hw, fx + H.hw, fy - H.below, fy + H.above]);
      } else if (d.type === 'magnifier') {
        if (rt.spot && rt.spot.dwell >= MAGNIFIER.dwell) {
          const S = MAGNIFIER.spot;
          zones.push([rt.spot.x - S, rt.spot.x + S, rt.spot.y - S, rt.spot.y + S]);
        }
      } else if (d.type === 'lantern') {
        if (!rt.popped && this.lanternLit(rt)) {
          const [px, py] = this.pos(rt.body), H = LANTERN.heat;
          lanternZones.set(zones.length, d.id);
          zones.push([px - LANTERN.hw - H.side, px + LANTERN.hw + H.side, py - LANTERN.hh - H.below, py + LANTERN.hh + H.above]);
        }
      } else if (d.type === 'rocket' && !rt.popped && rt.litTick !== undefined && this.tick - rt.litTick >= ROCKET.delay) {
        const [px, py] = this.pos(rt.body);
        const b = py + ROCKET.fins.y - ROCKET.fins.hh;
        zones.push([px - 0.1, px + 0.1, b - 0.4, b]);
      } else if (rt.fireTick !== undefined && !rt.popped && this.tick - rt.fireTick >= FIRE.spreadAfter) {
        const box = rt.front ? this.frontBox(rt) : this.burnBox(rt);
        if (box) zones.push([box[0] - FIRE.margin, box[1] + FIRE.margin, box[2] - FIRE.margin, box[3] + FIRE.rise]);
      }
    }
    const hitZone = (b: [number, number, number, number]) => zones.find((z) => b[0] <= z[1] && b[1] >= z[0] && b[2] <= z[3] && b[3] >= z[2]);
    const hot = (b: [number, number, number, number]) => hitZone(b) !== undefined;
    // Sky lanterns fill with hot air over heat (a flame, a fire, warm air, a hot spot); water
    // balloons burst in a flame.
    const columns = this.warmColumns();
    for (const rt of ordered) {
      const d = rt.def;
      if (rt.popped || (d.type !== 'lantern' && d.type !== 'waterballoon')) continue;
      const [px, py] = this.pos(rt.body);
      if (d.type === 'waterballoon') {
        const R = WBALLOON.r;
        if (hot([px - R, px + R, py - R, py + R])) rt.burst ??= 'heat';
        continue;
      }
      const box: [number, number, number, number] = [px - LANTERN.hw, px + LANTERN.hw, py - LANTERN.hh, py + LANTERN.hh];
      const warm = zones.some((z, i) => lanternZones.get(i) !== d.id && box[0] <= z[1] && box[1] >= z[0] && box[2] <= z[3] && box[3] >= z[2])
        || columns.some((c) => box[0] <= c.x + WARM.maxHw && box[1] >= c.x - WARM.maxHw && box[2] <= c.y + WARM.reach && box[3] >= c.y);
      if (rt.liftTick !== undefined) continue;
      rt.warmth = warm ? rt.warmth! + 1 : Math.max(0, rt.warmth! - 1);
      if (warm && !rt.on) {
        rt.on = true;
        this.log('The lantern is warming up');
      }
      if (rt.warmth >= LANTERN.warm) {
        rt.liftTick = this.tick;
        this.log('Up, up and away! The lantern is floating');
      }
    }
    const pools = this.level.parts.filter((p) => p.type === 'water');
    const canWet = pools.length > 0 || this.splashList.length > 0 || this.level.parts.some((p) => p.type === 'spout');
    const wetAt = (b: [number, number, number, number]) => {
      for (const w of pools) {
        if (w.type !== 'water') continue;
        if (b[0] <= (w.x + w.w) * CELL && b[1] >= w.x * CELL && b[2] <= this.waterTop(w) && b[3] >= w.y * CELL) return true;
      }
      for (const t of this.parts.values()) {
        const d = t.def;
        if (d.type !== 'spout' || !t.on) continue;
        const x = d.x * CELL;
        if (b[0] <= x + 0.06 && b[1] >= x - 0.06 && b[3] >= (t.streamEnd ?? 0) - 0.02 && b[2] <= d.y * CELL) return true;
      }
      for (const sp of this.splashList) if (b[0] <= sp.x1 && b[1] >= sp.x0 && b[2] <= sp.y1 && b[3] >= sp.y0) return true; // a spilled pail
      return false;
    };
    for (const rt of ordered) {
      const d = rt.def;
      const box = this.burnBox(rt);
      if (!box) continue;
      if (canWet && d.type !== 'rocket' && d.type !== 'keg' && wetAt(box)) {
        if (rt.fireTick !== undefined) this.log('Psssh! The water put the fire out');
        rt.fireTick = undefined;
        rt.front = undefined;
        rt.soaked = true; // wet things won't burn
        continue;
      }
      if (d.type === 'rocket' || d.type === 'keg') {
        if (hot(box)) {
          rt.litTick = this.tick;
          this.log('Ssss… the fuse is lit!');
        }
        continue;
      }
      if (rt.fireTick === undefined) {
        const z = hitZone(box);
        if (z) {
          rt.fireTick = this.tick;
          const st = stripOf(d);
          if (st) {
            // It catches where the heat touches it, then creeps both ways (faster uphill).
            const zx = (z[0] + z[1]) / 2, zy = (z[2] + z[3]) / 2;
            const ux = st.bx - st.ax, uy = st.by - st.ay;
            const t = Math.max(0, Math.min(1, ((zx - st.ax) * ux + (zy - st.ay) * uy) / (st.len * st.len)));
            const climb = uy / st.len; // how much going towards B is uphill
            const v = (d.type === 'paper' ? PAPER.spread : LOG.spread) / st.len;
            const rate = (f: number) => v * (1 + FIRE.up * Math.max(0, f) - FIRE.down * Math.max(0, -f));
            rt.front = { from: t, lo: t, hi: t, upRate: rate(climb), downRate: rate(-climb) };
          }
          this.log(d.type === 'paper' ? 'The paper caught fire!' : d.type === 'log' || d.type === 'block' ? 'The wood caught fire!' : 'The plane caught fire!');
        }
        continue;
      }
      const life = d.type === 'paper' ? PAPER.burn : d.type === 'log' ? LOG.burn : d.type === 'block' ? BLOCK.burn : PLANE.burn;
      const f = rt.front;
      if (f) {
        // every bit burns for `life` after the fire reaches it: gone once the last bit has
        f.hi = Math.min(1, f.hi + f.upRate);
        f.lo = Math.max(0, f.lo - f.downRate);
        if (f.full === undefined && f.lo === 0 && f.hi === 1) f.full = this.tick;
        if (f.full !== undefined && this.tick - f.full >= life) this.burnAway(rt);
      } else if (this.tick - rt.fireTick >= life) this.burnAway(rt);
    }
    // Ropes burn through where a flame touches them.
    for (const [id, r] of [...this.ropes].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      if (r.cut || r.link.chain) continue;
      if (this.parts.get(r.a)?.def.type === 'lantern' || this.parts.get(r.b)?.def.type === 'lantern') continue; // a lantern's string is fire-safe
      const [bodyA, la] = this.ropeEnd(r.a), [bodyB, lb] = this.ropeEnd(r.b);
      const [ax, ay] = this.worldPoint(bodyA, la);
      const [bx, by] = this.worldPoint(bodyB, lb);
      const touching = zones.some((z) => segHitsBox(ax, ay, bx, by, z));
      r.heat = touching ? (r.heat ?? 0) + 1 : Math.max(0, (r.heat ?? 0) - 1);
      if (r.heat >= FIRE.rope) {
        b2.b2DestroyJoint(r.joint);
        r.cut = true;
        r.cutTick = this.tick;
        r.burnt = true;
        this.log('The rope burned through!');
      }
      void id;
    }
    // Rockets: lift off after the fuse burns down; bang when the fuel runs out.
    for (const rt of ordered) {
      if (rt.def.type !== 'rocket' || rt.popped || rt.litTick === undefined) continue;
      const t = this.tick - rt.litTick;
      if (t === ROCKET.delay) this.log('Whoosh! Rocket away!');
      const [, vy] = this.vel(rt.def.id);
      // out of fuel: it coasts up to the top of its flight, then bursts
      if (t >= ROCKET.delay + ROCKET.burnTicks && (vy < 0.3 || t >= ROCKET.delay + ROCKET.burnTicks + 60)) {
        this.burnAway(rt);
        this.log('Bang! Fireworks!');
      }
    }
    for (const rt of ordered) {
      if (rt.def.type === 'keg' && !rt.popped && rt.litTick !== undefined && this.tick - rt.litTick >= KEG.fuse) this.explode(rt);
    }
  }

  /** A powder keg goes off: it breaks dirt, sand and wood nearby, shoves loose things away, and sets off other kegs. */
  private explode(rt: PartRuntime) {
    const b2 = this.b2;
    const [kx, ky] = this.pos(rt.body);
    this.burnAway(rt);
    this.log('Boom!');
    const R = KEG.reach;
    let broke = false;
    for (const o of [...this.parts.values()].sort((a, b) => (a.def.id < b.def.id ? -1 : 1))) {
      const d = o.def;
      if (o.popped || !o.body) continue;
      const [px, py] = this.pos(o.body);
      const dx = px - kx, dy = py - ky;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (d.type === 'block' && this.blastShadow(kx, ky, px, py, d.id)) continue; // a stone block shields it
      if (d.type === 'block' && d.kind !== 'stone' && d.kind !== 'crystal' && dist <= R + 1.4 * BLOCK.hw) { // its nearest corner within reach
        this.burnAway(o);
        broke = true;
        continue;
      }
      if (d.type === 'keg' && o.litTick === undefined && dist <= R) {
        o.litTick = this.tick - KEG.fuse + KEG.chain; // goes off a moment later
        continue;
      }
      if (dist > R || dist < 1e-6) continue;
      if (!this.loose.some((l) => l.body.index1 === o.body.index1)) continue;
      const J = KEG.push * (1 - dist / R);
      this.impulseAt(o.body, (J * dx) / dist, (J * dy) / dist, px, py);
    }
    void b2;
    if (broke) this.log('Crumble! The blocks broke');
  }

  /** Burnt up (or exploded): the thing is gone. */
  private burnAway(rt: PartRuntime) {
    rt.lastPose = this.poseOf(rt.body);
    this.dynamics = this.dynamics.filter((b) => b.index1 !== rt.body.index1);
    this.loose = this.loose.filter((l) => l.body.index1 !== rt.body.index1);
    this.b2.b2DestroyBody(rt.body);
    rt.popped = true;
    rt.popTick = this.tick;
  }

  /** Something hit the water: note it (for the splash sound and ripples). */
  private splashes() {
    const pools = this.level.parts.filter((p) => p.type === 'water');
    if (!pools.length) return;
    for (const l of this.loose) {
      const rt = this.parts.get(l.id)!;
      if (!l.floats || rt.popped) continue;
      const [px, py] = this.pos(l.body);
      const wet = pools.some((w) => w.type === 'water' && px >= w.x * CELL && px <= (w.x + w.w) * CELL && py - l.reach <= this.waterTop(w) && py + l.reach >= w.y * CELL);
      if (wet && !rt.wet) {
        const v = this.b2.b2Body_GetLinearVelocity(l.body);
        if (v.x * v.x + v.y * v.y > WATER.splashSpeed * WATER.splashSpeed) this.log('Splash!');
        v.delete();
      }
      rt.wet = wet;
    }
  }

  /** A balloon pops when its skin reaches the point of a pin. */
  private checkPop(rt: PartRuntime) {
    const [bx, by] = this.pos(rt.body);
    for (const o of this.parts.values()) {
      const d = o.def;
      if (d.type !== 'pin') continue;
      const tx = d.x * CELL - rotSin(d.rot) * PIN.tip, ty = d.y * CELL + rotCos(d.rot) * PIN.tip;
      const dx = tx - bx, dy = ty - by;
      const reach = BALLOON.r + BALLOON.popReach;
      if (dx * dx + dy * dy > reach * reach) continue;
      rt.lastPose = this.poseOf(rt.body);
      // Ropes tied to the balloon go slack, then the balloon is gone.
      for (const r of this.ropes.values()) {
        if (!r.cut && (r.a === rt.def.id || r.b === rt.def.id)) {
          this.b2.b2DestroyJoint(r.joint);
          r.cut = true;
          r.cutTick = this.tick;
          r.popped = true;
        }
      }
      this.dynamics = this.dynamics.filter((b) => b.index1 !== rt.body.index1);
      this.loose = this.loose.filter((l) => l.body.index1 !== rt.body.index1);
      this.b2.b2DestroyBody(rt.body);
      rt.popped = true;
      rt.popTick = this.tick;
      this.log('Pop! A balloon burst');
      return;
    }
  }

  // ---------- version 2.0 themed parts: sand timer, water balloon, tanks, sunbeam, sky lantern ----------

  /** Where a candle's flame is (m, the middle of the flame). The one place this is worked out. */
  candleFlame(rt: PartRuntime): [number, number] {
    const [x, y] = this.candleAt(rt.def.id); // (it moves if it rides a mouse: T4)
    return [x, y + CANDLE.flame];
  }

  /**
   * T6 warm air: a column rising above every candle flame and everything burning (x, the bottom y,
   * half its width). In id order.
   */
  warmColumns(): { x: number; y: number; hw: number; from: string }[] {
    const out: { x: number; y: number; hw: number; from: string }[] = [];
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type === 'candle') {
        const [fx, fy] = this.candleFlame(rt);
        out.push({ x: fx, y: fy, hw: WARM.hw, from: d.id });
      } else if (rt.fireTick !== undefined && !rt.popped) {
        const box = rt.front ? this.frontBox(rt) : this.burnBox(rt);
        if (box) out.push({ x: (box[0] + box[1]) / 2, y: box[3], hw: Math.max(WARM.hw, (box[1] - box[0]) / 2), from: d.id });
      }
    }
    return out;
  }

  /** Warm air pushes leaves up a little (pinwheels, planes and lanterns feel it elsewhere). */
  private warmAir() {
    let cols: ReturnType<Sim['warmColumns']> | null = null;
    for (const l of this.loose) {
      const rt = this.parts.get(l.id)!;
      if (rt.def.type !== 'leaf' || rt.popped) continue;
      cols ??= this.warmColumns();
      const [px, py] = this.pos(l.body);
      let f = 0;
      for (const c of cols) {
        const h = py - c.y;
        if (h < 0 || h > WARM.reach || Math.abs(px - c.x) > Math.min(WARM.maxHw, c.hw + WARM.spread * h)) continue;
        if (this.airBlocked(px, c.y + 0.03, px, py, l.body)) continue;
        f += WARM.push * l.up * (1 - h / WARM.reach);
      }
      if (!f) continue;
      const F = new this.b2.b2Vec2(0, f);
      this.b2.b2Body_ApplyForceToCenter(l.body, F, true);
      F.delete();
    }
  }

  /** A sky lantern full of hot air: lifted while it rises, held level while it hovers. */
  private loft() {
    for (const rt of this.parts.values()) {
      if (rt.def.type !== 'lantern' || rt.popped || rt.liftTick === undefined) continue;
      const t = this.tick - rt.liftTick;
      const f = t < LANTERN.rise ? LANTERN.lift : rt.mass! * 10;
      const F = new this.b2.b2Vec2(0, f);
      this.b2.b2Body_ApplyForceToCenter(rt.body, F, true);
      F.delete();
    }
  }

  /** Is the lantern's little flame burning (while it rises and hovers)? */
  private lanternLit(rt: PartRuntime): boolean {
    return rt.liftTick !== undefined;
  }

  /** Is a pin's point within `reach` of (x, y)? */
  private pinNear(x: number, y: number, reach: number): boolean {
    for (const o of this.parts.values()) {
      const d = o.def;
      if (d.type !== 'pin') continue;
      const tx = d.x * CELL - rotSin(d.rot) * PIN.tip, ty = d.y * CELL + rotCos(d.rot) * PIN.tip;
      if ((tx - x) * (tx - x) + (ty - y) * (ty - y) <= reach * reach) return true;
    }
    return false;
  }

  /** A thing is gone (burst, torn): ropes tied to it go slack, then its body is removed. */
  private vanish(rt: PartRuntime) {
    rt.lastPose = this.poseOf(rt.body);
    for (const r of this.ropes.values()) {
      if (!r.cut && (r.a === rt.def.id || r.b === rt.def.id)) {
        this.b2.b2DestroyJoint(r.joint);
        r.cut = true;
        r.cutTick = this.tick;
        r.popped = true;
      }
    }
    this.dynamics = this.dynamics.filter((b) => b.index1 !== rt.body.index1);
    this.loose = this.loose.filter((l) => l.body.index1 !== rt.body.index1);
    this.b2.b2DestroyBody(rt.body);
    rt.popped = true;
    rt.popTick = this.tick;
  }

  /**
   * Water balloons burst on a pin's point, a hard landing or a flame: the water splashes out (soaks
   * burnables, waters pots, fills pails). Lanterns tear on pins, and cool down after their flight.
   */
  private waterBalloons() {
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (rt.popped) continue;
      if (d.type === 'waterballoon') {
        const [bx, by] = this.pos(rt.body);
        if (!rt.burst && this.pinNear(bx, by, WBALLOON.r + WBALLOON.pinReach)) rt.burst = 'pin';
        if (!rt.burst && rt.hardHit) rt.burst = 'hit';
        rt.hardHit = false;
        if (!rt.burst) continue;
        this.vanish(rt);
        this.splashList.push({ x0: bx - SPLASH.hw, x1: bx + SPLASH.hw, y0: by - WBALLOON.splashDown, y1: by + SPLASH.up, tick: this.tick, from: d.id, gave: new Set() });
        this.log('Splash! The water balloon burst');
      } else if (d.type === 'lantern') {
        const [px, py] = this.pos(rt.body);
        const R = LANTERN.pinReach;
        let torn = false;
        for (const o of this.parts.values()) {
          const q = o.def;
          if (q.type !== 'pin') continue;
          const tx = q.x * CELL - rotSin(q.rot) * PIN.tip, ty = q.y * CELL + rotCos(q.rot) * PIN.tip;
          if (Math.abs(tx - px) <= LANTERN.hw + R && Math.abs(ty - py) <= LANTERN.hh + R) torn = true;
        }
        if (torn) {
          this.vanish(rt);
          this.log('Rip! The lantern tore on a pin');
        } else if (rt.liftTick !== undefined && this.tick - rt.liftTick >= LANTERN.rise + LANTERN.hover) {
          rt.liftTick = undefined;
          rt.warmth = 0;
          this.log('The lantern cooled down');
        }
      }
    }
  }

  /** Sand timers: started by a trigger (or a knock, see strike); they fire when the sand runs out. */
  private timers() {
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'timer' || rt.fired) continue;
      if (rt.startTick === undefined) {
        if (d.startBy !== undefined && this.firedAll(d.startBy)) this.startTimer(rt);
        continue;
      }
      if (this.tick - rt.startTick >= Math.round(d.secs * 60)) {
        rt.fired = true;
        this.log("Time's up! The sand ran out");
      }
    }
  }

  private startTimer(rt: PartRuntime) {
    if (rt.startTick !== undefined) return;
    rt.startTick = this.tick;
    this.log('The sand timer started');
  }

  /** The water's surface (m): a filling tank's rises as it fills. */
  waterTop(w: PartDef): number {
    if (w.type !== 'water') return 0;
    const rt = this.parts.get(w.id);
    return w.fillTo !== undefined && rt?.depth !== undefined ? w.y * CELL + rt.depth : (w.y + w.h) * CELL;
  }

  /** T5: tanks (water with fillTo) rise while a running tap pours into them. */
  private fillTanks() {
    for (const rt of this.parts.values()) {
      const w = rt.def;
      if (w.type !== 'water' || w.fillTo === undefined) continue;
      const depth = rt.depth ?? w.h * CELL, max = w.fillTo * CELL;
      if (depth >= max) continue;
      const x0 = w.x * CELL, x1 = (w.x + w.w) * CELL, top = w.y * CELL + depth;
      let pouring = false;
      for (const t of this.parts.values()) {
        const d = t.def;
        if (d.type !== 'spout' || !t.on || pouring) continue;
        const x = d.x * CELL;
        if (x < x0 || x > x1 || d.y * CELL < top) continue;
        // into the water, or onto something floating in it
        const on = t.streamHit !== undefined ? this.loose.find((l) => l.id === t.streamHit) : undefined;
        const floating = on !== undefined && this.pos(on.body)[1] - on.reach <= top + 0.05;
        if ((t.streamEnd ?? 0) <= top + 0.02 || floating) pouring = true;
      }
      if (!pouring) continue;
      if (!rt.on) {
        rt.on = true;
        this.log('The tank is filling up');
      }
      rt.pourTick = this.tick;
      rt.depth = Math.min(max, depth + TANK.rate * DT);
      if (rt.depth >= max) this.log('The tank is full');
    }
  }

  /** Is a stone block in the way between a keg (kx, ky) and a block's middle? Then the blast can't reach it. */
  private blastShadow(kx: number, ky: number, px: number, py: number, target: string): boolean {
    for (const o of this.parts.values()) {
      const d = o.def;
      if (d.type !== 'block' || d.kind !== 'stone' || o.popped || d.id === target || !o.box) continue;
      const e = 0.01;
      if (segHitsBox(kx, ky, px, py, [o.box[0] + e, o.box[1] - e, o.box[2] + e, o.box[3] - e])) return true;
    }
    return false;
  }

  /** A ray that light follows: the first solid thing it meets (magnifiers are see-through). */
  private lightRay(ox: number, oy: number, tx: number, ty: number): { x: number; y: number; nx: number; ny: number; owner: string } | null {
    const b2 = this.b2;
    const o = new b2.b2Vec2(ox, oy);
    const t = new b2.b2Vec2(tx, ty);
    const f = b2.b2DefaultQueryFilter();
    f.setMaskBits64('18446744073709551613'); // everything but GLASS_BITS (2)
    const r = b2.b2World_CastRayClosest(this.world, o, t, f);
    const out = r.hit ? { x: r.point.x, y: r.point.y, nx: r.normal.x, ny: r.normal.y, owner: this.ownerOf(b2.b2Shape_GetBody(r.shapeId)) } : null;
    r.delete?.();
    f.delete?.();
    o.delete();
    t.delete();
    return out;
  }

  /**
   * Trace the sunlight (read-only: safe to call any time, e.g. to draw the beam while building).
   * From each Sun Window along its rot: mirrors' silver faces bounce it (angle in = angle out, up to
   * BEAM.bounces times); anything else solid stops it (a shadow); magnifiers let it through and focus
   * it to a hot spot; a Sun Panel's face catches it. Fixed order, square roots only.
   */
  castBeams(): BeamView {
    const out: BeamView = { legs: [], spots: [], lit: [] };
    const lenses: { id: string; x: number; y: number; ax: number; ay: number }[] = [];
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type === 'magnifier') lenses.push({ id: d.id, x: d.x * CELL, y: d.y * CELL + MAGNIFIER.lens.y, ax: rotCos(d.rot), ay: rotSin(d.rot) });
    }
    const accept = rotCos(MAGNIFIER.accept);
    for (const rt of this.parts.values()) {
      const w = rt.def;
      if (w.type !== 'sunwindow') continue;
      let dx = rotCos(w.rot), dy = rotSin(w.rot);
      let ox = w.x * CELL + dx * SUNWINDOW.start, oy = w.y * CELL + dy * SUNWINDOW.start;
      let from = w.id;
      for (let leg = 0; leg <= BEAM.bounces; leg++) {
        const hit = this.lightRay(ox, oy, dx * BEAM.reach, dy * BEAM.reach);
        const ex = hit ? hit.x : ox + dx * BEAM.reach, ey = hit ? hit.y : oy + dy * BEAM.reach;
        const len = (ex - ox) * dx + (ey - oy) * dy;
        // magnifiers this leg passes through, nearest first
        const crossed: { id: string; t: number }[] = [];
        for (const L of lenses) {
          const t = (L.x - ox) * dx + (L.y - oy) * dy;
          const off = (L.x - ox) * dy - (L.y - oy) * dx;
          if (t < 0 || t > len || off > MAGNIFIER.catch || off < -MAGNIFIER.catch) continue;
          const along = dx * L.ax + dy * L.ay;
          if (along < accept && -along < accept) continue; // too far off its axis: passes unfocused
          crossed.push({ id: L.id, t });
        }
        crossed.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
        for (const c of crossed) {
          if (out.spots.some((s) => s.id === c.id)) continue;
          const st = len <= c.t + MAGNIFIER.focus + MAGNIFIER.depth ? Math.min(len, c.t + MAGNIFIER.focus + MAGNIFIER.depth) : c.t + MAGNIFIER.focus;
          out.spots.push({ id: c.id, x: ox + dx * st, y: oy + dy * st, hot: false });
        }
        out.legs.push({ ax: ox, ay: oy, bx: ex, by: ey, from });
        if (!hit) break;
        const P = this.parts.get(hit.owner);
        const pd = P?.def;
        if (pd?.type === 'mirror') {
          const nx = -rotSin(pd.rot), ny = rotCos(pd.rot); // the silver face's normal
          const dn = dx * nx + dy * ny, hn = hit.nx * nx + hit.ny * ny;
          if (dn < 0 && hn > MIRROR.face) {
            dx -= 2 * dn * nx;
            dy -= 2 * dn * ny;
            ox = ex + dx * 1e-3;
            oy = ey + dy * 1e-3;
            from = pd.id;
            continue;
          }
        } else if (pd?.type === 'sunpanel') {
          const r = pd.rot ?? 0;
          if (hit.nx * -rotSin(r) + hit.ny * rotCos(r) > 0.5 && !out.lit.includes(pd.id)) out.lit.push(pd.id);
        }
        break;
      }
    }
    return out;
  }

  private beamNow: BeamView | null = null;

  /** The beam as the machine last saw it (or as it would be now, before the first tick). For drawing. */
  beamView(): BeamView {
    return this.beamNow ?? this.castBeams();
  }

  /** Every tick: light the sun panels the beam reaches, and let magnifiers' hot spots heat up. */
  private sunbeams() {
    let any = false;
    for (const rt of this.parts.values()) if (rt.def.type === 'sunwindow' || rt.def.type === 'sunpanel' || rt.def.type === 'magnifier') any = true;
    if (!any) return;
    const bv = this.castBeams();
    this.beamNow = bv;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type === 'sunpanel') {
        const lit = bv.lit.includes(d.id);
        if (lit && !rt.lit) this.log('The sun panel lit up!');
        rt.lit = lit;
        rt.closed = d.whenDark ? !lit : lit;
        if (rt.closed && !rt.fired) rt.fired = true;
      } else if (d.type === 'magnifier') {
        const s = bv.spots.find((q) => q.id === d.id);
        if (!s) {
          rt.spot = undefined;
          continue;
        }
        const p = rt.spot;
        const still = p !== undefined && (p.x - s.x) * (p.x - s.x) + (p.y - s.y) * (p.y - s.y) <= MAGNIFIER.still * MAGNIFIER.still;
        rt.spot = { x: s.x, y: s.y, dwell: still ? p!.dwell + 1 : 0 };
        s.hot = rt.spot.dwell >= MAGNIFIER.dwell;
        if (rt.spot.dwell === MAGNIFIER.dwell && !rt.on) {
          rt.on = true;
          this.log('The magnifier made a hot spot!');
        }
      }
    }
  }

  /** Scan every contact for overlap. Used by tests to prove nothing sinks into anything. */
  measureOverlap(): number {
    const b2 = this.b2;
    let worst = 0;
    for (const body of this.dynamics) {
      const cap = b2.b2Body_GetContactCapacity(body);
      if (!cap) continue;
      const data = b2.b2Body_GetContactData(body, cap);
      const n = data.length ?? data.size?.() ?? 0;
      for (let i = 0; i < n; i++) {
        const cd = data.get ? data.get(i) : data[i];
        const m = cd.manifold;
        for (let k = 0; k < m.pointCount; k++) {
          const mp = m.GetPoint(k);
          if (mp.separation < worst) {
            worst = mp.separation;
            this.worstPair = [this.ownerOf(b2.b2Shape_GetBody(cd.shapeIdA)), this.ownerOf(b2.b2Shape_GetBody(cd.shapeIdB))];
          }
          mp.delete?.();
        }
        cd.delete?.();
      }
    }
    if (worst < this.worstSeparation) {
      this.worstSeparation = worst;
      this.worstSeparationTick = this.tick;
      this.worstSeparationPair = this.worstPair;
    }
    return worst;
  }

  // ---------- views for the renderer ----------

  ropeViews(): RopeView[] {
    const out: RopeView[] = [];
    for (const [id, r] of this.ropes) {
      const A = this.parts.get(r.a)!, B = this.parts.get(r.b)!;
      const end = (P: PartRuntime): [number, number] => {
        const [body, lp] = this.ropeEnd(P.def.id);
        if (!P.popped) return this.worldPoint(body, lp);
        if (!P.lastPose) return [P.def.x * CELL, P.def.y * CELL];
        const q = P.lastPose!;
        return [q.x + lp[0], q.y + lp[1]];
      };
      const [ax, ay] = end(A);
      const [bx, by] = end(B);
      out.push({ id, ax, ay, bx, by, maxLen: r.len, cut: r.cut, cutTick: r.cutTick, popped: r.popped, burnt: r.burnt, heat: r.heat, winch: r.link.type === 'winch' ? r.a : undefined });
    }
    return out;
  }

  pulleyViews() {
    return this.pulleys.map((p) => {
      const a = this.worldPoint(p.A, p.la);
      const b = this.worldPoint(p.B, p.lb);
      return { pulley: p.link.pulley, ga: p.ga, gb: p.gb, a, b, total: p.total };
    });
  }

  /** The fastest anything is moving (m/s, or rad/s × 0.3 for spinning parts). For early stopping in tools. */
  maxSpeed(): number {
    const b2 = this.b2;
    let best = 0;
    for (const body of this.dynamics) {
      const v = b2.b2Body_GetLinearVelocity(body);
      best = Math.max(best, Math.hypot(v.x, v.y), Math.abs(b2.b2Body_GetAngularVelocity(body)) * 0.3);
      v.delete();
    }
    return best;
  }

  /** Is something still about to happen even though nothing moves (a fire burning, a fuse fizzing)? For tools. */
  busy(): boolean {
    for (const rt of this.parts.values()) {
      if (rt.popped) continue;
      if (rt.fireTick !== undefined || rt.litTick !== undefined) return true;
      if (rt.def.type === 'mouse' && this.tick < MOUSE.run) return true; // still wound up
    }
    for (const r of this.ropes.values()) if (!r.cut && r.heat) return true;
    for (const rt of this.parts.values()) if (rt.def.type === 'pail' && rt.pourTick !== undefined && rt.pourTick >= this.tick - 1 && rt.water! < PAIL.full) return true;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type === 'timer' && rt.startTick !== undefined && !rt.fired) return true; // sand running
      if (d.type === 'lantern' && !rt.popped && (rt.liftTick !== undefined || rt.warmth! > 0)) return true; // warming or aloft
      if (d.type === 'magnifier' && rt.spot && rt.spot.dwell < MAGNIFIER.dwell) return true; // a hot spot heating up
      if (d.type === 'water' && rt.pourTick !== undefined && rt.pourTick >= this.tick - 1) return true; // a tank filling
    }
    return false;
  }

  /** Hash of every dynamic body's exact state: identical runs give identical hashes. */
  stateHash(): string {
    const vals: number[] = [this.tick];
    for (const body of this.dynamics) {
      const p = this.poseOf(body);
      vals.push(p.x, p.y, p.a);
    }
    return hashFloats(vals);
  }
}
