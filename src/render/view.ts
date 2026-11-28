// Draws a Sim with PixiJS. World units are metres (y up); the stage is 16×9 m
// at 96 px per metre, scaled to fit the window.

import { Container, Graphics, Text } from 'pixi.js';
import { CELL, WORLD_H, WORLD_W, type PartDef } from '../sim/level.ts';
import { BOWL, HAMSTER, PULLEY_R, type Sim } from '../sim/sim.ts';
import { rotCos, rotSin } from '../sim/rot.ts';

export const PPM = 96;
export const STAGE_W = WORLD_W * PPM;
export const STAGE_H = WORLD_H * PPM;

export const C = {
  ink: 0x2b2420,
  paper: 0xfff4e0,
  bench: 0xf3e3c3,
  tomato: 0xe8553d,
  tomatoDark: 0xb83a28,
  mustard: 0xf2b33d,
  mustardDark: 0xc98a1c,
  teal: 0x5b8c85,
  tealDark: 0x3f6b65,
  wood: 0xd9a25b,
  woodDark: 0xa8743a,
  sky: 0x8ec5d6,
  ginger: 0xe9a15a,
  pink: 0xf7c7b5,
  steel: 0x8a8f96,
  rope: 0x7a5a3a,
  green: 0x6bbf59,
};

const OUT = 4; // outline width in px

export const sx = (x: number) => x * PPM;
export const sy = (y: number) => (WORLD_H - y) * PPM;

interface Item {
  def: PartDef;
  node: Container;
  spin?: Container; // rotates with the body (wheels)
  extra?: Record<string, Graphics | Container | Text>;
}

export class View {
  root = new Container();
  private bg = new Graphics();
  private under = new Container(); // belts, ropes
  private parts = new Container();
  private over = new Container(); // selection, labels
  private ropeG = new Graphics();
  private beltG = new Graphics();
  private selG = new Graphics();
  private items = new Map<string, Item>();
  private sim!: Sim;
  private conveyorPhase = new Map<string, number>();

  constructor() {
    this.root.addChild(this.bg, this.under, this.parts, this.over);
    this.under.addChild(this.beltG, this.ropeG);
    this.over.addChild(this.selG);
    this.drawBackground();
  }

  private drawBackground() {
    const g = this.bg;
    g.rect(0, 0, STAGE_W, STAGE_H).fill(0xfffbf2);
    const cell = CELL * PPM;
    for (let x = 0; x <= STAGE_W; x += cell) g.moveTo(x, 0).lineTo(x, STAGE_H);
    for (let y = 0; y <= STAGE_H; y += cell) g.moveTo(0, y).lineTo(STAGE_W, y);
    g.stroke({ width: 1, color: C.ink, alpha: 0.06 });
    for (let x = 0; x <= STAGE_W; x += cell * 4) g.moveTo(x, 0).lineTo(x, STAGE_H);
    for (let y = 0; y <= STAGE_H; y += cell * 4) g.moveTo(0, y).lineTo(STAGE_W, y);
    g.stroke({ width: 1, color: C.ink, alpha: 0.08 });
    // floor
    g.rect(0, STAGE_H - 10, STAGE_W, 10).fill(C.woodDark);
    g.moveTo(0, STAGE_H - 10).lineTo(STAGE_W, STAGE_H - 10).stroke({ width: OUT, color: C.ink });
  }

  bind(sim: Sim) {
    this.sim = sim;
    this.parts.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.items.clear();
    this.conveyorPhase.clear();
    // Draw back-to-front: scenery, then machines, then loose objects.
    const order: PartDef['type'][] = ['goal', 'hook', 'button', 'plank', 'conveyor', 'wheel', 'pulley', 'bowl', 'hamster', 'crate', 'ball'];
    const defs = [...sim.level.parts].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    for (const d of defs) {
      const item = this.makeItem(d);
      this.items.set(d.id, item);
      this.parts.addChild(item.node);
    }
  }

  // ---------- part drawings (local px, y down, centred on the body) ----------

