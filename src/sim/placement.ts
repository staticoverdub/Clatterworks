// Where each part's solid shapes are in the world, and whether two parts overlap.
// Used by edit mode (no dropping a part inside another) and the debug overlay.
// Not part of the simulation, so ordinary Math.sin/cos is fine here.

import { timerShape, waterballoonShape, sunwindowShape, mirrorShape, sunpanelShape, magnifierStandShape, magnifierLensShape, lanternShape, flapdoorPinShape, flapdoorPanelShape, winchShape, pailShape, HEAVY, blockShape, kegShape, minecartShape, MINECART, planeShape, pinwheelShape, ventShape, cartShape, candleShape, paperShape, logShape, rocketShape, BALLS, BUTTON, POT, mushroomShape, leafShape, treeShape, appleShape, potShape, potHeadShape, batteryShape, bulbShape, motorShape, magnetShape, socketShape, bellShape, drumShape, barShape, raftShape, duckShape, spoutShape, waterwheelShape, waterwheelStandShape, balloonShape, dominoShape, fanShape, pinShape, seesawBeamShape, seesawFrameShape, seesawTilt, bowlShape, buttonBaseShape, buttonCapShape, conveyorShape, crateShape, gearShape,
  hamsterStandShape, hamsterWheelShape, hookShape, plankShape, pulleyShape, weightShape, type Prim } from './geometry.ts';
import { MOUSE, SPRING, flipflapFrameShape, flipflapBoardShape, springHousingShape, springPlateShape, mouseShape } from './geometry.ts';
import { CELL, type Level, type PartDef } from './level.ts';
import { rotCos, rotSin } from './rot.ts';

type MouseDef = Extract<PartDef, { type: 'mouse' }>;
/**
 * The mouse a candle rides on, if any: a candle standing on a mouse's back, or up to
 * MOUSE.candle.reach cells above it and within that many cells either side, snaps onto it.
 * (Data only, so the editor and the physics agree.) The lowest id wins if several fit.
 */
export function mountOf(parts: PartDef[], d: PartDef): MouseDef | undefined {
  if (d.type !== 'candle') return undefined;
  let best: MouseDef | undefined;
  for (const m of parts) {
    if (m.type !== 'mouse') continue;
    const up = d.y - (m.y + MOUSE.back / CELL);
    if (Math.abs(d.x - m.x) > MOUSE.candle.reach || up < 0 || up > MOUSE.candle.reach) continue;
    if (!best || m.id < best.id) best = m;
  }
  return best;
}

