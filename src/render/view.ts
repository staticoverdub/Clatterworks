// Draws a Sim with PixiJS using the part art from src/art/parts.ts.
// World units are metres (y up); the stage is 16 m × 9.3 m (room + floor) at 96 px/m.
// Every sprite's origin is its physics body's origin, so art and physics line up exactly.

import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { CELL, WORLD_H, WORLD_W, type Level, type PartDef, type Trigger } from '../sim/level.ts';
import { TIMER, MAGNIFIER, LANTERN, WARM, HEAVY, FLAPDOOR, WINCH, PAIL, pulleyR, flapdoorPanelShape, pailShape, BLOCK, KEG, MINECART, minecartShape, cartShape, PLANE, PINWHEEL, VENT, CART, CANDLE, PAPER, LOG, ROCKET, BUTTON, CONVEYOR, FAN, HAMSTER, PULLEY, SPOUT, WATERWHEEL, MOTOR, BULB, MAGNET, BATTERY, POT, potHeadShape, balloonShape, dominoShape, seesawBeamShape, waterwheelShape, type Prim } from '../sim/geometry.ts';
import { partPrims } from '../sim/placement.ts';
import { stripOf, type Hit, type Sim } from '../sim/sim.ts';
import {
  PAL, ballArt, bowlArt, buttonBaseArt, buttonCapArt, conveyorArt, crateArt, gearArt, goalStarArt,
  hamsterArt, hamsterStandArt, hamsterWheelArt, hookArt, plankArt, pulleyFrameArt, pulleyWheelArt,
  scissorsArt, weightArt, type Art,
  balloonArt, dominoArt, dominoesIconArt, fanBladesArt, fanBodyArt, fanIconArt, pinArt, popArt, seesawBeamArt, seesawFrameArt, seesawIconArt,
  raftArt, duckArt, spoutArt, waterwheelArt, waterwheelStandArt, composite, bellArt, drumArt, barArt, barColour, BAR_COLOURS, batteryArt, bulbArt, motorArt, motorPulleyArt, magnetArt, socketArt, mushroomArt, leafArt, treeArt, appleArt, potArt, potHeadArt,
  blockArt, kegArt, minecartArt, minecartWheelArt,
  flapdoorPinArt, flapdoorPanelArt, flapdoorIconArt, winchArt, winchDrumArt, winchIconArt, pailArt, pailBackArt, pailHandleArt, pailIconArt,
  planeArt, pinwheelStandArt, pinwheelBladesArt, ventArt, cartArt, cartWheelArt, candleArt, paperArt, logArt, rocketArt,
  flipflapFrameArt, flipflapBoardArt, flipflapIconArt, springHousingArt, springPlateArt, springIconArt, mouseArt, mouseWheelArt, mouseKeyArt, mouseIconArt, MOUSE_KEY,
  timerArt, waterballoonArt, sunwindowArt, mirrorArt, sunpanelArt, magnifierStandArt, magnifierLensArt, magnifierIconArt, lanternArt,
} from '../art/parts.ts';
import { FLIPFLAP, SPRING, MOUSE, flipflapBoardShape, springPlateShape, mouseShape } from '../sim/geometry.ts';

export const PPM = 96;
const FLOOR_M = 0.3;
export const STAGE_W = WORLD_W * PPM;
export const STAGE_H = (WORLD_H + FLOOR_M) * PPM;

export const sx = (x: number) => x * PPM;
export const sy = (y: number) => (WORLD_H - y) * PPM;
const hex = (c: string) => parseInt(c.slice(1), 16);

// ---------- textures from SVG ----------

const RES = 3; // rasterise art at 3× so it stays crisp when the stage is scaled up
const cache = new Map<string, { tex: Texture; art: Art }>();
const pending = new Map<string, Promise<void>>();

function artFor(key: string): Art {
  const [kind, a, b] = key.split(':');
  switch (kind) {
    case 'ball': return ballArt(a as 'rubber' | 'bowling' | 'marble' | 'steel' | 'boulder');
    case 'crate': return crateArt(a === 'star');
    case 'weight': return weightArt();
    case 'plank': return plankArt(Number(a) * CELL, b === 'thin');
    case 'bowl': return bowlArt();
    case 'hstand': return hamsterStandArt();
    case 'hwheel': return hamsterWheelArt();
    case 'hamster': return hamsterArt(a === 'sleep' ? 'sleep' : (Number(a) as 0 | 1 | 2 | 3));
    case 'conveyor': return conveyorArt(Number(a) * CELL);
    case 'gear': return gearArt();
    case 'pframe': return pulleyFrameArt(a === 'big');
    case 'pwheel': return pulleyWheelArt(a === 'big');
    case 'hook': return hookArt();
    case 'bbase': return buttonBaseArt(a === 'heavy');
    case 'bcap': return buttonCapArt(a === 'heavy');
    case 'fdpin': return flapdoorPinArt();
    case 'fdpanel': return flapdoorPanelArt(Number(a) * CELL);
    case 'winch': return winchArt();
    case 'winchdrum': return winchDrumArt();
    case 'pail': return pailArt();
    case 'pailhandle': return pailHandleArt();
    case 'pailback': return pailBackArt();
    case 'scissors': return scissorsArt(a === 'closed');
    case 'star': return goalStarArt();
    case 'sframe': return seesawFrameArt();
    case 'sbeam': return seesawBeamArt(Number(a) * CELL, Number(b) * CELL);
    case 'domino': return dominoArt(Number(a));
    case 'balloon': return balloonArt(Number(a));
    case 'pop': return popArt(Number(a));
    case 'pin': return pinArt();
    case 'fanbody': return fanBodyArt();
    case 'fanblades': return fanBladesArt();
    case 'raft': return raftArt(Number(a) * CELL);
    case 'duck': return duckArt();
    case 'spout': return spoutArt();
    case 'wwstand': return waterwheelStandArt();
    case 'wwheel': return waterwheelArt();
    case 'bell': return bellArt(Number(a));
    case 'drum': return drumArt();
    case 'bar': return barArt(Number(a) * CELL, barColour(Number(a)));
    case 'battery': return batteryArt();
    case 'bulb': return bulbArt(a === 'on');
    case 'motor': return motorArt();
    case 'mpulley': return motorPulleyArt();
    case 'magnet': return magnetArt(a === 'on');
    case 'socket': return socketArt();
    case 'mushroom': return mushroomArt();
    case 'leaf': return leafArt();
    case 'tree': return treeArt(a === 'l' ? -1 : 1);
    case 'apple': return appleArt();
    case 'pot': return potArt();
    case 'pothead': return potHeadArt();
    case 'plane': return planeArt();
    case 'pwstand': return pinwheelStandArt();
    case 'pwblades': return pinwheelBladesArt();
    case 'vent': return ventArt();
    case 'cart': return cartArt();
    case 'cartwheel': return cartWheelArt();
    case 'candle': return candleArt();
    case 'paper': return paperArt(Number(a) * CELL);
    case 'log': return logArt(Number(a) * CELL);
    case 'rocket': return rocketArt();
    case 'block': return blockArt(a as 'dirt');
    case 'keg': return kegArt();
    case 'minecart': return minecartArt();
    case 'mcwheel': return minecartWheelArt();
    case 'ffframe': return flipflapFrameArt();
    case 'ffboard': return flipflapBoardArt();
    case 'sphousing': return springHousingArt(Number(a));
    case 'spplate': return springPlateArt(Number(a));
    case 'mouse': return mouseArt();
    case 'mwheel': return mouseWheelArt();
    case 'mkey': return mouseKeyArt();
    case 'timer': return timerArt(Number(a));
    case 'wballoon': return waterballoonArt();
    case 'sunwindow': return sunwindowArt();
    case 'mirror': return mirrorArt();
    case 'sunpanel': return sunpanelArt();
    case 'magstand': return magnifierStandArt();
    case 'maglens': return magnifierLensArt();
    case 'lantern': return lanternArt(a === 'lit');
  }
  throw new Error(`no art for ${key}`);
}

function load(key: string): Promise<void> {
  if (cache.has(key)) return Promise.resolve();
  if (pending.has(key)) return pending.get(key)!;
  const p = (async () => {
    const art = artFor(key);
    const img = new Image();
    img.src = URL.createObjectURL(new Blob([art.svg], { type: 'image/svg+xml' }));
    await img.decode();
    const c = document.createElement('canvas');
    c.width = Math.ceil(art.box.w * RES);
    c.height = Math.ceil(art.box.h * RES);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    cache.set(key, { tex: Texture.from(c), art });
  })();
  pending.set(key, p);
  return p;
}

function keysFor(d: PartDef): string[] {
  switch (d.type) {
    case 'plank': return [`plank:${d.len}:${d.thin ? 'thin' : ''}`];
    case 'ball': return [`ball:${d.kind}`];
    case 'crate': return [`crate:${d.star ? 'star' : ''}`];
    case 'weight': return ['weight'];
    case 'bowl': return ['bowl'];
    case 'hamster': return ['hstand', 'hwheel', 'hamster:sleep', 'hamster:0', 'hamster:1', 'hamster:2', 'hamster:3'];
    case 'conveyor': return [`conveyor:${d.len}`];
    case 'gear': return ['gear'];
    case 'hook': return ['hook'];
    case 'pulley': return d.big ? ['pframe:big', 'pwheel:big'] : ['pframe', 'pwheel'];
    case 'button': return d.heavy ? ['bbase:heavy', 'bcap:heavy'] : ['bbase', 'bcap'];
    case 'flapdoor': return ['fdpin', `fdpanel:${d.len}`];
    case 'winch': return ['winch', 'winchdrum'];
    case 'pail': return ['pail', 'pailhandle', 'pailback'];
    case 'goal': return ['star'];
    case 'seesaw': return ['sframe', `sbeam:${d.len}:${d.pivot}`];
    case 'dominoes': return [0, 1, 2, 3, 4, 5].map((k) => `domino:${k}`);
    case 'balloon': return [`balloon:${d.colour ?? 0}`, `pop:${d.colour ?? 0}`];
    case 'pin': return ['pin'];
    case 'fan': return ['fanbody', 'fanblades'];
    case 'water': return [];
    case 'raft': return [`raft:${d.len}`];
    case 'duck': return ['duck'];
    case 'spout': return ['spout'];
    case 'waterwheel': return ['wwstand', 'wwheel'];
    case 'bell': return [`bell:${d.note}`];
    case 'drum': return ['drum'];
    case 'bar': return [`bar:${d.len}`];
    case 'tune': return [];
    case 'battery': return ['battery'];
    case 'bulb': return ['bulb:off', 'bulb:on'];
    case 'motor': return ['motor', 'mpulley'];
    case 'magnet': return ['magnet:off', 'magnet:on'];
    case 'socket': return ['socket'];
    case 'mushroom': return ['mushroom'];
    case 'leaf': return ['leaf'];
    case 'tree': return [`tree:${d.dir === -1 ? 'l' : 'r'}`];
    case 'apple': return ['apple'];
    case 'pot': return ['pot', 'pothead'];
    case 'plane': return ['plane'];
    case 'pinwheel': return ['pwstand', 'pwblades'];
    case 'vent': return ['vent'];
    case 'cart': return ['cart', 'cartwheel'];
    case 'candle': return ['candle'];
    case 'paper': return [`paper:${d.len}`];
    case 'log': return [`log:${d.len}`];
    case 'rocket': return ['rocket'];
    case 'block': return [`block:${d.kind}`];
    case 'keg': return ['keg'];
    case 'minecart': return ['minecart', 'mcwheel'];
    case 'flipflap': return ['ffframe', 'ffboard'];
    case 'spring': return [`sphousing:${d.coils ?? 1}`, `spplate:${d.coils ?? 1}`];
    case 'mouse': return ['mouse', 'mwheel', 'mkey'];
    case 'timer': return [`timer:${d.secs}`, ...[2, 4, 6, 8].filter((k) => k !== d.secs).map((k) => `timer:${k}`)]; // (all loaded: a tap changes it)
    case 'waterballoon': return ['wballoon'];
    case 'sunwindow': return ['sunwindow'];
    case 'mirror': return ['mirror'];
    case 'sunpanel': return ['sunpanel'];
    case 'magnifier': return ['magstand', 'maglens'];
    case 'lantern': return ['lantern', 'lantern:lit'];
  }
}

/** Load every texture a level needs (cached; cheap after the first time). */
export async function loadLevelArt(level: Level) {
  const keys = new Set<string>(['scissors:open', 'scissors:closed']);
  for (const d of level.parts) keysFor(d).forEach((k) => keys.add(k));
  await Promise.all([...keys].map(load));
}

/** The drawing used for a part's icon (parts box, menus). */
export function artForPart(d: PartDef): Art {
  if (d.type === 'seesaw') return seesawIconArt(d.len, d.pivot, CELL);
  if (d.type === 'dominoes') return dominoesIconArt(d.n, CELL);
  if (d.type === 'fan') return fanIconArt();
  if (d.type === 'flapdoor') return flapdoorIconArt(d.len * CELL, d.rot);
  if (d.type === 'winch') return winchIconArt();
  if (d.type === 'pail') return pailIconArt();
  if (d.type === 'button') return composite([{ art: buttonBaseArt(d.heavy) }, { art: buttonCapArt(d.heavy), dy: -m((d.heavy ? HEAVY : BUTTON).cap.y) }]);
  if (d.type === 'motor') return composite([{ art: motorArt() }, { art: motorPulleyArt() }]);
  if (d.type === 'pot') return composite([{ art: potArt() }, { art: potHeadArt(), dy: -m(POT.start) }]);
  if (d.type === 'waterwheel') return composite([{ art: waterwheelStandArt() }, { art: waterwheelArt() }]);
  if (d.type === 'pinwheel') return composite([{ art: pinwheelStandArt() }, { art: pinwheelBladesArt() }]);
  if (d.type === 'cart') return composite([{ art: cartArt() }, { art: cartWheelArt(), dx: -m(CART.wheel.x), dy: -m(CART.wheel.y) }, { art: cartWheelArt(), dx: m(CART.wheel.x), dy: -m(CART.wheel.y) }]);
  if (d.type === 'minecart') return composite([{ art: minecartArt() }, { art: minecartWheelArt(), dx: -m(MINECART.wheel.x), dy: -m(MINECART.wheel.y) }, { art: minecartWheelArt(), dx: m(MINECART.wheel.x), dy: -m(MINECART.wheel.y) }]);
  if (d.type === 'plane' && d.dir === -1) return composite([{ art: planeArt(), rot: 180 }]);
  if (d.type === 'flipflap') return flipflapIconArt(d.rot);
  if (d.type === 'spring') return composite([{ art: springIconArt(d.coils ?? 1), rot: -d.rot * 15 }]);
  if (d.type === 'mouse') return mouseIconArt(d.dir === -1 ? -1 : 1);
  if (d.type === 'magnifier') return magnifierIconArt(d.rot);
  if (d.type === 'mirror' && d.rot) return composite([{ art: mirrorArt(), rot: -d.rot * 15 }]);
  return artFor(keysFor(d)[0]);
}

