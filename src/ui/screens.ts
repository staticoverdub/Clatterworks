// The menu screens: who's playing, and the level picker. Plain DOM over the game canvas.

import { HAMSTER } from '../sim/geometry.ts';
import { hamsterArt, hamsterStandArt, hamsterWheelArt, type Art } from '../art/parts.ts';
import { LEVELS, SETS, prereqOf } from '../game/levels.ts';
import * as progress from '../game/progress.ts';
import { avatarSvg, randomAvatar, FACES, SKINS, HAIRS, HAIR_COLOURS, EYES, MOUTHS, EXTRAS, SHIRTS, type Avatar } from './avatar.ts';

const $ = (id: string) => document.getElementById(id)!;

export const SET_NAMES: Record<string, string> = Object.fromEntries(SETS.map((s) => [s.id, s.name]));

export function svgUrl(art: Art): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.svg)}`;
}

/** An <img> of a drawing placed so its origin sits at (0, 0) of the parent. */
function placed(art: Art, cls = ''): HTMLImageElement {
  const img = new Image();
  img.src = svgUrl(art);
  img.alt = '';
  img.className = cls;
  img.draggable = false;
  Object.assign(img.style, { position: 'absolute', left: `${art.box.x}px`, top: `${art.box.y}px`, width: `${art.box.w}px`, height: `${art.box.h}px` });
  return img;
}

let titleTimer = 0;

/** The title hamster, running in its wheel. */
export function buildTitleHamster() {
  const host = $('title-hamster');
  if (host.childElementCount) return;
  const origin = document.createElement('div');
  origin.className = 'origin';
  const stand = hamsterStandArt();
  const wheel = placed(hamsterWheelArt(), 'wheel');
  wheel.style.transformOrigin = `${-hamsterWheelArt().box.x}px ${-hamsterWheelArt().box.y}px`;
  origin.append(placed(stand), wheel);
  const frames = ([0, 1, 2, 3] as const).map((f) => placed(hamsterArt(f), 'runner'));
  frames.forEach((f, i) => {
    f.style.top = `${parseFloat(f.style.top) + HAMSTER.wheelR * 96 - 45}px`;
    f.hidden = i !== 0;
    origin.append(f);
  });
  host.append(origin);
  let i = 0;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    titleTimer = window.setInterval(() => {
      frames[i].hidden = true;
      i = (i + 1) % 4;
      frames[i].hidden = false;
    }, 90);
  } else wheel.style.animation = 'none';
  void titleTimer;
}

/** A builder's face, as a round badge on their colour. */
export function avatarBadge(p: progress.Player, cls = 'avatar'): HTMLElement {
  const el = document.createElement('span');
  el.className = cls;
  el.style.setProperty('--c', p.colour);
  el.innerHTML = avatarSvg(progress.avatarOf(p));
  return el;
}

export function renderPlayers(onPick: () => void) {
  const list = $('player-list');
  list.replaceChildren();
  for (const p of progress.players()) {
    const wrap = document.createElement('div');
    wrap.className = 'player-wrap';
    const b = document.createElement('button');
    b.className = 'player-card';
    b.style.setProperty('--c', p.colour);
    const solved = Object.keys(p.solved).length;
    b.append(avatarBadge(p));
    b.insertAdjacentHTML('beforeend', `<span class="pname">${escape(p.name)}</span><span class="pstat">${solved ? `⭐ ${solved}` : 'New!'}</span>`);
    b.onclick = () => {
      progress.choose(p.id);
      onPick();
    };
    const edit = document.createElement('button');
    edit.className = 'edit-player';
    edit.setAttribute('aria-label', `Change ${p.name}'s builder`);
    edit.textContent = '✏️';
    edit.onclick = () => showNewPlayer(true, p);
    wrap.append(b, edit);
    list.append(wrap);
  }
  const add = document.createElement('button');
  add.className = 'player-card add';
  add.innerHTML = '<span class="avatar">+</span><span class="pname">New builder</span>';
  add.onclick = () => showNewPlayer(true);
  list.append(add);
  showNewPlayer(progress.players().length === 0);
}

// ---------- the avatar maker ----------

/** What the maker is making: a new builder, or changing one (`editing` = their id). */
export const maker: { avatar: Avatar; colour: string; editing: string | null } = { avatar: randomAvatar(), colour: progress.COLOURS[0], editing: null };

type Tab = { icon: string; label: string; rows: { key: keyof Avatar | 'colour'; names?: string[]; swatches?: string[] }[] };
const TABS: Tab[] = [
  { icon: '🙂', label: 'Face', rows: [{ key: 'face', names: FACES }, { key: 'skin', swatches: SKINS }] },
  { icon: '💇', label: 'Hair', rows: [{ key: 'hair', names: HAIRS }, { key: 'hairColour', swatches: HAIR_COLOURS }] },
  { icon: '👀', label: 'Eyes', rows: [{ key: 'eyes', names: EYES }] },
  { icon: '👄', label: 'Mouth', rows: [{ key: 'mouth', names: MOUTHS }] },
  { icon: '🎩', label: 'Extras', rows: [{ key: 'extra', names: EXTRAS }] },
  { icon: '👕', label: 'Colours', rows: [{ key: 'shirt', swatches: SHIRTS }, { key: 'colour', swatches: progress.COLOURS }] },
];
let tab = 0;