/** Solid shapes of a part at its start position, in world metres. */
export function partPrims(d: PartDef): Prim[] {
  const x = d.x * CELL, y = d.y * CELL;
  let local: Prim[] = [];
  let rot = 0;
  switch (d.type) {
    case 'plank': local = plankShape(d.len * CELL, d.thin); rot = d.rot; break;
    case 'ball': local = [{ k: 'circle', x: 0, y: 0, r: BALLS[d.kind].r }]; break;
    case 'crate': local = crateShape(); break;
    case 'weight': local = weightShape(); break;
    case 'bowl': local = bowlShape(); break;
    case 'hamster': local = [...hamsterStandShape(), ...hamsterWheelShape()]; break;
    case 'conveyor': local = conveyorShape(d.len * CELL); break;
    case 'gear': local = gearShape(); break;
    case 'hook': local = hookShape(); break;
    case 'pulley': local = pulleyShape(d.big); break;
    case 'button': local = [...buttonBaseShape(d.heavy), ...buttonCapShape(d.heavy).map((p) => shift(p, 0, (d.heavy ? HEAVY : BUTTON).cap.y))]; break;
    case 'seesaw': {
      const t = seesawTilt(d.len, d.pivot);
      const beam = seesawBeamShape(d.len * CELL, d.pivot * CELL).map((p) => transform(p, 0, 0, rotCos(t), rotSin(t)));
      local = [...seesawFrameShape(), ...beam];
      break;
    }
    case 'dominoes':
      for (let i = 0; i < d.n; i++) local.push(...dominoShape().map((p) => shift(p, i * CELL, 0)));
      break;
    case 'balloon': local = balloonShape(); break;
    case 'pin': local = pinShape(); rot = d.rot; break;
    case 'fan': local = fanShape(); break;
    case 'raft': local = raftShape(d.len * CELL); break;
    case 'duck': local = duckShape(); break;
    case 'spout': local = spoutShape(); break;
    case 'waterwheel': local = [...waterwheelStandShape(), ...waterwheelShape()]; break;
    case 'bell': local = bellShape((d.hang ?? 0) * CELL); break;
    case 'drum': local = drumShape(); break;
    case 'bar': local = barShape(d.len * CELL); rot = d.rot; break;
    case 'battery': local = batteryShape(); break;
    case 'bulb': local = bulbShape(); break;
    case 'motor': local = motorShape(); break;
    case 'magnet': local = magnetShape(); break;
    case 'socket': local = socketShape(); break;
    case 'mushroom': local = mushroomShape(); break;
    case 'leaf': local = leafShape(); break;
    case 'tree': local = treeShape(d.dir); break;
    case 'apple': local = appleShape(); break;
    case 'pot': local = [...potShape(), ...potHeadShape().map((p) => shift(p, 0, POT.start))]; break;
    case 'plane': local = planeShape(); break;
    case 'pinwheel': local = pinwheelShape(); break;
    case 'vent': local = ventShape(); break;
    case 'cart': local = cartShape(); break;
    case 'candle': local = candleShape(); break;
    case 'paper': local = paperShape(d.len * CELL); rot = d.rot; break;
    case 'log': local = logShape(d.len * CELL); rot = d.rot; break;
    case 'rocket': local = rocketShape(); break;
    case 'block': local = blockShape(); break;
    case 'keg': local = kegShape(); break;
    case 'minecart': local = [...minecartShape(), ...[-1, 1].map((k): Prim => ({ k: 'circle', x: k * MINECART.wheel.x, y: MINECART.wheel.y, r: MINECART.wheel.r }))]; break;
    case 'flapdoor': local = [...flapdoorPinShape(), ...flapdoorPanelShape(d.len * CELL).map((p) => transform(p, 0, 0, rotCos(d.rot), rotSin(d.rot)))]; break;
    case 'winch': local = winchShape(); break;
    case 'pail': local = pailShape(); break;
    case 'flipflap': local = [...flipflapFrameShape(), ...flipflapBoardShape()]; rot = d.rot; break;
    case 'spring': local = [...springHousingShape(), ...springPlateShape().map((p) => shift(p, 0, SPRING.rest))]; rot = d.rot; break;
    case 'mouse': local = mouseShape(d.dir); break;
    case 'timer': local = timerShape(); break;
    case 'waterballoon': local = waterballoonShape(); break;
    case 'sunwindow': local = sunwindowShape(); break;
    case 'mirror': local = mirrorShape(); rot = d.rot; break;
    case 'sunpanel': local = sunpanelShape(); rot = d.rot ?? 0; break;
    case 'magnifier': local = [...magnifierStandShape(), ...magnifierLensShape(d.rot)]; break;
    case 'lantern': local = lanternShape(); break;
    case 'water': case 'tune': return [];
    case 'goal': return [];
  }
  const c = rotCos(rot), s = rotSin(rot);
  return local.map((p) => transform(p, x, y, c, s));
}

function shift(p: Prim, dx: number, dy: number): Prim {
  if (p.k === 'capsule') return { ...p, x1: p.x1 + dx, y1: p.y1 + dy, x2: p.x2 + dx, y2: p.y2 + dy };
  return { ...p, x: p.x + dx, y: p.y + dy };
}

function transform(p: Prim, x: number, y: number, c: number, s: number): Prim {
  const tx = (px: number, py: number) => [x + c * px - s * py, y + s * px + c * py];
  if (p.k === 'circle') {
    const [a, b] = tx(p.x, p.y);
    return { ...p, x: a, y: b };
  }
  if (p.k === 'capsule') {
    const [a1, b1] = tx(p.x1, p.y1), [a2, b2] = tx(p.x2, p.y2);
    return { ...p, x1: a1, y1: b1, x2: a2, y2: b2 };
  }
  const [a, b] = tx(p.x, p.y);
  const qc = p.q ? p.q[0] : 1, qs = p.q ? p.q[1] : 0;
  return { ...p, x: a, y: b, q: [c * qc - s * qs, s * qc + c * qs] };
}

// ---------- overlap: each prim is a convex "core" (points) grown by a radius ----------

interface Rounded { pts: [number, number][]; r: number }

