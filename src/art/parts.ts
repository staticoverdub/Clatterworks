// Clatterworks part art, as SVG strings.
//
// How every drawing is built:
//   1. INK: the part's exact collision shapes (from geometry.ts) filled in ink. This is the
//      outline, so the outer edge of the ink IS the collision boundary, by construction.
//   2. BODY: the same shapes shrunk by the outline width, filled with the part's colour.
//   3. DETAIL: hand-drawn shading, grain, bolts, faces… always inside the body.
// tools/art-check.mjs rasterises each drawing and verifies the silhouette against the physics.
//
// Units: 1 SVG unit = 1 px at 96 px per metre, y down, origin = the part's physics origin.

import {
  BALLS, BALLOON, BOWL, BUTTON, CONVEYOR, CRATE, DOMINO, FAN, GEAR, HAMSTER, HOOK, PIN, PLANK, PULLEY, SEESAW, WEIGHT,
  balloonShape, dominoShape, fanShape, pinShape, seesawBeamShape, seesawFrameShape, bowlShape, buttonBaseShape, buttonCapShape, conveyorShape, crateShape, gearShape,
  hamsterStandShape, hamsterWheelShape, hookShape, plankShape, pulleyShape, weightShape,
  BLOCK, KEG, MINECART, blockShape, kegShape, minecartShape, type BlockKind,
  PLANE, PINWHEEL, VENT, CART, CANDLE, PAPER, LOG, ROCKET, planeShape, pinwheelShape, ventShape, cartShape, candleShape, paperShape, logShape, rocketShape,
  MUSHROOM, LEAF, TREE, APPLE, POT, mushroomShape, leafShape, treeShape, appleShape, potShape, potHeadShape,
  BATTERY, BULB, MOTOR, MAGNET, SOCKET, batteryShape, bulbShape, motorShape, magnetShape, socketShape,
  BELL, DRUM, BAR, bellShape, drumShape, barShape,
  DUCK, RAFT, SPOUT, WATERWHEEL, raftShape, duckShape, spoutShape, waterwheelShape, waterwheelStandShape,
  HEAVY, FLAPDOOR, WINCH, PAIL, PULLEY_BIG, flapdoorPinShape, flapdoorPanelShape, winchShape, pailShape,
  FLIPFLAP, SPRING, MOUSE, flipflapFrameShape, flipflapBoardShape, springHousingShape, springPlateShape, mouseShape,
  TIMER, WBALLOON, SUNWINDOW, MIRROR, SUNPANEL, MAGNIFIER, LANTERN,
  timerShape, waterballoonShape, sunwindowShape, mirrorShape, sunpanelShape, magnifierStandShape, magnifierLensShape, lanternShape,
  type BallKind, type Prim,
} from '../sim/geometry.ts';

export const PPM = 96;
const m = (v: number) => +(v * PPM).toFixed(3);

export const PAL = {
  ink: '#2B2420',
  paper: '#FFF4E0',
  cream: '#FFFBF2',
  tomato: '#E8553D', tomatoDk: '#B83A28', tomatoLt: '#FF8A6E',
  mustard: '#F2B33D', mustardDk: '#C98A1C', mustardLt: '#FFD77A',
  teal: '#5B8C85', tealDk: '#3F6B65', tealLt: '#8DBDB5',
  wood: '#D9A25B', woodDk: '#A8743A', woodLt: '#EBC283',
  sky: '#8EC5D6', skyDk: '#5E9DB3', skyLt: '#CFE8F0',
  iron: '#55606E', ironDk: '#3B4450', ironLt: '#7E8A99',
  steel: '#9AA0A8', steelDk: '#6B7077', steelLt: '#C9CDD2',
  navy: '#2F3A5C', navyDk: '#1E2640', navyLt: '#56669A',
  ginger: '#E9A15A', gingerDk: '#C27A35', pink: '#F7C7B5', pinkDk: '#E39A86',
  rubber: '#4A4440', rubberLt: '#635B55',
  leaf: '#6FAE4E', leafDk: '#4E8A35', leafLt: '#9FD27E',
  bark: '#8C5A34', barkDk: '#6A4024', barkLt: '#B07C4E',
  clay: '#D07A4A', clayDk: '#A85A30', clayLt: '#EBA07A',
  flame: '#FF9A2E', flameLt: '#FFE27A', char: '#3A2E28',
};

export interface Art {
  svg: string; // full <svg> document
  box: { x: number; y: number; w: number; h: number }; // viewBox in px
}

// ---------- low-level helpers ----------

type Px = { k: 'circle'; x: number; y: number; r: number }
  | { k: 'rbox'; x: number; y: number; hw: number; hh: number; r: number; deg: number }
  | { k: 'capsule'; x1: number; y1: number; x2: number; y2: number; r: number };

/** Physics prim (metres, y up) → drawing prim (px, y down). */
function px(p: Prim): Px {
  if (p.k === 'circle') return { k: 'circle', x: m(p.x), y: -m(p.y), r: m(p.r) };
  if (p.k === 'capsule') return { k: 'capsule', x1: m(p.x1), y1: -m(p.y1), x2: m(p.x2), y2: -m(p.y2), r: m(p.r) };
  const deg = p.q ? -(Math.atan2(p.q[1], p.q[0]) * 180) / Math.PI : 0; // drawing only
  return { k: 'rbox', x: m(p.x), y: -m(p.y), hw: m(p.hw), hh: m(p.hh), r: m(p.r), deg };
}

/** Shrink a prim by w on every side (for the coloured body inside the ink outline). */
function inset(p: Px, w: number): Px | null {
  if (p.k === 'circle') return p.r > w ? { ...p, r: p.r - w } : null;
  if (p.k === 'capsule') return p.r > w ? { ...p, r: p.r - w } : null;
  if (p.hw <= w || p.hh <= w) return null;
  return { ...p, hw: p.hw - w, hh: p.hh - w, r: Math.max(0, p.r - w) };
}

function el(p: Px, fill: string, extra = ''): string {
  if (p.k === 'circle') return `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${fill}" ${extra}/>`;
  if (p.k === 'capsule') return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${fill}" stroke-width="${2 * p.r}" stroke-linecap="round" ${extra}/>`;
  const t = p.deg ? ` transform="rotate(${p.deg.toFixed(3)} ${p.x} ${p.y})"` : '';
  return `<rect x="${p.x - p.hw}" y="${p.y - p.hh}" width="${2 * p.hw}" height="${2 * p.hh}" rx="${p.r}"${t} fill="${fill}" ${extra}/>`;
}

/** Ink silhouette of all prims, then their insets in colour. */
function base(prims: Prim[], fill: string, w = 4): string {
  const P = prims.map(px);
  const ink = P.map((p) => el(p, PAL.ink)).join('');
  const body = P.map((p) => inset(p, w)).filter(Boolean).map((p) => el(p!, fill)).join('');
  return ink + body;
}

function bounds(prims: Prim[], pad = 2) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of prims.map(px)) {
    let bx0, by0, bx1, by1;
    if (p.k === 'circle') [bx0, by0, bx1, by1] = [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r];
    else if (p.k === 'capsule') [bx0, by0, bx1, by1] = [Math.min(p.x1, p.x2) - p.r, Math.min(p.y1, p.y2) - p.r, Math.max(p.x1, p.x2) + p.r, Math.max(p.y1, p.y2) + p.r];
    else {
      const e = Math.hypot(p.hw, p.hh); // generous for rotated boxes
      const ex = p.deg ? e : p.hw, ey = p.deg ? e : p.hh;
      [bx0, by0, bx1, by1] = [p.x - ex, p.y - ey, p.x + ex, p.y + ey];
    }
    x0 = Math.min(x0, bx0); y0 = Math.min(y0, by0); x1 = Math.max(x1, bx1); y1 = Math.max(y1, by1);
  }
  return { x: Math.floor(x0 - pad), y: Math.floor(y0 - pad), w: Math.ceil(x1 - x0 + 2 * pad) + 1, h: Math.ceil(y1 - y0 + 2 * pad) + 1 };
}

function doc(box: Art['box'], body: string, clipId?: string, clip?: string): Art {
  const defs = clipId ? `<defs><clipPath id="${clipId}">${clip}</clipPath></defs>` : '';
  return {
    box,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" width="${box.w}" height="${box.h}">${defs}${body}</svg>`,
  };
}

const clipOf = (prims: Prim[], w = 4) => prims.map(px).map((p) => inset(p, w)).filter(Boolean).map((p) => el(p!, '#000')).join('');

// ---------- balls ----------

export function ballArt(kind: BallKind): Art {
  const r = m(BALLS[kind].r);
  const prims: Prim[] = [{ k: 'circle', x: 0, y: 0, r: BALLS[kind].r }];
  const box = bounds(prims);
  if (kind === 'rubber') {
    const ri = r - 4;
    return doc(box, `
      ${base(prims, PAL.tomato)}
      <g clip-path="url(#c)">
        <path d="M ${-ri} ${ri * 0.25} A ${ri} ${ri} 0 0 0 ${ri} ${ri * 0.25} Q 0 ${ri * 1.05} ${-ri} ${ri * 0.25} Z" fill="${PAL.tomatoDk}" opacity="0.55"/>
        <path d="M ${-ri - 2} ${-ri * 0.05} Q 0 ${-ri * 0.55} ${ri + 2} ${-ri * 0.05} L ${ri + 2} ${ri * 0.28} Q 0 ${-ri * 0.2} ${-ri - 2} ${ri * 0.28} Z" fill="${PAL.paper}" stroke="${PAL.ink}" stroke-width="2.5"/>
        <ellipse cx="${-ri * 0.42}" cy="${-ri * 0.55}" rx="${ri * 0.3}" ry="${ri * 0.17}" fill="#fff" opacity="0.75" transform="rotate(-28 ${-ri * 0.42} ${-ri * 0.55})"/>
        <circle cx="${ri * 0.05}" cy="${-ri * 0.72}" r="${ri * 0.07}" fill="#fff" opacity="0.6"/>
      </g>`, 'c', clipOf(prims));
  }
  if (kind === 'bowling') {
    const ri = r - 4;
    return doc(box, `
      ${base(prims, PAL.navy)}
      <g clip-path="url(#c)">
        <circle cx="${ri * 0.25}" cy="${ri * 0.3}" r="${ri * 1.0}" fill="${PAL.navyDk}" opacity="0.6" transform="translate(${ri * 0.35} ${ri * 0.35})"/>
        <path d="M ${-ri * 0.75} ${-ri * 0.1} Q ${-ri * 0.55} ${-ri * 0.75} ${ri * 0.05} ${-ri * 0.82}" fill="none" stroke="${PAL.navyLt}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>
        <path d="M ${-ri * 0.2} ${ri * 0.55} Q ${ri * 0.35} ${ri * 0.62} ${ri * 0.62} ${ri * 0.2}" fill="none" stroke="${PAL.navyLt}" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
        <ellipse cx="${ri * 0.05}" cy="${-ri * 0.18}" rx="4" ry="5" fill="${PAL.ink}"/>
        <ellipse cx="${ri * 0.36}" cy="${-ri * 0.32}" rx="4" ry="5" fill="${PAL.ink}"/>
        <ellipse cx="${ri * 0.28}" cy="${ri * 0.12}" rx="5" ry="6.5" fill="${PAL.ink}"/>
        <ellipse cx="${-ri * 0.48}" cy="${-ri * 0.52}" rx="${ri * 0.2}" ry="${ri * 0.11}" fill="#fff" opacity="0.55" transform="rotate(-35 ${-ri * 0.48} ${-ri * 0.52})"/>
      </g>`, 'c', clipOf(prims));
  }
  if (kind === 'boulder') {
    const ri = r - 4;
    return doc(box, `
      ${base(prims, '#9C9C98')}
      <g clip-path="url(#c)">
        <circle cx="${ri * 0.3}" cy="${ri * 0.35}" r="${ri}" fill="#6E6E69" opacity="0.5"/>
        <path d="M ${-ri * 0.5} ${-ri * 0.2} l ${ri * 0.3} ${ri * 0.15} l ${ri * 0.1} ${ri * 0.35} M ${ri * 0.2} ${-ri * 0.6} l ${ri * 0.15} ${ri * 0.3} l ${ri * 0.3} 0 M ${-ri * 0.1} ${ri * 0.5} l ${ri * 0.35} ${-ri * 0.1}" stroke="#5A5A55" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="${-ri * 0.6}" y="${-ri * 0.65}" width="${ri * 0.28}" height="${ri * 0.2}" fill="#C4C4BE"/>
        <rect x="${ri * 0.35}" y="${ri * 0.1}" width="${ri * 0.2}" height="${ri * 0.2}" fill="#85857F"/>
      </g>`, 'c', clipOf(prims));
  }
  if (kind === 'steel') {
    const ri = r - 3;
    return doc(box, `
      ${base(prims, PAL.steel, 3)}
      <g clip-path="url(#c)">
        <circle cx="${ri * 0.3}" cy="${ri * 0.35}" r="${ri}" fill="${PAL.steelDk}" opacity="0.7"/>
        <circle cx="${-ri * 0.1}" cy="${-ri * 0.1}" r="${ri * 0.75}" fill="${PAL.steel}"/>
        <path d="M ${-ri * 0.9} ${ri * 0.15} H ${ri * 0.9}" stroke="${PAL.steelLt}" stroke-width="2" opacity="0.8"/>
        <ellipse cx="${-ri * 0.35}" cy="${-ri * 0.42}" rx="${ri * 0.32}" ry="${ri * 0.2}" fill="#fff" opacity="0.95" transform="rotate(-30 ${-ri * 0.35} ${-ri * 0.42})"/>
      </g>`, 'c', clipOf(prims, 3));
  }
  // marble
  const ri = r - 3;
  return doc(box, `
    ${base(prims, PAL.sky, 3)}
    <g clip-path="url(#c)">
      <circle cx="${ri * 0.35}" cy="${ri * 0.4}" r="${ri}" fill="${PAL.skyDk}" opacity="0.45"/>
      <path d="M ${-ri} ${ri * 0.2} C ${-ri * 0.3} ${-ri * 0.6}, ${ri * 0.2} ${ri * 0.9}, ${ri} ${-ri * 0.1}" fill="none" stroke="${PAL.tomato}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M ${-ri * 0.6} ${ri * 0.8} C ${-ri * 0.1} ${ri * 0.1}, ${ri * 0.4} ${ri * 0.6}, ${ri * 0.7} ${ri * 0.1}" fill="none" stroke="${PAL.mustard}" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="${-ri * 0.35}" cy="${-ri * 0.45}" rx="${ri * 0.32}" ry="${ri * 0.2}" fill="#fff" opacity="0.85" transform="rotate(-30 ${-ri * 0.35} ${-ri * 0.45})"/>
    </g>`, 'c', clipOf(prims, 3));
}

// ---------- crate & star crate ----------

