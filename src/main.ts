import { Application } from 'pixi.js';
import Box2DFactory from 'box2d3-wasm/compat';
import { CELL, TEST_BENCH, cloneLevel, type Level, type PartDef } from './sim/level.ts';
import { DT, Sim } from './sim/sim.ts';
import { normRot } from './sim/rot.ts';
import { PPM, STAGE_H, STAGE_W, View, loadLevelArt, partBoundsPx } from './render/view.ts';
import { overlapping } from './sim/placement.ts';
import './style.css';

const b2 = await Box2DFactory();

const app = new Application();
const stageEl = document.getElementById('stage')!;
await app.init({
  resizeTo: stageEl,
  background: 0xf3e3c3,
  antialias: true,
  resolution: Math.min(window.devicePixelRatio || 1, 2),
  autoDensity: true,
});
stageEl.appendChild(app.canvas);

const view = new View();
app.stage.addChild(view.root);

// ---------- state ----------

let level: Level = loadSaved() ?? cloneLevel(TEST_BENCH);
let sim = new Sim(b2, level);
let running = false;
let speed = 1;
let acc = 0;
let selected: string | null = null;
let shownEvents = 0;
let blocked: string | null = null; // part currently dragged into another part
await loadLevelArt(level);
view.bind(sim);
view.debug = new URLSearchParams(location.search).has('debug');

const $ = (id: string) => document.getElementById(id)!;
const goBtn = $('go') as HTMLButtonElement;
const resetBtn = $('reset') as HTMLButtonElement;
const speedBtn = $('speed') as HTMLButtonElement;
const tools = $('tools');
const feed = $('feed');
const banner = $('banner');
const hashEl = $('hash');

// ---------- layout: fit the 16×9 m stage into the window ----------

function layout() {
  const w = stageEl.clientWidth, h = stageEl.clientHeight;
  const s = Math.min(w / STAGE_W, h / STAGE_H);
  view.root.scale.set(s);
  view.root.position.set((w - STAGE_W * s) / 2, (h - STAGE_H * s) / 2);
  placeTools();
}
new ResizeObserver(layout).observe(stageEl);

function toStage(clientX: number, clientY: number) {
  const r = app.canvas.getBoundingClientRect();
  const s = view.root.scale.x;
  return { x: (clientX - r.left - view.root.x) / s, y: (clientY - r.top - view.root.y) / s };
}

// ---------- run / stop ----------

function rebuild() {
  sim.destroy();
  sim = new Sim(b2, level);
  view.bind(sim);
  shownEvents = 0;
  feed.replaceChildren();
  banner.hidden = true;
  hashEl.textContent = '';
}

function setRunning(on: boolean) {
  running = on;
  acc = 0;
  if (on) {
    selected = null;
    rebuild();
  } else {
    rebuild(); // back to the start positions
  }
  goBtn.textContent = on ? '■ Stop' : '▶ Go';
  goBtn.classList.toggle('stop', on);
  document.body.classList.toggle('running', on);
  placeTools();
}

goBtn.onclick = () => setRunning(!running);
resetBtn.onclick = () => {
  level = cloneLevel(TEST_BENCH);
  localStorage.removeItem(SAVE_KEY);
  selected = null;
  setRunning(false);
};
const SPEEDS = [0.5, 1, 2, 4];
speedBtn.onclick = () => {
  speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
  speedBtn.textContent = `${speed === 0.5 ? '½' : speed}×`;
};

// ---------- edit mode: tap to select, drag to move, snap to grid ----------

interface Drag { id: string; pointerId: number; startX: number; startY: number; origX: number; origY: number; moved: boolean; validX: number; validY: number }
let drag: Drag | null = null;

function movable(): PartDef[] {
  return level.parts.filter((p) => 'movable' in p && p.movable);
}

function hitTest(px: number, py: number): string | null {
  const PAD = 0.35 * PPM; // generous: small fingers miss
  let best: string | null = null;
  let bestD = Infinity;
  for (const d of movable()) {
    const b = partBoundsPx(d);
    const dx = Math.max(b.x - px, 0, px - (b.x + b.w));
    const dy = Math.max(b.y - py, 0, py - (b.y + b.h));
    const dist = Math.hypot(dx, dy);
    if (dist <= PAD && dist < bestD) {
      best = d.id;
      bestD = dist;
    }
  }
  return best;
}

app.canvas.addEventListener('pointerdown', (e) => {
  if (running) return;
  const p = toStage(e.clientX, e.clientY);
  const id = hitTest(p.x, p.y);
  selected = id;
  placeTools();
  if (!id) return;
  const d = level.parts.find((q) => q.id === id)!;
  drag = { id, pointerId: e.pointerId, startX: p.x, startY: p.y, origX: d.x, origY: d.y, moved: false, validX: d.x, validY: d.y };
  app.canvas.setPointerCapture(e.pointerId);
});

app.canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const p = toStage(e.clientX, e.clientY);
  const cellPx = CELL * PPM;
  const dx = Math.round((p.x - drag.startX) / cellPx);
  const dy = -Math.round((p.y - drag.startY) / cellPx);
  if (dx === 0 && dy === 0 && !drag.moved) return;
  drag.moved = true;
  const d = level.parts.find((q) => q.id === drag!.id)!;
  const nx = clamp(drag.origX + dx, 0, 64), ny = clamp(drag.origY + dy, 0, 36);
  if (nx !== d.x || ny !== d.y) {
    d.x = nx;
    d.y = ny;
    // Parts can't be dropped inside each other: show it red and snap back on release.
    if (overlapping(level, d).length) blocked = d.id;
    else {
      blocked = null;
      drag.validX = nx;
      drag.validY = ny;
    }
    rebuild();
    placeTools();
  }
});

