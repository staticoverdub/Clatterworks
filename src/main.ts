// Clatterworks: screens, the parts box, edit mode and the run loop.
// The level (fixed parts + what the player placed) is the only source of truth; Go builds a
// fresh deterministic physics world from it, Stop throws that world away.

import { Application } from 'pixi.js';
import Box2DFactory from 'box2d3-wasm/compat';
import { CELL, TEST_BENCH, type Level, type PartDef } from './sim/level.ts';
import { DT, Sim } from './sim/sim.ts';
import { normRot } from './sim/rot.ts';
import { PPM, STAGE_H, STAGE_W, View, artForPart, loadLevelArt, partBoundsPx, sy } from './render/view.ts';
import { overlapping } from './sim/placement.ts';
import { BENCH_LEVEL, LEVELS, SETS, prereqOf, assemble, flipDoor, timerSecs, solutionPlacements, lessonKey, quizKey, placedPart, placementRot, type LevelDef, type Placement } from './game/levels.ts';
import * as progress from './game/progress.ts';
import { SET_NAMES, buildTitleHamster, maker, renderLevels, renderPlayers, showNewPlayer, svgUrl } from './ui/screens.ts';
import { plankArt } from './art/parts.ts';
import { sound, type SoundMode } from './audio/sound.ts';
import { GameSounds } from './audio/game-sounds.ts';
import './style.css';

const $ = (id: string) => document.getElementById(id)!;
const BENCH = new URLSearchParams(location.search).has('bench');
// Dev only: ?scene opens the LevelDef saved in localStorage 'clatterworks.scene', with its solution
// built (tools use it to film puzzles that aren't in the game yet).
const SCENE: LevelDef | null = import.meta.env.DEV && new URLSearchParams(location.search).has('scene')
  ? JSON.parse(localStorage.getItem('clatterworks.scene') ?? 'null') : null;

const b2 = await Box2DFactory();
const app = new Application();
const stageEl = $('stage');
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
view.debug = new URLSearchParams(location.search).has('debug');

// ---------- play state ----------

let def: LevelDef = LEVELS[0];
let level: Level = { name: "", parts: [], links: [] }; // nothing until a level opens (its art loads first)
/** Which parts came out of the parts box: id → bin slot and copy number. */
const placedMeta = new Map<string, { slot: number; n: number }>();
let sim = new Sim(b2, level);
let running = false;
let speed = 1;
let acc = 0;
let selected: string | null = null;
let shownEvents = 0;
let blocked: string | null = null;
let winTimer = 0;
let finishedSet = false; // this win completed a whole level set (first time)
view.bind(sim);
const sfx = new GameSounds();

const goBtn = $('go') as HTMLButtonElement;
const resetBtn = $('reset') as HTMLButtonElement;
const speedBtn = $('speed') as HTMLButtonElement;
const tools = $('tools');
const tray = $('tray');
const feed = $('feed');
const hashEl = $('hash');
const win = $('win');

// ---------- screens & routing (#/ · #/levels · #/play/<id>) ----------

type Screen = 'players' | 'levels' | 'play';
function show(screen: Screen) {
  for (const s of ['players', 'levels', 'play'] as const) $(`screen-${s}`).hidden = s !== screen;
  document.body.classList.toggle('on-play', screen === 'play');
  const set = SETS.find((s) => s.id === def.set);
  sound.setTrack(screen === 'players' ? 'title' : screen === 'levels' ? 'levels' : `set:${def.set}`, set?.borrow);
  if (screen !== 'play') sfx.stop();
  if (screen === 'play') app.ticker.start();
  else app.ticker.stop();
  if (screen === 'players') {
    buildTitleHamster();
    renderPlayers(() => go('#/levels'));
  }
  if (screen === 'levels') renderLevels((id) => go(`#/play/${id}`));
}

function go(hash: string) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

async function route() {
  if (running) setRunning(false);
  if (BENCH) return openLevel(BENCH_LEVEL);
  if (SCENE) return openLevel(SCENE);
  const h = location.hash;
  const who = progress.current();
  if (h.startsWith('#/play/') && who) {
    const lv = LEVELS.find((l) => `#/play/${l.id}` === h);
    if (lv) return openLevel(lv);
  }
  if (h === '#/levels' && who) return show('levels');
  show('players');
}
window.addEventListener('hashchange', route);