export function crateArt(star = false): Art {
  const prims = crateShape();
  const box = bounds(prims);
  const s = m(CRATE.hw) - 4; // inner half-size (20)
  const f = 6.5; // frame width
  const nails = [[-s + 3.5, -s + 3.5], [s - 3.5, -s + 3.5], [-s + 3.5, s - 3.5], [s - 3.5, s - 3.5]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${PAL.ink}"/>`).join('');
  const panel = star
    ? `<rect x="${-s + f}" y="${-s + f}" width="${2 * (s - f)}" height="${2 * (s - f)}" fill="${PAL.teal}"/>
       <path d="${starPath(0, 0.5, s - f - 1.5, (s - f - 1.5) * 0.45)}" fill="${PAL.mustard}" stroke="${PAL.ink}" stroke-width="2" stroke-linejoin="round"/>
       <path d="M ${-s + f} ${s - f - 3} L ${s - f} ${s - f - 3}" stroke="${PAL.tealDk}" stroke-width="3"/>`
    : `<rect x="${-s + f}" y="${-s + f}" width="${2 * (s - f)}" height="${2 * (s - f)}" fill="${PAL.woodLt}"/>
       <path d="M ${-s + f} ${-s + f + 9} H ${s - f} M ${-s + f} ${-s + f + 18} H ${s - f}" stroke="${PAL.wood}" stroke-width="1.5"/>
       <g clip-path="url(#p)">
         <path d="M ${-s + f} ${s - f} L ${s - f} ${-s + f}" stroke="${PAL.ink}" stroke-width="7"/>
         <path d="M ${-s + f} ${s - f} L ${s - f} ${-s + f}" stroke="${PAL.wood}" stroke-width="3.5"/>
       </g>`;
  const panelClip = `<rect x="${-s + f}" y="${-s + f}" width="${2 * (s - f)}" height="${2 * (s - f)}"/>`;
  return doc(box, `
    <defs><clipPath id="p">${panelClip}</clipPath></defs>
    ${base(prims, PAL.wood)}
    <g clip-path="url(#c)">
      ${panel}
      <rect x="${-s + f}" y="${-s + f}" width="${2 * (s - f)}" height="${2 * (s - f)}" fill="none" stroke="${PAL.ink}" stroke-width="2"/>
      <path d="M ${-s} ${-s + 2} H ${s}" stroke="${PAL.woodLt}" stroke-width="2"/>
      <path d="M ${-s} ${s - 1.5} H ${s} M ${s - 1.5} ${-s} V ${s}" stroke="${PAL.woodDk}" stroke-width="3"/>
      <path d="M ${-s + 9} ${-s + 2.6} h 7 M ${s - 16} ${s - 3} h 6 M ${-s + 2.5} ${-2} v 6" stroke="${PAL.woodDk}" stroke-width="1.3" stroke-linecap="round"/>
      ${nails}
    </g>`, 'c', clipOf(prims));
}

export function starPath(cx: number, cy: number, R: number, r: number): string {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? R : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}

// ---------- heavy weight ----------

export function weightArt(): Art {
  const prims = weightShape();
  const box = bounds(prims);
  const b = WEIGHT.block;
  const x0 = m(-b.hw) + 4, x1 = m(b.hw) - 4, y0 = -m(b.y + b.hh) + 4, y1 = -m(b.y - b.hh) - 4;
  const eyeY = -m(WEIGHT.eye.y);
  const blockClip = el(inset(px(prims[0]), 4)!, '#000');
  return doc(box, `
    ${base(prims, PAL.iron)}
    <circle cx="0" cy="${eyeY}" r="${m(WEIGHT.eye.r) - 3}" fill="${PAL.steel}"/>
    <circle cx="0" cy="${eyeY}" r="3.2" fill="${PAL.ink}"/>
    <path d="M -3 ${eyeY - m(WEIGHT.eye.r) + 4.5} a 4.5 4.5 0 0 1 5 0" fill="none" stroke="${PAL.steelLt}" stroke-width="1.6" stroke-linecap="round"/>
    <g clip-path="url(#c)">
      <rect x="${x0}" y="${y0}" width="${x1 - x0}" height="7" fill="${PAL.ironLt}"/>
      <rect x="${x0}" y="${y1 - 6}" width="${x1 - x0}" height="6" fill="${PAL.ironDk}"/>
      <path d="M ${x1 - 5} ${y0} V ${y1}" stroke="${PAL.ironDk}" stroke-width="5"/>
      <rect x="${x0 - 1}" y="${(y0 + y1) / 2 - 7}" width="${x1 - x0 + 2}" height="14" fill="${PAL.mustard}" stroke="${PAL.ink}" stroke-width="2"/>
      <text x="${(x0 + x1) / 2 - 2.5}" y="${(y0 + y1) / 2 + 3.6}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="9.5" text-anchor="middle" fill="${PAL.ink}" textLength="${x1 - x0 - 12}" lengthAdjust="spacingAndGlyphs">HEAVY</text>
      <circle cx="${x0 + 5}" cy="${y0 + 11.5}" r="1.8" fill="${PAL.ironDk}"/><circle cx="${x1 - 11}" cy="${y0 + 11.5}" r="1.8" fill="${PAL.ironDk}"/>
      <circle cx="${x0 + 5}" cy="${y1 - 10}" r="1.8" fill="${PAL.ironDk}"/><circle cx="${x1 - 11}" cy="${y1 - 10}" r="1.8" fill="${PAL.ironDk}"/>
    </g>`, 'c', blockClip);
}

// ---------- plank & thin rod (any length) ----------

export function plankArt(lenM: number, thin = false): Art {
  const prims = plankShape(lenM, thin);
  return doc(bounds(prims), plankBody(lenM, thin), 'c', clipOf(prims, thin ? 3 : 4));
}

/** A plank drawn centred on (0, 0), using clip path #c. */
function plankBody(lenM: number, thin = false, colour: string = PAL.wood): string {
  const prims = plankShape(lenM, thin);
  const hw = m(lenM / 2) - (thin ? 3 : 4);
  if (thin) {
    const hh = m(PLANK.thinHh) - 3;
    return `
      ${base(prims, PAL.steel, 3)}
      <g clip-path="url(#c)">
        <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${hh * 0.7}" fill="${PAL.steelLt}"/>
        <rect x="${-hw}" y="${hh * 0.35}" width="${2 * hw}" height="${hh}" fill="${PAL.steelDk}"/>
      </g>`;
  }
  const hh = m(PLANK.hh) - 4;
  let grain = '';
  // Deterministic grain pattern along the board (no randomness: the same plank always looks the same).
  for (let x = -hw + 10, i = 0; x < hw - 14; x += 23 + (i % 3) * 7, i++) {
    const y = ((i * 5) % 9) - 4;
    const len = 12 + ((i * 7) % 11);
    grain += `<path d="M ${x} ${y} q ${len / 2} ${i % 2 ? -2 : 2} ${len} 0" fill="none" stroke="${PAL.woodDk}" stroke-width="1.4" stroke-linecap="round"/>`;
    if (i % 4 === 1) grain += `<ellipse cx="${x + len + 6}" cy="${-y * 0.6}" rx="3" ry="1.8" fill="none" stroke="${PAL.woodDk}" stroke-width="1.3"/>`;
  }
  return `
    ${base(prims, colour)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="3" fill="${PAL.woodLt}"/>
      <rect x="${-hw}" y="${hh - 3.5}" width="${2 * hw}" height="3.5" fill="${PAL.woodDk}"/>
      ${grain}
      <circle cx="${-hw + 7}" cy="0" r="2.2" fill="${PAL.ink}"/>
      <circle cx="${hw - 7}" cy="0" r="2.2" fill="${PAL.ink}"/>
    </g>`;
}

// ---------- snack bowl ----------

export function bowlArt(): Art {
  const prims = bowlShape();
  const box = bounds(prims);
  const P = prims.map(px);
  const fh = m(BOWL.floorHw) - 4;
  const seeds = [-30, -15, 0, 15, 30].map((x, i) =>
    `<g transform="translate(${x} ${-m(BOWL.t)}) rotate(${(i - 2) * 16})"><ellipse rx="3.3" ry="5" fill="${PAL.paper}" stroke="${PAL.ink}" stroke-width="1.5"/><path d="M 0 -3.4 V 3.4" stroke="${PAL.ink}" stroke-width="0.9"/></g>`).join('');
  // Light falls from the upper left: left wall lit, right wall shaded.
  const wallShade = (p: Px, colour: string, side: number) => {
    if (p.k !== 'rbox') return '';
    const t = `rotate(${p.deg.toFixed(3)} ${p.x} ${p.y})`;
    return `<rect x="${p.x + (side < 0 ? -p.hw + 4 : p.hw - 4 - 4.5)}" y="${p.y - p.hh + 4}" width="4.5" height="${2 * p.hh - 8}" fill="${colour}" transform="${t}"/>`;
  };
  const rim = (p: Px) => p.k === 'rbox'
    ? `<rect x="${p.x - p.hw + 4}" y="${p.y - p.hh + 4}" width="${2 * p.hw - 8}" height="5" rx="1.5" fill="${PAL.paper}" transform="rotate(${p.deg.toFixed(3)} ${p.x} ${p.y})"/>`
    : '';
  return doc(box, `
    ${base(prims, PAL.teal)}
    <g clip-path="url(#c)">
      ${wallShade(P[1], PAL.tealLt, -1)}${wallShade(P[2], PAL.tealDk, 1)}
      <rect x="${-fh}" y="-9" width="${2 * fh}" height="5" fill="${PAL.tealDk}"/>
      ${rim(P[1])}${rim(P[2])}
      ${seeds}
    </g>`, 'c', clipOf(prims));
}

// ---------- hamster wheel: stand, wheel, hamster ----------

export function hamsterStandArt(): Art {
  const prims = hamsterStandShape();
  // viewBox covers the whole wheel too so stand and wheel line up in previews
  const all = [...prims, ...hamsterWheelShape()];
  const box = bounds(all);
  const B = HAMSTER.base;
  const by = -m(B.y), bhw = m(B.hw) - 4, bhh = m(B.hh) - 4;
  return doc(box, `
    ${base(prims, PAL.teal)}
    <g clip-path="url(#c)">
      <line x1="${-m(0.18)}" y1="${m(HAMSTER.legTop)}" x2="${-m(HAMSTER.legFoot.x)}" y2="${-m(HAMSTER.legFoot.y)}" stroke="${PAL.tealLt}" stroke-width="3" transform="translate(-2 0)"/>
      <line x1="${m(0.18)}" y1="${m(HAMSTER.legTop)}" x2="${m(HAMSTER.legFoot.x)}" y2="${-m(HAMSTER.legFoot.y)}" stroke="${PAL.tealDk}" stroke-width="3" transform="translate(2 0)"/>
      <rect x="${-bhw}" y="${by - bhh}" width="${2 * bhw}" height="${2 * bhh}" fill="${PAL.wood}"/>
      <rect x="${-bhw}" y="${by - bhh}" width="${2 * bhw}" height="2" fill="${PAL.woodLt}"/>
      <circle cx="${-m(HAMSTER.legFoot.x)}" cy="${by}" r="2.4" fill="${PAL.ink}"/>
      <circle cx="${m(HAMSTER.legFoot.x)}" cy="${by}" r="2.4" fill="${PAL.ink}"/>
    </g>`, 'c', clipOf(prims));
}

export function hamsterWheelArt(): Art {
  const prims = hamsterWheelShape();
  const box = bounds(prims);
  const R = m(HAMSTER.wheelR) - 4;
  const hub = m(HAMSTER.hubR);
  let bars = '';
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    bars += `<line x1="${(Math.cos(a) * (R - 13)).toFixed(2)}" y1="${(Math.sin(a) * (R - 13)).toFixed(2)}" x2="${(Math.cos(a) * (hub + 4)).toFixed(2)}" y2="${(Math.sin(a) * (hub + 4)).toFixed(2)}" stroke="${PAL.mustardDk}" stroke-width="${k % 3 === 0 ? 3 : 1.4}" stroke-linecap="round"/>`;
  }
  return doc(box, `
    ${base(prims, PAL.mustard)}
    <circle r="${R - 11}" fill="${PAL.cream}"/>
    <circle r="${R - 11}" fill="none" stroke="${PAL.ink}" stroke-width="2.5"/>
    <circle r="${R - 5.5}" fill="none" stroke="${PAL.mustardLt}" stroke-width="2.5" stroke-dasharray="9 7"/>
    ${bars}
    <circle r="${(R - 11 + hub) / 2}" fill="none" stroke="${PAL.mustardDk}" stroke-width="1.4" opacity="0.8"/>
    <circle r="${hub}" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2.5"/>
    <circle r="${hub - 6}" fill="${PAL.steelDk}"/>
    <circle r="${hub - 9}" fill="${PAL.steel}"/>
    <circle r="7" fill="${PAL.teal}" stroke="${PAL.ink}" stroke-width="2.5"/>
    <circle r="2" fill="${PAL.ink}"/>`);
}

/** The hamster: an original round ginger hamster. frame: 'sleep' or 0..3 running. */
export function hamsterArt(frame: 'sleep' | 0 | 1 | 2 | 3): Art {
  // Drawn inside the wheel, feet on the inner rim; decorative (no collider).
  const box = { x: -42, y: -30, w: 84, h: 66 };
  const ink = PAL.ink;
  if (frame === 'sleep') {
    return doc(box, `
      <g transform="translate(0 4)">
        <ellipse cx="0" cy="6" rx="30" ry="19" fill="${PAL.ginger}" stroke="${ink}" stroke-width="3.5"/>
        <path d="M -24 12 Q 0 26 24 12" fill="${PAL.paper}"/>
        <ellipse cx="0" cy="6" rx="30" ry="19" fill="none" stroke="${ink}" stroke-width="3.5"/>
        <path d="M -27 -2 Q -18 -14 -6 -12" fill="none" stroke="${PAL.gingerDk}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="14" cy="-9" r="7" fill="${PAL.pink}" stroke="${ink}" stroke-width="2.8"/>
        <circle cx="25" cy="-4" r="6" fill="${PAL.pink}" stroke="${ink}" stroke-width="2.8"/>
        <path d="M 13 3 q 4 3 8 0" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="27" cy="9" r="3" fill="${PAL.tomatoLt}" stroke="${ink}" stroke-width="1.8"/>
        <path d="M 22 13 q 2 2 5 1" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>
        <ellipse cx="18" cy="12" rx="4" ry="2" fill="${PAL.pinkDk}" opacity="0.5"/>
        <ellipse cx="-8" cy="22" rx="6" ry="3" fill="${PAL.pink}" stroke="${ink}" stroke-width="2"/>
        <ellipse cx="8" cy="23" rx="6" ry="3" fill="${PAL.pink}" stroke="${ink}" stroke-width="2"/>
      </g>`);
  }
  // Running: body tilts forward and bobs; legs cycle through four poses.
  const legs = [
    [[-14, 22, -22, 28], [10, 22, 18, 28]],
    [[-14, 22, -14, 30], [10, 22, 10, 30]],
    [[-14, 22, -6, 28], [10, 22, 2, 28]],
    [[-14, 22, -14, 30], [10, 22, 10, 30]],
  ][frame];
  const bob = [0, -2.5, 0, -2.5][frame];
  const leg = ([x1, y1, x2, y2]: number[]) => `<path d="M ${x1} ${y1} L ${x2} ${y2}" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/><path d="M ${x1} ${y1} L ${x2} ${y2}" stroke="${PAL.pink}" stroke-width="3" stroke-linecap="round"/>`;
  return doc(box, `
    ${leg(legs[0])}
    <g transform="translate(0 ${bob}) rotate(-6)">
      <ellipse cx="0" cy="6" rx="29" ry="18" fill="${PAL.ginger}" stroke="${ink}" stroke-width="3.5"/>
      <path d="M -20 14 Q 4 26 26 10 L 26 16 Q 4 30 -20 18 Z" fill="${PAL.paper}"/>
      <ellipse cx="0" cy="6" rx="29" ry="18" fill="none" stroke="${ink}" stroke-width="3.5"/>
      <path d="M -26 -1 Q -17 -12 -5 -11" fill="none" stroke="${PAL.gingerDk}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="9" cy="-11" r="7" fill="${PAL.pink}" stroke="${ink}" stroke-width="2.8"/>
      <circle cx="21" cy="-8" r="6" fill="${PAL.pink}" stroke="${ink}" stroke-width="2.8"/>
      <circle cx="18" cy="1" r="4.2" fill="${ink}"/>
      <circle cx="19.5" cy="-0.5" r="1.5" fill="#fff"/>
      <circle cx="29" cy="7" r="3" fill="${PAL.tomatoLt}" stroke="${ink}" stroke-width="1.8"/>
      <path d="M 30 10 l 8 1 M 30 12 l 7 4 M 26 12 l -1 6" stroke="${ink}" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>
      <ellipse cx="18" cy="9" rx="4" ry="2" fill="${PAL.pinkDk}" opacity="0.6"/>
      <path d="M 22 14 q 2 2 5 0" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    ${leg(legs[1])}`);
}

// ---------- conveyor (any length) ----------

export function conveyorArt(lenM: number): Art {
  const prims = conveyorShape(lenM);
  const box = bounds(prims);
  const r = m(CONVEYOR.r) - 4;
  const x2 = m(lenM - 2 * CONVEYOR.r);
  const roller = (x: number) => `<circle cx="${x}" cy="0" r="${m(CONVEYOR.rollerR)}" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2.5"/><circle cx="${x}" cy="0" r="5" fill="${PAL.steelDk}"/><circle cx="${x}" cy="0" r="2" fill="${PAL.ink}"/>`;
  return doc(box, `
    ${base(prims, PAL.rubber)}
    <g clip-path="url(#c)">
      <rect x="${-r}" y="${-r}" width="${x2 + 2 * r}" height="3" fill="${PAL.rubberLt}"/>
      <rect x="${m(CONVEYOR.rollerR) + 2}" y="-5" width="${Math.max(0, x2 - 2 * m(CONVEYOR.rollerR) - 4)}" height="10" rx="5" fill="${PAL.ink}" opacity="0.35"/>
    </g>
    ${roller(0)}${roller(x2)}`, 'c', clipOf(prims));
}

// ---------- gear ----------

export function gearArt(): Art {
  const prims = gearShape();
  const box = bounds(prims);
  const P = prims.map(px);
  const ink = P.map((p) => el(p, PAL.ink)).join('');
  const core = m(GEAR.core) - 3;
  // Teeth bodies run from inside the core out to the tip, so brass is continuous.
  const tipIn = m(GEAR.toothX + GEAR.toothHw) - 3;
  const rootIn = core - 2;
  const teeth = P.slice(1).map((p) => {
    if (p.k !== 'rbox') return '';
    const a = (p.deg * Math.PI) / 180;
    const mid = (tipIn + rootIn) / 2, half = (tipIn - rootIn) / 2;
    const cx = Math.cos(a) * mid, cy = Math.sin(a) * mid;
    return `<rect x="${cx - half}" y="${cy - (m(GEAR.toothHh) - 3)}" width="${2 * half}" height="${2 * (m(GEAR.toothHh) - 3)}" rx="1" fill="${PAL.mustard}" transform="rotate(${p.deg.toFixed(3)} ${cx} ${cy})"/>`;
  }).join('');
  const holes = [0, 1, 2, 3, 4].map((k) => {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    return `<circle cx="${(Math.cos(a) * core * 0.55).toFixed(2)}" cy="${(Math.sin(a) * core * 0.55).toFixed(2)}" r="3" fill="${PAL.mustardDk}" stroke="${PAL.ink}" stroke-width="1.4"/>`;
  }).join('');
  return doc(box, `
    ${ink}
    <circle r="${core}" fill="${PAL.mustard}"/>
    ${teeth}
    <circle r="${core - 2.5}" fill="none" stroke="${PAL.mustardDk}" stroke-width="1.8"/>
    <path d="M ${-core * 0.7} ${-core * 0.45} A ${core * 0.85} ${core * 0.85} 0 0 1 ${core * 0.1} ${-core * 0.84}" fill="none" stroke="${PAL.mustardLt}" stroke-width="2" stroke-linecap="round"/>
    ${holes}
    <circle r="5.5" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2"/>
    <circle r="1.8" fill="${PAL.ink}"/>`);
}

// ---------- pulley: frame + wheel ----------

export function pulleyFrameArt(big = false): Art {
  const prims = pulleyShape(big);
  const box = bounds(prims);
  const P = big ? PULLEY_BIG.plate : PULLEY.plate;
  const py = -m(P.y);
  return doc(box, `
    ${base(prims.slice(1), PAL.steel, 3)}
    ${base([prims[0]], PAL.steel, 3)}
    <rect x="${-m(P.hw) + 3}" y="${py - m(P.hh) + 3}" width="${2 * m(P.hw) - 6}" height="3" fill="${PAL.steelLt}"/>
    <circle cx="${-m(P.hw) + 8}" cy="${py}" r="2" fill="${PAL.ink}"/><circle cx="${m(P.hw) - 8}" cy="${py}" r="2" fill="${PAL.ink}"/>`);
}

export function pulleyWheelArt(big = false): Art {
  const prims: Prim[] = [{ k: 'circle', x: 0, y: 0, r: big ? PULLEY_BIG.r : PULLEY.r }];
  const box = bounds(prims);
  const R = m(prims[0].k === 'circle' ? prims[0].r : 0) - 4;
  const spokes = big
    ? `<path d="M ${-R + 9} 0 H ${R - 9} M 0 ${-R + 9} V ${R - 9} M ${-(R - 9) * 0.707} ${-(R - 9) * 0.707} L ${(R - 9) * 0.707} ${(R - 9) * 0.707} M ${-(R - 9) * 0.707} ${(R - 9) * 0.707} L ${(R - 9) * 0.707} ${-(R - 9) * 0.707}" stroke="${PAL.mustardDk}" stroke-width="4" stroke-linecap="round"/>`
    : `<path d="M ${-R + 9} 0 H ${R - 9} M 0 ${-R + 9} V ${R - 9}" stroke="${PAL.mustardDk}" stroke-width="4" stroke-linecap="round"/>`;
  return doc(box, `
    ${base(prims, PAL.mustard)}
    <circle r="${R - 5}" fill="none" stroke="${PAL.mustardDk}" stroke-width="3"/>
    ${spokes}
    <circle r="6" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2.5"/>
    <circle r="2" fill="${PAL.ink}"/>`);
}

// ---------- hook ----------

export function hookArt(): Art {
  const prims = hookShape();
  const box = bounds(prims);
  const P = HOOK.plate;
  return doc(box, `
    ${base(prims, PAL.steel, 3)}
    <circle cx="0" cy="${-m(HOOK.eye.y)}" r="3.2" fill="${PAL.ink}"/>
    <path d="M -3 ${-m(HOOK.eye.y) - m(HOOK.eye.r) + 4.5} a 4.5 4.5 0 0 1 5 0" fill="none" stroke="${PAL.steelLt}" stroke-width="1.6" stroke-linecap="round"/>
    <rect x="${-m(P.hw) + 3}" y="${-m(P.hh) + 3}" width="${2 * m(P.hw) - 6}" height="2.5" fill="${PAL.steelLt}"/>
    <circle cx="${-m(P.hw) + 7}" cy="0" r="1.8" fill="${PAL.ink}"/><circle cx="${m(P.hw) - 7}" cy="0" r="1.8" fill="${PAL.ink}"/>`);
}

// ---------- button: base + cap ----------

