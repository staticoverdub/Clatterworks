// Builds a Box2D world from level data and steps it at a fixed 60 Hz.
// Everything here must be deterministic: no Math.random, no Math.sin/cos,
// no wall-clock time. Game logic (triggers, couplings, pulleys) runs inside step().

/* eslint-disable @typescript-eslint/no-explicit-any */
import { CELL, type Level, type LinkDef, type PartDef } from './level.ts';
import { rotCos, rotSin } from './rot.ts';
import { hashFloats } from './determinism-scene.ts';

type B2 = any;
type Id = any;

export const DT = 1 / 60;
export const SUBSTEPS = 4;

const PLANK_HALF_THICK = 0.1;
const THIN_HALF_THICK = 0.04;
const CRATE_HALF = 0.25;
const BALL = {
  rubber: { r: 0.3, density: 0.6, restitution: 0.55, friction: 0.7 },
  bowling: { r: 0.35, density: 5, restitution: 0.05, friction: 0.4 },
  marble: { r: 0.1, density: 3, restitution: 0.4, friction: 0.3 },
} as const;
export const BOWL = { halfW: 0.7, wallH: 0.8, wall: 0.08 };
export const HAMSTER = { wheelR: 0.8, hubR: 0.3, speed: -6, wakeTicks: 45 };
export const PULLEY_R = 0.35;
const CONVEYOR_HALF_THICK = 0.2;

export interface PartRuntime {
  def: PartDef;
  body?: Id;
  shape?: Id;
  joint?: Id;
  // per-part state the renderer can read
  awake?: boolean; // hamster
  wakeTick?: number;
  pressed?: boolean; // button
  occupied?: boolean; // bowl
  beltSpeed?: number; // conveyor surface speed, m/s
}

export interface RopeView {
  id: string;
  ax: number; ay: number; bx: number; by: number;
  maxLen: number;
  cut: boolean;
  cutTick?: number;
}

export interface BodyPose { x: number; y: number; a: number }

export type SimEvent = { tick: number; text: string };

export class Sim {
  readonly b2: B2;
  readonly level: Level;
  world: Id;
  tick = 0;
  parts = new Map<string, PartRuntime>();
  events: SimEvent[] = [];
  success = false;
  successTick = -1;
  private goalCount = 0;
  private ropes = new Map<string, { link: LinkDef & { type: 'rope' }; joint: Id; len: number; cut: boolean; cutTick?: number }>();
  private pulleys: { link: LinkDef & { type: 'pulleyRope' }; ga: [number, number]; gb: [number, number]; total: number }[] = [];
  private dynamicOrder: string[] = [];