$('to-players').onclick = () => go('#/');
$('to-levels').onclick = () => go(BENCH ? '#/' : '#/levels');
$('new-player').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = ($('new-name') as HTMLInputElement).value;
  if (!name.trim()) {
    ($('new-name') as HTMLInputElement).focus();
    $('new-name').classList.remove('nudge');
    void $('new-name').offsetWidth;
    $('new-name').classList.add('nudge');
    return;
  }
  if (maker.editing) {
    progress.updatePlayer(maker.editing, name, maker.avatar, maker.colour);
    showNewPlayer(false);
    renderPlayers(() => go('#/levels'));
    return;
  }
  progress.addPlayer(name, maker.avatar, maker.colour);
  go('#/levels');
});
$('new-cancel').onclick = () => showNewPlayer(false);

// ---------- opening a level ----------

async function openLevel(lv: LevelDef) {
  def = lv === BENCH_LEVEL ? { ...BENCH_LEVEL, parts: structuredClone(TEST_BENCH.parts) } : lv;
  const saved = BENCH ? [] : SCENE ? solutionPlacements(SCENE) : (progress.current()?.layouts[def.id] ?? []);
  placedMeta.clear();
  const valid = saved.filter((p) => p.slot < def.bin.length && p.n < def.bin[p.slot].count);
  for (const p of valid) placedMeta.set(placedPart(def, p).id, { slot: p.slot, n: p.n });
  level = assemble(def, valid);
  // Art for everything in the room and everything in the box.
  view.setTheme(def.set);
  await loadLevelArt({ ...level, parts: [...level.parts, ...def.bin.map((s, i) => placedPart(def, { slot: i, n: 0, x: 0, y: 0, rot: 0 }))] });
  $('level-title').textContent = def.title;
  $('level-goal').textContent = def.goal;
  document.title = `Clatterworks · ${def.title}`;
  tray.hidden = def.bin.length === 0;
  selected = null;
  show('play');
  setRunning(false);
  renderTray();
  layout();
}

function placements(): Placement[] {
  const out: Placement[] = [];
  for (const d of level.parts) {
    const m = placedMeta.get(d.id);
    if (m) out.push({ slot: m.slot, n: m.n, x: d.x, y: d.y, rot: placementRot(def, m.slot, d) });
  }
  return out;
}

function save() {
  if (!BENCH) progress.saveLayout(def.id, placements());
}

// ---------- layout: fit the 16 × 9 m room into the stage ----------

function layout() {
  const w = stageEl.clientWidth, h = stageEl.clientHeight;
  if (!w || !h) return;
  app.resize(); // the canvas was created while the play screen was hidden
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
  hashEl.textContent = '';
}

function setRunning(on: boolean) {
  running = on;
  acc = 0;
  if (on) selected = null;
  clearTimeout(winTimer);
  clearTimeout(lessonTimer);
  sound.stopSpeaking();
  pending = null; // left before answering: it doesn't count yet
  win.hidden = true;
  sfx.stop();
  if (on) sound.play('go');
  rebuild();
  goBtn.textContent = on ? '■ Stop' : '▶ Go';
  goBtn.classList.toggle('stop', on);
  document.body.classList.toggle('running', on);
  placeTools();
}

goBtn.onclick = () => setRunning(!running);

let resetArmed = 0;
resetBtn.onclick = () => {
  // Two taps, so a stray finger doesn't throw away a whole machine.
  if (!resetArmed) {
    resetBtn.textContent = 'Sure?';
    resetBtn.classList.add('armed');
    resetArmed = window.setTimeout(disarmReset, 2500);
    return;
  }
  disarmReset();
  if (def.id === 'bench') def = { ...def, parts: structuredClone(TEST_BENCH.parts) };
  placedMeta.clear();
  level = assemble(def, []);
  selected = null;
  save();
  setRunning(false);
  renderTray();
};
function disarmReset() {
  clearTimeout(resetArmed);
  resetArmed = 0;
  resetBtn.textContent = '↺';
  resetBtn.classList.remove('armed');
}

const SPEEDS = [0.5, 1, 2, 4];
speedBtn.onclick = () => {
  speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
  speedBtn.textContent = `${speed === 0.5 ? '½' : speed}×`;
};

$('win-again').onclick = () => {
  setRunning(false);
  setRunning(true);
};
$('win-levels').onclick = () => go(BENCH ? '#/' : '#/levels');
$('win-next').onclick = () => {
  const i = LEVELS.findIndex((l) => l.id === def.id);
  if (LEVELS[i + 1]) go(`#/play/${LEVELS[i + 1].id}`);
  else go('#/levels');
};

let firstSolve = false; // this win solved the puzzle for the first time: the lesson and its question come first
let lessonTimer = 0;
/** A first solve waiting on its lesson (and question): it only counts once they've listened and answered. */
let pending: { parts: number } | null = null;