/** The mouse's curly tail and whiskers (facing right, origin = its bottom centre). Drawing only. */
function drawMouseDeco(g: Graphics) {
  const tx = m(MOUSE.body.x1 - MOUSE.body.r) + 3, ty = -m(MOUSE.body.y) + 2;
  for (const [w, col] of [[4.5, PAL.ink], [2, PAL.pinkDk]] as const) {
    g.moveTo(tx, ty).bezierCurveTo(tx - 14, ty + 4, tx - 22, ty - 10, tx - 14, ty - 16).bezierCurveTo(tx - 8, ty - 20, tx - 4, ty - 14, tx - 9, ty - 11);
    g.stroke({ width: w, color: hex(col), cap: 'round', join: 'round' });
  }
  const nx = m(MOUSE.snout.x), ny = -m(MOUSE.snout.y);
  for (const k of [-1, 0, 1]) g.moveTo(nx + 1, ny + 1).quadraticCurveTo(nx + 9, ny + 1 + k * 3, nx + 15, ny + 2 + k * 6);
  g.stroke({ width: 1.2, color: hex(PAL.ink), alpha: 0.8, cap: 'round' });
}

function sprite(key: string): Sprite {
  const c = cache.get(key)!;
  const s = new Sprite(c.tex);
  s.scale.set(1 / RES);
  s.anchor.set(-c.art.box.x / c.art.box.w, -c.art.box.y / c.art.box.h);
  return s;
}

function setTex(s: Sprite, key: string) {
  const c = cache.get(key)!;
  if (s.texture !== c.tex) s.texture = c.tex;
}

// ---------- backdrops ----------

type Wall = (g: Graphics, W: number, H: number) => void;
/** A tiny deterministic hash (backdrops look the same every time). */
const h01 = (i: number) => {
  let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
const stripes = (base: string, stripe: string): Wall => (g, W, H) => {
  g.rect(0, 0, W, H).fill(hex(base));
  for (let x = 0; x <= W; x += PPM) {
    g.rect(x, 0, PPM / 2, H).fill({ color: hex(stripe), alpha: 0.7 });
    g.moveTo(x, 0).lineTo(x, H);
  }
  g.stroke({ width: 1.5, color: hex(PAL.ink), alpha: 0.06 });
};
const sky = (top: string, bottom: string, extra?: Wall): Wall => (g, W, H) => {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const mix = (a: string, b: string) => {
      const A = hex(a), B = hex(b);
      const c = (sh: number) => Math.round(((A >> sh) & 255) * (1 - t) + ((B >> sh) & 255) * t);
      return (c(16) << 16) | (c(8) << 8) | c(0);
    };
    g.rect(0, (H * i) / n, W, H / n + 1).fill(mix(top, bottom));
  }
  extra?.(g, W, H);
};
const cloud = (g: Graphics, x: number, y: number, s: number, a = 0.55) => {
  for (const [dx, dy, r] of [[0, 0, 26], [28, -10, 32], [60, 0, 24], [30, 10, 26]]) g.circle(x + dx * s, y + dy * s, r * s).fill({ color: 0xffffff, alpha: a });
};
export const THEMES: Record<string, { wall: Wall; floor: [string, string, string]; blocky?: boolean }> = {
  workshop: { wall: stripes('#FBF1DE', '#F6E8CF'), floor: [PAL.wood, PAL.woodLt, PAL.woodDk] },
  water: {
    wall: (g, W, H) => {
      g.rect(0, 0, W, H).fill(hex('#EEF7F8'));
      for (let x = 0; x <= W; x += 64) g.moveTo(x, 0).lineTo(x, H);
      for (let y = H; y >= 0; y -= 64) g.moveTo(0, y).lineTo(W, y);
      g.stroke({ width: 2, color: hex(PAL.skyDk), alpha: 0.12 });
    },
    floor: ['#9CC6CF', '#C4E2E7', '#6FA3AE'],
  },
  music: {
    wall: (g, W, H) => {
      stripes('#F8F0F6', '#F1E4EE')(g, W, H);
      for (let i = 0; i < 14; i++) {
        const x = h01(i) * W, y = h01(i + 50) * H * 0.85;
        g.circle(x, y, 7).fill({ color: hex('#C9A6C9'), alpha: 0.25 });
        g.rect(x + 5, y - 26, 3, 26).fill({ color: hex('#C9A6C9'), alpha: 0.25 });
      }
    },
    floor: ['#B88A6A', '#D4AA88', '#8E644A'],
  },
  electric: {
    wall: (g, W, H) => {
      g.rect(0, 0, W, H).fill(hex('#EDF1F8'));
      for (let x = 0; x <= W; x += 24) g.moveTo(x, 0).lineTo(x, H);
      for (let y = H; y >= 0; y -= 24) g.moveTo(0, y).lineTo(W, y);
      g.stroke({ width: 1, color: hex(PAL.navyLt), alpha: 0.1 });
      for (let x = 0; x <= W; x += 96) g.moveTo(x, 0).lineTo(x, H);
      for (let y = H; y >= 0; y -= 96) g.moveTo(0, y).lineTo(W, y);
      g.stroke({ width: 1.5, color: hex(PAL.navyLt), alpha: 0.16 });
    },
    floor: [PAL.iron, PAL.ironLt, PAL.ironDk],
  },
  garden: {
    wall: sky('#CDEBF5', '#F4FAEA', (g, W, H) => {
      cloud(g, W * 0.12, H * 0.16, 1);
      cloud(g, W * 0.62, H * 0.1, 0.8);
      g.moveTo(0, H).bezierCurveTo(W * 0.25, H * 0.72, W * 0.45, H * 0.8, W * 0.6, H * 0.86).bezierCurveTo(W * 0.78, H * 0.76, W * 0.9, H * 0.8, W, H * 0.74).lineTo(W, H).closePath();
      g.fill({ color: hex('#D7ECC4'), alpha: 0.9 });
    }),
    floor: ['#8CB86A', '#A9D186', '#6A9A4C'],
  },
  wind: {
    wall: sky('#BFE2F2', '#F5FAFC', (g, W, H) => {
      cloud(g, W * 0.08, H * 0.2, 0.9);
      cloud(g, W * 0.45, H * 0.12, 1.1);
      cloud(g, W * 0.78, H * 0.28, 0.75);
    }),
    floor: ['#A7C98A', '#C2DDA8', '#86A96A'],
  },
  fire: {
    wall: (g, W, H) => {
      g.rect(0, 0, W, H).fill(hex('#FBEFE6'));
      for (let y = H, r = 0; y > 0; y -= 36, r++) {
        for (let x = (r % 2) * -40; x < W; x += 80) g.roundRect(x + 3, y - 33, 74, 30, 4).fill({ color: hex('#F2DCCB'), alpha: 0.8 });
      }
    },
    floor: ['#B7A08E', '#CDBAA8', '#8E7A6A'],
  },
  mine: {
    wall: (g, W, H) => {
      g.rect(0, 0, W, H).fill(hex('#E9E4DC'));
      // big pale stone tiles, one shade off each other
      for (let y = 0, j = 0; y < H; y += 48, j++) {
        for (let x = 0, i = 0; x < W; x += 48, i++) {
          const v = h01(i * 97 + j * 13);
          g.rect(x, y, 48, 48).fill({ color: hex(v < 0.33 ? '#E5E0D8' : v < 0.66 ? '#ECE8E1' : '#E8E3DB') });
          if (v > 0.965) g.rect(x + 12, y + 18, 12, 12).fill({ color: hex('#E8B7CF'), alpha: 0.6 }); // a fleck of crystal
        }
      }
      for (let x = 0; x <= W; x += 48) g.moveTo(x, 0).lineTo(x, H);
      for (let y = 0; y <= H; y += 48) g.moveTo(0, y).lineTo(W, y);
      g.stroke({ width: 1.5, color: hex(PAL.ink), alpha: 0.05 });
    },
    floor: ['#8C8C86', '#A9A9A2', '#6E6E69'],
    blocky: true,
  },
};

// ---------- view ----------

interface Item {
  def: PartDef;
  node: Container;
  main?: Sprite;
  spin?: Sprite;
  cap?: Sprite;
  hamster?: Sprite;
  treads?: Graphics;
  zone?: Graphics;
  many?: Sprite[]; // dominoes
  wind?: Graphics; // fan
  heading?: number; // plane: how its nose is tipped (drawn only)
  trail?: [number, number, number][]; // rocket: smoke puffs (x, y, tick)
}

export class View {
  root = new Container();
  private inner = new Container();
  private bg = new Graphics();
  private grid = new Graphics();
  private back = new Container(); // belts
  private parts = new Container();
  private front = new Container(); // ropes, scissors, selection, debug
  private beltG = new Graphics();
  private windG = new Graphics();
  private waterG = new Graphics(); // pools and pouring taps, over the parts so things in the water look wet
  private fireG = new Graphics(); // flames, smoke, sparks
  private beamG = new Graphics(); // sunbeams (always shown, building too)
  private fxG = new Graphics(); // dust, confetti, flashes (presentation only)
  private fx: { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: number; kind: 'dust' | 'confetti' | 'ring' | 'spark'; spin: number }[] = [];
  private seenEvents = 0;
  private shake = 0;
  private ropeG = new Graphics();
  private wireG = new Graphics();
  private selG = new Graphics();
  private debugG = new Graphics();
  private scissors = new Map<string, Sprite>();
  private items = new Map<string, Item>();
  private sim!: Sim;
  private pulleyStart = new Map<string, number>();
  private snipAt = new Map<string, [number, number]>(); // where each rope's scissors sit (fixed)
  debug = false;
  /** Part being dragged over the parts box: drawn faded (it will go back in the box). */
  ghost: string | null = null;

  constructor() {
    this.root.addChild(this.inner); // the inner layer can shake without moving the layout
    this.inner.addChild(this.bg, this.grid, this.back, this.parts, this.front);
    this.back.addChild(this.beltG, this.windG);
    this.front.addChild(this.beamG, this.waterG, this.fireG, this.fxG, this.wireG, this.ropeG, this.selG, this.debugG);
    this.drawRoom();
  }

  private theme = '';

  /** Each themed pack has its own quiet backdrop (kept pale, so the parts always stand out). */
  setTheme(set: string) {
    const t = THEMES[set] ? set : 'workshop';
    if (t === this.theme) return;
    this.theme = t;
    this.bg.clear();
    this.grid.clear();
    this.drawRoom();
  }

  private drawRoom() {
    const g = this.bg;
    const W = STAGE_W, floorY = sy(0);
    const T = THEMES[this.theme] ?? THEMES.workshop;
    T.wall(g, W, floorY);
    // Floor (y < 0).
    g.rect(0, floorY, W, FLOOR_M * PPM).fill(hex(T.floor[0]));
    g.rect(0, floorY, W, 6).fill(hex(T.floor[1]));
    if (T.blocky) {
      for (let x = 0, i = 0; x < W; x += 24, i++) {
        g.rect(x, floorY + 6 + (i % 2) * 6, 24, FLOOR_M * PPM).fill({ color: hex(i % 3 ? T.floor[2] : T.floor[0]), alpha: 0.5 });
      }
    } else {
      for (let x = 40, i = 0; x < W; x += 150 + (i % 3) * 40, i++) g.moveTo(x, floorY + 8).lineTo(x, floorY + FLOOR_M * PPM);
      g.stroke({ width: 2.5, color: hex(T.floor[2]) });
    }
    g.moveTo(0, floorY).lineTo(W, floorY).stroke({ width: 4, color: hex(PAL.ink) });
    // Edit grid (shown only while building).
    const cell = CELL * PPM;
    for (let x = 0; x <= W; x += cell) this.grid.moveTo(x, 0).lineTo(x, floorY);
    for (let y = floorY; y >= 0; y -= cell) this.grid.moveTo(0, y).lineTo(W, y);
    this.grid.stroke({ width: 1, color: hex(PAL.ink), alpha: 0.07 });
  }

  bind(sim: Sim) {
    this.sim = sim;
    this.fx = [];
    this.seenEvents = 0;
    this.shake = 0;
    this.inner.position.set(0, 0);
    this.parts.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.items.clear();
    this.scissors.forEach((s) => s.destroy());
    this.scissors.clear();
    this.pulleyStart.clear();
    const order: PartDef['type'][] = ['water', 'tune', 'goal', 'vent', 'pinwheel', 'candle', 'log', 'paper', 'tree', 'pot', 'mushroom', 'battery', 'bulb', 'motor', 'magnet', 'socket', 'bell', 'bar', 'drum', 'hook', 'pulley', 'winch', 'spout', 'waterwheel', 'fan', 'plank', 'flapdoor', 'seesaw', 'conveyor', 'gear', 'bowl', 'hamster', 'button', 'pin', 'dominoes', 'raft', 'pail', 'weight', 'crate', 'ball', 'apple', 'leaf', 'duck', 'balloon', 'cart', 'rocket', 'plane', 'block', 'keg', 'minecart', 'spring', 'flipflap', 'mouse', 'sunwindow', 'sunpanel', 'mirror', 'magnifier', 'timer', 'waterballoon', 'lantern'];
    const defs = [...sim.level.parts].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    for (const d of defs) {
      const it = this.makeItem(d);
      this.items.set(d.id, it);
      this.parts.addChild(it.node);
    }
    this.snipAt.clear();
    for (const r of sim.ropeViews()) {
      this.snipAt.set(r.id, [(sx(r.ax) + sx(r.bx)) / 2, (sy(r.ay) + sy(r.by)) / 2]);
      const link = sim.level.links.find((l) => l.id === r.id);
      if (link?.type !== 'rope' || !link.cutBy) continue; // only ropes a button cuts have scissors
      const s = sprite('scissors:open');
      this.scissors.set(r.id, s);
      this.front.addChild(s);
    }
    for (const p of sim.pulleyViews()) {
      this.pulleyStart.set(p.pulley, Math.hypot(p.ga[0] - p.a[0], p.ga[1] - p.a[1]));
    }
  }