export function buttonBaseArt(heavy = false): Art {
  const prims = buttonBaseShape(heavy);
  const K = heavy ? HEAVY : BUTTON;
  const box = bounds([...prims, { k: 'rbox', x: 0, y: K.cap.y, hw: K.cap.hw, hh: K.cap.hh, r: K.cap.r }]);
  const B = K.base;
  const y = -m(B.y), hw = m(B.hw) - 4, hh = m(B.hh) - 4;
  const [body, lt, dk] = heavy ? [PAL.ironDk, PAL.iron, PAL.ink] : [PAL.steel, PAL.steelLt, PAL.steelDk];
  return doc(box, `
    ${base(prims, body)}
    <rect x="${-hw}" y="${y - hh}" width="${2 * hw}" height="2.5" fill="${lt}"/>
    <rect x="${-hw}" y="${y + hh - 2.5}" width="${2 * hw}" height="2.5" fill="${dk}"/>
    <circle cx="${-hw + 5}" cy="${y}" r="1.8" fill="${PAL.ink}"/><circle cx="${hw - 5}" cy="${y}" r="1.8" fill="${PAL.ink}"/>`);
}

export function buttonCapArt(heavy = false): Art {
  const prims = buttonCapShape(heavy);
  const box = bounds(prims);
  const C = (heavy ? HEAVY : BUTTON).cap;
  const hw = m(C.hw) - 4, hh = m(C.hh) - 4;
  if (heavy) {
    // A heavy iron plate: diamond tread, and a HEAVY tag in the middle.
    let tread = '';
    for (let x = -hw + 5, i = 0; x < hw - 3; x += 9, i++) tread += `<path d="M ${x} ${i % 2 ? -1.5 : 1.5} l 4 ${i % 2 ? 3 : -3}" stroke="${PAL.ironLt}" stroke-width="1.6" stroke-linecap="round"/>`;
    return doc(box, `
      ${base(prims, PAL.iron)}
      <g clip-path="url(#c)">
        <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="2.5" fill="${PAL.ironLt}"/>
        <rect x="${-hw}" y="${hh - 2.5}" width="${2 * hw}" height="2.5" fill="${PAL.ironDk}"/>
        ${tread}
        <rect x="-20" y="${-hh + 0.5}" width="40" height="${2 * hh - 1}" rx="2" fill="${PAL.mustard}" stroke="${PAL.ink}" stroke-width="1.6"/>
        <text x="0" y="${hh - 1.6}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${2 * hh - 2.5}" text-anchor="middle" fill="${PAL.ink}" textLength="32" lengthAdjust="spacingAndGlyphs">HEAVY</text>
      </g>`, 'c', clipOf(prims));
  }
  return doc(box, `
    ${base(prims, PAL.tomato)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${hh * 0.8}" rx="2" fill="${PAL.tomatoLt}" opacity="0.8"/>
      <rect x="${-hw}" y="${hh * 0.4}" width="${2 * hw}" height="${hh}" fill="${PAL.tomatoDk}"/>
      <ellipse cx="${-hw * 0.5}" cy="${-hh * 0.45}" rx="6" ry="1.8" fill="#fff" opacity="0.8"/>
    </g>`, 'c', clipOf(prims));
}

// ---------- seesaw: A-frame + beam ----------

export function seesawFrameArt(): Art {
  const prims = seesawFrameShape();
  const box = bounds(prims);
  const S = SEESAW;
  const by = -m(S.base.y), bhw = m(S.base.hw) - 3, bhh = m(S.base.hh) - 3;
  const leg = (sx: number, col: string) => `<line x1="${sx * m(S.legTop.x)}" y1="${-m(S.legTop.y)}" x2="${sx * m(S.legFoot.x)}" y2="${-m(S.legFoot.y)}" stroke="${col}" stroke-width="2.6" stroke-linecap="round" transform="translate(${sx * 1.6} 0)"/>`;
  return doc(box, `
    ${base(prims, PAL.tomato)}
    <g clip-path="url(#c)">
      ${leg(-1, PAL.tomatoLt)}${leg(1, PAL.tomatoDk)}
      <rect x="${-bhw}" y="${by - bhh}" width="${2 * bhw}" height="${2 * bhh}" fill="${PAL.iron}"/>
      <rect x="${-bhw}" y="${by - bhh}" width="${2 * bhw}" height="1.6" fill="${PAL.ironLt}"/>
      <circle cx="${-m(S.legFoot.x)}" cy="${by}" r="1.7" fill="${PAL.ink}"/>
      <circle cx="${m(S.legFoot.x)}" cy="${by}" r="1.7" fill="${PAL.ink}"/>
    </g>`, 'c', clipOf(prims));
}

/** The beam, origin = the pivot. Painted ends so kids can see which end is which. */
export function seesawBeamArt(lenM: number, pivotM: number): Art {
  const prims = seesawBeamShape(lenM, pivotM);
  const box = bounds(prims);
  const cx = m(lenM / 2 - pivotM);
  const hw = m(lenM / 2) - 4, hh = m(SEESAW.beamHh) - 4;
  const end = (x: number) => `<rect x="${x}" y="${-hh}" width="12" height="${2 * hh}" fill="${PAL.mustard}"/><rect x="${x}" y="${-hh}" width="12" height="3" fill="${PAL.mustardLt}"/>`;
  const lips = prims.slice(1).map(px).map((p) => p.k === 'rbox'
    ? `<rect x="${p.x - p.hw + 3}" y="${p.y - p.hh + 3}" width="${2 * p.hw - 6}" height="3" fill="${PAL.tomatoLt}"/>` : '').join('');
  return doc(box, `
    ${base(prims.slice(1), PAL.tomato)}${lips}
    <g transform="translate(${cx} 0)">
      ${plankBody(lenM)}
      <g clip-path="url(#c)">${end(-hw)}${end(hw - 12)}
        <path d="M ${-hw + 12} ${-hh} V ${hh} M ${hw - 12} ${-hh} V ${hh}" stroke="${PAL.ink}" stroke-width="2"/></g>
    </g>
    <rect x="-13" y="${-hh + 1}" width="26" height="${2 * hh - 2}" rx="3" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2"/>
    <circle r="5.2" fill="${PAL.steelDk}" stroke="${PAL.ink}" stroke-width="1.8"/>
    <circle r="1.8" fill="${PAL.ink}"/>`, 'c', clipOf(plankShape(lenM)));
}

// ---------- dominoes ----------

/** One domino, origin = bottom centre. pips 0..5 picks the spots (just for looks). */
export function dominoArt(pips: number): Art {
  const prims = dominoShape();
  const box = bounds(prims);
  const hw = m(DOMINO.hw) - 3, top = -m(2 * DOMINO.hh) + 3, mid = -m(DOMINO.hh);
  const spots: Record<number, [number, number][]> = {
    0: [[0, 0]], 1: [[-1, -1], [1, 1]], 2: [[-1, -1], [0, 0], [1, 1]],
    3: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 4: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  };
  const half = (cy: number, k: number) => spots[k].map(([u, v]) => `<circle cx="${u * 3.6}" cy="${cy + v * 7}" r="2.1" fill="${PAL.navy}"/>`).join('');
  return doc(box, `
    ${base(prims, PAL.cream, 3)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${top}" width="2.6" height="${-top}" fill="#fff"/>
      <rect x="${hw - 2.6}" y="${top}" width="2.6" height="${-top}" fill="${PAL.paper}"/>
      <rect x="${-hw}" y="${-5.5}" width="${2 * hw}" height="3" fill="${PAL.paper}"/>
      ${half((top + mid) / 2, pips)}${half((mid - 3) / 2 + mid / 2 + 1, (pips + 2) % 6)}
      <path d="M ${-hw + 1} ${mid} H ${hw - 1}" stroke="${PAL.ink}" stroke-width="1.8" stroke-linecap="round"/>
    </g>`, 'c', clipOf(prims, 3));
}

// ---------- balloon & pin ----------

export const BALLOON_COLOURS = [
  [PAL.tomato, PAL.tomatoDk, PAL.tomatoLt],
  [PAL.sky, PAL.skyDk, PAL.skyLt],
  [PAL.mustard, PAL.mustardDk, PAL.mustardLt],
  [PAL.teal, PAL.tealDk, PAL.tealLt],
] as const;

export function balloonArt(colour = 0): Art {
  const prims = balloonShape();
  const box = bounds(prims);
  const [c, dk, lt] = BALLOON_COLOURS[colour % BALLOON_COLOURS.length];
  const R = m(BALLOON.r) - 4;
  return doc(box, `
    ${base(prims, c)}
    <g clip-path="url(#c)">
      <circle cx="${R * 0.28}" cy="${R * 0.3}" r="${R}" fill="${dk}" opacity="0.45" transform="translate(${R * 0.25} ${R * 0.25})"/>
      <path d="M ${-R * 0.62} ${-R * 0.1} Q ${-R * 0.6} ${-R * 0.62} ${-R * 0.08} ${-R * 0.72}" fill="none" stroke="${lt}" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="${-R * 0.34}" cy="${-R * 0.5}" rx="${R * 0.16}" ry="${R * 0.09}" fill="#fff" opacity="0.85" transform="rotate(-35 ${-R * 0.34} ${-R * 0.5})"/>
    </g>
    <circle cx="0" cy="${-m(BALLOON.knot.y)}" r="${m(BALLOON.knot.r) - 3}" fill="${dk}"/>
    <path d="M -4 ${R + 2} Q 0 ${R + 5} 4 ${R + 2}" fill="none" stroke="${lt}" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>`, 'c', clipOf(prims.slice(0, 1)));
}

/** The burst left behind for a moment when a balloon pops (decoration). */
export function popArt(colour = 0): Art {
  const [c] = BALLOON_COLOURS[colour % BALLOON_COLOURS.length];
  const box = { x: -40, y: -40, w: 80, h: 80 };
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2;
    const r0 = 14, r1 = k % 2 ? 30 : 36;
    rays += `<path d="M ${(Math.cos(a) * r0).toFixed(1)} ${(Math.sin(a) * r0).toFixed(1)} L ${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}" stroke="${PAL.ink}" stroke-width="5" stroke-linecap="round"/><path d="M ${(Math.cos(a) * r0).toFixed(1)} ${(Math.sin(a) * r0).toFixed(1)} L ${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}" stroke="${PAL.mustardLt}" stroke-width="2" stroke-linecap="round"/>`;
  }
  const scrap = (x: number, y: number, r: number) => `<path d="M ${x} ${y} q 6 -7 11 -1 q -3 7 -11 1 Z" fill="${c}" stroke="${PAL.ink}" stroke-width="2" stroke-linejoin="round" transform="rotate(${r} ${x} ${y})"/>`;
  return doc(box, `${rays}${scrap(-12, -6, 20)}${scrap(4, 8, 140)}${scrap(6, -12, -60)}`);
}

export function pinArt(): Art {
  const prims = pinShape();
  const box = bounds([...prims, { k: 'circle', x: 0, y: PIN.tip - 0.01, r: 0.012 }]);
  const H = PIN.head;
  const hy = -m(H.y), hhw = m(H.hw) - 3, hhh = m(H.hh) - 3;
  const sy1 = -m(PIN.shaft.y1), sy2 = -m(PIN.shaft.y2), sr = m(PIN.shaft.r);
  return doc(box, `
    <path d="M ${-sr} ${sy2 + 1} L 0 ${-m(PIN.tip)} L ${sr} ${sy2 + 1} Z" fill="${PAL.ink}"/>
    ${base(prims, PAL.steel, 2.2)}
    <path d="M ${-sr + 1.5} ${sy2 + 1} L 0 ${-m(PIN.tip) + 3} L ${sr - 1.5} ${sy2 + 1} Z" fill="${PAL.steelLt}"/>
    <line x1="-1" y1="${sy1}" x2="-1" y2="${sy2}" stroke="${PAL.steelLt}" stroke-width="1.2"/>
    <rect x="${-hhw}" y="${hy - hhh}" width="${2 * hhw}" height="${2 * hhh}" rx="2" fill="${PAL.tomato}"/>
    <rect x="${-hhw}" y="${hy - hhh}" width="${2 * hhw}" height="2.2" rx="1" fill="${PAL.tomatoLt}"/>`);
}

// ---------- fan: body + spinning blades ----------

export function fanBodyArt(): Art {
  const prims = fanShape();
  const box = bounds(prims);
  const F = FAN;
  const hy = -m(F.head.y), R = m(F.head.r) - 4;
  const by = -m(F.base.y), bhw = m(F.base.hw) - 3, bhh = m(F.base.hh) - 3;
  let grille = '';
  for (let k = 1; k <= 3; k++) grille += `<circle cx="0" cy="${hy}" r="${(R * k) / 3.4}" fill="none" stroke="${PAL.steelDk}" stroke-width="1.6"/>`;
  return doc(box, `
    ${base(prims.slice(0, 2), PAL.iron, 3)}
    ${base([prims[2]], PAL.teal)}
    <circle cx="0" cy="${hy}" r="${R - 5}" fill="${PAL.skyLt}"/>
    ${grille}
    <circle cx="0" cy="${hy}" r="${R - 5}" fill="none" stroke="${PAL.ink}" stroke-width="2"/>
    <path d="M ${-R * 0.72} ${hy - R * 0.4} A ${R * 0.85} ${R * 0.85} 0 0 1 ${-R * 0.1} ${hy - R * 0.84}" fill="none" stroke="${PAL.tealLt}" stroke-width="3" stroke-linecap="round"/>
    <rect x="${-bhw}" y="${by - bhh}" width="${2 * bhw}" height="1.8" fill="${PAL.ironLt}"/>
    <path d="M -6 ${by - 2} l 5 2 l -5 2 M 2 ${by - 2} l 5 2 l -5 2" fill="none" stroke="${PAL.mustard}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`);
}

/** The blades, drawn over the fan's head (decoration inside the head circle). origin = hub. */
export function fanBladesArt(): Art {
  const R = m(FAN.head.r) - 11;
  const e = Math.ceil(R + 2);
  const box = { x: -e, y: -e, w: 2 * e, h: 2 * e };
  let blades = '';
  for (let k = 0; k < 3; k++) {
    blades += `<path d="M 0 0 C ${R * 0.25} ${-R * 0.35}, ${R * 0.75} ${-R * 0.55}, ${R * 0.95} ${-R * 0.15} C ${R * 0.8} ${R * 0.15}, ${R * 0.35} ${R * 0.15}, 0 0 Z" fill="${PAL.tomato}" stroke="${PAL.ink}" stroke-width="2" stroke-linejoin="round" transform="rotate(${k * 120})"/>`;
  }
  return doc(box, `${blades}<circle r="6" fill="${PAL.mustard}" stroke="${PAL.ink}" stroke-width="2"/><circle r="2" fill="${PAL.ink}"/>`);
}

// ---------- Splash Lab: raft, duck, tap, paddle wheel ----------

/** Logs lashed together with rope. origin = centre. */
export function raftArt(lenM: number): Art {
  const prims = raftShape(lenM);
  const box = bounds(prims);
  const hw = m(lenM / 2) - 4, hh = m(RAFT.hh) - 4;
  let lash = '';
  const n = Math.max(2, Math.round(lenM / 0.6));
  for (let i = 0; i < n; i++) {
    const x = -hw + ((i + 0.5) * 2 * hw) / n;
    lash += `<rect x="${x - 4}" y="${-hh}" width="8" height="${2 * hh}" fill="${PAL.mustardLt}"/><path d="M ${x - 4} ${-hh} l 8 ${hh * 0.7} M ${x - 4} ${-hh * 0.2} l 8 ${hh * 0.7} M ${x - 4} ${hh * 0.6} l 8 ${hh * 0.5}" stroke="${PAL.mustardDk}" stroke-width="1.4"/>`;
  }
  return doc(box, `
    ${base(prims, PAL.wood)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${hh * 0.55}" fill="${PAL.woodLt}"/>
      <rect x="${-hw}" y="${hh * 0.35}" width="${2 * hw}" height="${hh}" fill="${PAL.woodDk}"/>
      <path d="M ${-hw} 0 H ${hw}" stroke="${PAL.ink}" stroke-width="2"/>
      <path d="M ${-hw + 14} ${-hh * 0.5} q 18 -3 36 0 M ${hw - 60} ${hh * 0.55} q 16 2 30 0" fill="none" stroke="${PAL.woodDk}" stroke-width="1.4" stroke-linecap="round"/>
      ${lash}
      <ellipse cx="${-hw + 3}" cy="${-hh * 0.45}" rx="4" ry="${hh * 0.45}" fill="${PAL.woodLt}" stroke="${PAL.woodDk}" stroke-width="1.2"/>
      <ellipse cx="${-hw + 3}" cy="${hh * 0.5}" rx="4" ry="${hh * 0.45}" fill="${PAL.woodLt}" stroke="${PAL.woodDk}" stroke-width="1.2"/>
    </g>`, 'c', clipOf(prims));
}

/** A yellow rubber duck facing right. origin = centre of its body. */
export function duckArt(): Art {
  const prims = duckShape();
  const box = bounds(prims);
  const D = DUCK;
  const R = m(D.body.r) - 4, hx = m(D.head.x), hy = -m(D.head.y), hr = m(D.head.r) - 4;
  return doc(box, `
    ${base(prims, PAL.mustard)}
    <g clip-path="url(#c)">
      <circle cx="${R * 0.25}" cy="${R * 0.35}" r="${R}" fill="${PAL.mustardDk}" opacity="0.5"/>
      <circle cx="${hx}" cy="${hy}" r="${hr}" fill="${PAL.mustard}"/>
      <path d="M ${-R * 0.55} ${-R * 0.05} q ${R * 0.45} ${R * 0.55} ${R * 0.95} ${R * 0.05} q ${-R * 0.35} ${-R * 0.25} ${-R * 0.95} ${-R * 0.05} Z" fill="${PAL.mustardDk}" stroke="${PAL.ink}" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="${-R * 0.35}" cy="${-R * 0.55}" rx="${R * 0.28}" ry="${R * 0.12}" fill="${PAL.mustardLt}" transform="rotate(-20 ${-R * 0.35} ${-R * 0.55})"/>
      <ellipse cx="${hx - hr * 0.35}" cy="${hy - hr * 0.5}" rx="${hr * 0.35}" ry="${hr * 0.18}" fill="#fff" opacity="0.8"/>
    </g>
    <path d="M ${hx + hr * 0.35} ${hy + hr * 0.05} q ${hr * 0.5} ${-hr * 0.1} ${hr * 0.62} ${hr * 0.2} q ${-hr * 0.2} ${hr * 0.35} ${-hr * 0.62} ${hr * 0.25} Z" fill="${PAL.tomato}" stroke="${PAL.ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="${hx + hr * 0.12}" cy="${hy - hr * 0.22}" r="2.6" fill="${PAL.ink}"/>
    <circle cx="${hx + hr * 0.2}" cy="${hy - hr * 0.32}" r="0.9" fill="#fff"/>`, 'c', clipOf(prims));
}