/** Seconds a child needs to read a text without the narrator (sound off or no recording). */
const readTime = (text: string) => Math.min(12, Math.max(4, text.length * 0.06));

/** The science idea behind the puzzle, on the win card. `gate`: the first solve, so it can't be skipped. */
function showLesson(lv: LevelDef, gate: boolean, onHeard: () => void) {
  const box = $('lesson');
  const say = $('lesson-say') as HTMLButtonElement;
  clearTimeout(lessonTimer);
  $('quiz').hidden = true;
  box.hidden = !lv.lesson;
  if (!lv.lesson) return onHeard();
  $('lesson-word').textContent = lv.lesson.word;
  $('lesson-text').textContent = lv.lesson.text;
  box.classList.toggle('listening', gate);
  say.hidden = true;
  const key = lessonKey(lv.lesson);
  let heard = false;
  const finish = () => {
    if (heard) return;
    heard = true;
    box.classList.remove('listening');
    onHeard();
  };
  const talk = (then?: () => void) => {
    say.classList.add('talking');
    void sound.speak(key, () => {
      say.classList.remove('talking');
      then?.();
    });
  };
  say.onclick = (e) => {
    e.stopPropagation();
    // While they still have to listen, the button only starts it again (it can't skip it).
    if (say.classList.contains('talking') && heard) sound.stopSpeaking();
    else talk(heard ? undefined : finish);
  };
  void sound.hasVoice(key).then((has) => {
    say.hidden = !has;
    if (!gate) return onHeard();
    // Wait for the win jingle, then read it; without a voice, give them time to read it.
    if (has && sound.mode !== 'off') lessonTimer = window.setTimeout(() => talk(finish), 1900);
    else lessonTimer = window.setTimeout(finish, (1.5 + readTime(lv.lesson!.text)) * 1000);
  });
}