  private makeItem(d: PartDef): Item {
    const node = new Container();
    const it: Item = { def: d, node };
    const add = (key: string) => {
      const s = sprite(key);
      node.addChild(s);
      return s;
    };
    switch (d.type) {
      case 'hamster':
        it.main = add('hstand');
        it.spin = add('hwheel');
        it.hamster = add('hamster:sleep');
        // Feet on the inner running surface of the wheel.
        it.hamster.y = m(HAMSTER.wheelR) - 15 - 30;
        break;
      case 'pulley':
        it.main = add(keysFor(d)[0]);
        it.spin = add(keysFor(d)[1]);
        break;
      case 'button':
        it.main = add(keysFor(d)[0]);
        it.cap = sprite(keysFor(d)[1]);
        node.addChildAt(it.cap, 0);
        break;
      case 'flapdoor':
        it.spin = add(`fdpanel:${d.len}`);
        it.main = add('fdpin');
        break;
      case 'winch':
        it.treads = new Graphics(); // the rope wound round the drum
        it.main = add('winch');
        node.addChild(it.treads);
        it.spin = add('winchdrum');
        break;
      case 'pail':
        add('pailback'); // the inside, behind whatever it holds
        it.cap = add('pailhandle');
        it.main = add('pail');
        break;
      case 'conveyor': {
        it.main = add(keysFor(d)[0]);
        it.treads = new Graphics();
        node.addChild(it.treads);
        break;
      }
      case 'goal': {
        it.zone = new Graphics();
        node.addChild(it.zone);
        it.spin = add('star');
        break;
      }
      case 'seesaw':
        it.main = add('sframe');
        it.spin = add(`sbeam:${d.len}:${d.pivot}`);
        break;
      case 'dominoes':
        it.many = Array.from({ length: d.n }, (_, i) => add(`domino:${(i * 7 + d.x) % 6}`));
        break;
      case 'balloon':
        it.main = add(`balloon:${d.colour ?? 0}`);
        it.cap = add(`pop:${d.colour ?? 0}`);
        it.cap.visible = false;
        break;
      case 'water':
        break;
      case 'tune':
        it.zone = new Graphics();
        node.addChild(it.zone);
        break;
      case 'bulb': case 'magnet':
        it.zone = new Graphics(); // glow / field
        node.addChild(it.zone);
        it.main = add(`${d.type}:off`);
        break;
      case 'motor':
        it.main = add('motor');
        it.spin = add('mpulley');
        break;
      case 'pot':
        it.treads = new Graphics(); // the stem
        node.addChild(it.treads);
        it.main = add('pot');
        it.spin = add('pothead');
        break;
      case 'waterwheel':
        it.main = add('wwstand');
        it.spin = add('wwheel');
        break;
      case 'pinwheel':
        it.main = add('pwstand');
        it.spin = add('pwblades');
        break;
      case 'cart':
        it.main = add('cart');
        it.many = [add('cartwheel'), add('cartwheel')];
        it.many[0].position.set(-m(CART.wheel.x), -m(CART.wheel.y));
        it.many[1].position.set(m(CART.wheel.x), -m(CART.wheel.y));
        break;
      case 'minecart':
        it.many = [add('mcwheel'), add('mcwheel')];
        it.many[0].position.set(-m(MINECART.wheel.x), -m(MINECART.wheel.y));
        it.many[1].position.set(m(MINECART.wheel.x), -m(MINECART.wheel.y));
        it.main = add('minecart');
        break;
      case 'plane':
        it.main = add('plane');
        it.heading = 0;
        break;
      case 'rocket':
        it.main = add('rocket');
        it.trail = [];
        break;
      case 'fan':
        it.main = add('fanbody');
        it.spin = add('fanblades');
        it.spin.y = -m(FAN.head.y);
        break;
      case 'flipflap':
        it.zone = new Graphics(); // while building: which way it swings
        node.addChild(it.zone);
        it.spin = add('ffboard');
        it.main = add('ffframe');
        break;
      case 'spring':
        it.zone = new Graphics(); // while building: which way it throws
        node.addChild(it.zone);
        it.spin = add(`spplate:${d.coils ?? 1}`);
        it.main = add(`sphousing:${d.coils ?? 1}`);
        break;
      case 'mouse': {
        it.zone = new Graphics(); // while building: which way it will walk
        node.addChild(it.zone);
        const deco = new Graphics(); // tail and whiskers (not solid: drawn, not collided)
        drawMouseDeco(deco);
        node.addChild(deco);
        it.main = add('mouse');
        it.many = [add('mwheel'), add('mwheel')];
        it.many[0].position.set(m(MOUSE.wheel.x1), -m(MOUSE.wheel.y));
        it.many[1].position.set(m(MOUSE.wheel.x2), -m(MOUSE.wheel.y));
        it.spin = add('mkey');
        it.spin.position.set(m(MOUSE_KEY.x), -m(MOUSE_KEY.y));
        break;
      }
      case 'timer':
        it.main = add(keysFor(d)[0]);
        it.treads = new Graphics(); // the sand
        node.addChild(it.treads);
        break;
      case 'magnifier':
        it.main = add('magstand');
        it.spin = add('maglens');
        it.spin.position.set(0, -m(MAGNIFIER.lens.y));
        it.spin.rotation = -d.rot * (Math.PI / 12);
        break;
      case 'lantern':
        it.main = add('lantern');
        it.cap = add('lantern:lit');
        it.cap.visible = false;
        break;
      default:
        it.main = add(keysFor(d)[0]);
    }
    return it;
  }