  constructor(b2: B2, level: Level) {
    this.b2 = b2;
    this.level = level;
    const wd = b2.b2DefaultWorldDef();
    wd.gravity.Set(0, -10);
    // Contraptions are small; sleeping bodies would ignore conveyors and couplings.
    wd.enableSleep = false;
    this.world = b2.b2CreateWorld(wd);
    wd.delete();
    this.buildBounds();
    // Deterministic build order: by id.
    const parts = [...level.parts].sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const p of parts) this.buildPart(p);
    const links = [...level.links].sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const l of links) this.buildLink(l);
  }

  destroy() {
    this.b2.b2DestroyWorld(this.world);
  }

  // ---------- building ----------

  private makeBody(kind: 'static' | 'dynamic', x: number, y: number, rot = 0, opts: { bullet?: boolean } = {}) {
    const b2 = this.b2;
    const def = b2.b2DefaultBodyDef();
    def.type = kind === 'static' ? b2.b2BodyType.b2_staticBody : b2.b2BodyType.b2_dynamicBody;
    def.position.Set(x, y);
    const q = new b2.b2Rot();
    q.c = rotCos(rot);
    q.s = rotSin(rot);
    def.rotation = q;
    q.delete();
    if (opts.bullet) def.isBullet = true;
    const id = b2.b2CreateBody(this.world, def);
    def.delete();
    return id;
  }

  private addBox(body: Id, hw: number, hh: number, o: { friction?: number; restitution?: number; density?: number; ghost?: boolean; cx?: number; cy?: number } = {}) {
    const b2 = this.b2;
    const sd = b2.b2DefaultShapeDef();
    if (o.friction !== undefined) sd.material.friction = o.friction;
    if (o.restitution !== undefined) sd.material.restitution = o.restitution;
    if (o.density !== undefined) sd.density = o.density;
    if (o.ghost) sd.filter.setMaskBits64('0');
    let poly;
    if (o.cx !== undefined || o.cy !== undefined) {
      const c = new b2.b2Vec2(o.cx ?? 0, o.cy ?? 0);
      poly = b2.b2MakeOffsetBox(hw, hh, c, b2.b2Rot_identity);
      c.delete();
    } else poly = b2.b2MakeBox(hw, hh);
    const shape = b2.b2CreatePolygonShape(body, sd, poly);
    poly.delete();
    sd.delete();
    return shape;
  }

  private addCircle(body: Id, r: number, o: { friction?: number; restitution?: number; density?: number; ghost?: boolean } = {}) {
    const b2 = this.b2;
    const sd = b2.b2DefaultShapeDef();
    if (o.friction !== undefined) sd.material.friction = o.friction;
    if (o.restitution !== undefined) sd.material.restitution = o.restitution;
    if (o.density !== undefined) sd.density = o.density;
    if (o.ghost) sd.filter.setMaskBits64('0');
    const c = new b2.b2Circle();
    c.radius = r;
    const shape = b2.b2CreateCircleShape(body, sd, c);
    c.delete();
    sd.delete();
    return shape;
  }

  private axle(anchor: Id, wheel: Id, motor: boolean, torque: number) {
    const b2 = this.b2;
    const jd = b2.b2DefaultRevoluteJointDef();
    jd.base.bodyIdA = anchor;
    jd.base.bodyIdB = wheel;
    jd.enableMotor = motor;
    jd.motorSpeed = 0;
    jd.maxMotorTorque = torque;
    const j = b2.b2CreateRevoluteJoint(this.world, jd);
    jd.delete();
    return j;
  }

  private buildBounds() {
    const floor = this.makeBody('static', 8, -0.5);
    this.addBox(floor, 9, 0.5, { friction: 0.8 });
    const left = this.makeBody('static', -0.5, 4.5);
    this.addBox(left, 0.5, 6);
    const right = this.makeBody('static', 16.5, 4.5);
    this.addBox(right, 0.5, 6);
  }

  private buildPart(p: PartDef) {
    const rt: PartRuntime = { def: p };
    this.parts.set(p.id, rt);
    const x = p.x * CELL;
    const y = p.y * CELL;
    switch (p.type) {
      case 'plank': {
        rt.body = this.makeBody('static', x, y, p.rot);
        rt.shape = this.addBox(rt.body, (p.len * CELL) / 2, p.thin ? THIN_HALF_THICK : PLANK_HALF_THICK, { friction: 0.6 });
        break;
      }
      case 'ball': {
        const k = BALL[p.kind];
        rt.body = this.makeBody('dynamic', x, y, 0, { bullet: p.kind !== 'rubber' });
        rt.shape = this.addCircle(rt.body, k.r, k);
        if (p.vx) {
          const v = new this.b2.b2Vec2(p.vx, 0);
          this.b2.b2Body_SetLinearVelocity(rt.body, v);
          v.delete();
        }
        this.dynamicOrder.push(p.id);
        break;
      }
      case 'crate': {
        rt.body = this.makeBody('dynamic', x, y);
        rt.shape = this.addBox(rt.body, CRATE_HALF, CRATE_HALF, { density: p.heavy ? 2.5 : 0.6, friction: 0.7 });
        this.dynamicOrder.push(p.id);
        break;
      }
      case 'bowl': {
        // U-shape: floor and two walls; (x, y) is the bottom centre.
        rt.body = this.makeBody('static', x, y);
        const { halfW, wallH, wall } = BOWL;
        this.addBox(rt.body, halfW, wall, { cy: wall, friction: 0.9, restitution: 0 });
        this.addBox(rt.body, wall, wallH / 2, { cx: -halfW + wall, cy: wallH / 2, restitution: 0 });
        this.addBox(rt.body, wall, wallH / 2, { cx: halfW - wall, cy: wallH / 2, restitution: 0 });
        break;
      }
      case 'hamster': {
        const anchor = this.makeBody('static', x, y);
        rt.body = this.makeBody('dynamic', x, y);
        this.addCircle(rt.body, HAMSTER.wheelR, { ghost: true, density: 1 });
        rt.joint = this.axle(anchor, rt.body, true, 0);
        rt.awake = false;
        this.dynamicOrder.push(p.id);
        break;
      }
      case 'wheel': {
        const anchor = this.makeBody('static', x, y);
        rt.body = this.makeBody('dynamic', x, y);
        this.addCircle(rt.body, p.r * CELL, { ghost: true, density: 1 });
        // A strong motor at speed 0 holds it still until a belt or gear drives it.
        rt.joint = this.axle(anchor, rt.body, true, 1000);
        this.dynamicOrder.push(p.id);
        break;
      }
      case 'conveyor': {
        const len = p.len * CELL;
        rt.body = this.makeBody('static', x + len / 2, y);
        rt.shape = this.addBox(rt.body, len / 2, CONVEYOR_HALF_THICK, { friction: 0.9 });
        break;
      }
      case 'hook':
      case 'pulley': {
        rt.body = this.makeBody('static', x, y);
        break;
      }
      case 'button':
      case 'goal':
        break;
    }
  }

  private buildLink(l: LinkDef) {
    const b2 = this.b2;
    if (l.type === 'rope') {
      const a = this.parts.get(l.a)!.body;
      const b = this.parts.get(l.b)!.body;
      const [ax, ay] = this.pos(a);
      const [bx, by] = this.pos(b);
      const len = Math.hypot(bx - ax, by - ay);
      const jd = b2.b2DefaultDistanceJointDef();
      jd.base.bodyIdA = a;
      jd.base.bodyIdB = b;
      jd.length = len;
      jd.enableSpring = true; // spring with hertz 0 = no spring force: a slack rope
      jd.hertz = 0;
      jd.enableLimit = true;
      jd.minLength = 0;
      jd.maxLength = len;
      const joint = b2.b2CreateDistanceJoint(this.world, jd);
      jd.delete();
      this.ropes.set(l.id, { link: l, joint, len, cut: false });
    } else if (l.type === 'pulleyRope') {
      const p = this.parts.get(l.pulley)!.def;
      const px = p.x * CELL;
      const py = p.y * CELL;
      const ga: [number, number] = [px - PULLEY_R, py];
      const gb: [number, number] = [px + PULLEY_R, py];
      const [axp, ayp] = this.pos(this.parts.get(l.a)!.body);
      const [bxp, byp] = this.pos(this.parts.get(l.b)!.body);
      // A little slack so the pulley rope starts relaxed rather than fighting other ropes.
      const total = Math.hypot(ga[0] - axp, ga[1] - ayp) + Math.hypot(gb[0] - bxp, gb[1] - byp) + 0.05;
      this.pulleys.push({ link: l, ga, gb, total });
    }
  }

  // ---------- helpers ----------

  pos(body: Id): [number, number] {
    const p = this.b2.b2Body_GetPosition(body);
    const r: [number, number] = [p.x, p.y];
    p.delete();
    return r;
  }

  pose(id: string): BodyPose | null {
    const rt = this.parts.get(id);
    if (!rt?.body) return null;
    const p = this.b2.b2Body_GetPosition(rt.body);
    const q = this.b2.b2Body_GetRotation(rt.body);
    const out = { x: p.x, y: p.y, a: this.b2.b2Rot_GetAngle(q) };
    p.delete();
    q.delete();
    return out;
  }

  private vel(body: Id): [number, number] {
    const v = this.b2.b2Body_GetLinearVelocity(body);
    const r: [number, number] = [v.x, v.y];
    v.delete();
    return r;
  }

  private omega(id: string): number {
    const rt = this.parts.get(id);
    return rt?.body ? this.b2.b2Body_GetAngularVelocity(rt.body) : 0;
  }

  private radiusOf(id: string): number {
    const d = this.parts.get(id)!.def;
    if (d.type === 'hamster') return HAMSTER.hubR;
    if (d.type === 'wheel') return d.r * CELL;
    return 0.25;
  }

  private log(text: string) {
    this.events.push({ tick: this.tick, text });
  }

  /** Is any dynamic body's centre inside the rectangle? Checked in id order. */
  private anyBodyIn(x0: number, y0: number, x1: number, y1: number, except: Set<string> = new Set()): boolean {
    for (const id of this.dynamicOrder) {
      if (except.has(id)) continue;
      const d = this.parts.get(id)!.def;
      if (d.type === 'hamster' || d.type === 'wheel') continue;
      const [px, py] = this.pos(this.parts.get(id)!.body);
      if (px >= x0 && px <= x1 && py >= y0 && py <= y1) return true;
    }
    return false;
  }

  // ---------- stepping ----------

  step() {
    const b2 = this.b2;
    this.preStep();
    b2.b2World_Step(this.world, DT, SUBSTEPS);
    this.solvePulleys();
    this.postStep();
    this.tick++;
  }

  private preStep() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type === 'hamster' && rt.awake) {
        // Ramp up over wakeTicks so the start looks like a hamster getting going.
        const t = Math.min(1, (this.tick - rt.wakeTick!) / HAMSTER.wakeTicks);
        b2.b2RevoluteJoint_SetMaxMotorTorque(rt.joint, 400);
        b2.b2RevoluteJoint_SetTargetMotorSpeed(rt.joint, HAMSTER.speed * t);
      }
    }
    // Belts (same direction) and gears (opposite), in id order.
    const links = [...this.level.links].sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const l of links) {
      if (l.type !== 'belt' && l.type !== 'mesh') continue;
      const to = this.parts.get(l.to)!;
      const surface = this.omega(l.from) * this.radiusOf(l.from);
      const sign = l.type === 'belt' ? 1 : -1;
      b2.b2RevoluteJoint_SetTargetMotorSpeed(to.joint, (sign * surface) / this.radiusOf(l.to));
    }
    // Conveyors take their surface speed from their drive roller.
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type !== 'conveyor') continue;
      // Box2D copies tangent speed into contacts when they are created, so changing
      // the material later has no effect. Rebuild the belt surface when the speed
      // changes, quantised to 0.1 m/s steps so it only happens a few times.
      // A clockwise drive roller (negative ω) moves the top surface right (positive tangent speed).
      const raw = -this.omega(d.drive) * this.radiusOf(d.drive);
      const speed = Math.round(raw * 10) / 10;
      if (speed !== (rt.beltSpeed ?? 0)) {
        rt.beltSpeed = speed;
        b2.b2DestroyShape(rt.shape, false);
        const sd = b2.b2DefaultShapeDef();
        sd.material.friction = 0.9;
        sd.material.tangentSpeed = speed;
        const poly = b2.b2MakeBox((d.len * CELL) / 2, CONVEYOR_HALF_THICK);
        rt.shape = b2.b2CreatePolygonShape(rt.body, sd, poly);
        poly.delete();
        sd.delete();
      }
    }
  }

  /** Two bodies hanging either side of a pulley: lenA + lenB ≤ total. Rope only pulls. */
  private solvePulleys() {
    const b2 = this.b2;
    for (const p of this.pulleys) {
      const A = this.parts.get(p.link.a)!.body;
      const B = this.parts.get(p.link.b)!.body;
      const [ax, ay] = this.pos(A);
      const [bx, by] = this.pos(B);
      let uax = p.ga[0] - ax, uay = p.ga[1] - ay;
      let ubx = p.gb[0] - bx, uby = p.gb[1] - by;
      const la = Math.hypot(uax, uay), lb = Math.hypot(ubx, uby);
      if (la < 1e-6 || lb < 1e-6) continue;
      uax /= la; uay /= la; ubx /= lb; uby /= lb;
      const C = la + lb - p.total; // > 0 means over-stretched
      if (C < -0.005) continue; // slack
      const [vax, vay] = this.vel(A);
      const [vbx, vby] = this.vel(B);
      const cdot = -(vax * uax + vay * uay) - (vbx * ubx + vby * uby);
      const ima = 1 / b2.b2Body_GetMass(A);
      const imb = 1 / b2.b2Body_GetMass(B);
      const bias = C > 0 ? (0.2 * C) / DT : 0;
      const T = (cdot + bias) / (ima + imb);
      if (T <= 0) continue;
      const ia = new b2.b2Vec2(T * uax, T * uay);
      const ib = new b2.b2Vec2(T * ubx, T * uby);
      b2.b2Body_ApplyLinearImpulseToCenter(A, ia, true);
      b2.b2Body_ApplyLinearImpulseToCenter(B, ib, true);
      ia.delete();
      ib.delete();
    }
  }

  private postStep() {
    const b2 = this.b2;
    for (const rt of this.parts.values()) {
      const d = rt.def;
      if (d.type === 'bowl') {
        const x = d.x * CELL, y = d.y * CELL;
        const occ = this.anyBodyIn(x - BOWL.halfW, y, x + BOWL.halfW, y + BOWL.wallH);
        if (occ && !rt.occupied) this.log('Something landed in the bowl');
        rt.occupied = occ;
      } else if (d.type === 'hamster' && !rt.awake) {
        if (this.parts.get(d.wakeBy)?.occupied) {
          rt.awake = true;
          rt.wakeTick = this.tick;
          this.log('Hamster woke up!');
        }
      } else if (d.type === 'button' && !rt.pressed) {
        const x = d.x * CELL, y = d.y * CELL;
        if (this.anyBodyIn(x - 0.45, y - 0.25, x + 0.45, y + 0.5)) {
          rt.pressed = true;
          this.log('Button pressed');
          for (const r of this.ropes.values()) {
            if (r.link.cutBy === d.id && !r.cut) {
              b2.b2DestroyJoint(r.joint);
              r.cut = true;
              r.cutTick = this.tick;
              this.log('Snip! Rope cut');
            }
          }
        }
      } else if (d.type === 'goal' && !this.success) {
        const t = this.parts.get(d.target)?.body;
        if (!t) continue;
        const [px, py] = this.pos(t);
        const x0 = d.x * CELL, y0 = d.y * CELL;
        const inside = px >= x0 && px <= x0 + d.w * CELL && py >= y0 && py <= y0 + d.h * CELL;
        this.goalCount = inside ? this.goalCount + 1 : 0;
        if (this.goalCount >= 20) {
          this.success = true;
          this.successTick = this.tick;
          this.log('Goal reached!');
        }
      }
    }
  }

  // ---------- views for the renderer ----------

  ropeViews(): RopeView[] {
    const out: RopeView[] = [];
    for (const [id, r] of this.ropes) {
      const [ax, ay] = this.pos(this.parts.get(r.link.a)!.body);
      const [bx, by] = this.pos(this.parts.get(r.link.b)!.body);
      out.push({ id, ax, ay, bx, by, maxLen: r.len, cut: r.cut, cutTick: r.cutTick });
    }
    return out;
  }

  pulleyViews() {
    return this.pulleys.map((p) => {
      const [ax, ay] = this.pos(this.parts.get(p.link.a)!.body);
      const [bx, by] = this.pos(this.parts.get(p.link.b)!.body);
      return { pulley: p.link.pulley, ga: p.ga, gb: p.gb, a: [ax, ay] as [number, number], b: [bx, by] as [number, number] };
    });
  }

  /** Hash of every dynamic body's exact state: identical runs give identical hashes. */
  stateHash(): string {
    const vals: number[] = [this.tick];
    for (const id of this.dynamicOrder) {
      const p = this.pose(id)!;
      vals.push(p.x, p.y, p.a);
    }
    return hashFloats(vals);
  }
}