/** Deterministic answer order for a question (so the narrator's recording matches the buttons). */
export function quizOrder(n: number, key: string): number[] {
  let h = 0;
  for (const ch of key) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  const order = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const j = h % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** One question about the lesson. A wrong answer reads the lesson again; the right one finishes the puzzle. */
function showQuiz(lv: LevelDef, onRight: () => void) {
  const qz = lv.lesson?.quiz;
  if (!qz) return onRight();
  const host = $('quiz');
  const key = quizKey(lv.lesson!);
  $('quiz-q').textContent = qz.q;
  $('quiz-note').textContent = '';
  const list = $('quiz-answers');
  list.replaceChildren();
  const buttons: HTMLButtonElement[] = [];
  const lock = (on: boolean) => buttons.forEach((b) => { b.disabled = on || b.classList.contains('wrong'); });
  for (const i of quizOrder(qz.a.length, key)) {
    const b = document.createElement('button');
    b.className = 'answer';
    b.textContent = qz.a[i];
    b.onclick = () => {
      sound.stopSpeaking();
      if (i === 0) {
        b.classList.add('right');
        lock(true);
        sound.play('win');
        $('quiz-note').textContent = 'Yes! That\'s it! ⭐';
        lessonTimer = window.setTimeout(onRight, 900);
        return;
      }
      b.classList.add('wrong');
      sound.play('return');
      $('quiz-note').textContent = 'Not quite. Listen again…';
      lock(true);
      const box = $('lesson');
      box.classList.add('listening');
      const again = () => { box.classList.remove('listening'); lock(false); $('quiz-note').textContent = 'Try again!'; };
      void sound.hasVoice(lessonKey(lv.lesson!)).then((has) => {
        if (has && sound.mode !== 'off') void sound.speak(lessonKey(lv.lesson!), again);
        else lessonTimer = window.setTimeout(again, readTime(lv.lesson!.text) * 700);
      });
    };
    buttons.push(b);
    list.append(b);
  }
  host.hidden = false;
  lock(true);
  void sound.hasVoice(key).then((has) => {
    if (has && sound.mode !== 'off') void sound.speak(key, () => lock(false));
    else lessonTimer = window.setTimeout(() => lock(false), 1200);
  });
  host.scrollIntoView?.({ block: 'nearest' });
}

/** The puzzle counts as solved: save it and show the way on. */
function commitSolve() {
  if (pending && !BENCH) {
    const setDone = () => LEVELS.filter((l) => l.set === def.set).every((l) => progress.current()?.solved[l.id]);
    const before = setDone();
    progress.markSolved(def.id, pending.parts);
    finishedSet = !before && setDone();
  }
  pending = null;
  winButtons(true);
}

function winButtons(on: boolean) {
  const i = LEVELS.findIndex((l) => l.id === def.id);
  const n = placedMeta.size;
  // Next only if it's open (a new set opens once half of this one is solved).
  const next = LEVELS[i + 1] && progress.unlocked(LEVELS, i + 1, prereqOf) ? LEVELS[i + 1] : undefined;
  $('win-note').textContent = !on
    ? 'Listen to find out why it worked!'
    : finishedSet
      ? `You finished every puzzle in ${SET_NAMES[def.set] ?? 'this set'}! 🎉`
      : next
        ? `Solved with ${n} ${n === 1 ? 'part' : 'parts'} from the box.`
        : LEVELS[i + 1]
          ? 'Solve a few more puzzles in this set to open the next one!'
          : 'That was the last puzzle for now. More are on the way!';
  ($('win-buttons') as HTMLElement).hidden = !on;
  if (!on) return;
  if (finishedSet) sound.playOnce('finale');
  finishedSet = false;
  ($('win-next') as HTMLButtonElement).hidden = !next;
  ($(next ? 'win-next' : 'win-levels') as HTMLButtonElement).focus();
}

function showWin() {
  const gate = firstSolve && !!def.lesson && !BENCH;
  firstSolve = false;
  win.hidden = false;
  winButtons(!gate);
  showLesson(def, gate, () => {
    if (gate) showQuiz(def, commitSolve);
  });
  if (!gate) commitSolve();
}

// ---------- the parts box ----------

function remaining(slot: number) {
  let used = 0;
  for (const m of placedMeta.values()) if (m.slot === slot) used++;
  return def.bin[slot].count - used;
}

function renderTray() {
  const host = $('tray-slots');
  host.replaceChildren();
  def.bin.forEach((s, i) => {
    const left = remaining(i);
    const b = document.createElement('button');
    b.className = 'slot';
    b.dataset.slot = String(i);
    b.disabled = left === 0 || running;
    b.setAttribute('aria-label', `${partName(s.part.type)}, ${left} left`);
    const img = new Image();
    // Planks are long and thin: draw the icon shorter (lengths stay in proportion) so it reads.
    img.src = svgUrl(s.part.type === 'plank' ? plankArt(s.part.len * CELL * 0.45, s.part.thin) : artForPart(placedPart(def, { slot: i, n: 0, x: 0, y: 0, rot: 0 })));
    img.alt = '';
    img.draggable = false;
    const badge = document.createElement('span');
    badge.className = 'count';
    badge.textContent = `×${left}`;
    b.append(img, badge);
    b.addEventListener('pointerdown', (e) => trayDown(e, i));
    b.addEventListener('click', (e) => {
      // Keyboard (Enter/Space) or a tap without a drag: put one in a free spot.
      if ((e as PointerEvent).pointerType === undefined || e.detail === 0) placeFromTray(i);
    });
    host.append(b);
  });
}

function partName(t: string) {
  return ({ plank: 'Plank', ball: 'Ball', crate: 'Crate', weight: 'Weight', bowl: 'Snack bowl', button: 'Button', flapdoor: 'Trapdoor', winch: 'Winch', pail: 'Pail', timer: 'Sand timer', waterballoon: 'Water balloon', mirror: 'Mirror', magnifier: 'Magnifier', lantern: 'Sky lantern' } as Record<string, string>)[t] ?? t;
}

function freeCopy(slot: number) {
  const used = new Set([...placedMeta.values()].filter((m) => m.slot === slot).map((m) => m.n));
  for (let n = 0; n < def.bin[slot].count; n++) if (!used.has(n)) return n;
  return -1;
}

function addPart(slot: number, x: number, y: number): PartDef | null {
  const n = freeCopy(slot);
  if (n < 0) return null;
  const t = def.bin[slot].part;
  const d = placedPart(def, { slot, n, x, y, rot: t.type === 'plank' || t.type === 'pin' || t.type === 'spring' || t.type === 'flipflap' || t.type === 'mirror' || t.type === 'magnifier' ? t.rot : 0 });
  level.parts.push(d);
  placedMeta.set(d.id, { slot, n });
  return d;
}

function removePart(id: string) {
  level.parts = level.parts.filter((p) => p.id !== id);
  placedMeta.delete(id);
  if (selected === id) selected = null;
}

/** Tap on the box: drop the part in the nearest free spot to the middle of the room. */
function placeFromTray(slot: number) {
  if (running) return;
  const d = addPart(slot, 32, 20);
  if (!d) return;
  outer: for (let r = 0; r < 40; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        d.x = 32 + dx;
        d.y = 20 + dy;
        if (d.x < 0 || d.x > 64 || d.y < 0 || d.y > 36) continue;
        if (!overlapping(level, d).length) break outer;
      }
    }
  }
  if (overlapping(level, d).length) {
    removePart(d.id);
    bump(tray);
    return;
  }
  selected = d.id;
  sound.play('drop');
  afterEdit();
}