  update(selected: string | null, editing: boolean, blocked: string | null) {
    const sim = this.sim;
    this.grid.visible = editing;
    for (const it of this.items.values()) {
      const d = it.def;
      const rt = sim.parts.get(d.id)!;
      switch (d.type) {
        case 'goal': {
          const w = d.w * CELL * PPM, h = d.h * CELL * PPM;
          it.node.position.set(sx(d.x * CELL), sy((d.y + d.h) * CELL));
          const z = it.zone!;
          z.clear();
          const on = sim.success;
          z.roundRect(0, 0, w, h, 16).fill({ color: hex(on ? '#6BBF59' : PAL.mustard), alpha: on ? 0.3 : 0.14 });
          dashedRect(z, 4, 4, w - 8, h - 8, 12, 9);
          z.stroke({ width: 3, color: hex(on ? '#3F8F33' : PAL.mustardDk), alpha: 0.9 });
          it.spin!.position.set(w / 2, h / 2);
          const t = sim.tick - sim.successTick;
          it.spin!.rotation = on ? Math.min(t, 40) * 0.157 : 0;
          const idle = 1 + 0.05 * Math.sin(performance.now() / 380); // a gentle "come here" pulse
          it.spin!.scale.set((on ? 1.25 + 0.08 * Math.sin(t * 0.2) : idle) / RES);
          break;
        }
        case 'hamster': {
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          it.spin!.rotation = -sim.poseOf(rt.rotor).a;
          setTex(it.hamster!, rt.awake ? `hamster:${Math.floor(sim.tick / 5) % 4}` : 'hamster:sleep');
          break;
        }
        case 'pulley': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          const pv = sim.pulleyViews().find((p) => p.pulley === d.id);
          if (pv) {
            const lenA = Math.hypot(pv.ga[0] - pv.a[0], pv.ga[1] - pv.a[1]);
            it.spin!.rotation = (lenA - (this.pulleyStart.get(d.id) ?? lenA)) / pulleyR(d.big);
          }
          break;
        }
        case 'button': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          const c = sim.poseOf(rt.cap);
          it.cap!.position.set(0, -(c.y - d.y * CELL) * PPM);
          break;
        }
        case 'flapdoor': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.spin!.rotation = -sim.poseOf(rt.panel).a;
          break;
        }
        case 'winch': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          const dir = d.dir ?? 1;
          it.spin!.rotation = (dir * (rt.wound ?? 0)) / WINCH.drum; // clockwise on screen as it winds (dir 1)
          // rope wound on the drum: a band that thickens as more rope goes on
          const g = it.treads!;
          g.clear();
          const k = Math.min(1, (rt.wound ?? 0) / 4);
          const R = m(WINCH.drum) - 3;
          g.circle(0, 0, R - 2).stroke({ width: 4 + 5 * k, color: hex(PAL.ink) });
          g.circle(0, 0, R - 2).stroke({ width: 2 + 4 * k, color: hex('#C9955A') });
          break;
        }
        case 'conveyor': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          drawTreads(it.treads!, d.len * CELL, rt.beltDist ?? 0);
          break;
        }
        case 'water':
          break;
        case 'tune':
          this.drawTune(it.zone!, d, rt);
          break;
        case 'bulb': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          setTex(it.main!, rt.powered ? 'bulb:on' : 'bulb:off');
          const z = it.zone!;
          z.clear();
          if (rt.powered) {
            const gy = -m(BULB.glass.y), pulse = 1 + Math.sin(sim.tick * 0.15) * 0.06;
            for (const [r, a] of [[70, 0.12], [50, 0.18], [34, 0.28]] as const) z.circle(0, gy, r * pulse).fill({ color: hex(PAL.mustardLt), alpha: a });
            for (let k = 0; k < 8; k++) {
              const ang = (k / 8) * Math.PI * 2;
              z.moveTo(Math.cos(ang) * 30, gy + Math.sin(ang) * 30).lineTo(Math.cos(ang) * 44 * pulse, gy + Math.sin(ang) * 44 * pulse);
            }
            z.stroke({ width: 3, color: hex(PAL.mustard), alpha: 0.7, cap: 'round' });
          }
          break;
        }
        case 'magnet': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          setTex(it.main!, rt.powered ? 'magnet:on' : 'magnet:off');
          const z = it.zone!;
          z.clear();
          if (rt.powered) {
            // field lines: loops from top to bottom on both sides, drifting outwards
            const ph = (sim.tick % 40) / 40;
            for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
              const w = 30 + ((k + ph) % 3) * 28;
              z.moveTo(0, -m(MAGNET.core.hh)).bezierCurveTo(side * w, -m(MAGNET.core.hh) - w * 0.6, side * w, m(MAGNET.core.hh) + w * 0.6, 0, m(MAGNET.core.hh));
              z.stroke({ width: 2.5, color: hex(PAL.tomato), alpha: 0.45 * (1 - ((k + ph) % 3) / 3) });
            }
          } else if (editing) {
            z.circle(0, 0, MAGNET.reach * PPM).stroke({ width: 2, color: hex(PAL.tomato), alpha: 0.15 });
          }
          break;
        }
        case 'motor': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.spin!.rotation = -sim.poseOf(rt.rotor).a;
          break;
        }
        case 'pot': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          const h = sim.poseOf(rt.head).y - d.y * CELL; // head height above the pot's bottom
          it.spin!.position.set(0, -m(h));
          const g = it.treads!;
          g.clear();
          const soil = -m(POT.pot.y + POT.pot.hh) + 6, top = -m(h - POT.head.hh) + 2;
          if (top < soil) {
            g.moveTo(0, soil).bezierCurveTo(6, (soil + top) / 2 + 10, -6, (soil + top) / 2 - 10, 0, top).stroke({ width: 9, color: hex(PAL.ink) });
            g.moveTo(0, soil).bezierCurveTo(6, (soil + top) / 2 + 10, -6, (soil + top) / 2 - 10, 0, top).stroke({ width: 5, color: hex(PAL.leaf) });
            // a leaf on the stem every so often
            for (let yy = soil - 30; yy > top + 20; yy -= 46) {
              const sd = Math.round((soil - yy) / 46) % 2 ? 1 : -1;
              g.ellipse(sd * 12, yy, 11, 5).fill(hex(PAL.leaf)).stroke({ width: 2, color: hex(PAL.ink) });
            }
          }
          break;
        }
        case 'tree': case 'mushroom': {
          const age = rt.rungTick === undefined ? 99 : sim.tick - rt.rungTick;
          const k = age < 24 ? 1 - age / 24 : 0;
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          if (d.type === 'tree') it.main!.rotation = Math.sin(age * 1.4) * k * 0.035;
          else it.main!.scale.set((1 + Math.sin(age * 1.6) * k * 0.06) / RES, (1 - Math.sin(age * 1.6) * k * 0.08) / RES);
          break;
        }
        case 'bell': case 'drum': case 'bar': {
          if (d.type === 'bell' && d.hang && !it.zone) {
            // the chain up to the ceiling mount (drawn once; it doesn't move)
            const z = (it.zone = new Graphics());
            const L = d.hang * CELL * PPM;
            for (let yy = 4; yy < L; yy += 11) z.roundRect(-3.5, -yy - 9, 7, 12, 3.5).stroke({ width: 2.2, color: hex(PAL.ink) });
            z.rect(-10, -L - 2, 20, 6).fill(hex(PAL.steel)).stroke({ width: 2, color: hex(PAL.ink) });
            it.node.addChildAt(z, 0);
          }
          // Struck: a quick shiver that dies away.
          const age = rt.rungTick === undefined ? 99 : sim.tick - rt.rungTick;
          const k = age < 30 ? (1 - age / 30) : 0;
          const wob = Math.sin(age * 1.9) * k;
          it.node.position.set(sx(d.x * CELL) + (d.type === 'drum' ? wob * 2 : 0), sy(d.y * CELL) + (d.type === 'bar' ? wob * 2.5 : 0));
          it.node.rotation = d.type === 'bar' ? -d.rot * (Math.PI / 12) : 0;
          if (d.type === 'bell') it.main!.rotation = wob * 0.12; // swings on its mount; the chain stays put
          if (d.type === 'drum') it.main!.scale.set(1 / RES, (1 - wob * 0.04) / RES);
          it.main!.tint = k > 0.5 ? 0xffffee : 0xffffff;
          break;
        }
        case 'waterwheel': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.spin!.rotation = -sim.poseOf(rt.rotor).a;
          break;
        }
        case 'gear': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.main!.rotation = -sim.poseOf(rt.rotor).a;
          break;
        }
        case 'seesaw': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.spin!.rotation = -sim.poseOf(rt.beam).a;
          break;
        }
        case 'dominoes': {
          it.node.position.set(0, 0);
          rt.bodies!.forEach((b: unknown, i: number) => {
            const p = sim.poseOf(b);
            it.many![i].position.set(sx(p.x), sy(p.y));
            it.many![i].rotation = -p.a;
          });
          break;
        }
        case 'balloon': {
          if (rt.popped) {
            const q = rt.lastPose!;
            it.node.position.set(sx(q.x), sy(q.y));
            it.main!.visible = false;
            const t = sim.tick - (rt.popTick ?? 0);
            it.cap!.visible = t < 24;
            it.cap!.scale.set((0.8 + t * 0.03) / RES);
            it.cap!.alpha = 1 - t / 24;
          } else {
            const p = sim.pose(d.id)!;
            it.node.position.set(sx(p.x), sy(p.y));
            it.node.rotation = -p.a;
            it.main!.visible = true;
            it.cap!.visible = false;
          }
          break;
        }
        case 'pinwheel': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.spin!.rotation = -sim.poseOf(rt.rotor).a;
          break;
        }
        case 'block': case 'keg': {
          if (rt.popped) { it.node.visible = false; break; }
          it.node.visible = true;
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          it.node.rotation = -p.a;
          if (d.type === 'keg' && rt.litTick !== undefined) {
            // swelling and flashing as the fuse burns down
            const q = Math.min(1, (sim.tick - rt.litTick) / KEG.fuse);
            const k = 1 + q * 0.12 + Math.sin(sim.tick * (0.5 + q)) * 0.03 * q;
            it.main!.scale.set(k / RES, k / RES);
            it.main!.tint = Math.floor(sim.tick / Math.max(2, 8 - q * 6)) % 2 && q > 0.4 ? 0xffd0c0 : 0xffffff;
          } else if (d.type === 'block' && d.kind === 'wood') burnTint(it, rt, BLOCK.burn, sim.tick);
          break;
        }
        case 'cart': case 'minecart': {
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          it.node.rotation = -p.a;
          rt.bodies!.forEach((b: unknown, i: number) => { it.many![i].rotation = -sim.poseOf(b).a + p.a; });
          break;
        }
        case 'plane': {
          if (rt.popped) { it.node.visible = false; break; }
          it.node.visible = true;
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          const [vx, vy] = sim.vel(d.id);
          const sp = Math.hypot(vx, vy);
          let a = sp > 0.05 ? Math.atan2(vy, d.dir * vx) : 0;
          a = Math.max(-0.7, Math.min(0.7, a)) * Math.min(1, sp / 1.2);
          it.heading = (it.heading ?? 0) + (a - (it.heading ?? 0)) * 0.3;
          if (!sim.tick) it.heading = 0;
          it.main!.scale.x = d.dir / RES;
          it.node.rotation = -d.dir * it.heading;
          burnTint(it, rt, PLANE.burn, sim.tick);
          break;
        }
        case 'rocket': {
          if (rt.popped) { it.node.visible = false; break; }
          it.node.visible = true;
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          const t = rt.litTick === undefined ? -1 : sim.tick - rt.litTick;
          it.main!.x = t >= 0 && t < ROCKET.delay ? Math.sin(sim.tick * 2.3) * 0.8 : 0; // fizzing on its fins
          break;
        }
        case 'paper': case 'log': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.node.rotation = -d.rot * (Math.PI / 12);
          it.node.visible = !rt.popped;
          stripTint(it, rt, d.type === 'paper' ? PAPER.burn : LOG.burn, sim.tick);
          break;
        }
        case 'flipflap': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          const base = d.rot * (Math.PI / 12);
          it.node.rotation = -base;
          it.spin!.rotation = -(sim.poseOf(rt.leaf).a - base);
          const z = it.zone!;
          z.clear();
          if (editing) {
            // a dashed arc from the board to where it can swing, with an arrow: things pass this way
            const R = m(FLIPFLAP.len) * 0.85, s = d.dir;
            for (let k = 1; k <= 7; k++) {
              const a = (k / 7) * (Math.PI / 2);
              z.circle(s * Math.sin(a) * R, Math.cos(a) * R, 2.6);
            }
            z.fill({ color: hex(PAL.tomatoDk), alpha: 0.45 });
            const ay = m(FLIPFLAP.len) * 0.55;
            z.moveTo(-s * 20, ay).lineTo(s * 22, ay).moveTo(s * 13, ay - 8).lineTo(s * 22, ay).lineTo(s * 13, ay + 8);
            z.stroke({ width: 4, color: hex(PAL.tomatoDk), alpha: 0.55, cap: 'round', join: 'round' });
          }
          break;
        }
        case 'spring': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          const base = d.rot * (Math.PI / 12);
          it.node.rotation = -base;
          const p = sim.poseOf(rt.plate);
          const ax = -Math.sin(base), ay = Math.cos(base); // drawing only
          const up = (p.x - d.x * CELL) * ax + (p.y - d.y * CELL) * ay;
          it.spin!.position.set(0, -m(up));
          const z = it.zone!;
          z.clear();
          if (editing && rt.sprungTick === undefined) {
            // an arrow out of the plate, longer for more coils: the way (and how hard) it throws
            const y0 = -m(SPRING.rest + 0.1), L = 26 + 16 * (d.coils ?? 1);
            z.moveTo(0, y0).lineTo(0, y0 - L).moveTo(-9, y0 - L + 10).lineTo(0, y0 - L).lineTo(9, y0 - L + 10);
            z.stroke({ width: 4, color: hex(PAL.tealDk), alpha: 0.5, cap: 'round', join: 'round' });
          }
          break;
        }
        case 'mouse': {
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y - MOUSE.cy));
          const f = rt.facing ?? 1;
          it.node.scale.x = f;
          // wheels roll with the ground it covers; the key turns while it's wound up
          for (const w of it.many!) w.rotation = f * (rt.odo ?? 0) / MOUSE.wheel.r;
          it.spin!.rotation = -Math.min(sim.tick, MOUSE.run) * 0.12;
          // a little trot: it bobs while it runs
          const running = sim.tick < MOUSE.run && !!rt.ground;
          it.main!.y = running ? -Math.abs(Math.sin((rt.odo ?? 0) * 18)) * 1.5 : 0;
          const z = it.zone!;
          z.clear();
          if (editing) {
            const y = -m(MOUSE.back) - 14;
            z.moveTo(-14, y).lineTo(16, y).moveTo(8, y - 7).lineTo(16, y).lineTo(8, y + 7);
            z.stroke({ width: 4, color: hex(PAL.tealDk), alpha: 0.55, cap: 'round', join: 'round' });
          }
          break;
        }
        case 'candle': {
          const [cx, cy] = sim.candleAt(d.id);
          it.node.position.set(sx(cx), sy(cy));
          break;
        }
        case 'fan': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.main!.scale.x = d.dir / RES;
          if (rt.on) it.spin!.rotation -= d.dir * Math.min(1, (sim.tick - (rt.onTick ?? 0)) / FAN.spinUp) * 0.6;
          if (!sim.tick) it.spin!.rotation = 0;
          break;
        }
        case 'timer': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          drawSand(it.treads!, d.secs, rt.startTick === undefined ? 0 : Math.min(1, (sim.tick - rt.startTick) / (d.secs * 60)), rt.startTick !== undefined && !rt.fired, sim.tick);
          const age = rt.startTick === undefined ? 99 : sim.tick - rt.startTick;
          it.node.rotation = age < 16 ? Math.sin(age * 1.7) * (1 - age / 16) * 0.05 : 0; // knocked: a little wobble
          break;
        }
        case 'waterballoon': {
          if (rt.popped) { it.node.visible = false; break; }
          it.node.visible = true;
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          it.node.rotation = -p.a;
          // a wobble: squashes a little as it rolls and lands
          const [vx, vy] = sim.vel(d.id);
          const k = Math.min(0.08, Math.hypot(vx, vy) * 0.01) * Math.sin(sim.tick * 0.9);
          it.main!.scale.set((1 + k) / RES, (1 - k) / RES);
          break;
        }
        case 'magnifier': {
          it.node.position.set(sx(d.x * CELL), sy(d.y * CELL));
          it.spin!.rotation = -d.rot * (Math.PI / 12);
          break;
        }
        case 'lantern': {
          if (rt.popped) { it.node.visible = false; break; }
          it.node.visible = true;
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          const lit = rt.liftTick !== undefined;
          it.cap!.visible = lit || (rt.warmth ?? 0) > 0;
          it.cap!.alpha = lit ? 1 : Math.min(1, (rt.warmth ?? 0) / LANTERN.warm);
          break;
        }
        default: {
          const p = sim.pose(d.id)!;
          it.node.position.set(sx(p.x), sy(p.y));
          it.node.rotation = -p.a;
        }
      }
      it.node.alpha = this.ghost === d.id ? 0.35 : blocked === d.id ? 0.55 : 1;
      if (it.main && rt.fireTick === undefined) it.main.tint = blocked === d.id ? 0xff8080 : 0xffffff;
    }
    this.drawBelts();
    this.drawWind(editing);
    this.drawWater(editing);
    this.drawFire(editing);
    this.drawBeam(editing);
    this.drawFx();
    this.drawRopes();
    this.drawSelection(selected, editing, blocked);
    this.drawDebug();
  }

  private drawBelts() {
    const g = this.beltG;
    g.clear();
    for (const l of this.sim.level.links) {
      if (l.type !== 'belt') continue;
      const A = this.sim.parts.get(l.from), B = this.sim.parts.get(l.to);
      if (!A || !B) continue; // one end is still in the parts box
      const a = this.sim.poseOf(A.rotor), b = this.sim.poseOf(B.rotor);
      const ra = beltR(A.def) * PPM, rb = beltR(B.def) * PPM;
      const ax = sx(a.x), ay = sy(a.y), bx = sx(b.x), by = sy(b.y);
      const L = Math.hypot(bx - ax, by - ay);
      const nx = -(by - ay) / L, ny = (bx - ax) / L;
      for (const [w, col] of [[7, PAL.ink], [3.5, PAL.rubberLt]] as const) {
        g.moveTo(ax + nx * ra, ay + ny * ra).lineTo(bx + nx * rb, by + ny * rb);
        g.moveTo(ax - nx * ra, ay - ny * ra).lineTo(bx - nx * rb, by - ny * rb);
        g.stroke({ width: w, color: hex(col), cap: 'round' });
      }
      // the belt wraps the drive pulley on the back of the wheel
      g.circle(ax, ay, ra).stroke({ width: 7, color: hex(PAL.ink) });
      g.circle(ax, ay, ra).stroke({ width: 3.5, color: hex(PAL.rubberLt) });
    }
  }

  /** Moving wind streaks in front of every fan that's on (and rising above every vent). */
  private drawWind(editing: boolean) {
    const g = this.windG;
    g.clear();
    for (const d of this.sim.level.parts) {
      if (d.type !== 'vent') continue;
      const rt = this.sim.parts.get(d.id)!;
      const xc = sx(d.x * CELL), y0 = sy(d.y * CELL + 2 * VENT.grate.hh), H = VENT.reach * PPM, W = VENT.halfW * PPM;
      if (editing) {
        const Wt = W + VENT.spread * H;
        g.poly([xc - W, y0, xc - Wt, y0 - H, xc + Wt, y0 - H, xc + W, y0]).fill({ color: hex(PAL.sky), alpha: 0.1 });
        for (let k = 1; k <= 3; k++) {
          const cy = y0 - H * (k / 4);
          g.moveTo(xc - 12, cy + 9).lineTo(xc, cy - 3).lineTo(xc + 12, cy + 9);
        }
        g.stroke({ width: 4, color: hex(PAL.skyDk), alpha: 0.35, cap: 'round', join: 'round' });
        continue;
      }
      if (!rt.on) continue;
      const ramp = Math.min(1, (this.sim.tick - (rt.onTick ?? 0)) / VENT.spinUp);
      for (let k = 0; k < 4; k++) {
        const phase = ((this.sim.tick * 5 + k * 53) % H) / H;
        const lane = (k - 1.5) * (W + VENT.spread * phase * H) * 0.5;
        const len = 40 * (1 - phase * 0.5);
        const ya = y0 - phase * H, yb = ya - len;
        const wob = Math.sin(phase * 9 + k) * 4;
        g.moveTo(xc + lane + wob, ya).quadraticCurveTo(xc + lane - wob, (ya + yb) / 2, xc + lane + wob, yb);
        g.stroke({ width: 3, color: hex(PAL.skyDk), alpha: ramp * 0.5 * (1 - phase), cap: 'round' });
      }
    }
    for (const d of this.sim.level.parts) {
      if (d.type !== 'fan') continue;
      const rt = this.sim.parts.get(d.id)!;
      if (editing) {
        // While building: a faint preview of where the air will blow, so kids can aim.
        const x0 = sx(d.x * CELL + d.dir * (FAN.head.r + 0.05)), yc = sy(d.y * CELL + FAN.head.y);
        const L = FAN.reach * PPM, H = FAN.halfH * PPM;
        g.poly([x0, yc - H * 0.55, x0 + d.dir * L, yc - H, x0 + d.dir * L, yc + H, x0, yc + H * 0.55]).fill({ color: hex(PAL.sky), alpha: 0.12 });
        for (let k = 1; k <= 3; k++) {
          const cx = x0 + d.dir * L * (k / 4);
          g.moveTo(cx - d.dir * 9, yc - 12).lineTo(cx + d.dir * 3, yc).lineTo(cx - d.dir * 9, yc + 12);
        }
        g.stroke({ width: 4, color: hex(PAL.skyDk), alpha: 0.35, cap: 'round', join: 'round' });
        continue;
      }
      if (!rt.on) continue;
      const ramp = Math.min(1, (this.sim.tick - (rt.onTick ?? 0)) / FAN.spinUp);
      const x0 = sx(d.x * CELL + d.dir * (FAN.head.r + 0.08)), y0 = sy(d.y * CELL + FAN.head.y);
      const L = FAN.reach * PPM;
      for (let k = 0; k < 5; k++) {
        const lane = (k - 2) * FAN.halfH * PPM * 0.38;
        const phase = ((this.sim.tick * 5 + k * 47) % L) / L; // 0..1 along the stream
        const len = 46 * (1 - phase * 0.5);
        const xa = x0 + d.dir * phase * L, xb = xa + d.dir * len;
        const wob = Math.sin(phase * 9 + k) * 4;
        g.moveTo(xa, y0 + lane + wob).quadraticCurveTo((xa + xb) / 2, y0 + lane - wob, xb, y0 + lane + wob);
        g.stroke({ width: 3, color: hex(PAL.skyDk), alpha: ramp * 0.55 * (1 - phase), cap: 'round' });
      }
    }
  }

  /** Bumps since last frame: hard ones kick up a little dust. (Presentation only.) */
  effects(hits: Hit[]) {
    for (const h of hits) {
      if (h.speed < 1.6 || this.fx.length > 160) continue;
      const n = Math.min(6, Math.round(h.speed));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI;
        const v = 30 + Math.random() * 40 * Math.min(2, h.speed / 3);
        this.fx.push({ x: sx(h.x), y: sy(h.y), vx: Math.cos(a) * v, vy: -Math.sin(a) * v * 0.6, age: 0, life: 22 + Math.random() * 14, size: 4 + Math.random() * 4 * Math.min(2, h.speed / 3), color: 0xd9cbb4, kind: 'dust', spin: 0 });
      }
    }
  }

  /** Watch the event log for moments worth a flourish: confetti for a win, a jolt for a blast. */
  private watchEvents() {
    const evs = this.sim.events;
    for (; this.seenEvents < evs.length; this.seenEvents++) {
      const t = evs[this.seenEvents].text;
      if (t === 'Goal reached!') this.confetti();
      else if (t === 'Boom!') this.shake = 12;
      else if (t === 'Button pressed') {
        for (const d of this.sim.level.parts) {
          if (d.type !== 'button' || !this.sim.parts.get(d.id)?.pressed) continue;
          this.fx.push({ x: sx(d.x * CELL), y: sy(d.y * CELL + 0.1), vx: 0, vy: 0, age: 0, life: 18, size: 10, color: hex(PAL.tomatoLt), kind: 'ring', spin: 0 });
        }
      }
    }
  }

  private confetti() {
    const cols = [PAL.tomato, PAL.mustard, PAL.teal, '#8E6FC9', PAL.pink, PAL.sky].map(hex);
    const goals = this.sim.level.parts.filter((p) => p.type === 'goal');
    const origins = goals.length ? goals.map((g) => g.type === 'goal' ? [sx((g.x + g.w / 2) * CELL), sy((g.y + g.h / 2) * CELL)] : [0, 0]) : [[STAGE_W / 2, STAGE_H / 3]];
    for (const [ox, oy] of origins) {
      for (let i = 0; i < 70; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const v = 260 + Math.random() * 380;
        this.fx.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 90 + Math.random() * 50, size: 5 + Math.random() * 5, color: cols[i % cols.length], kind: 'confetti', spin: Math.random() * 6 });
      }
    }
  }

  /** Advance and draw the flourishes (frame-based, not physics). */
  private drawFx() {
    this.watchEvents();
    const g = this.fxG;
    g.clear();
    const dt = 1 / 60;
    this.fx = this.fx.filter((p) => p.age < p.life);
    for (const p of this.fx) {
      p.age++;
      const q = p.age / p.life;
      if (p.kind === 'dust') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy = p.vy * 0.92 - 10 * dt;
        g.circle(p.x, p.y, p.size * (0.6 + q)).fill({ color: p.color, alpha: 0.5 * (1 - q) });
      } else if (p.kind === 'confetti') {
        p.vy += 520 * dt; p.vx *= 0.985; p.vy *= 0.985;
        if (p.vy > 140) p.vy = 140; // flutter down
        p.x += (p.vx + Math.sin(p.age * 0.2 + p.spin) * 40) * dt; p.y += p.vy * dt;
        const w = p.size * Math.abs(Math.cos(p.age * 0.15 + p.spin));
        g.rect(p.x - w / 2, p.y - p.size / 3, w + 1, (p.size * 2) / 3).fill({ color: p.color, alpha: q > 0.8 ? (1 - q) * 5 : 1 });
      } else if (p.kind === 'ring') {
        g.circle(p.x, p.y, 10 + q * 40).stroke({ width: 5 * (1 - q), color: p.color, alpha: 1 - q });
      } else if (p.kind === 'spark') {
        g.star(p.x, p.y, 4, p.size * (1 - Math.abs(q * 2 - 1)), p.size * 0.3).fill({ color: 0xffffff, alpha: 0.95 });
      }
    }
    // twinkles on crystals and on the waiting star
    for (const d of this.sim.level.parts) {
      if (d.type !== 'block' || d.kind !== 'crystal' || Math.random() > 0.03) continue;
      const p = this.sim.pose(d.id);
      if (p) this.fx.push({ x: sx(p.x) + (Math.random() - 0.5) * 36, y: sy(p.y) + (Math.random() - 0.5) * 36, vx: 0, vy: 0, age: 0, life: 24, size: 7, color: 0xffffff, kind: 'spark', spin: 0 });
    }
    if (this.shake > 0) {
      this.shake--;
      this.inner.position.set((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    } else this.inner.position.set(0, 0);
  }

  /** Candle flames, burning things, smoke and ash, rocket exhaust and fireworks. */
  private drawFire(editing: boolean) {
    const g = this.fireG;
    g.clear();
    const sim = this.sim, t = sim.tick;
    for (const it of this.items.values()) {
      const d = it.def;
      const rt = sim.parts.get(d.id)!;
      if (d.type === 'candle') {
        const [bx, by] = sim.candleAt(d.id); // its flame follows it (it may be riding a mouse)
        const x = sx(bx), y = sy(by + CANDLE.flame);
        g.circle(x, y, 26 + Math.sin(t * 0.21 + d.x) * 2).fill({ color: hex(PAL.flameLt), alpha: 0.14 });
        g.moveTo(x, sy(by + CANDLE.wax.y + CANDLE.wax.hh) + 2).lineTo(x + 1, y + 6).stroke({ width: 2.4, color: hex(PAL.ink), cap: 'round' });
        flame(g, x, y + 10, 1, t, d.x);
        // T6: warm air shimmering up above the flame
        for (let k = 0; k < 3; k++) {
          const ph = ((t * 0.9 + k * 30 + d.x * 7) % 90) / 90;
          const yy = y - 24 - ph * WARM.reach * PPM * 0.8, wob = Math.sin(ph * 8 + k) * 5;
          g.moveTo(x - 7 + wob, yy).quadraticCurveTo(x + wob, yy - 7, x + 7 + wob, yy);
          g.stroke({ width: 2.2, color: hex(PAL.flame), alpha: 0.35 * (1 - ph), cap: 'round' });
        }
        if (editing) {
          const H = CANDLE.heat;
          dashedRect(g, sx(bx - H.hw), sy(by + CANDLE.flame + H.above), 2 * H.hw * PPM, (H.above + H.below) * PPM, 6, 6);
          g.stroke({ width: 2, color: hex(PAL.tomato), alpha: 0.35 });
        }
      } else if (d.type === 'lantern') {
        if (rt.popped || rt.liftTick === undefined) continue;
        // its little flame, in the open bottom
        const p = sim.pose(d.id)!;
        const x = sx(p.x), y = sy(p.y - LANTERN.hh) + 2;
        g.circle(x, y - 10, 30 + Math.sin(t * 0.25) * 3).fill({ color: hex(PAL.flameLt), alpha: 0.18 });
        flame(g, x, y + 6, 0.55, t, d.x);
      } else if (d.type === 'keg') {
        if (!rt.popped && rt.litTick !== undefined) {
          const p = sim.pose(d.id)!;
          const fx = sx(p.x), fy = sy(p.y + KEG.hh) - 2;
          for (let i = 0; i < 6; i++) {
            const a = t * 0.9 + i * 1.1;
            g.moveTo(fx, fy).lineTo(fx + Math.cos(a) * 10, fy + Math.sin(a) * 10 - 4);
          }
          g.stroke({ width: 2, color: hex(PAL.flameLt), alpha: 0.95, cap: 'round' });
        } else if (rt.popped && rt.popTick !== undefined && rt.lastPose && t - rt.popTick < 40) {
          // the blast: a flash, a ring, and a puff of smoke
          const q = (t - rt.popTick) / 40;
          const cx = sx(rt.lastPose.x), cy = sy(rt.lastPose.y);
          if (q < 0.2) g.circle(cx, cy, 30 + q * 300).fill({ color: 0xffffff, alpha: 0.9 * (1 - q * 5) });
          g.circle(cx, cy, KEG.reach * PPM * Math.min(1, q * 2.5)).stroke({ width: 10 * (1 - q), color: hex(PAL.flame), alpha: 0.8 * (1 - q) });
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 + 0.4;
            g.circle(cx + Math.cos(a) * 40 * q * 1.6, cy + Math.sin(a) * 30 * q * 1.6 - q * 30, 16 + q * 22).fill({ color: hex(PAL.steel), alpha: 0.45 * (1 - q) });
          }
        }
      } else if (d.type === 'block' && rt.popped && rt.popTick !== undefined && rt.lastPose && t - rt.popTick < 45) {
        // broken: chunky pixel bits tumble away
        const q = (t - rt.popTick) / 45;
        const cx = sx(rt.lastPose.x), cy = sy(rt.lastPose.y);
        const cols = d.kind === 'sand' ? ['#F0D58C', '#D4AE5E'] : d.kind === 'wood' ? ['#C8925A', '#8C5A30'] : ['#9A6A44', '#6A4429'];
        for (let i = 0; i < 10; i++) {
          const a = i * 2.4 + d.x;
          const vx = Math.cos(a) * (40 + (i % 3) * 25), vy = -60 - (i % 4) * 30;
          const x = cx + vx * q * 1.5, y = cy + vy * q * 1.5 + 260 * q * q;
          g.rect(x - 5, y - 5, 10, 10).fill({ color: hex(cols[i % 2]), alpha: 1 - q });
        }
      } else if ((d.type === 'paper' || d.type === 'log' || d.type === 'plane' || (d.type === 'block' && d.kind === 'wood')) && rt.fireTick !== undefined) {
        const life = d.type === 'paper' ? PAPER.burn : d.type === 'log' ? LOG.burn : d.type === 'block' ? BLOCK.burn : PLANE.burn;
        const age = t - rt.fireTick;
        const st = stripOf(d);
        if (!rt.popped && st && rt.front) {
          // Paper and logs: the fire creeps along from where it caught. Flames ride the burning
          // stretch, char follows behind, and each bit dies down once it has burned out.
          const f = rt.front;
          const reach = (u: number) => (u >= f.from ? (u - f.from) / Math.max(1e-6, f.upRate) : (f.from - u) / Math.max(1e-6, f.downRate));
          const P = (u: number) => [sx(st.ax + (st.bx - st.ax) * u), sy(st.ay + (st.by - st.ay) * u)];
          const n = Math.max(2, Math.round((st.len * PPM) / 22));
          const thick = st.hh * PPM;
          // charred stretch (it has burned a while)
          for (let i = 0; i < n; i++) {
            const u0 = i / n, u1 = (i + 1) / n, um = (u0 + u1) / 2;
            if (um < f.lo || um > f.hi) continue;
            const a = t - (rt.fireTick + reach(um));
            if (a < 6) continue;
            const [x0, y0] = P(u0), [x1, y1] = P(u1);
            g.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: thick * 2 + 1, color: hex(PAL.char), alpha: Math.min(0.85, a / life) });
            // glowing embers along the edge
            if (a < life && (i * 7 + Math.floor(t / 6)) % 5 === 0) g.circle((x0 + x1) / 2, (y0 + y1) / 2, 2.5).fill({ color: hex(PAL.flameLt), alpha: 0.8 });
          }
          // flames on the bits that are burning now, tallest just behind the front
          for (let i = 0; i <= n; i++) {
            const u = i / n;
            if (u < f.lo - 0.5 / n || u > f.hi + 0.5 / n) continue;
            const a = t - (rt.fireTick + reach(Math.max(f.lo, Math.min(f.hi, u))));
            if (a < 0 || a > life) continue;
            const k = Math.min(1, a / 8 + 0.25) * Math.min(1, (life - a) / (life * 0.4));
            const [x, y] = P(u);
            flame(g, x, y - thick * 0.6, (d.type === 'log' ? 1.3 : 1.15) * k * (0.8 + 0.3 * Math.sin(i * 2.1 + d.x)), t, i * 3.7 + d.x);
          }
          // a bright glow where the fire is creeping on
          for (const u of [f.hi, f.lo]) {
            if (u <= 0 || u >= 1) continue;
            const [x, y] = P(u);
            g.circle(x, y, 14 + Math.sin(t * 0.5 + u * 9) * 2).fill({ color: hex(PAL.flameLt), alpha: 0.35 });
            g.circle(x, y, 5).fill({ color: hex(PAL.flameLt), alpha: 0.9 });
          }
          // smoke from the middle of the burning stretch
          const [mx, my] = P((f.lo + f.hi) / 2);
          for (let i = 0; i < 3; i++) {
            const ph = ((t * 0.8 + i * 40) % 120) / 120;
            g.circle(mx + (i - 1) * 14 + Math.sin(ph * 6 + i) * 10, my - 24 - ph * 110, 8 + ph * 16).fill({ color: hex(PAL.steel), alpha: 0.18 * (1 - ph) });
          }
        } else if (!rt.popped) {
          // flames along the thing, growing as it catches, shrinking as it burns out
          const k = Math.min(1, age / 10) * Math.min(1, (life - age) / 12 + 0.3);
          const b = partBoundsPx(d.type === 'plane' ? { ...d, ...posCells(sim, d.id) } : d);
          const n = Math.max(1, Math.round(b.w / 26));
          for (let i = 0; i < n; i++) {
            const fx = b.x + ((i + 0.5) * b.w) / n;
            flame(g, fx, b.y + 6, (d.type === 'log' ? 1.3 : 0.9) * k * (0.8 + 0.3 * Math.sin(i * 2.1 + d.x)), t, i * 3.7 + d.x);
          }
          // smoke
          for (let i = 0; i < 3; i++) {
            const ph = ((t * 0.8 + i * 40) % 120) / 120;
            g.circle(b.x + b.w * ((i + 1) / 4) + Math.sin(ph * 6 + i) * 10, b.y - 20 - ph * 110, 8 + ph * 16).fill({ color: hex(PAL.steel), alpha: 0.18 * (1 - ph) * k });
          }
        } else if (rt.popTick !== undefined && t - rt.popTick < 50) {
          // a few flakes of ash drifting down
          const b = partBoundsPx((d.type === 'plane') && rt.lastPose ? { ...d, x: rt.lastPose.x / CELL, y: rt.lastPose.y / CELL } : d);
          const q = (t - rt.popTick) / 50;
          for (let i = 0; i < Math.max(3, b.w / 20); i++) {
            const ax = b.x + ((i * 37) % Math.max(1, b.w)) + Math.sin(q * 8 + i) * 8;
            g.rect(ax, b.y + q * 60 + (i % 3) * 6, 5, 3).fill({ color: hex(PAL.char), alpha: 0.7 * (1 - q) });
          }
        }
      } else if (d.type === 'rocket') {
        if (!it.trail) continue;
        if (!rt.popped && rt.litTick === undefined) {
          // the fuse, curling out from the fins
          const p = sim.pose(d.id)!;
          const x0 = sx(p.x + ROCKET.fins.hw - 0.03), y0 = sy(p.y + ROCKET.fins.y);
          g.moveTo(x0, y0).quadraticCurveTo(x0 + 8, y0 - 2, sx(p.x + ROCKET.fuse.x), sy(p.y + ROCKET.fuse.y)).stroke({ width: 2.4, color: hex(PAL.ink), cap: 'round' });
        }
        if (!rt.popped && rt.litTick !== undefined) {
          const p = sim.pose(d.id)!;
          const age = t - rt.litTick;
          const bx = sx(p.x), by = sy(p.y + ROCKET.fins.y - ROCKET.fins.hh);
          if (age < ROCKET.delay) {
            // the fuse fizzing down
            const q = age / ROCKET.delay;
            const fx = sx(p.x + ROCKET.fuse.x + (ROCKET.fins.hw - ROCKET.fuse.x) * q), fy = sy(p.y + ROCKET.fuse.y + (ROCKET.fins.y - ROCKET.fuse.y) * q);
            for (let i = 0; i < 5; i++) {
              const a = t * 0.9 + i * 1.3;
              g.moveTo(fx, fy).lineTo(fx + Math.cos(a) * 9, fy + Math.sin(a) * 9);
            }
            g.stroke({ width: 2, color: hex(PAL.flameLt), alpha: 0.9, cap: 'round' });
          } else {
            const k = Math.min(1, (age - ROCKET.delay) / 6);
            flame(g, bx, by + 30 * k, -1.4 * k, t, 1);
            if (t % 3 === 0) it.trail.push([p.x, p.y + ROCKET.fins.y, t]);
          }
        }
        it.trail = it.trail.filter((q) => t - q[2] < 60 && t >= q[2]);
        for (const [x, y, t0] of it.trail) {
          const ph = (t - t0) / 60;
          g.circle(sx(x) + Math.sin(t0) * 6 * ph, sy(y) + ph * 10, 7 + ph * 14).fill({ color: hex(PAL.steelLt), alpha: 0.4 * (1 - ph) });
        }
        if (rt.popped && rt.popTick !== undefined && rt.lastPose && t - rt.popTick < 50) {
          // fireworks!
          const q = (t - rt.popTick) / 50;
          const cx = sx(rt.lastPose.x), cy = sy(rt.lastPose.y);
          const cols = [PAL.tomato, PAL.mustard, PAL.teal, '#8E6FC9', PAL.pink];
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2;
            const r = 20 + q * 120, r0 = Math.max(0, r - 28);
            g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 + q * q * 40).lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r + q * q * 40);
            g.stroke({ width: 4 * (1 - q) + 1, color: hex(cols[i % cols.length]), alpha: 1 - q, cap: 'round' });
          }
          if (q < 0.25) g.circle(cx, cy, 40 * (1 - q * 4) + 10).fill({ color: 0xffffff, alpha: 0.8 * (1 - q * 4) });
        }
      }
    }
    // Ropes smouldering where a flame touches them.
    for (const r of sim.ropeViews()) {
      if (r.cut || !r.heat) continue;
      let best: [number, number] = [(r.ax + r.bx) / 2, (r.ay + r.by) / 2], bd = Infinity;
      for (const q of sim.level.parts) {
        if (q.type !== 'candle') continue;
        const [qx, qy] = sim.candleAt(q.id);
        for (let k = 0; k <= 8; k++) {
          const x = r.ax + ((r.bx - r.ax) * k) / 8, y = r.ay + ((r.by - r.ay) * k) / 8;
          const dd = (x - qx) ** 2 + (y - qy - CANDLE.flame) ** 2;
          if (dd < bd) { bd = dd; best = [x, y]; }
        }
      }
      const k = Math.min(1, r.heat / 24);
      g.circle(sx(best[0]), sy(best[1]), 6 + 6 * k).fill({ color: hex(PAL.flame), alpha: 0.5 + 0.3 * Math.sin(t * 0.7) });
      flame(g, sx(best[0]), sy(best[1]) + 4, 0.6 * k + 0.2, t, 5);
    }
  }

  /**
   * Sunbeams: always drawn (while building too), so kids see the light move as they turn a mirror.
   * A soft wide glow with a bright core; lit sun panels glow; magnifiers' hot spots shimmer.
   */
  private drawBeam(editing: boolean) {
    const g = this.beamG;
    g.clear();
    const sim = this.sim, t = sim.tick;
    if (!sim.level.parts.some((p) => p.type === 'sunwindow')) return;
    const bv = sim.beamView();
    for (const [w, col, a] of [[24, PAL.mustardLt, 0.3], [12, PAL.mustard, 0.45], [5, PAL.mustardLt, 1], [2, 0xffffff, 0.9]] as const) {
      for (const L of bv.legs) g.moveTo(sx(L.ax), sy(L.ay)).lineTo(sx(L.bx), sy(L.by));
      g.stroke({ width: w, color: typeof col === 'string' ? hex(col) : col, alpha: a, cap: 'round' });
    }
    // little motes drifting along the beam (it's moving light)
    for (const L of bv.legs) {
      const len = Math.hypot(L.bx - L.ax, L.by - L.ay) * PPM;
      for (let k = 0; k < len / 70; k++) {
        const q = (((t * 2.5 + k * 70) % len) + len) % len / len;
        g.circle(sx(L.ax + (L.bx - L.ax) * q), sy(L.ay + (L.by - L.ay) * q), 2.5).fill({ color: 0xffffff, alpha: 0.8 });
      }
    }
    for (const id of bv.lit) {
      const d = sim.level.parts.find((p) => p.id === id);
      if (d?.type !== 'sunpanel') continue;
      const p = sim.pose(id)!;
      const r = d.rot ?? 0;
      const cx = p.x - Math.sin((r * Math.PI) / 12) * 0.12, cy = p.y + Math.cos((r * Math.PI) / 12) * 0.12;
      g.circle(sx(cx), sy(cy), 34 + Math.sin(t * 0.2) * 3).fill({ color: hex(PAL.mustardLt), alpha: 0.35 });
    }
    for (const s of bv.spots) {
      // the light bent by the lens into a cone that meets at the spot
      const md = sim.level.parts.find((p) => p.id === s.id);
      if (md) {
        const lx = md.x * CELL, ly = md.y * CELL + MAGNIFIER.lens.y;
        const L = Math.hypot(s.x - lx, s.y - ly) || 1, nx = -(s.y - ly) / L * MAGNIFIER.lens.half, ny = (s.x - lx) / L * MAGNIFIER.lens.half;
        g.poly([sx(lx + nx), sy(ly + ny), sx(s.x), sy(s.y), sx(lx - nx), sy(ly - ny)]).fill({ color: hex(PAL.mustardLt), alpha: 0.55 });
      }
      const rt = sim.parts.get(s.id);
      const hotNow = !!rt?.spot && rt.spot.dwell >= MAGNIFIER.dwell;
      const x = sx(s.x), y = sy(s.y), R = MAGNIFIER.spot * PPM;
      if (editing || !hotNow) {
        // where the hot spot will be
        g.circle(x, y, R).fill({ color: hex(PAL.flameLt), alpha: 0.25 });
        for (let k = 0; k < 12; k++) {
          const a0 = (k / 12) * Math.PI * 2;
          g.moveTo(x + Math.cos(a0) * R, y + Math.sin(a0) * R).arc(x, y, R, a0, a0 + 0.3);
        }
        g.stroke({ width: 3, color: hex(PAL.tomato), alpha: 0.7, cap: 'round' });
      } else {
        g.circle(x, y, R * (1.1 + 0.1 * Math.sin(t * 0.6))).fill({ color: hex(PAL.flame), alpha: 0.35 });
        g.circle(x, y, R * 0.45).fill({ color: 0xffffff, alpha: 0.9 });
      }
    }
  }

  /** The tune card: one bubble per note, filled in as each one is played. */
  private drawTune(g: Graphics, d: Extract<PartDef, { type: 'tune' }>, rt: { played?: string[]; done?: boolean }) {
    g.clear();
    const n = d.notes.length, gap = 46;
    const x0 = STAGE_W / 2 - ((n - 1) * gap) / 2, y = 34;
    g.roundRect(x0 - 34, y - 26, (n - 1) * gap + 68, 52, 26).fill({ color: hex(PAL.cream), alpha: 0.9 });
    g.roundRect(x0 - 34, y - 26, (n - 1) * gap + 68, 52, 26).stroke({ width: 3, color: hex(PAL.ink), alpha: 0.6 });
    d.notes.forEach((id, i) => {
      const p = this.sim.level.parts.find((q) => q.id === id);
      const col = p?.type === 'bar' ? BAR_COLOURS[barColour(p.len)][0] : PAL.mustard;
      // (a note can repeat: its i-th bubble fills once it has been played that many times)
      const on = (rt.played ?? []).filter((q) => q === id).length > d.notes.slice(0, i).filter((q) => q === id).length;
      const x = x0 + i * gap;
      g.circle(x, y, 16).fill({ color: hex(on ? col : PAL.paper) });
      g.circle(x, y, 16).stroke({ width: 3, color: hex(col) });
      if (d.ordered && i < n - 1) g.moveTo(x + 19, y).lineTo(x + gap - 19, y).stroke({ width: 2.5, color: hex(PAL.ink), alpha: 0.35 });
      // a little note glyph
      g.circle(x - 3, y + 5, 4.5).fill({ color: hex(on ? PAL.cream : col) });
      g.rect(x + 0.5, y - 9, 2.5, 14).fill({ color: hex(on ? PAL.cream : col) });
    });
    if (rt.done) g.roundRect(x0 - 34, y - 26, (n - 1) * gap + 68, 52, 26).stroke({ width: 4, color: 0x3f8f33 });
  }

  /** Pools of water (see-through, with a moving surface) and the streams pouring from taps. */
  private drawWater(editing: boolean) {
    const g = this.waterG;
    g.clear();
    const t = this.sim.tick;
    for (const d of this.sim.level.parts) {
      if (d.type !== 'water') continue;
      const x0 = sx(d.x * CELL), x1 = sx((d.x + d.w) * CELL), yb = sy(d.y * CELL), yt = sy(this.sim.waterTop(d));
      if (d.fillTo !== undefined && editing) {
        // a tank: how high it can fill
        dashedLine(g, x0 + 4, sy((d.y + d.fillTo) * CELL), x1 - 4, sy((d.y + d.fillTo) * CELL), 10, 8);
        g.stroke({ width: 3, color: hex(PAL.skyDk), alpha: 0.4, cap: 'round' });
      }
      if (yb - yt < 1) continue;
      const wave = (x: number) => yt + Math.sin(x * 0.035 + t * 0.08) * 3 + Math.sin(x * 0.011 - t * 0.05) * 2;
      const top: number[] = [];
      for (let x = x0; x <= x1; x += 12) top.push(x, wave(x));
      top.push(x1, wave(x1));
      g.poly([...top, x1, yb, x0, yb]).fill({ color: hex(PAL.sky), alpha: 0.42 });
      g.rect(x0, yb - (yb - yt) * 0.35, x1 - x0, (yb - yt) * 0.35).fill({ color: hex(PAL.skyDk), alpha: 0.15 });
      g.moveTo(top[0], top[1]);
      for (let i = 2; i < top.length; i += 2) g.lineTo(top[i], top[i + 1]);
      g.stroke({ width: 4, color: hex(PAL.skyDk), alpha: 0.9, cap: 'round', join: 'round' });
      g.moveTo(top[0], top[1] + 5);
      for (let i = 2; i < top.length; i += 2) g.lineTo(top[i], top[i + 1] + 5);
      g.stroke({ width: 2, color: hex(PAL.skyLt), alpha: 0.8 });
      // a few glints that drift along the surface
      for (let k = 0; k < (x1 - x0) / 140; k++) {
        const gx = x0 + (((k * 140 + t * 0.6) % (x1 - x0)) + (x1 - x0)) % (x1 - x0);
        g.moveTo(gx, wave(gx) + 14).lineTo(gx + 16, wave(gx) + 14).stroke({ width: 2.5, color: 0xffffff, alpha: 0.45, cap: 'round' });
      }
    }
    for (const d of this.sim.level.parts) {
      if (d.type !== 'spout') continue;
      const rt = this.sim.parts.get(d.id)!;
      const x = sx(d.x * CELL), y0 = sy(d.y * CELL);
      if (editing || !rt.on) {
        if (editing) {
          // where the water will fall
          dashedLine(g, x, y0 + 6, x, sy(0), 8, 10);
          g.stroke({ width: 3, color: hex(PAL.skyDk), alpha: 0.35, cap: 'round' });
        }
        continue;
      }
      const ramp = Math.min(1, (this.sim.tick - (rt.onTick ?? 0)) / SPOUT.spinUp);
      // the stream ends where it lands, or at the water's surface
      let yEnd = rt.streamEnd ?? 0;
      for (const w of this.sim.level.parts) {
        if (w.type === 'water' && d.x >= w.x && d.x <= w.x + w.w) yEnd = Math.max(yEnd, this.sim.waterTop(w));
      }
      const y1 = sy(Math.min(yEnd, d.y * CELL));
      const half = 7 * ramp;
      g.rect(x - half, y0, 2 * half, y1 - y0).fill({ color: hex(PAL.sky), alpha: 0.8 });
      g.rect(x - half * 0.3, y0, half * 0.6, y1 - y0).fill({ color: hex(PAL.skyLt), alpha: 0.8 });
      for (let yy = y0 + ((t * 9) % 30); yy < y1 - 6; yy += 30) g.moveTo(x - half + 2, yy).lineTo(x - half + 2, yy + 10);
      g.stroke({ width: 2, color: 0xffffff, alpha: 0.7, cap: 'round' });
      // splash where it lands
      for (let k = 0; k < 4; k++) {
        const ph = ((t * 0.12 + k * 0.25) % 1);
        const dx = (k % 2 ? 1 : -1) * (6 + ph * 22), dy = -Math.sin(ph * Math.PI) * 16;
        g.circle(x + dx, y1 + dy - 2, 3.2 * (1 - ph) + 1).fill({ color: hex(PAL.sky), alpha: ramp * (1 - ph) });
      }
    }
    // Water in pails: a level that rises as it fills (it stays level when the pail swings).
    for (const d of this.sim.level.parts) {
      if (d.type !== 'pail') continue;
      const rt = this.sim.parts.get(d.id)!;
      const w = rt.water ?? 0;
      if (rt.popped || w <= 0) continue;
      const p = this.sim.pose(d.id)!;
      const c = Math.cos(p.a), s = Math.sin(p.a);
      const P = (lx: number, ly: number) => [sx(p.x + c * lx - s * ly), sy(p.y + s * lx + c * ly)];
      const h = PAIL.t + (w / PAIL.full) * (PAIL.wall - PAIL.t - 0.04);
      const iw = PAIL.inner - 0.005;
      const wob = Math.sin(t * 0.25 + d.x) * 0.012;
      const pts = [...P(-iw, PAIL.t - 0.01), ...P(iw, PAIL.t - 0.01), ...P(iw, h - wob), ...P(-iw, h + wob)];
      g.poly(pts).fill({ color: hex(PAL.sky), alpha: 0.75 });
      const [ax, ay] = P(-iw, h + wob), [bx, by] = P(iw, h - wob);
      g.moveTo(ax, ay).lineTo(bx, by).stroke({ width: 3, color: hex(PAL.skyDk), alpha: 0.9, cap: 'round' });
      g.moveTo(ax + 6, ay + 5).lineTo(ax + (bx - ax) * 0.4, ay + (by - ay) * 0.4 + 5).stroke({ width: 2, color: 0xffffff, alpha: 0.6, cap: 'round' });
    }
    // Splashes (a pail tipping over): a burst of drops falling out of the splash box.
    for (const sp of this.sim.splashViews()) {
      const age = t - sp.tick;
      const q = age / 30;
      const cx = (sp.x0 + sp.x1) / 2, top = sp.y1;
      for (let k = 0; k < 14; k++) {
        const vx = ((k % 7) - 3) * 0.26, vy = 1.4 + (k % 3) * 0.5;
        const tt = age / 60;
        const x = cx + vx * tt * 2.2, y = top - 0.15 + vy * tt - 5 * tt * tt;
        g.circle(sx(x), sy(y), (5 - (k % 3)) * (1 - q * 0.5)).fill({ color: hex(PAL.sky), alpha: 0.85 * (1 - q) });
      }
      g.ellipse(sx(cx), sy(sp.y0) - 4, 40 + q * 50, 8 + q * 4).fill({ color: hex(PAL.sky), alpha: 0.35 * (1 - q) });
    }
  }

  private drawRopes() {
    const g = this.ropeG, w = this.wireG;
    g.clear();
    w.clear();
    const stroke = () => {
      g.stroke({ width: 6.5, color: hex(PAL.ink), cap: 'round', join: 'round' });
    };
    let chain = false;
    const ropePath = (fn: () => void) => {
      fn();
      stroke();
      fn();
      if (chain) g.stroke({ width: 3.2, color: hex(PAL.steel), cap: 'butt', join: 'round' });
      else g.stroke({ width: 3.2, color: hex('#C9955A'), cap: 'round', join: 'round' });
    };
    for (const r of this.sim.ropeViews()) {
      const lk = this.sim.level.links.find((l) => l.id === r.id);
      chain = lk?.type === 'rope' && !!lk.chain;
      const sc = this.scissors.get(r.id);
      const ax = sx(r.ax), ay = sy(r.ay), bx = sx(r.bx), by = sy(r.by);
      const [mx, my] = this.snipAt.get(r.id)!;
      if (r.popped) {
        // The balloon burst: its string just hangs from the other end.
        const t = Math.min(1, (this.sim.tick - (r.cutTick ?? 0)) / 18);
        const link = this.sim.level.links.find((l) => l.id === r.id);
        const bIsBalloon = link?.type === 'rope' && this.sim.parts.get(link.b)?.popped;
        const [fx, fy] = bIsBalloon ? [ax, ay] : [bx, by];
        ropePath(() => g.moveTo(fx, fy).quadraticCurveTo(fx + 6, fy + 20, fx + 2, fy + 34 * t + 6));
        continue;
      }
      if (r.burnt || (!sc && r.cut)) {
        // Burned through: two singed ends dangle.
        const t = Math.min(1, (this.sim.tick - (r.cutTick ?? 0)) / 18);
        const ease = 1 - (1 - t) * (1 - t);
        ropePath(() => g.moveTo(ax, ay).quadraticCurveTo(ax + (mx - ax) * 0.3, ay + 30 * ease, ax + (mx - ax) * (1 - 0.7 * ease), ay + (my - ay) * (1 - 0.7 * ease) + 40 * ease));
        ropePath(() => g.moveTo(bx, by).quadraticCurveTo(bx + (mx - bx) * 0.3, by - 10 * ease, bx + (mx - bx) * (1 - 0.8 * ease), by + (my - by) * (1 - 0.8 * ease) + 18 * ease));
        if (sc) sc.visible = false;
        continue;
      }
      if (!sc) {
        const len = Math.hypot(r.bx - r.ax, r.by - r.ay);
        const sag = Math.max(0, r.maxLen - len) * PPM * 0.7;
        ropePath(() => g.moveTo(ax, ay).quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by));
        continue;
      }
      if (r.cut) {
        // Two ends recoil and dangle after the snip.
        const t = Math.min(1, (this.sim.tick - (r.cutTick ?? 0)) / 18);
        const ease = 1 - (1 - t) * (1 - t);
        ropePath(() => g.moveTo(ax, ay).quadraticCurveTo(ax + (mx - ax) * 0.3, ay + 30 * ease, ax + (mx - ax) * (1 - 0.7 * ease), ay + (my - ay) * (1 - 0.7 * ease) + 40 * ease));
        ropePath(() => g.moveTo(bx, by).quadraticCurveTo(bx + (mx - bx) * 0.3, by - 10 * ease, bx + (mx - bx) * (1 - 0.8 * ease), by + (my - by) * (1 - 0.8 * ease) + 18 * ease));
        setTex(sc, 'scissors:closed');
        sc.position.set(mx, my);
        sc.alpha = Math.max(0, 1 - Math.max(0, this.sim.tick - (r.cutTick ?? 0) - 30) / 30);
      } else {
        const len = Math.hypot(r.bx - r.ax, r.by - r.ay);
        const sag = Math.max(0, r.maxLen - len) * PPM * 0.7;
        ropePath(() => g.moveTo(ax, ay).quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by));
        setTex(sc, 'scissors:open');
        sc.position.set(mx, my + sag / 2);
        sc.alpha = 1;
        sc.rotation = Math.atan2(by - ay, bx - ax) + Math.PI / 2;
      }
      // wire from whatever triggers the snip
      const link = this.sim.level.links.find((l) => l.id === r.id);
      if (link?.type === 'rope' && link.cutBy) this.signal(link.cutBy, -1, mx - 14, my, 0.75);
    }
    // Wires from a trigger to the fan or tap it switches on, the trapdoor it opens, the hamster it wakes.
    for (const d of this.sim.level.parts) {
      if ((d.type === 'fan' || d.type === 'spout') && d.startBy) {
        const x1 = d.type === 'fan' ? sx(d.x * CELL) - d.dir * 26 : sx(d.x * CELL + SPOUT.pipe.x2), y1 = d.type === 'fan' ? sy(d.y * CELL + 0.06) : sy(d.y * CELL + SPOUT.pipe.y);
        this.signal(d.startBy, 1, x1, y1, this.sim.parts.get(d.id)?.on ? 0.35 : 0.75);
      } else if (d.type === 'flapdoor' && d.openBy) {
        this.signal(d.openBy, 1, sx(d.x * CELL), sy(d.y * CELL), this.sim.parts.get(d.id)?.opened ? 0.35 : 0.75);
      } else if (d.type === 'hamster') {
        // a bowl wakes its hamster without a wire (it's the snack); anything else gets one
        const srcs = (typeof d.wakeBy === 'string' ? [d.wakeBy] : d.wakeBy).filter((id) => this.sim.parts.get(id)?.def.type !== 'bowl');
        if (srcs.length) this.signal(srcs, 1, sx(d.x * CELL), sy(d.y * CELL - HAMSTER.wheelR), this.sim.parts.get(d.id)?.awake ? 0.35 : 0.75);
      }
    }
    // Electric wires: battery → each switch → the device. Yellow and fizzing while current flows.
    for (const l of this.sim.level.links) {
      if (l.type !== 'wire') continue;
      const ids = [l.from, ...(l.via ?? []), l.to];
      const pts = ids.map((id) => this.sim.level.parts.find((q) => q.id === id)).filter(Boolean).map((q) => wireEnd(q!));
      if (pts.length < 2) continue;
      const on = !!this.sim.parts.get(l.to)?.powered;
      const path = () => {
        w.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) w.lineTo(pts[i][0], pts[i - 1][1]).lineTo(pts[i][0], pts[i][1]);
      };
      path();
      w.stroke({ width: 7, color: hex(PAL.ink), alpha: 0.8, cap: 'round', join: 'round' });
      path();
      w.stroke({ width: 3.5, color: hex(on ? PAL.mustardLt : PAL.navyLt), cap: 'round', join: 'round' });
      if (on) {
        // little sparks running along the wire
        let total = 0;
        const segs: [number, number, number, number][] = [];
        for (let i = 1; i < pts.length; i++) {
          segs.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i - 1][1]], [pts[i][0], pts[i - 1][1], pts[i][0], pts[i][1]]);
        }
        for (const sg of segs) total += Math.abs(sg[2] - sg[0]) + Math.abs(sg[3] - sg[1]);
        for (let k = 0; k < total / 60; k++) {
          let d = ((this.sim.tick * 4 + k * 60) % total + total) % total;
          for (const [x0, y0, x1, y1] of segs) {
            const L = Math.abs(x1 - x0) + Math.abs(y1 - y0);
            if (d <= L && L > 0) {
              const t = d / L;
              w.circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 4).fill({ color: 0xffffff, alpha: 0.9 });
              break;
            }
            d -= L;
          }
        }
      }
    }
    for (const p of this.sim.pulleyViews()) {
      const cx = (p.ga[0] + p.gb[0]) / 2, cy = p.ga[1];
      ropePath(() => {
        g.moveTo(sx(p.a[0]), sy(p.a[1])).lineTo(sx(p.ga[0]), sy(p.ga[1]));
        g.arc(sx(cx), sy(cy), ((p.gb[0] - p.ga[0]) / 2) * PPM, Math.PI, 0);
        g.lineTo(sx(p.b[0]), sy(p.b[1]));
      });
    }
  }

  /**
   * A dashed red signal wire from each trigger source to (x1, y1): up (or down) from the source,
   * then across. side: which side of a button it leaves from. Sources still in the parts box: none.
   */
  private signal(t: Trigger, side: number, x1: number, y1: number, alpha: number) {
    const w = this.wireG;
    for (const id of typeof t === 'string' ? [t] : t) {
      const rt = this.sim.parts.get(id);
      if (!rt) continue;
      const d = rt.def;
      let x0 = sx(d.x * CELL), y0 = sy(d.y * CELL);
      if (d.type === 'button') {
        x0 += side * 30;
        y0 = sy(d.y * CELL + 0.08);
      } else if (d.type === 'bowl') y0 = sy(d.y * CELL + 0.1);
      else if (d.type === 'drum' || d.type === 'bulb') y0 = sy(d.y * CELL + 0.2);
      else if (d.type === 'pail' && !rt.popped) {
        const p = this.sim.pose(id)!;
        x0 = sx(p.x);
        y0 = sy(p.y + 0.25);
      }
      dashedLine(w, x0, y0, x0, y1, 10, 7);
      dashedLine(w, x0, y1, x1, y1, 10, 7);
    }
    w.stroke({ width: 3, color: hex(PAL.tomato), alpha, cap: 'round' });
  }

  private drawSelection(selected: string | null, editing: boolean, blocked: string | null) {
    const g = this.selG;
    g.clear();
    if (!editing) return;
    for (const d of this.sim.level.parts) {
      if (!('movable' in d) || !d.movable) continue;
      const b = partBoundsPx(d);
      const sel = d.id === selected;
      if (this.ghost === d.id) continue;
      const col = blocked === d.id ? '#D62F2F' : sel ? PAL.tomato : PAL.teal;
      dashedRect(g, b.x - 10, b.y - 10, b.w + 20, b.h + 20, 10, 7);
      g.stroke({ width: sel ? 4 : 3, color: hex(col), alpha: sel ? 1 : 0.7, cap: 'round' });
    }
  }

  private drawDebug() {
    const g = this.debugG;
    g.clear();
    if (!this.debug) return;
    // Live collision shapes from the physics state.
    for (const d of this.sim.level.parts) {
      for (const p of livePrims(this.sim, d)) drawPrimOutline(g, p);
    }
    g.stroke({ width: 1.5, color: 0xff00cc });
  }
}