function drawMaker() {
  const face = $('maker-face');
  face.style.setProperty('--c', maker.colour);
  face.innerHTML = avatarSvg(maker.avatar);
  const tabs = $('maker-tabs');
  tabs.replaceChildren();
  TABS.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `maker-tab${i === tab ? ' on' : ''}`;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(i === tab));
    b.innerHTML = `<span class="ti">${t.icon}</span><span class="tl">${t.label}</span>`;
    b.onclick = () => { tab = i; drawMaker(); };
    tabs.append(b);
  });
  const opts = $('maker-opts');
  opts.replaceChildren();
  for (const row of TABS[tab].rows) {
    const r = document.createElement('div');
    r.className = row.swatches ? 'maker-row swatches' : 'maker-row';
    if (row.key === 'colour') r.insertAdjacentHTML('beforeend', '<span class="row-label">Background</span>');
    if (row.key === 'shirt') r.insertAdjacentHTML('beforeend', '<span class="row-label">Shirt</span>');
    const items = row.swatches ?? row.names!;
    items.forEach((item, v) => {
      const b = document.createElement('button');
      b.type = 'button';
      const cur = row.key === 'colour' ? maker.colour === item : maker.avatar[row.key as keyof Avatar] === v;
      if (row.swatches) {
        b.className = `swatch${cur ? ' on' : ''}`;
        b.style.background = item;
        b.setAttribute('aria-label', `colour ${v + 1}`);
      } else {
        // each choice shows on a little copy of their own face
        b.className = `choice${cur ? ' on' : ''}`;
        b.style.setProperty('--c', maker.colour);
        b.innerHTML = avatarSvg({ ...maker.avatar, [row.key]: v }, row.key === 'shirt' ? 'bust' : 'head');
        b.setAttribute('aria-label', item);
        b.title = item;
      }
      b.onclick = () => {
        if (row.key === 'colour') maker.colour = item;
        else maker.avatar = { ...maker.avatar, [row.key]: v };
        drawMaker();
      };
      r.append(b);
    });
    opts.append(r);
  }
}

$('maker-dice').addEventListener('click', () => {
  maker.avatar = randomAvatar();
  maker.colour = progress.COLOURS[Math.floor(Math.random() * progress.COLOURS.length)];
  const face = $('maker-face');
  face.classList.remove('spin');
  void face.offsetWidth;
  face.classList.add('spin');
  drawMaker();
});

export function showNewPlayer(on: boolean, edit?: progress.Player) {
  $('new-player').hidden = !on;
  $('player-list').hidden = on;
  document.body.classList.toggle('making', on);
  ($('new-cancel') as HTMLButtonElement).hidden = progress.players().length === 0;
  if (!on) return;
  maker.editing = edit?.id ?? null;
  if (edit) {
    maker.avatar = { ...progress.avatarOf(edit) };
    maker.colour = edit.colour;
  } else {
    maker.avatar = randomAvatar();
    const used = new Set(progress.players().map((p) => p.colour));
    maker.colour = progress.COLOURS.find((c) => !used.has(c)) ?? progress.COLOURS[0];
  }
  tab = 0;
  $('maker-title').textContent = edit ? `Change ${edit.name}'s builder` : 'Make your builder!';
  $('new-go').textContent = edit ? 'Done ✓' : "Let's go!";
  ($('new-name') as HTMLInputElement).value = edit?.name ?? '';
  drawMaker();
}

export function renderLevels(onPlay: (id: string) => void) {
  const p = progress.current();
  const who = $('levels-who');
  who.textContent = p ? `${p.name}'s puzzles` : 'Puzzles';
  who.style.setProperty('--c', p?.colour ?? '#5B8C85');
  if (p) who.prepend(avatarBadge(p, 'avatar mini'));
  const host = $('level-sets');
  host.replaceChildren();
  let current: HTMLElement | null = null;
  LEVELS.forEach((lv, i) => {
    if (!current || current.dataset.set !== lv.set) {
      const sec = document.createElement('section');
      sec.className = 'level-set';
      sec.dataset.set = lv.set;
      const mine = LEVELS.filter((l) => l.set === lv.set);
      const got = mine.filter((l) => p?.solved[l.id]).length;
      const before = prereqOf(lv.set);
      const prev = before ? LEVELS.filter((l) => l.set === before) : [];
      const need = Math.ceil(prev.length / 2) - prev.filter((l) => p?.solved[l.id]).length;
      const lockNote = before && need > 0 ? `<span class="set-lock">🔒 Solve ${need} more in ${escape(SET_NAMES[before])} to open</span>` : '';
      sec.innerHTML = `<h2>${escape(SET_NAMES[lv.set] ?? lv.set)} <span class="set-count">⭐ ${got}/${mine.length}</span>${lockNote}</h2><div class="level-grid"></div>`;
      host.append(sec);
      current = sec;
    }
    const open = progress.unlocked(LEVELS, i, prereqOf);
    const done = !!p?.solved[lv.id];
    const b = document.createElement('button');
    b.className = `level-card${done ? ' done' : ''}${open ? '' : ' locked'}`;
    b.disabled = !open;
    b.innerHTML = `<span class="num">${i + 1}</span><span class="lname">${escape(lv.title)}</span><span class="badge">${done ? '⭐' : open ? '' : '🔒'}</span>`;
    b.onclick = () => onPlay(lv.id);
    current.querySelector('.level-grid')!.append(b);
  });
  const more = document.createElement('p');
  more.className = 'more-soon';
  more.textContent = 'More puzzles are on the way!';
  host.append(more);
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