function afterEdit() {
  rebuild();
  save();
  renderTray();
  placeTools();
}

// ---------- dragging: from the box, around the room, back into the box ----------

interface Drag {
  id: string; pointerId: number;
  startX: number; startY: number; origX: number; origY: number;
  moved: boolean;
  validX: number | null; validY: number | null; // last spot that didn't overlap anything
  fromTray: boolean;
  lift: number; // touch: hold the part above the finger so it can be seen
  cx: number; cy: number; // part origin → middle of its outline, in stage px
}
let drag: Drag | null = null;
let pendingTray: { slot: number; pointerId: number; x: number; y: number; type: string } | null = null;

function movable(): PartDef[] {
  return level.parts.filter((p) => 'movable' in p && p.movable);
}

function hitTest(px: number, py: number): string | null {
  const PAD = 0.35 * PPM; // generous: small fingers miss
  let best: string | null = null;
  let bestD = Infinity;
  for (const d of movable()) {
    const b = partBoundsPx(d);
    const dist = Math.hypot(Math.max(b.x - px, 0, px - (b.x + b.w)), Math.max(b.y - py, 0, py - (b.y + b.h)));
    if (dist <= PAD && dist < bestD) {
      best = d.id;
      bestD = dist;
    }
  }
  return best;
}

function centreOffset(d: PartDef) {
  const b = partBoundsPx({ ...d, x: 0, y: 0 } as PartDef);
  return { cx: b.x + b.w / 2, cy: b.y + b.h / 2 - sy(0) };
}

function trayDown(e: PointerEvent, slot: number) {
  if (running || remaining(slot) === 0) return;
  pendingTray = { slot, pointerId: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType };
}

app.canvas.addEventListener('pointerdown', (e) => {
  if (running) return;
  const p = toStage(e.clientX, e.clientY);
  const id = hitTest(p.x, p.y);
  selected = id;
  placeTools();
  if (!id) return;
  const d = level.parts.find((q) => q.id === id)!;
  drag = { id, pointerId: e.pointerId, startX: p.x, startY: p.y, origX: d.x, origY: d.y, moved: false, validX: d.x, validY: d.y, fromTray: false, lift: 0, cx: 0, cy: 0 };
  sound.play('pickup', 0.8);
});

window.addEventListener('pointermove', (e) => {
  if (pendingTray && e.pointerId === pendingTray.pointerId && !drag) {
    if (Math.hypot(e.clientX - pendingTray.x, e.clientY - pendingTray.y) < 8) return;
    // Pull a part out of the box.
    const d = addPart(pendingTray.slot, 0, 0);
    const type = pendingTray.type;
    pendingTray = null;
    if (!d) return;
    const { cx, cy } = centreOffset(d);
    drag = { id: d.id, pointerId: e.pointerId, startX: 0, startY: 0, origX: 0, origY: 0, moved: true, validX: null, validY: null, fromTray: true, lift: type === 'touch' ? 70 : 0, cx, cy };
    selected = d.id;
    sound.play('pickup');
    renderTray();
  }
  if (!drag || e.pointerId !== drag.pointerId) return;
  const d = level.parts.find((q) => q.id === drag!.id)!;
  const p = toStage(e.clientX, e.clientY - drag.lift);
  const cellPx = CELL * PPM;
  let nx: number, ny: number;
  if (drag.fromTray) {
    nx = Math.round((p.x - drag.cx) / cellPx);
    ny = Math.round((sy(0) - (p.y - drag.cy)) / cellPx);
  } else {
    const dx = Math.round((p.x - drag.startX) / cellPx);
    const dy = -Math.round((p.y - drag.startY) / cellPx);
    if (dx === 0 && dy === 0 && !drag.moved) return;
    nx = drag.origX + dx;
    ny = drag.origY + dy;
  }
  drag.moved = true;
  nx = clamp(nx, 0, 64);
  ny = clamp(ny, 0, 36);
  if (d.type === 'block') {
    // blocks snap to their own 2 × 2 grid, so they line up into neat paths and walls
    nx = clamp(2 * Math.round((nx - 1) / 2) + 1, 1, 63);
    ny = clamp(2 * Math.round((ny - 1) / 2) + 1, 1, 35);
  }
  const overTray = placedMeta.has(d.id) && inside(tray, e.clientX, e.clientY);
  const ghost = overTray ? d.id : null;
  if (nx !== d.x || ny !== d.y || ghost !== view.ghost) {
    d.x = nx;
    d.y = ny;
    view.ghost = ghost;
    // Parts can't be dropped inside each other: show it red, snap back on release.
    if (!ghost && overlapping(level, d).length) blocked = d.id;
    else {
      blocked = null;
      if (!ghost) {
        drag.validX = nx;
        drag.validY = ny;
      }
    }
    rebuild();
    placeTools();
  }
});