const endDrag = (e: PointerEvent) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  if (blocked) {
    const d = level.parts.find((q) => q.id === drag!.id)!;
    d.x = drag.validX;
    d.y = drag.validY;
    blocked = null;
    rebuild();
    placeTools();
  }
  if (drag.moved) save();
  drag = null;
};
app.canvas.addEventListener('pointerup', endDrag);
app.canvas.addEventListener('pointercancel', endDrag);

function rotateSelected(dir: number) {
  const d = level.parts.find((q) => q.id === selected);
  if (!d || d.type !== 'plank') return;
  const before = d.rot;
  d.rot = normRot(d.rot + dir);
  if (overlapping(level, d).length) {
    d.rot = before;
    bump();
    return;
  }
  rebuild();
  save();
  placeTools();
}

function nudgeSelected(dx: number, dy: number) {
  const d = level.parts.find((q) => q.id === selected);
  if (!d) return;
  const [bx, by] = [d.x, d.y];
  d.x = clamp(d.x + dx, 0, 64);
  d.y = clamp(d.y + dy, 0, 36);
  if (overlapping(level, d).length) {
    [d.x, d.y] = [bx, by];
    bump();
    return;
  }
  rebuild();
  save();
  placeTools();
}

/** A little shake on the toolbar when a move isn't allowed. */
function bump() {
  tools.classList.remove('bump');
  void tools.offsetWidth;
  tools.classList.add('bump');
}

$('rotL').onclick = () => rotateSelected(1);
$('rotR').onclick = () => rotateSelected(-1);
$('done').onclick = () => {
  selected = null;
  placeTools();
};

/** Float the rotate toolbar just above the selected part. */
function placeTools() {
  const d = level.parts.find((q) => q.id === selected);
  if (!d || running) {
    tools.hidden = true;
    return;
  }
  tools.hidden = false;
  tools.classList.toggle('no-rotate', d.type !== 'plank');
  const b = partBoundsPx(d);
  const s = view.root.scale.x;
  const x = view.root.x + (b.x + b.w / 2) * s;
  const y = view.root.y + b.y * s - 16;
  tools.style.left = `${clamp(x, 120, stageEl.clientWidth - 120)}px`;
  tools.style.top = `${Math.max(70, y)}px`;
}

// ---------- keyboard: everything works without a pointer ----------

window.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Enter') {
    if (document.activeElement?.tagName === 'BUTTON') return;
    e.preventDefault();
    setRunning(!running);
  } else if (e.key === 'd' && !selected) {
    view.debug = !view.debug;
  } else if (e.key === 'Tab' && !running) {
    e.preventDefault();
    const ids = movable().map((p) => p.id);
    const i = selected ? ids.indexOf(selected) : -1;
    selected = ids[(i + (e.shiftKey ? ids.length - 1 : 1)) % ids.length];
    placeTools();
  } else if (!running && selected) {
    const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (moves[e.key]) {
      e.preventDefault();
      nudgeSelected(...moves[e.key]);
    } else if (e.key === 'q') rotateSelected(1);
    else if (e.key === 'e') rotateSelected(-1);
    else if (e.key === 'd') view.debug = !view.debug;
    else if (e.key === 'Escape') {
      selected = null;
      placeTools();
    }
  }
});

// ---------- main loop: fixed 60 Hz physics, any display rate ----------

const EMOJI: Record<string, string> = {
  'Something landed in the bowl': '🥣',
  'Hamster woke up!': '🐹',
  'Button pressed': '🔴',
  'Snip! Rope cut': '✂️',
  'Goal reached!': '⭐',
};

app.ticker.add((t) => {
  if (running && !sim.success) {
    acc += (t.deltaMS / 1000) * speed;
    let n = 0;
    while (acc >= DT && n < 16) {
      sim.step();
      acc -= DT;
      n++;
    }
    if (n === 16) acc = 0; // too slow to keep up: drop time rather than spiral
  } else if (running && sim.success) {
    // keep animating the celebration and swinging bits for a while
    if (sim.tick - sim.successTick < 240) sim.step();
  }
  while (shownEvents < sim.events.length) {
    const ev = sim.events[shownEvents++];
    const li = document.createElement('li');
    li.textContent = `${EMOJI[ev.text] ?? '•'} ${ev.text}`;
    feed.prepend(li);
    if (ev.text === 'Goal reached!') {
      banner.hidden = false;
      hashEl.textContent = `solved at ${(ev.tick / 60).toFixed(2)} s · state ${sim.stateHash()}`;
    }
  }
  view.update(selected, !running, blocked);
});

layout();

// ---------- saving edits on this device ----------

const SAVE_KEY = 'clatterworks.testbench.v2';
function save() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(level));
}
function loadSaved(): Level | null {
  try {
    const s = localStorage.getItem('clatterworks.testbench.v2');
    return s ? (JSON.parse(s) as Level) : null;
  } catch {
    return null;
  }
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

// For automated tests.
(window as unknown as { __cw: unknown }).__cw = {
  get sim() {
    return sim;
  },
  run: () => setRunning(true),
  stop: () => setRunning(false),
};