  private makeItem(d: PartDef): Item {
    const node = new Container();
    const item: Item = { def: d, node, extra: {} };
    const g = new Graphics();
    node.addChild(g);
    switch (d.type) {
      case 'plank': {
        const w = d.len * CELL * PPM;
        const h = d.thin ? 8 : 0.2 * PPM;
        g.roundRect(-w / 2, -h / 2, w, h, Math.min(6, h / 2)).fill(d.thin ? C.steel : C.wood).stroke({ width: OUT, color: C.ink });
        if (!d.thin) {
          for (let x = -w / 2 + 14; x < w / 2 - 20; x += 36) g.moveTo(x, -2).lineTo(x + 22, -2);
          g.stroke({ width: 2.5, color: C.woodDark, cap: 'round' });
          g.circle(-w / 2 + 12, 0, 3.5).circle(w / 2 - 12, 0, 3.5).fill(C.ink);
        }
        break;
      }
      case 'ball': {
        const r = { rubber: 0.3, bowling: 0.35, marble: 0.1 }[d.kind] * PPM;
        const fill = { rubber: C.tomato, bowling: 0x3a3f52, marble: C.sky }[d.kind];
        g.circle(0, 0, r).fill(fill).stroke({ width: d.kind === 'marble' ? 3 : OUT, color: C.ink });
        if (d.kind === 'rubber') g.moveTo(-r + 3, 2).quadraticCurveTo(0, -r * 0.4, r - 3, 2).stroke({ width: 3, color: C.ink });
        g.ellipse(-r * 0.35, -r * 0.4, r * 0.28, r * 0.17).fill({ color: 0xffffff, alpha: 0.7 });
        break;
      }
      case 'crate': {
        const s = 0.5 * PPM;
        if (d.heavy) {
          g.roundRect(-s / 2, -s / 2 + 6, s, s - 6, 8).fill(0x55606e).stroke({ width: OUT, color: C.ink });
          g.roundRect(-s / 4, -s / 2 - 4, s / 2, 14, 6).stroke({ width: OUT, color: C.ink });
          const t = new Text({ text: 'HEAVY', style: { fontFamily: 'system-ui', fontWeight: '800', fontSize: 11, fill: C.paper } });
          t.anchor.set(0.5);
          t.y = 6;
          node.addChild(t);
        } else {
          g.roundRect(-s / 2, -s / 2, s, s, 5).fill(C.wood).stroke({ width: OUT, color: C.ink });
          g.moveTo(-s / 2 + 6, -s / 2 + 6).lineTo(s / 2 - 6, s / 2 - 6).moveTo(s / 2 - 6, -s / 2 + 6).lineTo(-s / 2 + 6, s / 2 - 6);
          g.stroke({ width: 3, color: C.woodDark });
          g.rect(-s / 2, -s / 2, s, s).stroke({ width: 0 });
          if (d.id === 'flag') {
            g.moveTo(0, -s / 2).lineTo(0, -s / 2 - 34).stroke({ width: 3, color: C.ink });
            g.poly([0, -s / 2 - 34, 22, -s / 2 - 27, 0, -s / 2 - 20]).fill(C.tomato).stroke({ width: 2.5, color: C.ink });
          }
        }
        break;
      }
      case 'bowl': {
        const w = BOWL.halfW * 2 * PPM;
        const h = BOWL.wallH * PPM;
        const t = BOWL.wall * 2 * PPM;
        // drawn with origin at bottom centre
        g.moveTo(-w / 2, -h).lineTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, -h).lineTo(w / 2 - t, -h).lineTo(w / 2 - t, -t).lineTo(-w / 2 + t, -t).lineTo(-w / 2 + t, -h).closePath();
        g.fill(C.teal).stroke({ width: OUT, color: C.ink, join: 'round' });
        // seeds painted on the front
        for (const [x, y] of [[-20, -h * 0.55], [0, -h * 0.6], [20, -h * 0.5]]) g.ellipse(x, y, 5, 8).fill(C.paper).stroke({ width: 2, color: C.ink });
        break;
      }
      case 'hamster': {
        const R = HAMSTER.wheelR * PPM;
        const stand = new Graphics();
        stand.moveTo(-R * 0.55, R + 18).lineTo(0, 0).lineTo(R * 0.55, R + 18).stroke({ width: 10, color: C.teal, cap: 'round', join: 'round' });
        stand.roundRect(-R * 0.75, R + 12, R * 1.5, 12, 6).fill(C.tealDark).stroke({ width: OUT, color: C.ink });
        node.addChildAt(stand, 0);
        g.circle(0, 0, R).fill({ color: C.paper, alpha: 0.85 }).stroke({ width: 5, color: C.ink });
        const spin = new Container();
        const sp = new Graphics();
        sp.circle(0, 0, R - 8).stroke({ width: 10, color: C.mustard });
        for (let k = 0; k < 8; k++) {
          const c = rotCos(k * 3), s = rotSin(k * 3);
          sp.moveTo(c * 10, s * 10).lineTo(c * (R - 8), s * (R - 8));
        }
        sp.stroke({ width: 3, color: C.mustardDark });
        sp.circle(0, 0, HAMSTER.hubR * PPM).stroke({ width: 3, color: C.ink, alpha: 0.5 });
        sp.circle(0, 0, 9).fill(C.teal).stroke({ width: OUT, color: C.ink });
        spin.addChild(sp);
        node.addChild(spin);
        item.spin = spin;
        const hamster = drawHamster();
        hamster.node.y = R - 30;
        node.addChild(hamster.node);
        item.extra = hamster.parts;
        break;
      }
      case 'wheel': {
        const r = d.r * CELL * PPM;
        const spin = new Container();
        const sp = new Graphics();
        if (d.look === 'gear') {
          const teeth = 10;
          const pts: number[] = [];
          for (let k = 0; k < teeth * 2; k++) {
            const rr = k % 2 === 0 ? r + 7 : r - 1;
            const a = (k / (teeth * 2)) * Math.PI * 2; // drawing only
            pts.push(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          sp.poly(pts).fill(C.mustard).stroke({ width: 3, color: C.ink, join: 'round' });
          sp.circle(0, 0, 5).fill(C.ink);
        } else {
          sp.circle(0, 0, r).fill(C.steel).stroke({ width: OUT, color: C.ink });
          sp.moveTo(-r + 5, 0).lineTo(r - 5, 0).moveTo(0, -r + 5).lineTo(0, r - 5).stroke({ width: 3, color: C.ink });
        }
        spin.addChild(sp);
        node.addChild(spin);
        item.spin = spin;
        break;
      }
      case 'conveyor': {
        const w = d.len * CELL * PPM;
        const h = 0.4 * PPM;
        g.roundRect(-w / 2, -h / 2, w, h, h / 2).fill(0x4a4440).stroke({ width: OUT, color: C.ink });
        const dash = new Graphics();
        node.addChild(dash);
        item.extra = { dash };
        break;
      }
      case 'hook': {
        g.rect(-14, -6, 28, 8).fill(C.steel).stroke({ width: 3, color: C.ink });
        g.circle(0, 8, 7).stroke({ width: 4, color: C.ink });
        break;
      }
      case 'pulley': {
        const r = PULLEY_R * PPM;
        g.moveTo(0, 0).lineTo(0, -r - 22).stroke({ width: 6, color: C.ink });
        g.rect(-18, -r - 26, 36, 8).fill(C.steel).stroke({ width: 3, color: C.ink });
        const spin = new Container();
        const sp = new Graphics();
        sp.circle(0, 0, r).fill(C.mustard).stroke({ width: OUT, color: C.ink });
        sp.circle(0, 0, r - 9).stroke({ width: 2, color: C.mustardDark });
        sp.moveTo(-r + 10, 0).lineTo(r - 10, 0).stroke({ width: 3, color: C.ink });
        sp.circle(0, 0, 5).fill(C.ink);
        spin.addChild(sp);
        node.addChild(spin);
        item.spin = spin;
        break;
      }
      case 'button': {
        g.roundRect(-40, -10, 80, 14, 5).fill(C.steel).stroke({ width: OUT, color: C.ink });
        const cap = new Graphics();
        cap.roundRect(-26, -24, 52, 16, 8).fill(C.tomato).stroke({ width: OUT, color: C.ink });
        node.addChildAt(cap, 0);
        item.extra = { cap };
        break;
      }
      case 'goal': {
        const w = d.w * CELL * PPM, h = d.h * CELL * PPM;
        g.roundRect(0, 0, w, h, 14).fill({ color: C.mustard, alpha: 0.18 }).stroke({ width: 3, color: C.mustardDark, alpha: 0.9 });
        const star = new Graphics();
        star.poly(starPts(0, 0, 22, 10)).fill(C.mustard).stroke({ width: 3, color: C.ink, join: 'round' });
        star.position.set(w - 20, 20);
        node.addChild(star);
        item.extra = { star, box: g };
        break;
      }
    }
    return item;
  }

  // ---------- per-frame update ----------

  update(frameMs: number, selected: string | null, editing: boolean) {
    const sim = this.sim;
    for (const it of this.items.values()) {
      const d = it.def;
      const rt = sim.parts.get(d.id)!;
      switch (d.type) {
        case 'plank':
        case 'ball':
        case 'crate': {
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          it.node.rotation = -p.a;
          break;
        }
        case 'bowl':
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          break;
        case 'hamster':
        case 'wheel': {
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          it.spin!.rotation = -p.a;
          if (d.type === 'hamster') animateHamster(it.extra!, !!rt.awake, sim.tick, frameMs);
          break;
        }
        case 'pulley':
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          break;
        case 'conveyor': {
          const len = d.len * CELL;
          it.node.position.set(sx(d.x * CELL + len / 2), sy(d.y * CELL));
          const speed = rt.beltSpeed ?? 0;
          const ph = ((this.conveyorPhase.get(d.id) ?? 0) + speed * (1 / 60)) % 0.4;
          this.conveyorPhase.set(d.id, ph);
          const dash = it.extra!.dash as Graphics;
          dash.clear();
          const w = len * PPM;
          for (let x = -w / 2 + 14 + ph * PPM; x < w / 2 - 14; x += 0.4 * PPM) dash.moveTo(x, -6).lineTo(Math.min(x + 18, w / 2 - 14), -6);
          dash.stroke({ width: 4, color: C.mustard, cap: 'round' });
          dash.circle(-w / 2 + 19, 0, 13).circle(w / 2 - 19, 0, 13).fill(C.steel).stroke({ width: 3, color: C.ink });
          break;
        }
        case 'hook':
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          break;
        case 'button': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL) + 6);
          (it.extra!.cap as Graphics).y = rt.pressed ? 10 : 0;
          break;
        }
        case 'goal': {
          it.node.position.set(sx(d.x * CELL), sy((d.y + d.h) * CELL));
          const star = it.extra!.star as Graphics;
          star.rotation = sim.success ? (sim.tick - sim.successTick) * 0.08 : 0;
          star.scale.set(sim.success ? 1.3 : 1);
          (it.extra!.box as Graphics).tint = sim.success ? C.green : 0xffffff;
          break;
        }
      }
    }
    this.drawRopes();
    this.drawBelts();
    this.drawSelection(selected, editing);
  }

  private drawRopes() {
    const g = this.ropeG;
    g.clear();
    for (const r of this.sim.ropeViews()) {
      const len = Math.hypot(r.bx - r.ax, r.by - r.ay);
      if (r.cut) {
        // two dangling ends that shrink back after the snip
        const t = Math.min(1, (this.sim.tick - (r.cutTick ?? 0)) / 20);
        const mx = (r.ax + r.bx) / 2, my = (r.ay + r.by) / 2;
        g.moveTo(sx(r.ax), sy(r.ay)).lineTo(sx(r.ax + (mx - r.ax) * (1 - t * 0.6)), sy(r.ay + (my - r.ay) * (1 - t * 0.6)) + t * 20);
        g.moveTo(sx(r.bx), sy(r.by)).lineTo(sx(r.bx + (mx - r.bx) * (1 - t * 0.6)), sy(r.by + (my - r.by) * (1 - t * 0.6)) + t * 20);
      } else {
        const slack = Math.max(0, r.maxLen - len);
        const mx = (sx(r.ax) + sx(r.bx)) / 2, my = (sy(r.ay) + sy(r.by)) / 2 + slack * PPM * 0.7;
        g.moveTo(sx(r.ax), sy(r.ay)).quadraticCurveTo(mx, my, sx(r.bx), sy(r.by));
        // scissors waiting on the rope
        this.drawScissors(g, (sx(r.ax) + sx(r.bx)) / 2, (sy(r.ay) + sy(r.by)) / 2);
      }
    }
    g.stroke({ width: 4, color: C.rope, cap: 'round' });
    for (const p of this.sim.pulleyViews()) {
      g.moveTo(sx(p.ga[0]), sy(p.ga[1])).lineTo(sx(p.a[0]), sy(p.a[1]));
      g.moveTo(sx(p.gb[0]), sy(p.gb[1])).lineTo(sx(p.b[0]), sy(p.b[1]));
    }
    g.stroke({ width: 4, color: C.rope, cap: 'round' });
  }

  private drawScissors(g: Graphics, x: number, y: number) {
    g.circle(x - 16, y - 6, 6).circle(x - 16, y + 6, 6).moveTo(x - 10, y - 4).lineTo(x + 12, y + 3).moveTo(x - 10, y + 4).lineTo(x + 12, y - 3);
  }

  private drawBelts() {
    const g = this.beltG;
    g.clear();
    for (const l of this.sim.level.links) {
      if (l.type !== 'belt') continue;
      const a = this.sim.pose(l.from)!, b = this.sim.pose(l.to)!;
      const ra = radiusPx(this.sim.parts.get(l.from)!.def), rb = radiusPx(this.sim.parts.get(l.to)!.def);
      const ax = sx(a.x), ay = sy(a.y), bx = sx(b.x), by = sy(b.y);
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
      const nx = -dy / L, ny = dx / L;
      g.moveTo(ax + nx * ra, ay + ny * ra).lineTo(bx + nx * rb, by + ny * rb);
      g.moveTo(ax - nx * ra, ay - ny * ra).lineTo(bx - nx * rb, by - ny * rb);
    }
    g.stroke({ width: 5, color: C.ink, cap: 'round' });
    // wire from each button to the rope it cuts
    for (const l of this.sim.level.links) {
      if (l.type !== 'rope' || !l.cutBy) continue;
      const btn = this.sim.parts.get(l.cutBy)!.def;
      const r = this.sim.ropeViews().find((v) => v.id === l.id)!;
      const x0 = sx(btn.x * CELL), y0 = sy(btn.y * CELL) - 4;
      const x1 = (sx(r.ax) + sx(r.bx)) / 2 - 16, y1 = (sy(r.ay) + sy(r.by)) / 2 + 10;
      dashed(g, x0, y0, x0, y1 + (y0 - y1) * 0.0, 10);
      dashed(g, x0, y1, x1, y1, 10);
    }
    g.stroke({ width: 2.5, color: C.tomato, alpha: 0.7 });
  }

  private drawSelection(selected: string | null, editing: boolean) {
    const g = this.selG;
    g.clear();
    if (!editing) return;
    for (const d of this.sim.level.parts) {
      if (!('movable' in d) || !d.movable) continue;
      const b = partBoundsPx(d, this.sim);
      const sel = d.id === selected;
      g.roundRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16, 14).stroke({ width: sel ? 4 : 2.5, color: sel ? C.tomato : C.teal, alpha: sel ? 1 : 0.6 });
    }
  }
}