/** A garden tap: a pipe from the left that turns down into a nozzle. origin = the nozzle's mouth. */
export function spoutArt(): Art {
  const prims = spoutShape();
  const box = bounds(prims);
  const S = SPOUT;
  const py = -m(S.pipe.y);
  return doc(box, `
    ${base(prims, PAL.steel, 3)}
    <path d="M ${m(S.pipe.x2)} ${py - 3} H -2 M -3 ${py - 2} V ${-m(S.nozzle.y1) - 2}" stroke="${PAL.steelLt}" stroke-width="2" stroke-linecap="round"/>
    <rect x="${m(S.pipe.x2) * 0.55 - 5}" y="${py - m(S.pipe.r) + 3}" width="10" height="${2 * m(S.pipe.r) - 6}" rx="2" fill="${PAL.tomato}"/>
    <rect x="${m(S.pipe.x2) * 0.55 - 5}" y="${py - m(S.pipe.r) + 3}" width="10" height="2" fill="${PAL.tomatoLt}"/>
    <rect x="${-m(S.nozzle.r) + 3}" y="${-m(S.nozzle.y1) - 6}" width="${2 * m(S.nozzle.r) - 6}" height="3" fill="${PAL.steelDk}"/>`);
}

export function waterwheelStandArt(): Art {
  const prims = waterwheelStandShape();
  const box = bounds([...prims, ...waterwheelShape()]);
  const W = WATERWHEEL;
  const by = -m(W.base.y), bhw = m(W.base.hw) - 3, bhh = m(W.base.hh) - 3;
  return doc(box, `
    ${base(prims, PAL.navyLt, 3.5)}
    <g clip-path="url(#c)">
      <rect x="${-bhw}" y="${by - bhh}" width="${2 * bhw}" height="${2 * bhh}" fill="${PAL.navy}"/>
      <circle cx="${-m(W.legFoot.x)}" cy="${by}" r="1.8" fill="${PAL.ink}"/><circle cx="${m(W.legFoot.x)}" cy="${by}" r="1.8" fill="${PAL.ink}"/>
    </g>`, 'c', clipOf(prims, 3.5));
}

/** A wooden wheel with eight paddles round its rim. origin = axle. */
export function waterwheelArt(): Art {
  const prims = waterwheelShape();
  const box = bounds(prims);
  const D = m(WATERWHEEL.disk) - 4;
  const paddles = prims.slice(1).map(px).map((p) => p.k === 'rbox'
    ? `<rect x="${p.x - p.hw + 3}" y="${p.y - p.hh + 3}" width="${2 * p.hw - 6}" height="3" fill="${PAL.woodLt}" transform="rotate(${p.deg.toFixed(3)} ${p.x} ${p.y})"/>` : '').join('');
  let spokes = '';
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 4;
    spokes += `<line x1="${(Math.cos(a) * (D - 6)).toFixed(2)}" y1="${(Math.sin(a) * (D - 6)).toFixed(2)}" x2="${(-Math.cos(a) * (D - 6)).toFixed(2)}" y2="${(-Math.sin(a) * (D - 6)).toFixed(2)}" stroke="${PAL.woodDk}" stroke-width="5" stroke-linecap="round"/>`;
  }
  return doc(box, `
    ${base(prims.slice(1), PAL.wood, 3)}
    ${paddles}
    ${base([prims[0]], PAL.wood)}
    <circle r="${D - 5}" fill="${PAL.woodLt}"/>
    <circle r="${D - 5}" fill="none" stroke="${PAL.woodDk}" stroke-width="2"/>
    ${spokes}
    <circle r="${m(WATERWHEEL.hubR)}" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2.5"/>
    <circle r="${m(WATERWHEEL.hubR) - 6}" fill="${PAL.steelDk}"/>
    <circle r="7" fill="${PAL.teal}" stroke="${PAL.ink}" stroke-width="2.5"/>
    <circle r="2" fill="${PAL.ink}"/>`);
}

// ---------- Music Room: bell, drum, xylophone bars ----------

/** Rainbow colours for xylophone bars, low notes to high. */
export const BAR_COLOURS = [
  [PAL.tomato, PAL.tomatoDk, PAL.tomatoLt],
  ['#F08A3C', '#C2651E', '#FFB27A'],
  [PAL.mustard, PAL.mustardDk, PAL.mustardLt],
  ['#7DB65A', '#57903A', '#A8D88A'],
  [PAL.teal, PAL.tealDk, PAL.tealLt],
  [PAL.sky, PAL.skyDk, PAL.skyLt],
  [PAL.navyLt, PAL.navy, '#8C9AD0'],
  ['#B07CC6', '#865A9C', '#D3A8E5'],
] as const;

/** Which colour a bar of this length gets (long bars are red and low, short ones purple and high). */
export function barColour(len: number): number {
  return Math.max(0, Math.min(7, Math.round((14 - len) * 0.75)));
}

export function bellArt(note = 0): Art {
  const prims = bellShape();
  const box = bounds(prims);
  const B = BELL;
  const dy = -m(B.dome.y), R = m(B.dome.r) - 4;
  const ly = -m(B.lip.y), lhw = m(B.lip.hw) - 4, lhh = m(B.lip.hh) - 4;
  const shade = note % 2 ? PAL.mustard : '#E7B24A';
  return doc(box, `
    ${base(prims.slice(0, 2), PAL.steel, 3)}
    ${base(prims.slice(2), shade)}
    <g clip-path="url(#c)">
      <rect x="${-lhw - 6}" y="${dy}" width="${2 * lhw + 12}" height="${ly - dy + lhh}" fill="${PAL.mustardDk}" opacity="0.35"/>
      <path d="M ${-R * 0.55} ${dy - R * 0.2} Q ${-R * 0.5} ${dy - R * 0.75} ${-R * 0.05} ${dy - R * 0.85}" fill="none" stroke="${PAL.mustardLt}" stroke-width="5" stroke-linecap="round"/>
      <rect x="${-lhw}" y="${ly - lhh}" width="${2 * lhw}" height="3" fill="${PAL.mustardLt}"/>
      <rect x="${-lhw}" y="${ly + lhh - 3}" width="${2 * lhw}" height="3" fill="${PAL.mustardDk}"/>
      <path d="M ${-R * 0.9} ${dy + R * 0.55} H ${R * 0.9}" stroke="${PAL.mustardDk}" stroke-width="2"/>
    </g>`, 'c', clipOf(prims.slice(2)));
}

/** A drum: red shell with a zig-zag cord, cream skin on top. origin = bottom centre. */
export function drumArt(): Art {
  const prims = drumShape();
  const box = bounds(prims);
  const S = DRUM.shell, K = DRUM.skin;
  const sy0 = -m(S.y + S.hh) + 4, sy1 = -m(S.y - S.hh) - 4, hw = m(S.hw) - 4;
  let zig = `M ${-hw} ${sy0 + 4}`;
  const n = 6;
  for (let i = 1; i <= n; i++) zig += ` L ${-hw + (2 * hw * i) / n} ${i % 2 ? sy1 - 4 : sy0 + 4}`;
  return doc(box, `
    ${base([prims[0]], PAL.tomato)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${sy0}" width="${2 * hw}" height="5" fill="${PAL.mustard}"/>
      <rect x="${-hw}" y="${sy1 - 5}" width="${2 * hw}" height="5" fill="${PAL.mustard}"/>
      <path d="${zig}" fill="none" stroke="${PAL.cream}" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="${-hw}" y="${sy0 + 5}" width="10" height="${sy1 - sy0 - 10}" fill="${PAL.tomatoLt}" opacity="0.6"/>
      <rect x="${hw - 12}" y="${sy0 + 5}" width="12" height="${sy1 - sy0 - 10}" fill="${PAL.tomatoDk}" opacity="0.6"/>
    </g>
    ${base([prims[1]], PAL.cream, 3)}
    <rect x="${-m(K.hw) + 3}" y="${-m(K.y + K.hh) + 3}" width="${2 * m(K.hw) - 6}" height="2" fill="#fff"/>`, 'c', clipOf([prims[0]]));
}

/** A xylophone bar, coloured by its note. origin = centre. */
export function barArt(lenM: number, colour: number): Art {
  const prims = barShape(lenM);
  const box = bounds(prims);
  const [c, dk, lt] = BAR_COLOURS[colour % BAR_COLOURS.length];
  const hw = m(lenM / 2) - 3, hh = m(BAR.hh) - 3;
  const nail = (x: number) => `<circle cx="${x}" cy="0" r="2.6" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="1.3"/>`;
  return doc(box, `
    ${base(prims, c, 3)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${hh * 0.7}" fill="${lt}"/>
      <rect x="${-hw}" y="${hh * 0.45}" width="${2 * hw}" height="${hh}" fill="${dk}"/>
    </g>
    ${nail(-hw * 0.55)}${nail(hw * 0.55)}`, 'c', clipOf(prims, 3));
}

// ---------- Spark Factory: battery, bulb, motor, electromagnet, socket ----------

/** A big battery with a + end. origin = bottom centre. */
export function batteryArt(): Art {
  const prims = batteryShape();
  const box = bounds(prims);
  const B = BATTERY.body;
  const top = -m(B.y + B.hh) + 4, bot = -m(B.y - B.hh) - 4, hw = m(B.hw) - 4;
  return doc(box, `
    ${base([prims[1]], PAL.steel, 2.5)}
    ${base([prims[0]], PAL.navy)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${top}" width="${2 * hw}" height="${(bot - top) * 0.38}" fill="${PAL.mustard}"/>
      <rect x="${-hw}" y="${top}" width="${2 * hw}" height="3" fill="${PAL.mustardLt}"/>
      <rect x="${-hw}" y="${top + (bot - top) * 0.38}" width="${2 * hw}" height="2.5" fill="${PAL.ink}"/>
      <rect x="${-hw}" y="${top}" width="8" height="${bot - top}" fill="#fff" opacity="0.15"/>
      <path d="M ${hw * 0.35} ${top + (bot - top) * 0.19} h 12 M ${hw * 0.35 + 6} ${top + (bot - top) * 0.19 - 6} v 12" stroke="${PAL.ink}" stroke-width="3" stroke-linecap="round"/>
      <path d="M ${-hw * 0.6} ${top + (bot - top) * 0.7} h 12" stroke="${PAL.navyLt}" stroke-width="3" stroke-linecap="round"/>
      <path d="M ${-4} ${top + (bot - top) * 0.52} l -5 9 h 7 l -4 9" fill="none" stroke="${PAL.mustard}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`, 'c', clipOf([prims[0]]));
}

/** A light bulb, off (clear glass) or lit (glowing yellow). origin = bottom centre. */
export function bulbArt(lit: boolean): Art {
  const prims = bulbShape();
  const box = bounds(prims);
  const gy = -m(BULB.glass.y), R = m(BULB.glass.r) - 4;
  const by = -m(BULB.base.y), bhw = m(BULB.base.hw) - 3, bhh = m(BULB.base.hh) - 3;
  return doc(box, `
    ${base([prims[0]], PAL.steel, 3)}
    <path d="M ${-bhw} ${by - bhh / 2} h ${2 * bhw} M ${-bhw} ${by + 1} h ${2 * bhw} M ${-bhw} ${by + bhh / 2 + 2} h ${2 * bhw}" stroke="${PAL.steelDk}" stroke-width="2"/>
    ${base([prims[1]], lit ? PAL.mustardLt : PAL.skyLt)}
    <g clip-path="url(#c)">
      ${lit ? `<circle cx="0" cy="${gy}" r="${R * 0.7}" fill="#FFF6C8"/>` : `<circle cx="${R * 0.3}" cy="${gy + R * 0.3}" r="${R}" fill="${PAL.sky}" opacity="0.35"/>`}
      <path d="M -5 ${gy + R} L -4 ${gy + 2} M 5 ${gy + R} L 4 ${gy + 2}" stroke="${PAL.steelDk}" stroke-width="1.6"/>
      <path d="M -4 ${gy + 2} q 2 -6 4 0 q 2 6 4 0" fill="none" stroke="${lit ? PAL.tomato : PAL.ironDk}" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="${-R * 0.42}" cy="${gy - R * 0.4}" rx="${R * 0.22}" ry="${R * 0.12}" fill="#fff" opacity="0.9" transform="rotate(-35 ${-R * 0.42} ${gy - R * 0.4})"/>
    </g>`, 'c', clipOf([prims[1]]));
}

/** An electric motor. origin = the axle (the pulley on its front turns; see motorPulleyArt). */
export function motorArt(): Art {
  const prims = motorShape();
  const box = bounds(prims);
  const H = MOTOR.housing;
  const hw = m(H.hw) - 4, hh = m(H.hh) - 4;
  let vents = '';
  for (let i = 0; i < 4; i++) vents += `<rect x="${-hw + 4}" y="${-hh + 6 + i * 8}" width="10" height="3.5" rx="1.5" fill="${PAL.tomatoDk}"/><rect x="${hw - 14}" y="${-hh + 6 + i * 8}" width="10" height="3.5" rx="1.5" fill="${PAL.tomatoDk}"/>`;
  return doc(box, `
    ${base([prims[1]], PAL.iron, 3)}
    ${base([prims[0]], PAL.tomato)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="4" fill="${PAL.tomatoLt}"/>
      ${vents}
      <circle r="${m(MOTOR.pulleyR) + 5}" fill="${PAL.tomatoDk}"/>
    </g>`, 'c', clipOf([prims[0]]));
}

/** The motor's spinning pulley (decoration inside the housing). origin = axle. */
export function motorPulleyArt(): Art {
  const R = m(MOTOR.pulleyR);
  const e = Math.ceil(R + 2);
  return doc({ x: -e, y: -e, w: 2 * e, h: 2 * e }, `
    <circle r="${R}" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2.5"/>
    <circle r="${R - 5}" fill="${PAL.steelLt}"/>
    <path d="M ${-R + 4} 0 H ${R - 4} M 0 ${-R + 4} V ${R - 4}" stroke="${PAL.steelDk}" stroke-width="3" stroke-linecap="round"/>
    <circle r="3" fill="${PAL.ink}"/>`);
}

/** An electromagnet: an iron core wound with copper wire. Glows a little when on. origin = centre. */
export function magnetArt(on: boolean): Art {
  const prims = magnetShape();
  const box = bounds(prims);
  const C = MAGNET.core;
  const hw = m(C.hw) - 4, hh = m(C.hh) - 4;
  let coil = '';
  for (let y = -hh + 9; y < hh - 9; y += 5) coil += `<path d="M ${-hw} ${y} h ${2 * hw}" stroke="${on ? '#E0873A' : '#C46A2A'}" stroke-width="3.2"/><path d="M ${-hw} ${y - 1.2} h ${2 * hw}" stroke="${on ? '#FFC58A' : '#E0873A'}" stroke-width="1"/>`;
  return doc(box, `
    ${base(prims, PAL.iron)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="8" fill="${PAL.ironLt}"/>
      <rect x="${-hw}" y="${hh - 8}" width="${2 * hw}" height="8" fill="${PAL.ironLt}"/>
      ${coil}
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${2 * hh}" fill="${on ? PAL.mustardLt : 'none'}" opacity="0.25"/>
    </g>`, 'c', clipOf(prims));
}

/** Two brass prongs on a plate: rest a steel ball across them to close the circuit. origin = bottom centre. */
export function socketArt(): Art {
  const prims = socketShape();
  const box = bounds(prims);
  return doc(box, `
    ${base([prims[0]], PAL.iron, 2.5)}
    ${base(prims.slice(1), PAL.mustard, 2.5)}
    ${prims.slice(1).map(px).map((p) => p.k === 'capsule' ? `<line x1="${p.x1}" y1="${p.y1 - 1.5}" x2="${p.x2}" y2="${p.y2 - 1.5}" stroke="${PAL.mustardLt}" stroke-width="1.6" stroke-linecap="round"/>` : '').join('')}`);
}

// ---------- Wild Garden: mushroom, leaf, tree, apple, flower pot ----------

/** A red-capped mushroom with cream spots. origin = bottom centre. */
export function mushroomArt(): Art {
  const prims = mushroomShape();
  const box = bounds(prims);
  const C = MUSHROOM.cap;
  const cy = -m(C.y), chw = m(C.hw) - 4, chh = m(C.hh) - 4;
  const spot = (x: number, y: number, r: number) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.75}" fill="${PAL.cream}"/>`;
  return doc(box, `
    ${base([prims[0]], PAL.cream)}
    <rect x="${m(MUSHROOM.stem.hw) - 10}" y="${-m(MUSHROOM.stem.y + MUSHROOM.stem.hh) + 4}" width="5" height="${m(2 * MUSHROOM.stem.hh) - 8}" fill="${PAL.paper}" opacity="0.9"/>
    ${base([prims[1]], PAL.tomato)}
    <g clip-path="url(#c)">
      <rect x="${-chw}" y="${cy + chh * 0.35}" width="${2 * chw}" height="${chh}" fill="${PAL.tomatoDk}"/>
      ${spot(-chw * 0.55, cy - chh * 0.2, 6)}${spot(chw * 0.05, cy - chh * 0.45, 5)}${spot(chw * 0.6, cy - chh * 0.05, 6.5)}${spot(-chw * 0.15, cy + chh * 0.35, 3.5)}
      <path d="M ${-chw * 0.8} ${cy - chh * 0.55} Q ${-chw * 0.5} ${cy - chh * 0.95} ${-chw * 0.1} ${cy - chh * 0.9}" fill="none" stroke="${PAL.tomatoLt}" stroke-width="3" stroke-linecap="round"/>
    </g>`, 'c', clipOf([prims[1]]));
}

/** A green leaf with a midrib. origin = centre. */
export function leafArt(): Art {
  const prims = leafShape();
  const box = bounds(prims);
  const hw = m(LEAF.hw) - 3;
  return doc(box, `
    ${base(prims, PAL.leaf, 3)}
    <path d="M ${-hw} 0 H ${hw}" stroke="${PAL.leafDk}" stroke-width="1.6"/>
    <path d="M ${-hw * 0.5} -1 l 6 -2 M ${hw * 0.1} -1 l 6 -2 M ${-hw * 0.2} 1 l 6 2" stroke="${PAL.leafLt}" stroke-width="1.2" stroke-linecap="round"/>`);
}

/** An apple tree (the branch reaches to the right; flip it with dir -1). origin = bottom of the trunk. */
export function treeArt(dir: 1 | -1 = 1): Art {
  const prims = treeShape(dir);
  const box = bounds(prims);
  const T = TREE;
  const cy = -m(T.crown.y), R = m(T.crown.r) - 4;
  const thw = m(T.trunk.hw) - 4;
  let bark = '';
  for (let y = -m(2 * T.trunk.hh) + 20; y < -16; y += 26) bark += `<path d="M ${-thw + 3} ${y} q 4 6 0 12" fill="none" stroke="${PAL.barkDk}" stroke-width="1.8" stroke-linecap="round"/><path d="M ${thw - 4} ${y + 12} q -4 5 0 10" fill="none" stroke="${PAL.barkLt}" stroke-width="1.6" stroke-linecap="round"/>`;
  const leafy = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  return docWithClips(box, prims, `
    ${base([prims[0], prims[2]], PAL.bark)}
    <g clip-path="url(#t)">${bark}<rect x="${-thw}" y="${-m(2 * T.trunk.hh)}" width="5" height="${m(2 * T.trunk.hh)}" fill="${PAL.barkLt}" opacity="0.6"/></g>
    ${base([prims[1]], PAL.leaf)}
    <g clip-path="url(#c)">
      ${leafy(R * 0.3, cy + R * 0.35, R * 0.85, PAL.leafDk)}
      ${leafy(-R * 0.35, cy - R * 0.3, R * 0.45, PAL.leafLt)}
      ${leafy(R * 0.25, cy - R * 0.45, R * 0.3, PAL.leafLt)}
      ${leafy(-R * 0.55, cy + R * 0.3, R * 0.3, PAL.leaf)}
      <path d="M ${-R * 0.6} ${cy - R * 0.1} q 8 -6 16 0 M ${R * 0.1} ${cy + R * 0.2} q 8 -6 16 0 M ${-R * 0.2} ${cy - R * 0.65} q 7 -5 14 0" fill="none" stroke="${PAL.leafDk}" stroke-width="2" stroke-linecap="round"/>
    </g>`);
}