const endDrag = (e: PointerEvent) => {
  if (pendingTray && e.pointerId === pendingTray.pointerId) {
    const slot = pendingTray.slot;
    pendingTray = null;
    if (!drag) placeFromTray(slot); // a tap on the box
    return;
  }
  if (!drag || e.pointerId !== drag.pointerId) return;
  const d = level.parts.find((q) => q.id === drag!.id)!;
  if (view.ghost === d.id || (blocked && drag.validX === null)) {
    // Dropped on the box, or never found a free spot: back in the box.
    removePart(d.id);
    if (blocked) bump(tray);
    else sound.play('return');
  } else if (blocked) {
    d.x = drag.validX!;
    d.y = drag.validY!;
    sound.play('nope');
  } else if (drag.moved) sound.play('drop');
  view.ghost = null;
  blocked = null;
  const moved = drag.moved;
  drag = null;
  if (moved) afterEdit();
};
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

function inside(el: HTMLElement, x: number, y: number) {
  if (el.hidden) return false;
  const r = el.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

function rotateSelected(dir: number) {
  const d = level.parts.find((q) => q.id === selected);
  if (!d || !turnable(d)) return;
  const undo = { ...d };
  if (d.type === 'plank' || d.type === 'pin' || d.type === 'bar' || d.type === 'paper' || d.type === 'log') d.rot = normRot(d.rot + dir);
  else if (d.type === 'seesaw') d.pivot = d.len - d.pivot; // flip it end for end
  else if (d.type === 'fan' || d.type === 'plane') d.dir = d.dir === 1 ? -1 : 1; // turn it round
  else if (d.type === 'winch') d.dir = d.dir === -1 ? 1 : -1; // the rope comes off the other side
  else if (d.type === 'flapdoor') Object.assign(d, flipDoor(d)); // hinged at the other end
  else if (d.type === 'mouse') d.dir = d.dir === 1 ? -1 : 1;
  else if (d.type === 'flipflap') d.rot = normRot(d.rot + 6 * dir); // quarter turns
  else if (d.type === 'spring') {
    // tilts like a plank, but only as far as lying on its side (−90° … +90°)
    const r = normRot(d.rot + dir);
    if (r > 6 && r < 18) {
      bump(tools);
      return;
    }
    d.rot = r;
  }
  else if (d.type === 'mirror' || d.type === 'magnifier') d.rot = normRot(d.rot + dir);
  else if (d.type === 'timer') d.secs = timerSecs(d.secs, 1); // the next setting: 2, 4, 6, 8 seconds
  if (overlapping(level, d).length) {
    Object.assign(d, undo);
    bump(tools);
    return;
  }
  sound.play('rotate', 1, { rate: dir > 0 ? 1.05 : 0.95 });
  afterEdit();
}

/** Planks and pins tilt; seesaws, fans, winches and trapdoors flip round. */
function turnable(d: PartDef): boolean {
  return ['plank', 'pin', 'seesaw', 'fan', 'bar', 'plane', 'paper', 'log', 'winch', 'flapdoor', 'spring', 'flipflap', 'mouse', 'mirror', 'magnifier', 'timer'].includes(d.type);
}

/** A flip flap turns in quarter turns (⟲ ⟳) and also flips (⇆) to choose which way it opens. */
function flipSelected() {
  const d = level.parts.find((q) => q.id === selected);
  if (!d || d.type !== 'flipflap') return;
  const undo = { ...d };
  d.dir = d.dir === 1 ? -1 : 1;
  if (overlapping(level, d).length) {
    Object.assign(d, undo);
    bump(tools);
    return;
  }
  sound.play('rotate', 1, { rate: 1.1 });
  afterEdit();
}

function nudgeSelected(dx: number, dy: number) {
  const d = level.parts.find((q) => q.id === selected);
  if (!d) return;
  const [bx, by] = [d.x, d.y];
  d.x = clamp(d.x + dx, 0, 64);
  d.y = clamp(d.y + dy, 0, 36);
  if (overlapping(level, d).length) {
    [d.x, d.y] = [bx, by];
    bump(tools);
    return;
  }
  afterEdit();
}

function returnSelected() {
  if (!selected || !placedMeta.has(selected)) return;
  removePart(selected);
  sound.play('return');
  afterEdit();
}

/** A little shake when something isn't allowed. */
function bump(el: HTMLElement) {
  sound.play('nope');
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

$('rotL').onclick = () => rotateSelected(1);
$('rotR').onclick = () => rotateSelected(-1);
$('flip').onclick = flipSelected;
$('remove').onclick = returnSelected;
$('done').onclick = () => {
  selected = null;
  placeTools();
};

/** Float the toolbar just above the selected part. */
function placeTools() {
  const d = level.parts.find((q) => q.id === selected);
  if (!d || running || drag) {
    tools.hidden = true;
    return;
  }
  tools.hidden = false;
  tools.classList.toggle('no-rotate', !turnable(d));
  // Seesaws and fans don't tilt, they flip round: one ⇆ button.
  const flips = d.type === 'seesaw' || d.type === 'fan' || d.type === 'winch' || d.type === 'flapdoor' || d.type === 'mouse';
  const timer = d.type === 'timer'; // one button: change the time
  tools.classList.toggle('flip', flips || timer);
  tools.classList.toggle('turn-flip', d.type === 'flipflap'); // turns and flips: ⟲ ⟳ and ⇆
  $('rotL').textContent = timer ? '⏳' : flips ? '⇆' : '⟲';
  $('rotL').setAttribute('aria-label', timer ? 'Change the time' : flips ? 'Flip it round' : 'Tilt left');
  tools.classList.toggle('no-remove', !placedMeta.has(d.id));
  const b = partBoundsPx(d);
  const s = view.root.scale.x;
  const x = view.root.x + (b.x + b.w / 2) * s;
  const y = view.root.y + b.y * s - 16;
  tools.style.left = `${clamp(x, 160, stageEl.clientWidth - 160)}px`;
  tools.style.top = `${Math.max(96, y)}px`;
}

// ---------- keyboard: everything works without a pointer ----------

window.addEventListener('keydown', (e) => {
  if ($('screen-play').hidden) return;
  if (e.key === ' ' || e.key === 'Enter') {
    if (document.activeElement?.tagName === 'BUTTON') return;
    e.preventDefault();
    setRunning(!running);
  } else if (e.key === 'd' && !selected) {
    view.debug = !view.debug;
  } else if (e.key === 'Tab' && !running && movable().length && !document.activeElement?.closest('.tray, .bar, .win')) {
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
    else if (e.key === 'f') flipSelected();
    else if (e.key === 'Delete' || e.key === 'Backspace') returnSelected();
    else if (e.key === 'd') view.debug = !view.debug;
    else if (e.key === 'Escape') {
      selected = null;
      placeTools();
    }
  } else if (running && e.key === 'Escape') setRunning(false);
});

// ---------- main loop: fixed 60 Hz physics, any display rate ----------

const EMOJI: Record<string, string> = {
  'Something landed in the bowl': '🥣',
  'Hamster woke up!': '🐹',
  'Button pressed': '🔴',
  'Snip! Rope cut': '✂️',
  'Goal reached!': '⭐',
  'Pop! A balloon burst': '🎈',
  'Fan switched on': '🌀',
  'Splash!': '💦',
  'Tap turned on': '🚰',
  'Ding! The bell rang': '🔔',
  'The tune is played!': '🎵',
  'Rang it!': '🎵',
  'Light on!': '💡',
  'Motor running': '⚙️',
  'Magnet on': '🧲',
  'An apple fell!': '🍎',
  'The sunflower is growing!': '🌻',
  'The pinwheel is spinning!': '🎐',
  'Vent switched on': '💨',
  'The paper caught fire!': '🔥',
  'The log caught fire!': '🔥',
  'The plane caught fire!': '🔥',
  'The rope burned through!': '🔥',
  'Psssh! The water put the fire out': '💧',
  'Ssss… the fuse is lit!': '🧨',
  'Whoosh! Rocket away!': '🚀',
  'Bang! Fireworks!': '🎆',
  'The wood caught fire!': '🔥',
  'Boom!': '💥',
  'Crumble! The blocks broke': '🧱',
  'The trapdoor swung open!': '🚪',
  'The drawbridge came down!': '🏰',
  'The winch is winding!': '🪝',
  'The winch is all wound up': '🪝',
  'The pail is full!': '🪣',
  'Splash! The pail spilled': '💦',
  'Boing! The spring popped': '🦘',
  'The mouse turned round': '🐭',
  'The mouse wound down': '🔑',
  'The sand timer started': '⏳',
  "Time's up! The sand ran out": '⌛',
  'Splash! The water balloon burst': '💦',
  'The tank is filling up': '🚰',
  'The tank is full': '🌊',
  'The sun panel lit up!': '☀️',
  'The magnifier made a hot spot!': '🔍',
  'The lantern is warming up': '🏮',
  'Up, up and away! The lantern is floating': '🏮',
  'The lantern cooled down': '🏮',
  'Rip! The lantern tore on a pin': '📌',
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
    // keep the celebration and swinging bits moving for a while
    if (sim.tick - sim.successTick < 240) sim.step();
  }
  if (running) {
    const hs = sim.drainHits();
    sfx.hits(sim, hs);
    view.effects(hs);
    sfx.frame(sim);
  }
  while (shownEvents < sim.events.length) {
    const ev = sim.events[shownEvents++];
    if (running) sfx.event(ev.text, sim);
    const li = document.createElement('li');
    li.textContent = `${EMOJI[ev.text] ?? '•'} ${ev.text}`;
    feed.prepend(li);
    if (ev.text === 'Goal reached!') {
      if (!BENCH) {
        firstSolve = !progress.current()?.solved[def.id];
        pending = { parts: placedMeta.size };
      }
      if (BENCH || view.debug) hashEl.textContent = `solved at ${(ev.tick / 60).toFixed(2)} s · state ${sim.stateHash()}`;
      winTimer = window.setTimeout(showWin, 1400);
    }
  }
  view.update(selected, !running, blocked);
});

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