// ---------- helpers ----------

const m = (v: number) => v * PPM;

function beltR(d: PartDef): number {
  if (d.type === 'hamster') return HAMSTER.hubR;
  if (d.type === 'conveyor') return CONVEYOR.r;
  if (d.type === 'waterwheel') return WATERWHEEL.hubR;
  if (d.type === 'motor') return MOTOR.pulleyR;
  if (d.type === 'pinwheel') return PINWHEEL.hubR;
  return 0.25;
}

/** A licking flame with its base at (x, y). size < 0 points it down (rocket exhaust). */
function flame(g: Graphics, x: number, y: number, size: number, t: number, seed: number) {
  if (Math.abs(size) < 0.05) return;
  const s = size, f = 1 + Math.sin(t * 0.55 + seed * 1.7) * 0.12 + Math.sin(t * 1.3 + seed) * 0.06;
  const h = 26 * s * f, w = 9 * Math.abs(s), lean = Math.sin(t * 0.3 + seed) * 3 * Math.abs(s);
  const shape = (k: number) => {
    g.moveTo(x - w * k, y).bezierCurveTo(x - w * k * 1.1, y - h * k * 0.5, x + lean - w * 0.2 * k, y - h * k * 0.75, x + lean, y - h * k)
      .bezierCurveTo(x + lean + w * 0.3 * k, y - h * k * 0.7, x + w * k * 1.1, y - h * k * 0.45, x + w * k, y)
      .quadraticCurveTo(x, y + w * k * 0.7 * Math.sign(s), x - w * k, y);
  };
  shape(1);
  g.fill({ color: hex(PAL.flame), alpha: 0.95 });
  shape(0.55);
  g.fill({ color: hex(PAL.flameLt), alpha: 0.95 });
}