/** A document with two clip paths: c = the crown, t = the trunk and branch. */
function docWithClips(box: Art['box'], prims: Prim[], body: string): Art {
  const defs = `<defs><clipPath id="c">${clipOf([prims[1]])}</clipPath><clipPath id="t">${clipOf([prims[0], prims[2]])}</clipPath></defs>`;
  return { box, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" width="${box.w}" height="${box.h}">${defs}${body}</svg>` };
}

/** A shiny red apple with a stalk and leaf (drawn inside its circle). origin = centre. */
export function appleArt(): Art {
  const prims = appleShape();
  const box = bounds(prims);
  const R = m(APPLE.r) - 3;
  return doc(box, `
    ${base(prims, PAL.tomato, 3)}
    <g clip-path="url(#c)">
      <circle cx="${R * 0.3}" cy="${R * 0.35}" r="${R}" fill="${PAL.tomatoDk}" opacity="0.5"/>
      <ellipse cx="${-R * 0.4}" cy="${-R * 0.25}" rx="${R * 0.22}" ry="${R * 0.35}" fill="${PAL.tomatoLt}" opacity="0.9"/>
      <path d="M 0 ${-R * 0.95} q 1 ${R * 0.3} 0 ${R * 0.5}" stroke="${PAL.barkDk}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <path d="M 1 ${-R * 0.62} q ${R * 0.45} ${-R * 0.35} ${R * 0.7} ${-R * 0.05} q ${-R * 0.35} ${R * 0.25} ${-R * 0.7} ${R * 0.05} Z" fill="${PAL.leaf}" stroke="${PAL.leafDk}" stroke-width="1"/>
    </g>`, 'c', clipOf(prims, 3));
}

/** A terracotta flower pot full of soil. origin = bottom centre. */
export function potArt(): Art {
  const prims = potShape();
  const box = bounds([...prims, ...potHeadShape().map((p) => ({ ...p, y: POT.start }))]);
  const P = POT.pot;
  const top = -m(P.y + P.hh) + 4, bot = -m(P.y - P.hh) - 4, hw = m(P.hw) - 4;
  return doc(box, `
    ${base(prims, PAL.clay)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${top}" width="${2 * hw}" height="9" fill="${PAL.clayLt}"/>
      <rect x="${-hw}" y="${top + 9}" width="${2 * hw}" height="2.5" fill="${PAL.clayDk}"/>
      <rect x="${-hw + 4}" y="${top + 1}" width="${2 * hw - 8}" height="5" rx="2.5" fill="${PAL.barkDk}"/>
      <rect x="${hw - 10}" y="${top + 12}" width="10" height="${bot - top - 12}" fill="${PAL.clayDk}" opacity="0.6"/>
      <path d="M ${-hw * 0.4} ${(top + bot) / 2 + 5} q 8 -5 16 0" fill="none" stroke="${PAL.clayLt}" stroke-width="2" stroke-linecap="round"/>
    </g>`, 'c', clipOf(prims));
}

/** The sunflower's head: a brown seed disc ringed with yellow petals (all inside its platform). origin = centre. */
export function potHeadArt(): Art {
  const prims = potHeadShape();
  const box = bounds(prims);
  const hw = m(POT.head.hw) - 3, hh = m(POT.head.hh) - 3;
  let petals = '';
  for (let x = -hw + 4; x <= hw - 4; x += 7) petals += `<ellipse cx="${x}" cy="0" rx="3.2" ry="${hh}" fill="${PAL.mustardLt}"/>`;
  return doc(box, `
    ${base(prims, PAL.mustard, 3)}
    <g clip-path="url(#c)">${petals}
      <rect x="${-hw * 0.45}" y="${-hh}" width="${hw * 0.9}" height="${2 * hh}" rx="3" fill="${PAL.barkDk}"/>
      <path d="M ${-hw * 0.3} -1 h ${hw * 0.6}" stroke="${PAL.bark}" stroke-width="1.5" stroke-dasharray="2 3"/>
    </g>`, 'c', clipOf(prims, 3));
}


// ---------- Windy Hill: paper plane, pinwheel, vent, sail cart ----------

/** A folded paper plane, side on, nose to the right. origin = centre. */
export function planeArt(): Art {
  const prims = planeShape();
  const box = bounds(prims);
  const hw = m(PLANE.hw) - 3, hh = m(PLANE.r) - 3;
  return doc(box, `
    ${base(prims, PAL.cream, 3)}
    <g clip-path="url(#c)">
      <path d="M ${-hw} ${-hh} L ${hw} ${hh * 0.2} L ${-hw} ${hh} Z" fill="${PAL.paper}"/>
      <path d="M ${-hw} ${hh * 0.15} L ${hw} ${hh * 0.2}" stroke="${PAL.skyDk}" stroke-width="1.6"/>
      <path d="M ${-hw * 0.6} ${-hh} L ${hw * 0.6} ${hh * 0.1}" stroke="${PAL.steel}" stroke-width="1.1"/>
      <rect x="${-hw}" y="${hh - 2}" width="${2 * hw}" height="2" fill="${PAL.skyLt}"/>
      <path d="M ${-hw * 0.2} ${-hh * 0.4} h 6" stroke="${PAL.tomato}" stroke-width="2" stroke-linecap="round"/>
    </g>`, 'c', clipOf(prims, 3));
}

/** The pinwheel's stick, base and round face (the petals spin on top). origin = hub. */
export function pinwheelStandArt(): Art {
  const prims = pinwheelShape();
  const box = bounds(prims);
  const R = m(PINWHEEL.disk) - 4;
  return doc(box, `
    ${base(prims.slice(1), PAL.wood, 3)}
    ${base([prims[0]], PAL.cream)}
    <circle r="${R - 3}" fill="${PAL.skyLt}" opacity="0.7"/>
    <circle r="${R - 3}" fill="none" stroke="${PAL.sky}" stroke-width="2" stroke-dasharray="4 5"/>
    <rect x="${-m(PINWHEEL.base.hw) + 3}" y="${-m(PINWHEEL.base.y + PINWHEEL.base.hh) + 3}" width="${m(2 * PINWHEEL.base.hw) - 6}" height="2" fill="${PAL.woodLt}"/>`);
}

/** Four bright curled petals (decoration inside the face). origin = hub. */
export function pinwheelBladesArt(): Art {
  const R = m(PINWHEEL.disk) - 8;
  const e = Math.ceil(R + 2);
  const box = { x: -e, y: -e, w: 2 * e, h: 2 * e };
  const cols = [[PAL.tomato, PAL.tomatoLt], [PAL.mustard, PAL.mustardLt], [PAL.teal, PAL.tealLt], ['#8E6FC9', '#B9A3E8']];
  let petals = '';
  cols.forEach(([c, lt], k) => {
    petals += `<g transform="rotate(${k * 90})">
      <path d="M 0 0 L ${R * 0.05} ${-R * 0.98} Q ${R * 0.75} ${-R * 0.75} ${R * 0.7} 0 Z" fill="${c}" stroke="${PAL.ink}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M 0 0 L ${R * 0.05} ${-R * 0.98} L ${R * 0.32} ${-R * 0.3} Z" fill="${lt}"/>
    </g>`;
  });
  return doc(box, `${petals}<circle r="${m(PINWHEEL.hubR) - 2}" fill="${PAL.cream}" stroke="${PAL.ink}" stroke-width="2.2"/><circle r="3" fill="${PAL.tomato}" stroke="${PAL.ink}" stroke-width="1.5"/>`);
}

/** A metal floor vent with slats. origin = bottom centre. */
export function ventArt(): Art {
  const prims = ventShape();
  const box = bounds(prims);
  const G = VENT.grate;
  const hw = m(G.hw) - 3, y0 = -m(G.y + G.hh) + 3, y1 = -m(G.y - G.hh) - 3;
  let slats = '';
  for (let x = -hw + 6; x < hw - 3; x += 8) slats += `<rect x="${x}" y="${y0 + 1.5}" width="3.5" height="${y1 - y0 - 3}" rx="1.5" fill="${PAL.ironDk}"/>`;
  return doc(box, `
    ${base(prims, PAL.steel, 3)}
    <g clip-path="url(#c)">${slats}<rect x="${-hw}" y="${y0}" width="${2 * hw}" height="1.6" fill="${PAL.steelLt}"/></g>`, 'c', clipOf(prims, 3));
}

/** The sail cart's deck, mast and sail (its wheels are drawn separately so they can turn). origin = deck centre. */
export function cartArt(): Art {
  const prims = cartShape();
  const box = bounds(prims);
  const [deck, , , mast, sail] = prims;
  const S = CART.sail;
  const sx0 = m(S.x - S.hw) + 4, sx1 = m(S.x + S.hw) - 4, sy0 = -m(S.y + S.hh) + 4, sy1 = -m(S.y - S.hh) - 4;
  const D = CART.deck;
  const dhw = m(D.hw) - 4, dhh = m(D.hh) - 4;
  return doc(box, `
    ${base([mast], PAL.woodDk, 3)}
    ${base([sail], PAL.cream)}
    <g clip-path="url(#s)">
      <rect x="${sx0}" y="${(sy0 + sy1) / 2 - 6}" width="${sx1 - sx0}" height="12" fill="${PAL.tomato}"/>
      <rect x="${sx0}" y="${sy0}" width="${sx1 - sx0}" height="5" fill="${PAL.tomatoLt}" opacity="0.6"/>
      <path d="M ${sx1 - 6} ${sy0} V ${sy1}" stroke="${PAL.paper}" stroke-width="3" opacity="0.9"/>
    </g>
    ${base([deck], PAL.wood, 3.5)}
    <rect x="${-dhw}" y="${-dhh}" width="${2 * dhw}" height="2.2" fill="${PAL.woodLt}"/>
    <circle cx="${-dhw + 6}" cy="0.5" r="1.6" fill="${PAL.ink}"/><circle cx="${dhw - 6}" cy="0.5" r="1.6" fill="${PAL.ink}"/>`, 's', clipOf([sail]));
}

/** A cart wheel with spokes. origin = axle. */
export function cartWheelArt(): Art {
  const r = CART.wheel.r;
  const prims: Prim[] = [{ k: 'circle', x: 0, y: 0, r }];
  const box = bounds(prims);
  const R = m(r) - 4;
  return doc(box, `
    ${base(prims, PAL.navy, 3.5)}
    <circle r="${R - 3}" fill="${PAL.navyLt}"/>
    <path d="M ${-R + 3} 0 H ${R - 3} M 0 ${-R + 3} V ${R - 3}" stroke="${PAL.navy}" stroke-width="2.6"/>
    <circle r="3.5" fill="${PAL.mustard}" stroke="${PAL.ink}" stroke-width="1.5"/>`);
}

// ---------- Hot Stuff: candle, paper, log, rocket ----------

/** A fat red candle on a brass saucer (its wick and flame are drawn live). origin = bottom centre. */
export function candleArt(): Art {
  const prims = candleShape();
  const box = bounds(prims);
  const W = CANDLE.wax;
  const top = -m(W.y + W.hh) + 4, bot = -m(W.y - W.hh) - 4, hw = m(W.hw) - 4;
  return doc(box, `
    ${base([prims[1]], PAL.tomato)}
    <g clip-path="url(#c)">
      <rect x="${hw - 5}" y="${top}" width="5" height="${bot - top}" fill="${PAL.tomatoDk}" opacity="0.7"/>
      <rect x="${-hw + 2}" y="${top + 4}" width="3" height="${bot - top - 10}" rx="1.5" fill="${PAL.tomatoLt}"/>
      <path d="M ${-hw} ${top + 2} q 4 8 8 2 q 3 10 6 0 q 2 6 ${hw * 2 - 14} 0 V ${top - 2} H ${-hw} Z" fill="${PAL.tomatoLt}"/>
    </g>
    ${base([prims[0]], PAL.mustard, 2.5)}
    <rect x="${-m(CANDLE.saucer.hw) + 3}" y="${-m(CANDLE.saucer.y + CANDLE.saucer.hh) + 2.5}" width="${m(2 * CANDLE.saucer.hw) - 6}" height="1.6" fill="${PAL.mustardLt}"/>`, 'c', clipOf([prims[1]]));
}

/** A sheet of paper with ruled lines. origin = centre. */
export function paperArt(lenM: number): Art {
  const prims = paperShape(lenM);
  const box = bounds(prims);
  const hw = m(lenM / 2) - 2.5, hh = m(PAPER.hh) - 2.5;
  let lines = '';
  for (let x = -hw + 10; x < hw - 4; x += 12) lines += `<path d="M ${x} ${-hh + 1} v ${2 * hh - 2}" stroke="${PAL.skyLt}" stroke-width="1.4"/>`;
  return doc(box, `
    ${base(prims, PAL.cream, 2.5)}
    <g clip-path="url(#c)">${lines}<path d="M ${-hw + 5} ${-hh} v ${2 * hh}" stroke="${PAL.tomatoLt}" stroke-width="1.4"/></g>`, 'c', clipOf(prims, 2.5));
}

/** A round log with bark and a cut end. origin = centre. */
export function logArt(lenM: number): Art {
  const prims = logShape(lenM);
  const box = bounds(prims);
  const hw = m(lenM / 2) - 4, hh = m(LOG.hh) - 4;
  let bark = '';
  for (let x = -hw + 14, i = 0; x < hw - 24; x += 19 + (i % 3) * 6, i++) {
    const y = ((i * 7) % 11) - 5;
    bark += `<path d="M ${x} ${y} q 6 ${i % 2 ? -3 : 3} 13 0" fill="none" stroke="${PAL.barkDk}" stroke-width="2" stroke-linecap="round"/>`;
  }
  const ex = hw - hh * 0.75;
  return doc(box, `
    ${base(prims, PAL.bark)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="4" fill="${PAL.barkLt}"/>
      <rect x="${-hw}" y="${hh - 4}" width="${2 * hw}" height="4" fill="${PAL.barkDk}"/>
      ${bark}
      <ellipse cx="${ex}" cy="0" rx="${hh * 0.75}" ry="${hh}" fill="${PAL.woodLt}" stroke="${PAL.ink}" stroke-width="2"/>
      <ellipse cx="${ex}" cy="0" rx="${hh * 0.45}" ry="${hh * 0.6}" fill="none" stroke="${PAL.wood}" stroke-width="1.6"/>
      <ellipse cx="${ex}" cy="0" rx="${hh * 0.15}" ry="${hh * 0.22}" fill="${PAL.woodDk}"/>
    </g>`, 'c', clipOf(prims));
}

/** A striped firework rocket with fins (its fuse is drawn live). origin = centre. */
export function rocketArt(): Art {
  const prims = rocketShape();
  const box = bounds(prims);
  const B = ROCKET.body;
  const top = -m(B.y + B.hh) + 4, bot = -m(B.y - B.hh) - 4, hw = m(B.hw) - 4;
  return doc(box, `
    ${base([prims[1]], PAL.navy, 3)}
    ${base([prims[0]], PAL.cream)}
    <g clip-path="url(#c)">
      <path d="M ${-hw} ${top + 14} Q 0 ${top - 6} ${hw} ${top + 14} V ${top - 4} H ${-hw} Z" fill="${PAL.mustard}"/>
      <rect x="${-hw}" y="${top + 20}" width="${2 * hw}" height="7" fill="${PAL.tomato}"/>
      <rect x="${-hw}" y="${top + 33}" width="${2 * hw}" height="7" fill="${PAL.tomato}"/>
      <rect x="${hw - 4}" y="${top}" width="4" height="${bot - top}" fill="${PAL.steel}" opacity="0.5"/>
      <path d="${starPath(0, top + 52, 5, 2.2)}" fill="${PAL.mustard}" stroke="${PAL.ink}" stroke-width="1"/>
    </g>`, 'c', clipOf([prims[0]]));
}


// ---------- Block Quarry: blocks, powder keg, mine cart ----------

/** Each block is an 8 × 8 grid of chunky pixels inside its ink outline. Our own textures and colours. */
const BLOCK_TEX: Record<BlockKind, { cols: string[]; map: string }> = {
  dirt: { cols: ['#9A6A44', '#7E5434', '#B5845A', '#6A4429'], map: '01002100|10010030|00210001|02000120|00130002|10020010|02001003|00100210' },
  stone: { cols: ['#9C9C98', '#85857F', '#B4B4AE', '#6E6E69'], map: '00010020|01200100|00001300|20100002|01003100|00020010|13000201|00100020' },
  sand: { cols: ['#F0D58C', '#E2C274', '#FAE6AE', '#D4AE5E'], map: '00200100|01000020|20003000|00100002|00020100|30000020|00102000|02000013' },
  wood: { cols: ['#C8925A', '#A8743A', '#DDAE76', '#8C5A30'], map: '22222222|00010000|00000100|33333333|22222222|01000001|00000100|33333333' },
  crystal: { cols: ['#8E8E8A', '#787873', '#E86FB0', '#7FE0E0'], map: '00100010|02210130|00221330|10022300|00332210|03312200|03100120|00010000' },
};

export function blockArt(kind: BlockKind): Art {
  const prims = blockShape();
  const box = bounds(prims);
  const T = BLOCK_TEX[kind];
  const n = 8, s0 = m(BLOCK.hw) - 4, px = (2 * s0) / n;
  let cells = '';
  T.map.split('|').forEach((row, j) => {
    for (let i = 0; i < n; i++) {
      const c = T.cols[+row[i]];
      cells += `<rect x="${(-s0 + i * px).toFixed(2)}" y="${(-s0 + j * px).toFixed(2)}" width="${(px + 0.3).toFixed(2)}" height="${(px + 0.3).toFixed(2)}" fill="${c}"/>`;
    }
  });
  const glint = kind === 'crystal' ? `<rect x="${(-s0 + 3 * px).toFixed(2)}" y="${(-s0 + 2 * px).toFixed(2)}" width="${(px * 0.5).toFixed(2)}" height="${(px * 0.5).toFixed(2)}" fill="#fff" opacity="0.9"/>` : '';
  return doc(box, `
    ${base(prims, T.cols[0])}
    <g clip-path="url(#c)">${cells}${glint}
      <rect x="${-s0}" y="${-s0}" width="${2 * s0}" height="2.5" fill="#fff" opacity="0.18"/>
      <rect x="${-s0}" y="${s0 - 2.5}" width="${2 * s0}" height="2.5" fill="#000" opacity="0.15"/>
    </g>`, 'c', clipOf(prims));
}

/** A wooden powder keg with iron hoops and a short fuse. origin = centre. */
export function kegArt(): Art {
  const prims = kegShape();
  const box = bounds(prims);
  const hw = m(KEG.hw) - 4, hh = m(KEG.hh) - 4;
  let staves = '';
  for (let x = -hw + 7; x < hw - 3; x += 8) staves += `<path d="M ${x} ${-hh} Q ${x + (x < 0 ? -2 : 2)} 0 ${x} ${hh}" stroke="${PAL.woodDk}" stroke-width="1.4" fill="none"/>`;
  return doc(box, `
    ${base(prims, PAL.wood)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${2 * hh}" fill="${PAL.wood}"/>
      ${staves}
      <rect x="${hw - 7}" y="${-hh}" width="7" height="${2 * hh}" fill="${PAL.woodDk}" opacity="0.45"/>
      <rect x="${-hw}" y="${-hh * 0.62}" width="${2 * hw}" height="5" fill="${PAL.iron}" stroke="${PAL.ink}" stroke-width="1.2"/>
      <rect x="${-hw}" y="${hh * 0.62 - 5}" width="${2 * hw}" height="5" fill="${PAL.iron}" stroke="${PAL.ink}" stroke-width="1.2"/>
      <circle cx="0" cy="2" r="7.5" fill="${PAL.tomato}" stroke="${PAL.ink}" stroke-width="1.6"/>
      <path d="M -1 -2 h 2 l -0.6 5 h -0.8 Z M -1 5 h 2 v 1.8 h -2 Z" fill="${PAL.cream}"/>
    </g>`, 'c', clipOf(prims));
}

/** An iron mine cart tub (its wheels are drawn separately). origin = centre of its floor. */
export function minecartArt(): Art {
  const prims = minecartShape();
  const box = bounds(prims);
  return doc(box, `
    ${base(prims, PAL.iron)}
    ${prims.map(px).map((p) => p.k === 'rbox' ? `<rect x="${p.x - p.hw + 4}" y="${p.y - p.hh + 4}" width="${Math.max(0, 2 * p.hw - 8)}" height="2" fill="${PAL.ironLt}"/>` : '').join('')}
    <circle cx="${-m(MINECART.side.x)}" cy="${-m(MINECART.side.y + 0.12)}" r="1.8" fill="${PAL.ink}"/><circle cx="${m(MINECART.side.x)}" cy="${-m(MINECART.side.y + 0.12)}" r="1.8" fill="${PAL.ink}"/>
    <circle cx="${-m(MINECART.side.x)}" cy="${-m(MINECART.side.y - 0.08)}" r="1.8" fill="${PAL.ink}"/><circle cx="${m(MINECART.side.x)}" cy="${-m(MINECART.side.y - 0.08)}" r="1.8" fill="${PAL.ink}"/>`);
}

export function minecartWheelArt(): Art {
  const r = MINECART.wheel.r;
  const prims: Prim[] = [{ k: 'circle', x: 0, y: 0, r }];
  const box = bounds(prims);
  const R = m(r) - 4;
  return doc(box, `
    ${base(prims, PAL.ironDk, 3.5)}
    <circle r="${R - 3}" fill="${PAL.steelDk}"/>
    <path d="M ${-R + 3} 0 H ${R - 3} M 0 ${-R + 3} V ${R - 3}" stroke="${PAL.ironDk}" stroke-width="2.6"/>
    <circle r="3" fill="${PAL.steelLt}" stroke="${PAL.ink}" stroke-width="1.5"/>`);
}

// ---------- machine parts: flap door, winch, pail ----------

/** The flap door's hinge pin: an iron knuckle with a bolt. origin = the hinge. */
export function flapdoorPinArt(): Art {
  const prims = flapdoorPinShape();
  const box = bounds(prims);
  const R = m(FLAPDOOR.pin) - 3;
  return doc(box, `
    ${base(prims, PAL.iron, 3)}
    <path d="M ${-R * 0.7} ${-R * 0.45} A ${R * 0.85} ${R * 0.85} 0 0 1 ${R * 0.55} ${-R * 0.7}" fill="none" stroke="${PAL.ironLt}" stroke-width="2.4" stroke-linecap="round"/>
    <circle r="3.6" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="1.8"/>
    <circle r="1.3" fill="${PAL.ink}"/>`);
}

/** The door panel, origin = the hinge, reaching lenM along +x: boards with red iron straps. */
export function flapdoorPanelArt(lenM: number): Art {
  const prims = flapdoorPanelShape(lenM);
  const box = bounds(prims);
  const L = m(lenM), hh = m(FLAPDOOR.hh) - 4;
  // board seams across the panel, and two painted straps
  let seams = '';
  for (let x = 26; x < L - 16; x += 24) seams += `<path d="M ${x} ${-hh} V ${hh}" stroke="${PAL.woodDk}" stroke-width="1.6"/>`;
  const strap = (x: number) => `<rect x="${x - 5}" y="${-hh}" width="10" height="${2 * hh}" fill="${PAL.tomato}"/><rect x="${x - 5}" y="${-hh}" width="10" height="2.5" fill="${PAL.tomatoLt}"/><circle cx="${x}" cy="0" r="1.8" fill="${PAL.ink}"/>`;
  return doc(box, `
    ${base(prims, PAL.wood)}
    <g clip-path="url(#c)">
      <rect x="0" y="${-hh}" width="${L}" height="3" fill="${PAL.woodLt}"/>
      <rect x="0" y="${hh - 3.5}" width="${L}" height="3.5" fill="${PAL.woodDk}"/>
      ${seams}
      ${strap(L * 0.38)}${strap(L - 22)}
      <rect x="-12" y="${-hh}" width="${Math.min(L * 0.3, 34) + 12}" height="${2 * hh}" fill="${PAL.iron}"/>
      <rect x="-12" y="${-hh}" width="${Math.min(L * 0.3, 34) + 12}" height="2.5" fill="${PAL.ironLt}"/>
      <circle cx="${Math.min(L * 0.3, 34) - 5}" cy="0" r="1.8" fill="${PAL.ink}"/>
    </g>`, 'c', `<rect x="${-m(FLAPDOOR.hh) + 4}" y="${-hh}" width="${L + m(FLAPDOOR.hh) - 8}" height="${2 * hh}" rx="${hh}"/>`);
}

/** The winch: a wooden drum with iron rims on a ceiling bracket. origin = the axle. */
export function winchArt(): Art {
  const prims = winchShape();
  const box = bounds(prims);
  const W = WINCH;
  const py = -m(W.plate.y), phw = m(W.plate.hw) - 3;
  const R = m(W.drum) - 4;
  return doc(box, `
    ${base(prims.slice(1), PAL.steel, 3)}
    <rect x="${-phw}" y="${py - m(W.plate.hh) + 3}" width="${2 * phw}" height="3" fill="${PAL.steelLt}"/>
    <circle cx="${-phw + 5}" cy="${py}" r="2" fill="${PAL.ink}"/><circle cx="${phw - 5}" cy="${py}" r="2" fill="${PAL.ink}"/>
    ${base([prims[0]], PAL.wood)}
    <g clip-path="url(#c)">
      <circle r="${R}" fill="none" stroke="${PAL.woodDk}" stroke-width="4"/>
      <circle r="${R - 6}" fill="${PAL.woodLt}"/>
    </g>`, 'c', clipOf([prims[0]]));
}

/** The winch's turning face: ratchet teeth round the edge and the belt pulley (inside the drum). */
export function winchDrumArt(): Art {
  const R = m(WINCH.drum) - 5, hub = m(WINCH.hubR);
  const e = Math.ceil(R + 2);
  let teeth = '';
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5, a2 = a + Math.PI / 10;
    teeth += `L ${(Math.cos(a) * R).toFixed(2)} ${(Math.sin(a) * R).toFixed(2)} L ${(Math.cos(a2) * (R - 4)).toFixed(2)} ${(Math.sin(a2) * (R - 4)).toFixed(2)} `;
  }
  return doc({ x: -e, y: -e, w: 2 * e, h: 2 * e }, `
    <path d="M ${R} 0 ${teeth} Z" fill="${PAL.mustard}" stroke="${PAL.ink}" stroke-width="2" stroke-linejoin="round"/>
    <circle r="${hub}" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2.5"/>
    <path d="M ${-hub + 3} 0 H ${hub - 3} M 0 ${-hub + 3} V ${hub - 3}" stroke="${PAL.steelDk}" stroke-width="2.4" stroke-linecap="round"/>
    <circle r="2.2" fill="${PAL.ink}"/>`);
}

