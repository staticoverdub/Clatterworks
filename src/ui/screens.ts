// The menu screens: who's playing, and the level picker. Plain DOM over the game canvas.

import { HAMSTER } from '../sim/geometry.ts';
import { hamsterArt, hamsterStandArt, hamsterWheelArt, type Art } from '../art/parts.ts';
import { LEVELS, SETS } from '../game/levels.ts';
import * as progress from '../game/progress.ts';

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

export function renderPlayers(onPick: () => void) {
  const list = $('player-list');
  list.replaceChildren();
  for (const p of progress.players()) {
    const b = document.createElement('button');
    b.className = 'player-card';
    b.style.setProperty('--c', p.colour);
    const solved = Object.keys(p.solved).length;
    b.innerHTML = `<span class="avatar">${escape(p.name[0]?.toUpperCase() ?? '?')}</span><span class="pname">${escape(p.name)}</span><span class="pstat">${solved ? `⭐ ${solved}` : 'New!'}</span>`;
    b.onclick = () => {
      progress.choose(p.id);
      onPick();
    };
    list.append(b);
  }
  const add = document.createElement('button');
  add.className = 'player-card add';
  add.innerHTML = '<span class="avatar">+</span><span class="pname">New builder</span>';
  add.onclick = () => showNewPlayer(true);
  list.append(add);
  showNewPlayer(progress.players().length === 0);
}

export function showNewPlayer(on: boolean) {
  $('new-player').hidden = !on;
  $('player-list').hidden = on;
  ($('new-cancel') as HTMLButtonElement).hidden = progress.players().length === 0;
  if (on) {
    ($('new-name') as HTMLInputElement).value = '';
    setTimeout(() => ($('new-name') as HTMLInputElement).focus(), 50);
  }
}

export function renderLevels(onPlay: (id: string) => void) {
  const p = progress.current();
  const who = $('levels-who');
  who.textContent = p ? `${p.name}'s puzzles` : 'Puzzles';
  who.style.setProperty('--c', p?.colour ?? '#5B8C85');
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
      const si = SETS.findIndex((st) => st.id === lv.set);
      const prev = si > 0 ? LEVELS.filter((l) => l.set === SETS[si - 1].id) : [];
      const need = Math.ceil(prev.length / 2) - prev.filter((l) => p?.solved[l.id]).length;
      const lockNote = si > 0 && need > 0 ? `<span class="set-lock">🔒 Solve ${need} more in ${escape(SET_NAMES[SETS[si - 1].id])} to open</span>` : '';
      sec.innerHTML = `<h2>${escape(SET_NAMES[lv.set] ?? lv.set)} <span class="set-count">⭐ ${got}/${mine.length}</span>${lockNote}</h2><div class="level-grid"></div>`;
      host.append(sec);
      current = sec;
    }
    const open = progress.unlocked(LEVELS, i);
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