/** Burning things char (go dark) and fade as they burn up. */
function burnTint(it: Item, rt: { fireTick?: number }, life: number, tick: number) {
  if (!it.main) return;
  if (rt.fireTick === undefined) { it.main.tint = 0xffffff; it.main.alpha = 1; return; }
  const q = Math.min(1, (tick - rt.fireTick) / life);
  const c = Math.round(255 - q * 175);
  it.main.tint = (c << 16) | (Math.round(c * 0.92) << 8) | Math.round(c * 0.85);
  it.main.alpha = q > 0.7 ? 1 - (q - 0.7) / 0.35 : 1;
}

/** Paper and logs: char comes from the creeping fire (drawn in drawFire); the whole thing fades once it has all burned. */
function stripTint(it: Item, rt: { fireTick?: number; front?: { full?: number } }, life: number, tick: number) {
  if (!it.main) return;
  if (rt.fireTick === undefined) { it.main.tint = 0xffffff; it.main.alpha = 1; return; }
  const full = rt.front?.full;
  const q = full === undefined ? 0 : Math.min(1, (tick - full) / life);
  const c = Math.round(235 - q * 155);
  it.main.tint = (c << 16) | (Math.round(c * 0.92) << 8) | Math.round(c * 0.85);
  it.main.alpha = q > 0.6 ? Math.max(0, 1 - (q - 0.6) / 0.4) : 1;
}