/** A pail (bucket): a tin pail painted teal, with steel bands. origin = bottom centre. */
export function pailArt(): Art {
  const prims = pailShape();
  const box = bounds(prims);
  const P = PAIL;
  const iw = m(P.inner), ow = m(P.inner + P.t) - 4, top = -m(P.wall) + 4, t = m(P.t);
  const band = (y: number) => `<rect x="${-ow}" y="${y}" width="${2 * ow}" height="4" fill="${PAL.steelLt}"/><rect x="${-ow}" y="${y + 3}" width="${2 * ow}" height="1.5" fill="${PAL.steelDk}"/>`;
  return doc(box, `
    ${base(prims, PAL.teal)}
    <g clip-path="url(#c)">
      <rect x="${-ow}" y="${top}" width="5" height="${m(P.wall)}" fill="${PAL.tealLt}"/>
      <rect x="${iw + 1}" y="${top}" width="${ow - iw - 1}" height="${m(P.wall)}" fill="${PAL.tealDk}"/>
      ${band(top)}${band(-t - 2)}
      <circle cx="${-iw - t / 2}" cy="${top + 12}" r="1.6" fill="${PAL.ink}"/><circle cx="${iw + t / 2}" cy="${top + 12}" r="1.6" fill="${PAL.ink}"/>
    </g>`, 'c', clipOf(prims));
}

/**
 * The inside of the pail, seen past its open front (decoration: in 2D only its floor and sides are
 * solid, so things drop in front of this). Drawn behind everything in it.
 */
export function pailBackArt(): Art {
  const P = PAIL;
  const iw = m(P.inner), top = -m(P.wall), bot = -m(P.t);
  const box = { x: Math.floor(-iw - 1), y: Math.floor(top - 1), w: Math.ceil(2 * iw + 2), h: Math.ceil(bot - top + 2) };
  let ribs = '';
  for (let x = -iw + 14; x < iw - 6; x += 14) ribs += `<path d="M ${x} ${top + 9} V ${bot}" stroke="${PAL.teal}" stroke-width="2" opacity="0.5"/>`;
  return doc(box, `
    <rect x="${-iw}" y="${top}" width="${2 * iw}" height="${bot - top}" fill="${PAL.tealDk}"/>
    ${ribs}
    <rect x="${-iw}" y="${top}" width="${2 * iw}" height="7" fill="${PAL.tealLt}"/>
    <rect x="${-iw}" y="${top + 6}" width="${2 * iw}" height="2" fill="${PAL.ink}" opacity="0.5"/>`);
}

/** The pail's wire handle (drawn, not solid: things drop in past it). Ropes tie on at its top. */
export function pailHandleArt(): Art {
  const P = PAIL;
  const x = m(P.inner + P.t / 2), y0 = -m(P.wall) + 6, yt = -m(P.handle);
  const box = { x: Math.floor(-x - 6), y: Math.floor(yt - 6), w: Math.ceil(2 * x + 12), h: Math.ceil(y0 - yt + 12) };
  // a cubic's middle is at ¼ (ends) + ¾ (controls): put the controls so its top is the rope point
  const yc = ((4 * yt - y0) / 3).toFixed(2);
  const d = `M ${-x} ${y0} C ${-x} ${yc}, ${x} ${yc}, ${x} ${y0}`;
  return doc(box, `
    <path d="${d}" fill="none" stroke="${PAL.ink}" stroke-width="6" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="${PAL.steel}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="${-x}" cy="${y0}" r="4" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2"/>
    <circle cx="${x}" cy="${y0}" r="4" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="2"/>`);
}

// ---------- clockwork toys: flip flap, pop-up spring, wind-up mouse ----------

/** The flip flap's bracket and brass hinge barrel. origin = the hinge. */
export function flipflapFrameArt(): Art {
  const prims = flipflapFrameShape();
  const box = bounds([...prims, ...flipflapBoardShape()]);
  const P = FLIPFLAP.plate;
  const py = -m(P.y), phw = m(P.hw) - 3;
  const R = m(FLIPFLAP.knuckle);
  return doc(box, `
    ${base([prims[0]], PAL.iron, 3)}
    <rect x="${-phw}" y="${py - m(P.hh) + 3}" width="${2 * phw}" height="1.8" fill="${PAL.ironLt}"/>
    <circle cx="${-phw + 4}" cy="${py}" r="1.5" fill="${PAL.ink}"/><circle cx="${phw - 4}" cy="${py}" r="1.5" fill="${PAL.ink}"/>
    ${base([prims[1]], PAL.mustard, 2.5)}
    <path d="M ${-R * 0.55} ${-R * 0.25} A ${R * 0.6} ${R * 0.6} 0 0 1 ${R * 0.2} ${-R * 0.6}" fill="none" stroke="${PAL.mustardLt}" stroke-width="1.6" stroke-linecap="round"/>
    <circle r="1.8" fill="${PAL.ink}"/>`);
}

/** The swinging board, hanging down from the hinge (origin). Red with cream bands, like a little door. */
export function flipflapBoardArt(): Art {
  const prims = flipflapBoardShape();
  const box = bounds(prims);
  const B = prims[0] as Extract<Prim, { k: 'rbox' }>;
  const cy = -m(B.y), hh = m(B.hh) - 3, hw = m(B.hw) - 3;
  let bands = '';
  for (let k = 1; k <= 3; k++) bands += `<rect x="${-hw}" y="${cy - hh + (2 * hh * k) / 4 - 2}" width="${2 * hw}" height="4" fill="${PAL.cream}"/>`;
  return doc(box, `
    ${base(prims, PAL.tomato, 3)}
    <g clip-path="url(#c)">
      ${bands}
      <rect x="${hw - 1.6}" y="${cy - hh}" width="1.6" height="${2 * hh}" fill="${PAL.tomatoDk}" opacity="0.8"/>
      <rect x="${-hw}" y="${cy - hh}" width="1.4" height="${2 * hh}" fill="${PAL.tomatoLt}"/>
    </g>`, 'c', clipOf(prims, 3));
}