// For automated tests.
(window as unknown as { __cw: unknown }).__cw = {
  get sim() {
    return sim;
  },
  get level() {
    return level;
  },
  run: () => setRunning(true),
  sound,
  stop: () => setRunning(false),
  /** Where a part's middle is on screen, in client pixels. */
  partScreen(id: string) {
    const d = level.parts.find((p) => p.id === id);
    if (!d) return null;
    const b = partBoundsPx(d);
    const r = app.canvas.getBoundingClientRect();
    const s = view.root.scale.x;
    return { x: r.left + view.root.x + (b.x + b.w / 2) * s, y: r.top + view.root.y + (b.y + b.h / 2) * s };
  },
  /** Client pixels of a room cell (grid coordinates). */
  cellScreen(x: number, y: number) {
    const r = app.canvas.getBoundingClientRect();
    const s = view.root.scale.x;
    return { x: r.left + view.root.x + x * CELL * PPM * s, y: r.top + view.root.y + sy(y * CELL) * s };
  },
};

// ---------- sound ----------

// Browsers only allow audio after a tap or key press.
const unlock = () => sound.unlock();
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });
const ICON: Record<SoundMode, [string, string]> = {
  all: ['🔊', 'Sound on (tap for music off)'],
  sfx: ['🔉', 'Music off (tap for all sound off)'],
  off: ['🔇', 'Sound off (tap to turn it on)'],
};
for (const id of ['sound', 'sound-menu']) {
  const b = $(id) as HTMLButtonElement;
  b.onclick = () => sound.cycleMode();
  sound.onMode((m) => {
    b.textContent = ICON[m][0];
    b.title = b.ariaLabel = ICON[m][1];
  });
}
// Full screen (Chromebooks: hides the browser bars, more room to build). Not every browser has it.
const fsOK = !!document.documentElement.requestFullscreen && document.fullscreenEnabled;
for (const id of ['full', 'full-menu']) {
  const b = $(id) as HTMLButtonElement;
  b.hidden = !fsOK;
  b.onclick = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  };
}
// corner brackets pointing out (go full screen) or in (leave it)
const fsSvg = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FS_IN = fsSvg('M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6');
const FS_OUT = fsSvg('M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6');
const fsIcon = () => {
  for (const id of ['full', 'full-menu']) {
    const b = $(id) as HTMLButtonElement;
    const on = !!document.fullscreenElement;
    b.innerHTML = on ? FS_OUT : FS_IN;
    b.title = b.ariaLabel = on ? 'Leave full screen' : 'Full screen';
  }
};
document.addEventListener('fullscreenchange', fsIcon);
fsIcon();
// A soft click for menu buttons (game buttons have their own sounds).
const OWN_SOUND = new Set(['go', 'rotL', 'rotR', 'flip', 'remove', 'sound', 'sound-menu']);
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b && !OWN_SOUND.has(b.id) && !b.classList.contains('slot') && b.id !== 'reset') sound.play('tap');
  if (b?.id === 'reset') sound.play(resetArmed ? 'tap' : 'return');
});
$('title-hamster').addEventListener('click', () => sound.play('squeak', 1, { rate: 0.9 + Math.random() * 0.25 }));

$('loading').remove();
await route();