/** Where a loose part is now, in cells (for bounds). */
function posCells(sim: Sim, id: string): { x: number; y: number } {
  const p = sim.pose(id);
  return p ? { x: p.x / CELL, y: p.y / CELL } : { x: 0, y: 0 };
}

/**
 * The sand in a sand timer (its frame and glass are the sprite). It holds secs/8 of a full top bulb;
 * q = how much has run through (0..1); a thin stream falls while it runs.
 */
function drawSand(g: Graphics, secs: number, q: number, running: boolean, tick: number) {
  g.clear();
  const T = TIMER;
  const A = Math.max(0.15, Math.min(1, secs / 8));
  const gw = m(T.glassHw) - 3, yw = -m(T.h / 2), H = m(T.h / 2 - T.cap) - 3;
  const col = 0xe8c06a, dk = 0xc99a3c;
  // top bulb: a funnel that narrows to the waist; the sand sits in its bottom
  const top = A * (1 - q);
  if (top > 0.01) {
    const h = H * Math.sqrt(top); // (a funnel's sand level rises slower as it widens)
    const w = gw * (h / H);
    g.poly([-w, yw - h, w, yw - h, 1.5, yw - 2, -1.5, yw - 2]).fill(col);
    g.moveTo(-w, yw - h).lineTo(w, yw - h).stroke({ width: 1.5, color: dk });
  }
  // bottom bulb: a pile growing up from the foot
  const bot = A * q;
  if (bot > 0.01) {
    const h = H * bot * 0.85, yb = -m(T.cap) - 1;
    g.poly([-gw, yb, gw, yb, gw * 0.25, yb - h, -gw * 0.25, yb - h]).fill(col);
    g.moveTo(-gw * 0.25, yb - h).lineTo(gw * 0.25, yb - h).stroke({ width: 1.5, color: dk });
  }
  if (running && top > 0.01) {
    g.moveTo(0, yw - 2).lineTo(0, -m(T.cap) - 2 - H * bot * 0.85).stroke({ width: 2, color: col });
    const yy = yw + ((tick * 3) % Math.max(4, H - H * bot * 0.85));
    g.circle(0.5, yy, 1.5).fill(dk);
  }
}