// ---------- helpers ----------

function radiusPx(d: PartDef): number {
  if (d.type === 'hamster') return HAMSTER.hubR * PPM;
  if (d.type === 'wheel') return d.r * CELL * PPM;
  return 10;
}

function dashed(g: Graphics, x0: number, y0: number, x1: number, y1: number, seg: number) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 1) return;
  const n = Math.floor(L / seg);
  for (let i = 0; i < n; i += 2) {
    const t0 = i / n, t1 = Math.min(1, (i + 1) / n);
    g.moveTo(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0).lineTo(x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1);
  }
}

function starPts(cx: number, cy: number, R: number, r: number): number[] {
  const pts: number[] = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? R : r;
    pts.push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  return pts;
}

/** Screen-space bounding box for hit-testing and selection outlines. */
export function partBoundsPx(d: PartDef, sim: Sim) {
  const p = sim.pose(d.id);
  const cx = p ? sx(p.x) : sx(d.x * CELL);
  const cy = p ? sy(p.y) : sy(d.y * CELL);
  if (d.type === 'plank') {
    const L = d.len * CELL * PPM, T = 0.2 * PPM;
    const c = Math.abs(rotCos(d.rot)), s = Math.abs(rotSin(d.rot));
    const w = L * c + T * s, h = L * s + T * c;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }
  if (d.type === 'ball') {
    const r = { rubber: 0.3, bowling: 0.35, marble: 0.1 }[d.kind] * PPM;
    return { x: cx - r, y: cy - r, w: r * 2, h: r * 2 };
  }
  if (d.type === 'bowl') {
    const w = BOWL.halfW * 2 * PPM, h = BOWL.wallH * PPM;
    return { x: cx - w / 2, y: cy - h, w, h };
  }
  const s = 0.5 * PPM;
  return { x: cx - s / 2, y: cy - s / 2, w: s, h: s };
}