function rounded(p: Prim): Rounded {
  if (p.k === 'circle') return { pts: [[p.x, p.y]], r: p.r };
  if (p.k === 'capsule') return { pts: [[p.x1, p.y1], [p.x2, p.y2]], r: p.r };
  const c = p.q ? p.q[0] : 1, s = p.q ? p.q[1] : 0;
  const hw = p.hw - p.r, hh = p.hh - p.r;
  const corner = (u: number, v: number): [number, number] => [p.x + c * u - s * v, p.y + s * u + c * v];
  return { pts: [corner(-hw, -hh), corner(hw, -hh), corner(hw, hh), corner(-hw, hh)], r: p.r };
}

function segDist2(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay;
  const L = dx * dx + dy * dy;
  let t = L > 0 ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  t = Math.max(0, Math.min(1, t));
  const qx = ax + t * dx - px, qy = ay + t * dy - py;
  return qx * qx + qy * qy;
}

function inside(pt: [number, number], poly: [number, number][]) {
  if (poly.length < 3) return false;
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    const cr = (bx - ax) * (pt[1] - ay) - (by - ay) * (pt[0] - ax);
    if (cr !== 0) {
      if (sign === 0) sign = Math.sign(cr);
      else if (Math.sign(cr) !== sign) return false;
    }
  }
  return true;
}

/** Distance between two convex cores (0 if they intersect). */
function coreDistance(a: [number, number][], b: [number, number][]): number {
  if (a.some((p) => inside(p, b)) || b.some((p) => inside(p, a))) return 0;
  let best = Infinity;
  const edges = (P: [number, number][]) => (P.length === 1 ? [[P[0], P[0]]] : P.map((p, i) => [p, P[(i + 1) % P.length]]));
  for (const [a1, a2] of edges(a)) {
    for (const [b1, b2] of edges(b)) {
      // segment–segment distance via endpoint–segment distances (also detects crossings below)
      best = Math.min(best,
        segDist2(a1[0], a1[1], b1[0], b1[1], b2[0], b2[1]), segDist2(a2[0], a2[1], b1[0], b1[1], b2[0], b2[1]),
        segDist2(b1[0], b1[1], a1[0], a1[1], a2[0], a2[1]), segDist2(b2[0], b2[1], a1[0], a1[1], a2[0], a2[1]));
      if (cross(a1, a2, b1, b2)) return 0;
    }
  }
  return Math.sqrt(best);
}

function cross(p1: [number, number], p2: [number, number], q1: [number, number], q2: [number, number]) {
  const o = (a: [number, number], b: [number, number], c: [number, number]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const d1 = o(p1, p2, q1), d2 = o(p1, p2, q2), d3 = o(q1, q2, p1), d4 = o(q1, q2, p2);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** Do the solid shapes of two parts overlap (more than a hair)? */
export function partsOverlap(a: PartDef, b: PartDef, slop = 0.005): boolean {
  for (const pa of partPrims(a).map(rounded)) {
    for (const pb of partPrims(b).map(rounded)) {
      if (coreDistance(pa.pts, pb.pts) < pa.r + pb.r - slop) return true;
    }
  }
  return false;
}

/** Ids of parts that `d` overlaps in the level. Parts joined by a gear mesh may touch. */
export function overlapping(level: Level, d: PartDef): string[] {
  const meshed = new Set<string>();
  for (const l of level.links) {
    if (l.type === 'mesh' && (l.from === d.id || l.to === d.id)) meshed.add(l.from === d.id ? l.to : l.from);
  }
  const out: string[] = [];
  for (const o of level.parts) {
    if (o.id === d.id || o.type === 'goal' || meshed.has(o.id)) continue;
    // a candle riding a mouse sits on its back (the physics snaps it there)
    if ((d.type === 'candle' && mountOf(level.parts, d)?.id === o.id) || (o.type === 'candle' && mountOf(level.parts, o)?.id === d.id)) continue;
    if (partsOverlap(d, o)) out.push(o.id);
  }
  // A placed candle must stand on something (the floor, a shelf, a mouse's back…): flames don't float.
  if (d.type === 'candle' && d.movable && d.y > 1.001 && !mountOf(level.parts, d)) {
    const below = { ...d, y: d.y - 1 };
    const held = level.parts.some((o) => o.id !== d.id && o.type !== 'goal' && o.type !== 'water' && o.type !== 'tune' && partsOverlap(below, o));
    if (!held) out.push('air');
  }
  // Must stay inside the room (floor at y = 0, walls at x = 0 and 16).
  for (const p of partPrims(d).map(rounded)) {
    for (const [x, y] of p.pts) {
      if (y - p.r < -0.005 || x - p.r < -0.005 || x + p.r > 16.005 || y + p.r > 9.005) {
        out.push('room');
        return out;
      }
    }
  }
  return out;
}