function drawTreads(g: Graphics, lenM: number, dist: number) {
  g.clear();
  const x2 = (lenM - 2 * CONVEYOR.r) * PPM;
  const r = CONVEYOR.r * PPM - 4;
  const pitch = 22;
  // Treads move along the top to the right and back along the bottom.
  const off = ((dist * PPM) % pitch + pitch) % pitch;
  for (let x = m(CONVEYOR.rollerR) + 4 + off; x < x2 - m(CONVEYOR.rollerR) - 4; x += pitch) {
    g.moveTo(x, -r + 1).lineTo(x + 8, -r + 1);
  }
  for (let x = x2 - m(CONVEYOR.rollerR) - 12 - off; x > m(CONVEYOR.rollerR) + 4; x -= pitch) {
    g.moveTo(x, r - 1).lineTo(x + 8, r - 1);
  }
  g.stroke({ width: 3, color: hex(PAL.mustard), cap: 'round' });
}

/** Where a wire plugs into a part (screen px). */
function wireEnd(d: PartDef): [number, number] {
  const x = sx(d.x * CELL), y = sy(d.y * CELL);
  switch (d.type) {
    case 'battery': return [x + m(BATTERY.nub.x), y - m(BATTERY.nub.y)];
    case 'bulb': return [x, y - 4];
    case 'motor': return [x - m(MOTOR.housing.hw) + 6, y + m(MOTOR.housing.hh) - 6];
    case 'magnet': return [x, y + m(MAGNET.core.hh) - 4];
    case 'socket': return [x, y - 4];
    case 'button': return [x - 30, y - 6];
    default: return [x, y];
  }
}

function dashedLine(g: Graphics, x0: number, y0: number, x1: number, y1: number, dash: number, gap: number) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 1) return;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  for (let t = 0; t < L; t += dash + gap) {
    const e = Math.min(L, t + dash);
    g.moveTo(x0 + ux * t, y0 + uy * t).lineTo(x0 + ux * e, y0 + uy * e);
  }
}

function dashedRect(g: Graphics, x: number, y: number, w: number, h: number, dash: number, gap: number) {
  dashedLine(g, x, y, x + w, y, dash, gap);
  dashedLine(g, x + w, y, x + w, y + h, dash, gap);
  dashedLine(g, x + w, y + h, x, y + h, dash, gap);
  dashedLine(g, x, y + h, x, y, dash, gap);
}

/** Screen-space bounding box of a part's solid shapes at its start position. */
export function partBoundsPx(d: PartDef) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of partPrims(d)) {
    const pts: [number, number, number][] = p.k === 'circle' ? [[p.x, p.y, p.r]]
      : p.k === 'capsule' ? [[p.x1, p.y1, p.r], [p.x2, p.y2, p.r]]
      : rboxCorners(p).map(([a, b]) => [a, b, 0]);
    for (const [x, y, r] of pts) {
      x0 = Math.min(x0, sx(x - r)); x1 = Math.max(x1, sx(x + r));
      y0 = Math.min(y0, sy(y + r)); y1 = Math.max(y1, sy(y - r));
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function rboxCorners(p: Extract<Prim, { k: 'rbox' }>): [number, number][] {
  const c = p.q ? p.q[0] : 1, s = p.q ? p.q[1] : 0;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [p.x + c * u * p.hw - s * v * p.hh, p.y + s * u * p.hw + c * v * p.hh]);
}

function shiftPrim(p: Prim, dx: number, dy: number): Prim {
  if (p.k === 'capsule') return { ...p, x1: p.x1 + dx, y1: p.y1 + dy, x2: p.x2 + dx, y2: p.y2 + dy };
  return { ...p, x: p.x + dx, y: p.y + dy };
}

/** Solid shapes where the physics has them right now (moving parts follow their bodies). */
function livePrims(sim: Sim, d: PartDef): Prim[] {
  const rt = sim.parts.get(d.id);
  if (!rt || d.type === 'goal' || d.type === 'water' || d.type === 'tune' || rt.popped) return [];
  const at = (body: unknown, local: Prim[]) => {
    const p = sim.poseOf(body);
    const c = Math.cos(p.a), s = Math.sin(p.a);
    const tf = (x: number, y: number): [number, number] => [p.x + c * x - s * y, p.y + s * x + c * y];
    return local.map((q): Prim => {
      if (q.k === 'circle') { const [x, y] = tf(q.x, q.y); return { ...q, x, y }; }
      if (q.k === 'capsule') { const [x1, y1] = tf(q.x1, q.y1); const [x2, y2] = tf(q.x2, q.y2); return { ...q, x1, y1, x2, y2 }; }
      const [x, y] = tf(q.x, q.y);
      const qc = q.q ? q.q[0] : 1, qs = q.q ? q.q[1] : 0;
      return { ...q, x, y, q: [c * qc - s * qs, s * qc + c * qs] };
    });
  };
  if (d.type === 'flipflap') return [...partPrims(d).slice(0, 2), ...at(rt.leaf, flipflapBoardShape())];
  if (d.type === 'spring') return [...partPrims(d).slice(0, 1), ...at(rt.plate, springPlateShape())];
  if (d.type === 'mouse') return at(rt.body, mouseShape(rt.facing ?? 1).map((q) => shiftPrim(q, 0, -MOUSE.cy)));
  if (d.type === 'candle' && rt.mount) {
    const [cx, cy] = sim.candleAt(d.id);
    return partPrims(d).map((q) => shiftPrim(q, cx - d.x * CELL, cy - d.y * CELL));
  }
  if (d.type === 'seesaw') return [...partPrims(d).slice(0, 3), ...at(rt.beam, seesawBeamShape(d.len * CELL, d.pivot * CELL))];
  if (d.type === 'dominoes') return rt.bodies!.flatMap((b: unknown) => at(b, dominoShape()));
  if (d.type === 'balloon') return at(rt.body, balloonShape());
  if (d.type === 'minecart') return [...at(rt.body, minecartShape()), ...rt.bodies!.flatMap((b: unknown) => at(b, [{ k: 'circle', x: 0, y: 0, r: MINECART.wheel.r }]))];
  if (d.type === 'cart') { const [deck, , , mast, sail] = cartShape(); return [...at(rt.body, [deck, mast, sail]), ...rt.bodies!.flatMap((b: unknown) => at(b, [{ k: 'circle', x: 0, y: 0, r: CART.wheel.r }]))]; }
  if (d.type === 'pin' || d.type === 'fan' || d.type === 'spout' || d.type === 'bell' || d.type === 'drum' || d.type === 'bar' || d.type === 'battery' || d.type === 'bulb' || d.type === 'magnet' || d.type === 'socket' || d.type === 'motor' || d.type === 'tree' || d.type === 'mushroom' || d.type === 'candle' || d.type === 'vent' || d.type === 'pinwheel' || d.type === 'paper' || d.type === 'log') return partPrims(d);
  if (d.type === 'pot') return [...partPrims(d).slice(0, 1), ...at(rt.head, potHeadShape())];
  if (d.type === 'winch' || d.type === 'timer' || d.type === 'sunwindow' || d.type === 'mirror' || d.type === 'sunpanel' || d.type === 'magnifier') return partPrims(d);
  if (d.type === 'flapdoor') return [...partPrims(d).slice(0, 1), ...at(rt.panel, flapdoorPanelShape(d.len * CELL))];
  if (d.type === 'waterwheel') return [...partPrims(d).slice(0, 3), ...at(rt.rotor, waterwheelShape())];
  const start = partPrims(d);
  const body = d.type === 'gear' ? rt.rotor : rt.body;
  if (!body || ['plank', 'bowl', 'hook', 'pulley', 'conveyor', 'hamster', 'button'].includes(d.type)) {
    if (d.type === 'button') {
      // move the cap prim to the live plunger position
      const capY = sim.poseOf(rt.cap).y - (d.y * CELL + (d.heavy ? HEAVY : BUTTON).cap.y);
      return start.map((p, i) => (i === 1 && p.k === 'rbox' ? { ...p, y: p.y + capY } : p));
    }
    return start;
  }
  const p = sim.poseOf(body);
  const ox = d.x * CELL, oy = d.y * CELL;
  const c = Math.cos(p.a), s = Math.sin(p.a);
  const tf = (x: number, y: number): [number, number] => [p.x + c * (x - ox) - s * (y - oy), p.y + s * (x - ox) + c * (y - oy)];
  return start.map((q) => {
    if (q.k === 'circle') { const [x, y] = tf(q.x, q.y); return { ...q, x, y }; }
    if (q.k === 'capsule') { const [x1, y1] = tf(q.x1, q.y1); const [x2, y2] = tf(q.x2, q.y2); return { ...q, x1, y1, x2, y2 }; }
    const [x, y] = tf(q.x, q.y);
    const qc = q.q ? q.q[0] : 1, qs = q.q ? q.q[1] : 0;
    return { ...q, x, y, q: [c * qc - s * qs, s * qc + c * qs] as [number, number] };
  });
}

function drawPrimOutline(g: Graphics, p: Prim) {
  if (p.k === 'circle') g.circle(sx(p.x), sy(p.y), p.r * PPM);
  else if (p.k === 'capsule') {
    const ang = Math.atan2(-(p.y2 - p.y1), p.x2 - p.x1);
    const nx = Math.sin(ang) * p.r * PPM, ny = -Math.cos(ang) * p.r * PPM;
    g.moveTo(sx(p.x1) + nx, sy(p.y1) + ny).lineTo(sx(p.x2) + nx, sy(p.y2) + ny);
    g.arc(sx(p.x2), sy(p.y2), p.r * PPM, ang - Math.PI / 2, ang + Math.PI / 2);
    g.lineTo(sx(p.x1) - nx, sy(p.y1) - ny);
    g.arc(sx(p.x1), sy(p.y1), p.r * PPM, ang + Math.PI / 2, ang + (3 * Math.PI) / 2);
    g.closePath();
  } else {
    const pts = rboxCorners(p).flatMap(([x, y]) => [sx(x), sy(y)]);
    g.poly(pts, true);
  }
}