// ---------- the hamster (original character: round, ginger, white belly, big pink ears) ----------

function drawHamster() {
  const node = new Container();
  const body = new Graphics();
  body.ellipse(0, 0, 30, 21).fill(C.ginger).stroke({ width: OUT, color: C.ink });
  body.ellipse(5, 7, 17, 10).fill(C.paper);
  body.circle(-4, -19, 8).fill(C.pink).stroke({ width: 3, color: C.ink });
  body.circle(22, -16, 8).fill(C.pink).stroke({ width: 3, color: C.ink });
  body.circle(29, 3, 4).fill(C.tomato).stroke({ width: 2, color: C.ink });
  const eyeOpen = new Graphics();
  eyeOpen.circle(19, -4, 3.6).fill(C.ink).circle(20, -5, 1.2).fill(0xffffff);
  const eyeShut = new Graphics();
  eyeShut.moveTo(15, -4).quadraticCurveTo(19, -1, 23, -4).stroke({ width: 2.5, color: C.ink, cap: 'round' });
  const legs = new Graphics();
  const zzz = new Text({ text: 'z z z', style: { fontFamily: 'system-ui', fontWeight: '800', fontSize: 16, fill: C.ink } });
  zzz.position.set(-10, -60);
  node.addChild(legs, body, eyeOpen, eyeShut, zzz);
  return { node, parts: { body, eyeOpen, eyeShut, legs, zzz } as Record<string, Graphics | Text> };
}

function animateHamster(parts: Record<string, Graphics | Container | Text>, awake: boolean, tick: number, ms: number) {
  const body = parts.body as Graphics;
  const legs = parts.legs as Graphics;
  (parts.eyeOpen as Graphics).visible = awake;
  (parts.eyeShut as Graphics).visible = !awake;
  (parts.zzz as Text).visible = !awake;
  legs.clear();
  if (awake) {
    const ph = tick * 0.6;
    body.y = Math.abs(Math.sin(ph)) * -3;
    const k = Math.sin(ph) * 9;
    legs.moveTo(-14, 16).lineTo(-14 + k, 27).moveTo(12, 16).lineTo(12 - k, 27).stroke({ width: 4, color: C.ink, cap: 'round' });
  } else {
    body.y = Math.sin(ms / 600) * 1.5; // gentle breathing
    (parts.zzz as Text).alpha = 0.5 + 0.5 * Math.sin(ms / 400);
    legs.moveTo(-14, 16).lineTo(-18, 22).moveTo(12, 16).lineTo(16, 22).stroke({ width: 4, color: C.ink, cap: 'round' });
  }
}