/** The spring's housing: a teal tin box with one yellow chevron per coil (how hard it throws). origin = bottom centre. */
export function springHousingArt(coils = 1): Art {
  const prims = springHousingShape();
  const box = bounds(prims);
  const H = SPRING.housing;
  const cy = -m(H.y), hw = m(H.hw) - 4, hh = m(H.hh) - 4;
  let chev = '';
  for (let k = 0; k < coils; k++) {
    const x = (k - (coils - 1) / 2) * 11;
    chev += `<path d="M ${x - 4} ${cy + 2.5} L ${x} ${cy - 2.5} L ${x + 4} ${cy + 2.5}" fill="none" stroke="${PAL.ink}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    chev += `<path d="M ${x - 4} ${cy + 2.5} L ${x} ${cy - 2.5} L ${x + 4} ${cy + 2.5}" fill="none" stroke="${PAL.mustardLt}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return doc(box, `
    ${base(prims, PAL.teal)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${cy - hh}" width="${2 * hw}" height="2" fill="${PAL.tealLt}"/>
      <rect x="${-hw}" y="${cy + hh - 2.5}" width="${2 * hw}" height="2.5" fill="${PAL.tealDk}"/>
      <circle cx="${-hw + 3.5}" cy="${cy}" r="1.5" fill="${PAL.ink}"/><circle cx="${hw - 3.5}" cy="${cy}" r="1.5" fill="${PAL.ink}"/>
      ${chev}
    </g>`, 'c', clipOf(prims));
}

/** The spring's plate and, under it, the coil (hidden in the housing until it pops up). origin = plate centre. */
export function springPlateArt(coils = 1): Art {
  const prims = springPlateShape();
  const box = bounds(prims);
  const [plate, coil] = prims as Extract<Prim, { k: 'rbox' }>[];
  const chw = m(coil.hw) - 3, ccy = -m(coil.y), chh = m(coil.hh) - 3;
  const phw = m(plate.hw) - 3.5, phh = m(plate.hh) - 3.5;
  // the coil: 2 turns per coil, drawn as a zig-zag of springy steel
  const turns = 2 * coils;
  let zig = `M ${-chw} ${ccy + chh}`;
  for (let k = 1; k <= turns; k++) zig += ` L ${k % 2 ? chw : -chw} ${ccy + chh - (2 * chh * k) / turns}`;
  return doc(box, `
    ${base([coil], PAL.steelLt, 3)}
    <g clip-path="url(#k)">
      <path d="${zig}" fill="none" stroke="${PAL.ink}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="${zig}" fill="none" stroke="${PAL.steel}" stroke-width="1.6" stroke-linejoin="round"/>
    </g>
    ${base([plate], PAL.tomato, 3.5)}
    <rect x="${-phw}" y="${-phh}" width="${2 * phw}" height="1.8" fill="${PAL.tomatoLt}"/>
    <rect x="${-phw + 6}" y="${-0.9}" width="${2 * phw - 12}" height="1.8" rx="0.9" fill="${PAL.tomatoDk}"/>`, 'k', clipOf([coil], 3));
}

/** A grey clockwork toy mouse facing right (its wheels and key are drawn on top, so they can turn). origin = bottom centre. */
export function mouseArt(): Art {
  const prims = mouseShape(1);
  const box = bounds(prims);
  const M = MOUSE;
  const P = (p: { x: number; y: number }) => [m(p.x), -m(p.y)];
  const [hx, hy] = P(M.head), [sx, sy] = P(M.snout), [ex, ey] = P(M.ear);
  const by = -m(M.body.y), br = m(M.body.r);
  return doc(box, `
    ${base(prims, PAL.steelLt, 2.6)}
    <g clip-path="url(#c)">
      <rect x="${m(M.body.x1) - br}" y="${by + br * 0.35}" width="${m(M.body.x2 - M.body.x1) + 2 * br}" height="${br}" fill="${PAL.steel}"/>
      <path d="M ${m(M.body.x1) - br * 0.6} ${by - br * 0.55} Q ${m(M.body.x1) + 4} ${by - br * 0.95} ${m(M.body.x2)} ${by - br * 0.75}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
      <path d="M ${m(M.body.x1) - br + 3} ${by + 1} H ${m(M.body.x2) + 2}" stroke="${PAL.steelDk}" stroke-width="1.2" stroke-dasharray="2 3"/>
      <circle cx="${ex}" cy="${ey}" r="${m(M.ear.r) - 4.4}" fill="${PAL.pink}"/>
      <ellipse cx="${hx + 2}" cy="${hy + 3.5}" rx="2.8" ry="1.7" fill="${PAL.pinkDk}" opacity="0.7"/>
    </g>
    <circle cx="${hx + 3.2}" cy="${hy - 1.5}" r="1.9" fill="${PAL.ink}"/>
    <circle cx="${hx + 3.7}" cy="${hy - 2.2}" r="0.7" fill="#fff"/>
    <circle cx="${sx + m(M.snout.r) - 2.6}" cy="${sy}" r="2.1" fill="${PAL.tomato}" stroke="${PAL.ink}" stroke-width="1"/>
    <circle cx="${m(M.wheel.x1)}" cy="${-m(M.wheel.y)}" r="${m(M.wheel.r) - 2.6}" fill="${PAL.navy}"/>
    <circle cx="${m(M.wheel.x2)}" cy="${-m(M.wheel.y)}" r="${m(M.wheel.r) - 2.6}" fill="${PAL.navy}"/>`, 'c', clipOf(prims, 2.6));
}

/** One of the mouse's little wheels (drawn over the body so it can turn). origin = axle. */
export function mouseWheelArt(): Art {
  const R = m(MOUSE.wheel.r);
  const box = { x: -Math.ceil(R) - 1, y: -Math.ceil(R) - 1, w: 2 * Math.ceil(R) + 2, h: 2 * Math.ceil(R) + 2 };
  return doc(box, `
    <circle r="${R - 1.3}" fill="${PAL.navy}" stroke="${PAL.ink}" stroke-width="2.6"/>
    <path d="M ${-R + 2.6} 0 H ${R - 2.6}" stroke="${PAL.navyLt}" stroke-width="1.4"/>
    <circle r="1.2" fill="${PAL.mustard}"/>`);
}

/** The brass wind-up key on the mouse's side; it turns while the mouse runs. origin = its pivot. */
export function mouseKeyArt(): Art {
  const box = { x: -8, y: -9, w: 16, h: 18 };
  const lobe = (s: number) => `<path d="M 0 0 C ${-5 * s} ${-2 * s}, ${-5 * s} ${-8 * s}, 0 ${-7.5 * s} C ${5 * s} ${-8 * s}, ${5 * s} ${-2 * s}, 0 0 Z" fill="${PAL.mustard}" stroke="${PAL.ink}" stroke-width="1.5" stroke-linejoin="round"/>`;
  return doc(box, `${lobe(1)}${lobe(-1)}<circle r="2.2" fill="${PAL.mustardDk}" stroke="${PAL.ink}" stroke-width="1.2"/>`);
}

/** The same drawing, mirrored left ↔ right (for parts that face the other way). */
export function mirrored(art: Art): Art {
  const b = art.box;
  const inner = art.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return doc({ x: -(b.x + b.w), y: b.y, w: b.w, h: b.h }, `<g transform="scale(-1 1)">${inner}</g>`);
}

// ---------- version 2.0: sand timer, water balloon, sunbeam kit, sky lantern ----------

/**
 * A sand timer: an hourglass in a wooden frame. Dots on its foot show the setting (one per 2 s).
 * The sand itself is drawn live (it runs). origin = bottom centre.
 */
export function timerArt(secs = 4): Art {
  const prims = timerShape();
  const box = bounds(prims);
  const T = TIMER;
  const hw = m(T.hw) - 4, top = -m(T.h) + 4, bot = -4, cap = m(T.cap);
  const gw = m(T.glassHw), yt = -m(T.h - T.cap), yb = -m(T.cap), yw = -m(T.h / 2);
  const glass = `M ${-gw} ${yt} L ${gw} ${yt} Q ${gw} ${yw - 14} 3 ${yw} Q ${gw} ${yw + 14} ${gw} ${yb} L ${-gw} ${yb} Q ${-gw} ${yw + 14} -3 ${yw} Q ${-gw} ${yw - 14} ${-gw} ${yt} Z`;
  const n = Math.max(1, Math.min(4, Math.round(secs / 2)));
  let dots = '';
  for (let i = 0; i < n; i++) dots += `<circle cx="${(i - (n - 1) / 2) * 7}" cy="${bot - cap / 2 + 2}" r="2.6" fill="${PAL.cream}" stroke="${PAL.ink}" stroke-width="1"/>`;
  return doc(box, `
    ${base(prims, PAL.cream)}
    <g clip-path="url(#c)">
      <path d="${glass}" fill="${PAL.skyLt}" stroke="${PAL.ink}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M ${-gw + 4} ${yt + 6} Q ${-gw + 4} ${yw - 16} -3 ${yw - 6}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
      <rect x="${-hw}" y="${top - 2}" width="${2 * hw}" height="${cap - 2}" fill="${PAL.wood}"/>
      <rect x="${-hw}" y="${top + cap - 6}" width="${2 * hw}" height="2" fill="${PAL.ink}"/>
      <rect x="${-hw}" y="${bot - cap + 4}" width="${2 * hw}" height="${cap}" fill="${PAL.wood}"/>
      <rect x="${-hw}" y="${bot - cap + 4}" width="${2 * hw}" height="2" fill="${PAL.ink}"/>
      <rect x="${-hw}" y="${top}" width="4" height="${bot - top}" fill="${PAL.woodDk}"/>
      <rect x="${hw - 4}" y="${top}" width="4" height="${bot - top}" fill="${PAL.woodDk}"/>
      <rect x="${-hw}" y="${top - 2}" width="${2 * hw}" height="3" fill="${PAL.woodLt}"/>
      ${dots}
    </g>`, 'c', clipOf(prims));
}

/** A water balloon: a round, wobbly bag of water with its knot on top. origin = centre. */
export function waterballoonArt(): Art {
  const prims = waterballoonShape();
  const box = bounds(prims);
  const R = m(WBALLOON.r) - 4;
  return doc(box, `
    ${base(prims, PAL.sky)}
    <g clip-path="url(#c)">
      <path d="M ${-R - 2} ${R * 0.15} Q ${-R * 0.5} ${R * 0.02} 0 ${R * 0.12} T ${R + 2} ${R * 0.1} V ${R + 2} H ${-R - 2} Z" fill="${PAL.skyDk}" opacity="0.7"/>
      <path d="M ${-R * 0.7} ${R * 0.3} Q ${-R * 0.3} ${R * 0.22} ${R * 0.1} ${R * 0.32}" fill="none" stroke="${PAL.skyLt}" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
      <path d="M ${-R * 0.62} ${-R * 0.12} Q ${-R * 0.6} ${-R * 0.6} ${-R * 0.12} ${-R * 0.7}" fill="none" stroke="${PAL.skyLt}" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="${-R * 0.34}" cy="${-R * 0.48}" rx="${R * 0.15}" ry="${R * 0.09}" fill="#fff" opacity="0.9" transform="rotate(-35 ${-R * 0.34} ${-R * 0.48})"/>
      <path d="M -5 ${-R + 1} L 0 ${-R + 9} L 5 ${-R + 1} Z" fill="${PAL.skyDk}" stroke="${PAL.ink}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="0" cy="${-R + 2}" r="3" fill="${PAL.skyDk}" stroke="${PAL.ink}" stroke-width="1.5"/>
    </g>`, 'c', clipOf(prims));
}

/** A sun window: a little wooden window with a bright sun in it. origin = centre. */
export function sunwindowArt(): Art {
  const prims = sunwindowShape();
  const box = bounds(prims);
  const s = m(SUNWINDOW.hw) - 4, f = 7;
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    rays += `<path d="M ${(Math.cos(a) * 9).toFixed(1)} ${(Math.sin(a) * 9).toFixed(1)} L ${(Math.cos(a) * 14).toFixed(1)} ${(Math.sin(a) * 14).toFixed(1)}" stroke="${PAL.mustardDk}" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  return doc(box, `
    ${base(prims, PAL.wood)}
    <g clip-path="url(#c)">
      <rect x="${-s + f}" y="${-s + f}" width="${2 * (s - f)}" height="${2 * (s - f)}" fill="${PAL.skyLt}" stroke="${PAL.ink}" stroke-width="2"/>
      <rect x="${-s + f}" y="${2}" width="${2 * (s - f)}" height="${s - f - 2}" fill="${PAL.sky}" opacity="0.5"/>
      ${rays}
      <circle cx="0" cy="0" r="8" fill="${PAL.mustardLt}" stroke="${PAL.mustardDk}" stroke-width="2"/>
      <path d="M 0 ${-s + f} V ${s - f} M ${-s + f} 0 H ${s - f}" stroke="${PAL.woodDk}" stroke-width="3"/>
      <path d="M 0 ${-s + f} V ${s - f} M ${-s + f} 0 H ${s - f}" stroke="${PAL.ink}" stroke-width="1" opacity="0.5"/>
      <rect x="${-s}" y="${-s}" width="${2 * s}" height="3" fill="${PAL.woodLt}"/>
      <rect x="${s - 3}" y="${-s}" width="3" height="${2 * s}" fill="${PAL.woodDk}"/>
    </g>`, 'c', clipOf(prims));
}

/** A mirror: shiny silver on its face (the top, at rot 0), a wooden back. origin = centre. */
export function mirrorArt(): Art {
  const prims = mirrorShape();
  const box = bounds(prims);
  const hw = m(MIRROR.hw) - 3, hh = m(MIRROR.hh) - 3;
  return doc(box, `
    ${base(prims, PAL.woodDk, 3)}
    <g clip-path="url(#c)">
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${hh + 0.5}" fill="${PAL.steelLt}"/>
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="2" fill="#fff"/>
      <path d="M ${-hw + 8} ${-hh + 4} l 6 -2 M ${-hw + 30} ${-hh + 4} l 9 -3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="${-hw}" y="0" width="${2 * hw}" height="1.6" fill="${PAL.ink}" opacity="0.6"/>
    </g>`, 'c', clipOf(prims, 3));
}

/** A sun panel: shiny dark cells in a steel frame. Its face is the top (at rot 0). origin = middle of its back. */
export function sunpanelArt(): Art {
  const prims = sunpanelShape();
  const box = bounds(prims);
  const hw = m(SUNPANEL.hw) - 4, y0 = -m(2 * SUNPANEL.hh) + 4, y1 = -4;
  let cells = '';
  for (let x = -hw + 2; x < hw - 6; x += 9) cells += `<rect x="${x}" y="${y0 + 1}" width="7.5" height="${y1 - y0 - 4}" fill="${PAL.skyDk}" stroke="${PAL.navyDk}" stroke-width="1"/>`;
  return doc(box, `
    ${base(prims, PAL.navy)}
    <g clip-path="url(#c)">
      ${cells}
      <rect x="${-hw}" y="${y1 - 3}" width="${2 * hw}" height="3" fill="${PAL.steel}"/>
      <path d="M ${-hw + 6} ${y0 + 2} l 8 0 M ${hw - 22} ${y0 + 2} l 10 0" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
    </g>`, 'c', clipOf(prims));
}

/** The magnifier's brass stand (the lens is a separate drawing that turns). origin = bottom centre. */
export function magnifierStandArt(): Art {
  const prims = magnifierStandShape();
  const box = bounds(prims);
  return doc(box, `
    ${base([prims[1]], PAL.mustardDk, 2.5)}
    ${base([prims[0]], PAL.mustard, 2.5)}
    <rect x="${-m(MAGNIFIER.base.hw) + 3}" y="${-m(MAGNIFIER.base.y + MAGNIFIER.base.hh) + 2.5}" width="${m(2 * MAGNIFIER.base.hw) - 6}" height="1.6" fill="${PAL.mustardLt}"/>`);
}

/** The magnifier's lens, seen edge-on, in a brass rim. Drawn upright (axis level, rot 0). origin = its middle. */
export function magnifierLensArt(): Art {
  const L = MAGNIFIER.lens;
  const prims: Prim[] = [{ k: 'capsule', x1: 0, y1: -L.half, x2: 0, y2: L.half, r: L.r }];
  const box = bounds(prims);
  const h = m(L.half), w = m(L.r) - 3;
  return doc(box, `
    ${base(prims, PAL.sky, 3)}
    <g clip-path="url(#c)">
      <ellipse cx="0" cy="0" rx="${w * 0.55}" ry="${h}" fill="${PAL.skyLt}"/>
      <path d="M ${-w * 0.45} ${-h * 0.75} Q ${-w * 0.75} 0 ${-w * 0.45} ${h * 0.6}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <rect x="${-w - 3}" y="${-h - w - 3}" width="${2 * w + 6}" height="${w + 6}" fill="${PAL.mustard}"/>
      <rect x="${-w - 3}" y="${h - 3}" width="${2 * w + 6}" height="${w + 6}" fill="${PAL.mustard}"/>
      <path d="M ${-w - 3} ${-h + 3} H ${w + 3} M ${-w - 3} ${h - 3} H ${w + 3}" stroke="${PAL.ink}" stroke-width="2"/>
    </g>`, 'c', clipOf(prims, 3));
}

/** A paper sky lantern: red paper on bamboo ribs, open at the bottom. origin = centre. */
export function lanternArt(lit = false): Art {
  const prims = lanternShape();
  const box = bounds(prims);
  const hw = m(LANTERN.hw) - 4, hh = m(LANTERN.hh) - 4;
  const paper = lit ? PAL.mustardLt : PAL.tomato, shade = lit ? PAL.mustard : PAL.tomatoDk, light = lit ? '#FFF6C8' : PAL.tomatoLt;
  let ribs = '';
  for (const x of [-hw * 0.5, 0, hw * 0.5]) ribs += `<path d="M ${x} ${-hh} Q ${x * 1.25} 0 ${x} ${hh}" fill="none" stroke="${shade}" stroke-width="2"/>`;
  return doc(box, `
    ${base(prims, paper)}
    <g clip-path="url(#c)">
      ${lit ? `<ellipse cx="0" cy="${hh * 0.5}" rx="${hw * 0.8}" ry="${hh * 0.7}" fill="#FFF6C8" opacity="0.8"/>` : `<rect x="${hw * 0.35}" y="${-hh}" width="${hw * 0.65}" height="${2 * hh}" fill="${shade}" opacity="0.45"/>`}
      ${ribs}
      <path d="M ${-hw * 0.7} ${-hh + 6} Q ${-hw * 0.72} 0 ${-hw * 0.6} ${hh * 0.4}" fill="none" stroke="${light}" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="5" fill="${PAL.mustardDk}"/>
      <rect x="${-hw}" y="${hh - 6}" width="${2 * hw}" height="6" fill="${PAL.ink}" opacity="0.75"/>
      <path d="${starPath(0, -hh * 0.15, 6, 2.6)}" fill="${lit ? PAL.tomato : PAL.mustardLt}" stroke="${PAL.ink}" stroke-width="1"/>
    </g>`, 'c', clipOf(prims));
}

// ---------- composite icons (parts box) ----------

/** Several drawings in one picture (for the parts box). Each gets its own clip ids. */
export function composite(items: { art: Art; dx?: number; dy?: number; rot?: number }[]): Art {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const { art, dx = 0, dy = 0, rot = 0 } of items) {
    const c = Math.cos((rot * Math.PI) / 180), sn = Math.sin((rot * Math.PI) / 180);
    const b = art.box;
    for (const [u, v] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) {
      const x = dx + c * u - sn * v, y = dy + sn * u + c * v;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  const box = { x: Math.floor(x0), y: Math.floor(y0), w: Math.ceil(x1 - x0) + 1, h: Math.ceil(y1 - y0) + 1 };
  const body = items.map(({ art, dx = 0, dy = 0, rot = 0 }, i) => {
    const inner = art.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/id="(\w+)"/g, `id="$1${i}"`).replace(/url\(#(\w+)\)/g, `url(#$1${i})`);
    return `<g transform="translate(${dx} ${dy}) rotate(${rot})">${inner}</g>`;
  }).join('');
  return doc(box, body);
}

export function seesawIconArt(len: number, pivot: number, cell: number): Art {
  const tilt = 2 * pivot < len ? 15 : 2 * pivot > len ? -15 : 0;
  return composite([{ art: seesawFrameArt() }, { art: seesawBeamArt(len * cell, pivot * cell), rot: tilt }]);
}

export function dominoesIconArt(n: number, cell: number): Art {
  return composite(Array.from({ length: Math.min(n, 5) }, (_, i) => ({ art: dominoArt(i % 6), dx: i * m(cell) })));
}

export function flapdoorIconArt(lenM: number, rot: number): Art {
  return composite([{ art: flapdoorPanelArt(lenM), rot: -rot * 15 }, { art: flapdoorPinArt() }]);
}

export function winchIconArt(): Art {
  return composite([{ art: winchArt() }, { art: winchDrumArt() }]);
}

export function pailIconArt(): Art {
  return composite([{ art: pailHandleArt() }, { art: pailBackArt() }, { art: pailArt() }]);
}
/** A flip flap turned by rot (15° steps), board shut. */
export function flipflapIconArt(rot: number): Art {
  return composite([{ art: flipflapBoardArt(), rot: -rot * 15 }, { art: flipflapFrameArt(), rot: -rot * 15 }]);
}

/** A pop-up spring, loaded (or sprung: plate up, coil showing). */
export function springIconArt(coils: number, sprung = false): Art {
  const y = -m(SPRING.rest + (sprung ? SPRING.rise : 0));
  return composite([{ art: springPlateArt(coils), dy: y }, { art: springHousingArt(coils) }]);
}

/** The wind-up mouse with its wheels and key, facing dir. */
export function mouseIconArt(dir: 1 | -1): Art {
  const M = MOUSE;
  const art = composite([
    { art: mouseArt() },
    { art: mouseWheelArt(), dx: m(M.wheel.x1), dy: -m(M.wheel.y) },
    { art: mouseWheelArt(), dx: m(M.wheel.x2), dy: -m(M.wheel.y) },
    { art: mouseKeyArt(), dx: m(MOUSE_KEY.x), dy: -m(MOUSE_KEY.y) },
  ]);
  return dir === 1 ? art : mirrored(art);
}
/** Where the wind-up key sits on the mouse's side (m, from its bottom centre, facing right). */
export const MOUSE_KEY = { x: -0.05, y: 0.15 };

export function magnifierIconArt(rot: number): Art {
  return composite([{ art: magnifierStandArt() }, { art: magnifierLensArt(), dy: -m(MAGNIFIER.lens.y), rot: -rot * 15 }]);
}

export function fanIconArt(): Art {
  return composite([{ art: fanBodyArt() }, { art: fanBladesArt(), dy: -m(FAN.head.y) }]);
}

// ---------- decorations (no collider) ----------

export function scissorsArt(closed: boolean): Art {
  const box = { x: -26, y: -20, w: 56, h: 40 };
  const a = closed ? 3 : 18; // half-opening in degrees
  const blade = (lit: boolean) => `<path d="M -2 -2.6 C 8 -4.2, 18 -3.2, 27 0 C 18 1.4, 8 1.8, -2 2.6 Z" fill="${lit ? PAL.steelLt : PAL.steel}" stroke="${PAL.ink}" stroke-width="2" stroke-linejoin="round"/>`;
  const loop = `<ellipse cx="-14" cy="0" rx="8" ry="5.5" fill="none" stroke="${PAL.ink}" stroke-width="6"/><ellipse cx="-14" cy="0" rx="8" ry="5.5" fill="none" stroke="${PAL.tomato}" stroke-width="2.8"/><path d="M -6.5 -1.5 L 0 -1" stroke="${PAL.ink}" stroke-width="4.5" stroke-linecap="round"/><path d="M -6.5 -1.5 L 0 -1" stroke="${PAL.tomato}" stroke-width="1.8" stroke-linecap="round"/>`;
  return doc(box, `
    <g transform="rotate(${a})">${loop}${blade(false)}</g>
    <g transform="rotate(${-a})">${loop}${blade(true)}</g>
    <circle cx="0" cy="0" r="3" fill="${PAL.steelDk}" stroke="${PAL.ink}" stroke-width="1.6"/>`);
}

export function goalStarArt(): Art {
  const box = { x: -26, y: -26, w: 52, h: 52 };
  return doc(box, `
    <path d="${starPath(0, 1, 23, 10)}" fill="${PAL.ink}" stroke="${PAL.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="${starPath(0, 1, 23, 10)}" fill="${PAL.mustard}"/>
    <path d="${starPath(-2, -1, 13, 6)}" fill="${PAL.mustardLt}" opacity="0.8"/>`);
}

// ---------- catalogue (for the preview page and the art checker) ----------

export interface CatalogueEntry {
  id: string;
  name: string;
  note: string;
  art: Art;
  /** Collision prims in metres the silhouette must match; null = decoration (must not be checked for solidity). */
  shape: Prim[] | null;
  /** Decorations drawn on top that must stay inside the shape. */
  within?: Prim[];
}

export function catalogue(): CatalogueEntry[] {
  return [
    { id: 'ball-rubber', name: 'Rubber ball', note: 'Light and bouncy.', art: ballArt('rubber'), shape: [{ k: 'circle', x: 0, y: 0, r: BALLS.rubber.r }] },
    { id: 'ball-bowling', name: 'Bowling ball', note: 'Heavy; barely bounces.', art: ballArt('bowling'), shape: [{ k: 'circle', x: 0, y: 0, r: BALLS.bowling.r }] },
    { id: 'marble', name: 'Marble', note: 'Small and fast. Too light to press a button.', art: ballArt('marble'), shape: [{ k: 'circle', x: 0, y: 0, r: BALLS.marble.r }] },
    { id: 'crate', name: 'Crate', note: 'Slides and stacks.', art: crateArt(false), shape: crateShape() },
    { id: 'crate-star', name: 'Star crate', note: 'The goal object: get it to the star.', art: crateArt(true), shape: crateShape() },
    { id: 'weight', name: 'Heavy weight', note: 'Rope ties to the eye bolt.', art: weightArt(), shape: weightShape() },
    { id: 'plank', name: 'Wooden plank (3 m)', note: 'Ramp or wall; any length, tilts in 15° steps.', art: plankArt(3), shape: plankShape(3) },
    { id: 'rod', name: 'Steel rod (1.25 m)', note: 'Thin but solid.', art: plankArt(1.25, true), shape: plankShape(1.25, true) },
    { id: 'bowl', name: 'Snack bowl', note: 'Drop something in to wake the hamster.', art: bowlArt(), shape: bowlShape() },
    { id: 'hamster-stand', name: 'Hamster wheel stand', note: 'Static frame.', art: hamsterStandArt(), shape: hamsterStandShape() },
    { id: 'hamster-wheel', name: 'Hamster wheel', note: 'Solid; spins when the hamster runs.', art: hamsterWheelArt(), shape: hamsterWheelShape() },
    { id: 'hamster-sleep', name: 'Hamster (asleep)', note: 'Lives inside the wheel.', art: hamsterArt('sleep'), shape: null },
    { id: 'hamster-run-0', name: 'Hamster (running 1)', note: '', art: hamsterArt(0), shape: null },
    { id: 'hamster-run-1', name: 'Hamster (running 2)', note: '', art: hamsterArt(1), shape: null },
    { id: 'hamster-run-2', name: 'Hamster (running 3)', note: '', art: hamsterArt(2), shape: null },
    { id: 'hamster-run-3', name: 'Hamster (running 4)', note: '', art: hamsterArt(3), shape: null },
    { id: 'conveyor', name: 'Conveyor belt (3 m)', note: 'Driven by a belt from a motor.', art: conveyorArt(3), shape: conveyorShape(3) },
    { id: 'gear', name: 'Gear', note: 'Turns the opposite way to what it meshes with.', art: gearArt(), shape: gearShape() },
    { id: 'pulley-frame', name: 'Pulley frame', note: 'Hangs from the ceiling.', art: pulleyFrameArt(), shape: pulleyShape() },
    { id: 'pulley-wheel', name: 'Pulley wheel', note: 'Turns as the rope runs.', art: pulleyWheelArt(), shape: null, within: [{ k: 'circle', x: 0, y: 0, r: PULLEY.r }] },
    { id: 'hook', name: 'Ceiling hook', note: 'Ropes tie to the eye.', art: hookArt(), shape: hookShape() },
    { id: 'button-base', name: 'Button base', note: '', art: buttonBaseArt(), shape: buttonBaseShape() },
    { id: 'button-cap', name: 'Button cap', note: 'Springy: a crate or ball holds it down.', art: buttonCapArt(), shape: buttonCapShape() },
    { id: 'scissors-open', name: 'Scissors', note: 'Snip a rope when a button is pressed.', art: scissorsArt(false), shape: null },
    { id: 'scissors-closed', name: 'Scissors (snipped)', note: '', art: scissorsArt(true), shape: null },
    { id: 'goal-star', name: 'Goal star', note: '', art: goalStarArt(), shape: null },
    { id: 'seesaw-frame', name: 'Seesaw stand', note: 'The pivot: a lever turns around it.', art: seesawFrameArt(), shape: seesawFrameShape() },
    { id: 'seesaw-beam', name: 'Seesaw beam (3 m, pivot 1 m from the left)', note: 'The long side rests down; drop something heavy on the short side.', art: seesawBeamArt(3, 1), shape: seesawBeamShape(3, 1) },
    { id: 'seesaw-icon', name: 'Seesaw (parts box)', note: '', art: seesawIconArt(12, 4, 0.25), shape: null },
    ...[0, 1, 2, 3, 4, 5].map((k) => ({ id: `domino-${k}`, name: `Domino ${k + 1}`, note: k ? '' : 'Tall and thin: tips over easily and knocks the next one.', art: dominoArt(k), shape: dominoShape() })),
    { id: 'dominoes-icon', name: 'Domino row (parts box)', note: '', art: dominoesIconArt(5, 0.25), shape: null },
    ...[0, 1, 2, 3].map((k) => ({ id: `balloon-${k}`, name: `Balloon ${k + 1}`, note: k ? '' : 'Floats up. Pops on a pin.', art: balloonArt(k), shape: balloonShape() })),
    { id: 'pop', name: 'Pop!', note: 'Shown for a moment when a balloon bursts.', art: popArt(0), shape: null },
    { id: 'pin', name: 'Pin', note: 'Sharp! Pops balloons.', art: pinArt(), shape: pinShape() },
    { id: 'fan-body', name: 'Fan', note: 'Blows light things away; heavy things hardly move.', art: fanBodyArt(), shape: fanShape() },
    { id: 'fan-blades', name: 'Fan blades', note: 'Spin when the fan is on.', art: fanBladesArt(), shape: null, within: [{ k: 'circle', x: 0, y: 0, r: FAN.head.r }] },
    { id: 'fan-icon', name: 'Fan (parts box)', note: '', art: fanIconArt(), shape: null },
    { id: 'raft', name: 'Raft (2 m)', note: 'Floats, and carries things across the water.', art: raftArt(2), shape: raftShape(2) },
    { id: 'duck', name: 'Rubber duck', note: 'Floats high. Get it to the star!', art: duckArt(), shape: duckShape() },
    { id: 'spout', name: 'Tap', note: 'Pours water straight down.', art: spoutArt(), shape: spoutShape() },
    { id: 'waterwheel-stand', name: 'Paddle wheel stand', note: '', art: waterwheelStandArt(), shape: waterwheelStandShape() },
    { id: 'boulder', name: 'Boulder', note: 'A round stone: heavy, and it rolls.', art: ballArt('boulder'), shape: [{ k: 'circle', x: 0, y: 0, r: BALLS.boulder.r }] },
    { id: 'steel', name: 'Steel ball', note: 'Metal: it carries electricity, and magnets pull it.', art: ballArt('steel'), shape: [{ k: 'circle', x: 0, y: 0, r: BALLS.steel.r }] },
    { id: 'battery', name: 'Battery', note: 'Pushes electricity round the wires.', art: batteryArt(), shape: batteryShape() },
    { id: 'bulb-off', name: 'Light bulb', note: 'Lights up when its circuit is complete.', art: bulbArt(false), shape: bulbShape() },
    { id: 'bulb-on', name: 'Light bulb (lit)', note: '', art: bulbArt(true), shape: bulbShape() },
    { id: 'motor', name: 'Motor', note: 'Spins when switched on; belt it to a conveyor.', art: motorArt(), shape: motorShape() },
    { id: 'motor-pulley', name: 'Motor pulley', note: '', art: motorPulleyArt(), shape: null, within: [{ k: 'rbox', x: 0, ...MOTOR.housing }] },
    { id: 'magnet-off', name: 'Electromagnet', note: 'When switched on, pulls steel towards it.', art: magnetArt(false), shape: magnetShape() },
    { id: 'magnet-on', name: 'Electromagnet (on)', note: '', art: magnetArt(true), shape: magnetShape() },
    { id: 'socket', name: 'Socket', note: 'A steel ball resting on its prongs closes the circuit.', art: socketArt(), shape: socketShape() },
    { id: 'mushroom', name: 'Mushroom', note: 'Its springy cap bounces things up high.', art: mushroomArt(), shape: mushroomShape() },
    { id: 'leaf', name: 'Leaf', note: 'So light the air holds it up: it drifts down slowly.', art: leafArt(), shape: leafShape() },
    { id: 'tree', name: 'Apple tree', note: 'Bump it hard and its apples fall.', art: treeArt(1), shape: treeShape(1) },
    { id: 'tree-left', name: 'Apple tree (branch to the left)', note: '', art: treeArt(-1), shape: treeShape(-1) },
    { id: 'apple', name: 'Apple', note: 'Falls when its tree is bumped.', art: appleArt(), shape: appleShape() },
    { id: 'pot', name: 'Flower pot', note: 'Water it and the sunflower grows, lifting whatever sits on it.', art: potArt(), shape: potShape() },
    { id: 'pot-head', name: 'Sunflower head', note: 'Rises as the flower grows.', art: potHeadArt(), shape: potHeadShape() },
    { id: 'bell', name: 'Bell', note: 'Rings when something hits it.', art: bellArt(0), shape: bellShape() },
    { id: 'drum', name: 'Drum', note: 'Its springy skin bounces things up high. Boom!', art: drumArt(), shape: drumShape() },
    ...[4, 8, 12].map((len) => ({ id: `bar-${len}`, name: `Xylophone bar (${len} cells)`, note: len === 4 ? 'Short bars sing high notes; long bars sing low ones.' : '', art: barArt(len * 0.25, barColour(len)), shape: barShape(len * 0.25) })),
    { id: 'waterwheel', name: 'Paddle wheel', note: 'Pouring water turns it; belt it to a conveyor.', art: waterwheelArt(), shape: waterwheelShape() },
    { id: 'plane', name: 'Paper plane', note: 'Glides! The faster it flies, the more the air holds it up.', art: planeArt(), shape: planeShape() },
    { id: 'pinwheel-stand', name: 'Pinwheel', note: 'The wind spins it; belt it to a conveyor.', art: pinwheelStandArt(), shape: pinwheelShape() },
    { id: 'pinwheel-blades', name: 'Pinwheel petals', note: '', art: pinwheelBladesArt(), shape: null, within: [{ k: 'circle', x: 0, y: 0, r: PINWHEEL.disk }] },
    { id: 'vent', name: 'Air vent', note: 'Blows air straight up.', art: ventArt(), shape: ventShape() },
    { id: 'cart', name: 'Sail cart', note: 'Rolls easily; its sail catches the wind.', art: cartArt(), shape: [cartShape()[0], ...cartShape().slice(3)] },
    { id: 'cart-wheel', name: 'Cart wheel', note: '', art: cartWheelArt(), shape: [{ k: 'circle', x: 0, y: 0, r: CART.wheel.r }] },
    { id: 'candle', name: 'Candle', note: 'Its flame lights anything that burns.', art: candleArt(), shape: candleShape() },
    { id: 'paper', name: 'Paper (2 m)', note: 'Holds things up, until it burns away.', art: paperArt(2), shape: paperShape(2) },
    { id: 'log', name: 'Log (2 m)', note: 'Burns slowly, and passes the fire on.', art: logArt(2), shape: logShape(2) },
    { id: 'rocket', name: 'Firework rocket', note: 'Light the fuse: whoosh, straight up!', art: rocketArt(), shape: rocketShape() },
    ...(['dirt', 'stone', 'sand', 'wood', 'crystal'] as const).map((k) => ({ id: `block-${k}`, name: `${k[0].toUpperCase()}${k.slice(1)} block`, note: k === 'dirt' ? 'Stays put, even in mid-air. A blast breaks it.' : k === 'stone' ? 'Too hard for a blast to break.' : k === 'sand' ? 'Falls! A blast breaks it.' : k === 'wood' ? 'Stays put, and burns.' : 'The treasure: get it to the star!', art: blockArt(k), shape: blockShape() })),
    { id: 'keg', name: 'Powder keg', note: 'Light it with a flame: boom! Breaks dirt, sand and wood.', art: kegArt(), shape: kegShape() },
    { id: 'minecart', name: 'Mine cart', note: 'Rolls on its wheels; carries things.', art: minecartArt(), shape: minecartShape() },
    { id: 'minecart-wheel', name: 'Mine cart wheel', note: '', art: minecartWheelArt(), shape: [{ k: 'circle', x: 0, y: 0, r: MINECART.wheel.r }] },
    { id: 'heavy-base', name: 'Heavy plate base', note: '', art: buttonBaseArt(true), shape: buttonBaseShape(true) },
    { id: 'heavy-cap', name: 'Heavy plate', note: 'An iron plate: only something really heavy (2 kg) pushes it down.', art: buttonCapArt(true), shape: buttonCapShape(true) },
    { id: 'big-pulley-frame', name: 'Big pulley frame', note: 'Its two sides hang 1 m apart: room for a pail.', art: pulleyFrameArt(true), shape: pulleyShape(true) },
    { id: 'big-pulley-wheel', name: 'Big pulley wheel', note: '', art: pulleyWheelArt(true), shape: null, within: [{ k: 'circle', x: 0, y: 0, r: PULLEY_BIG.r }] },
    { id: 'flapdoor-panel', name: 'Trapdoor (1.5 m)', note: 'Locked shut until its trigger fires (or its rope breaks), then it swings open.', art: flapdoorPanelArt(1.5), shape: flapdoorPanelShape(1.5) },
    { id: 'flapdoor-pin', name: 'Trapdoor hinge', note: '', art: flapdoorPinArt(), shape: flapdoorPinShape() },
    { id: 'flapdoor-icon', name: 'Trapdoor (parts box)', note: '', art: flapdoorIconArt(1.5, 0), shape: null },
    { id: 'winch', name: 'Winch', note: 'Belt it to something that turns: it winds its rope in and lifts what is tied on.', art: winchArt(), shape: winchShape() },
    { id: 'winch-drum', name: 'Winch ratchet', note: 'Turns as it winds; the ratchet stops it unwinding.', art: winchDrumArt(), shape: null, within: [{ k: 'circle', x: 0, y: 0, r: WINCH.drum }] },
    { id: 'pail', name: 'Pail', note: 'Catches things, hangs on ropes, fills with water.', art: pailArt(), shape: pailShape() },
    { id: 'pail-back', name: 'Pail (inside)', note: 'Seen past its open front.', art: pailBackArt(), shape: null },
    { id: 'pail-handle', name: 'Pail handle', note: 'Ropes tie on at the top.', art: pailHandleArt(), shape: null },
    { id: 'flipflap-frame', name: 'Flip flap bracket', note: 'Fixed: the hinge the board swings on.', art: flipflapFrameArt(), shape: flipflapFrameShape() },
    { id: 'flipflap-board', name: 'Flip flap', note: 'A one-way door: it swings open one way only, then falls shut.', art: flipflapBoardArt(), shape: flipflapBoardShape() },
    { id: 'flipflap-icon', name: 'Flip flap (parts box)', note: '', art: flipflapIconArt(0), shape: null },
    ...[1, 2, 3].map((n) => ({ id: `spring-housing-${n}`, name: `Pop-up spring (${n} coil${n > 1 ? 's' : ''})`, note: n === 1 ? 'Springs once when something lands on it, throwing it along its arrow. More chevrons, more coils: a harder throw.' : '', art: springHousingArt(n), shape: springHousingShape() })),
    ...[1, 2, 3].map((n) => ({ id: `spring-plate-${n}`, name: `Spring plate (${n} coil${n > 1 ? 's' : ''})`, note: n === 1 ? 'Pops up when the spring lets go.' : '', art: springPlateArt(n), shape: springPlateShape() })),
    { id: 'spring-icon', name: 'Pop-up spring (sprung)', note: '', art: springIconArt(3, true), shape: null },
    { id: 'mouse', name: 'Wind-up mouse', note: 'Walks the way its nose points, turns round when it bumps something, and runs for 8 seconds.', art: mouseArt(), shape: mouseShape(1) },
    { id: 'mouse-wheel', name: 'Mouse wheel', note: '', art: mouseWheelArt(), shape: null, within: [{ k: 'circle', x: 0, y: 0, r: MOUSE.wheel.r }] },
    { id: 'mouse-key', name: 'Wind-up key', note: 'Turns while the mouse runs.', art: mouseKeyArt(), shape: null },
    { id: 'mouse-icon', name: 'Wind-up mouse (parts box)', note: '', art: mouseIconArt(1), shape: null },
    ...[2, 4, 6, 8].map((k) => ({ id: `timer-${k}`, name: `Sand timer (${k} s)`, note: k === 2 ? 'Knock it and the sand runs; when it runs out, it sets something off. Tap to change the time.' : '', art: timerArt(k), shape: timerShape() })),
    { id: 'waterballoon', name: 'Water balloon', note: 'Heavy and wobbly. Pop it and it splashes!', art: waterballoonArt(), shape: waterballoonShape() },
    { id: 'sunwindow', name: 'Sun window', note: 'Sunlight shines out of it in a straight line.', art: sunwindowArt(), shape: sunwindowShape() },
    { id: 'mirror', name: 'Mirror', note: 'Its shiny side bounces the sunbeam. Turn it to aim.', art: mirrorArt(), shape: mirrorShape() },
    { id: 'sunpanel', name: 'Sun panel', note: 'Makes electricity while the sunbeam shines on it.', art: sunpanelArt(), shape: sunpanelShape() },
    { id: 'magnifier-stand', name: 'Magnifier stand', note: '', art: magnifierStandArt(), shape: magnifierStandShape() },
    { id: 'magnifier-lens', name: 'Magnifier lens', note: 'Bends sunlight to one hot spot. Turn it to face the beam.', art: magnifierLensArt(), shape: magnifierLensShape(0).map((p) => (p.k === 'capsule' ? { ...p, y1: p.y1 - MAGNIFIER.lens.y, y2: p.y2 - MAGNIFIER.lens.y } : p)) },
    { id: 'magnifier-icon', name: 'Magnifier (parts box)', note: '', art: magnifierIconArt(0), shape: null },
    { id: 'lantern', name: 'Sky lantern', note: 'Hold it over a flame: it fills with hot air and floats up.', art: lanternArt(false), shape: lanternShape() },
    { id: 'lantern-lit', name: 'Sky lantern (lit)', note: '', art: lanternArt(true), shape: lanternShape() },
  ];
}
