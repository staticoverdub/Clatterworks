// Domino Alley: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
// Chain reactions and passing a push along; introduces the Wind-up Mouse (walks the way its
// nose points, turns round when it bumps something fixed or a domino, runs 8 s).
// Facts used below (measured): dominoes stand 2 cells tall and knock the next one over up to
// 2 cells away (2.5 is too far); the mouse walks 4.8 cells/s; a plank's top is 0.56 cells above
// its centre line, so things standing on a shelf at height sh are placed at sh + 1.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, dominoShelf, goal, mirror, plank, space, wall, type Family } from './families.ts';

/** Version 1 or 2 of a concept, from the seed (gen-levels tries consecutive seeds). */
const ver = (seed: number) => (seed % 2 === 0 ? 1 : 2);
const TUNNEL = 3.4; // centre height of a tunnel roof over a shelf: 2.3 cells clear

// ---------- 6.1 Topple (kept; version 2 places the row too) ----------
const topple: Family = {
  id: 'topple', set: 'dominoes', count: 2, seed0: 170000,
  titles: ['Topple', 'Clickety-Clack'],
  lessons: [
    { word: 'Chain reaction', text: 'Each domino knocked over the next one. One push at the start traveled all the way down the line!', quiz: { q: 'Each domino knocked over the…', a: ['Next one', 'First one', 'Star'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = ver(seed);
    const d = dominoShelf(R);
    const shelfLen = d.shelfEnd - d.x0;
    const bx = R.int(3, d.x0 - 2), by = R.int(28, 34);
    const row: PartDef = { id: 'row', type: 'dominoes', x: d.dx, y: d.sh + 1, n: d.n };
    const bin: BinSlot[] = [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }];
    const search: Candidate['search'] = [{ slot: 0, space: space(2, d.dx, d.sh + 3, by - 3, [21, 22, 23, 20]) }];
    if (v === 2) {
      bin.push({ part: { type: 'dominoes', n: d.n }, count: 1 });
      search.push({ slot: 1, space: space(d.x0 + 4, d.last - d.n + 1, d.sh + 1, d.sh + 1, [0], 1), hint: { x: d.dx, y: d.sh + 1, rot: 0 } });
    }
    const c = cand(`topple-${seed}`, 'dominoes', v === 1
      ? 'Start the chain reaction! Get the bowling ball rolling into the first domino.'
      : 'The bowling ball is too big for the tunnel, but dominoes fit! Stand them up, then roll the ball into them.', [
      plank('shelf', d.x0 + shelfLen / 2, d.sh, shelfLen, 0),
      // version 2: a low tunnel over the row. Dominoes fit under it; the big bowling ball doesn't,
      // so only a falling row can reach the star.
      ...(v === 1 ? [row] : [plank('tunnel', (d.dx + d.last + 1) / 2, d.sh + TUNNEL, d.last + 1 - d.dx, 0)]),
      { id: 'star', type: 'ball', x: d.starX, y: d.sh + 2, kind: 'rubber' },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      goal(Math.floor(d.shelfEnd) - 1, 0, 10, 6, 'star'),
    ], bin, search, v === 2 ? { maxRandom: 0.5 } : {});
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ---------- 6.3 Wind Me Up (introduces the Wind-up Mouse: must flip) ----------
const windMeUp: Family = {
  id: 'wind-me-up', set: 'dominoes', count: 2, seed0: 171000,
  titles: ['Wind Me Up', 'Off the Perch'],
  lessons: [
    { word: 'Wind-up', text: 'Winding the toy twists a spring inside it. As the spring unwinds, it turns the wheels and the mouse walks.', quiz: { q: 'What makes the wind-up mouse walk?', a: ['A spring unwinding', 'A tiny battery', 'The wind'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = ver(seed);
    const sh = R.int(6, 12);
    const x0 = R.int(8, 12);
    const n = R.int(6, 8);
    const dx = x0 + (v === 1 ? R.int(10, 14) : R.int(8, 10));
    const last = dx + n - 1, starX = last + 2, end = starX + 0.5;
    const parts: PartDef[] = [
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      { id: 'row', type: 'dominoes', x: dx, y: sh + 1, n },
      { id: 'star', type: 'ball', x: starX, y: sh + 2, kind: 'rubber' },
      goal(Math.floor(end) - 1, 0, 10, 6, 'star'),
    ];
    let sp: SearchSpace, hint: { x: number; y: number; rot: number };
    if (v === 1) {
      sp = space(x0 + 1, dx - 3, sh + 1, sh + 1, [12], 1);
      hint = { x: x0 + 3, y: sh + 1, rot: 12 };
    } else {
      // a high perch: the mouse walks off its end and drops onto the shelf
      const ph = sh + R.int(6, 9), pl = R.int(4, 7), pr = x0 + R.int(4, 6);
      parts.push(plank('perch', (pl + pr) / 2, ph, pr - pl, 0));
      sp = space(pl + 1, pr - 2, ph + 1, ph + 1, [12], 1);
      hint = { x: pl + 2, y: ph + 1, rot: 12 };
    }
    const c = cand(`wind-me-up-${seed}`, 'dominoes', v === 1
      ? 'The wind-up mouse walks the way its nose points. Turn it round so it walks into the dominoes!'
      : 'Put the wind-up mouse on the high shelf. It walks the way its nose points, so point it at the dominoes!',
    parts, [{ part: { type: 'mouse', dir: -1 }, count: 1 }], [{ slot: 0, space: sp, hint }],
    { maxRandom: 1, wrong: [[{ slot: 0, x: hint.x, y: hint.y, rot: 0 }]] });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ---------- 6.2 Mind the Dominoes (kept; two or three single dominoes fill the gaps) ----------
const mindTheDominoes: Family = {
  id: 'mind-the-dominoes', set: 'dominoes', count: 2, seed0: 172000,
  titles: ['Fill the Gaps', 'Missing Pieces'],
  lessons: [
    { word: 'Chain reaction', text: 'A chain reaction only works if every link is there. Your dominoes filled the gaps, so the push could keep going.', quiz: { q: 'Why did the dominoes stop at the gap?', a: ['Nothing to knock over', 'They got tired', 'The star was asleep'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = ver(seed);
    const gaps = v === 1 ? 2 : 3;
    const sh = R.int(6, 14);
    const x0 = R.int(3, 6);
    const rows: { x: number; n: number }[] = [];
    let x = x0 + 6;
    for (let i = 0; i <= gaps; i++) {
      const n = R.int(2, v === 1 ? 4 : 3);
      rows.push({ x, n });
      x += n - 1 + 3; // a gap: the next domino 3 cells on, one too far to reach
    }
    const lastRow = rows[rows.length - 1];
    const last = lastRow.x + lastRow.n - 1, starX = last + 2, end = starX + 0.5;
    if (end > 56) return null;
    const c = cand(`mind-the-dominoes-${seed}`, 'dominoes', 'The mouse will start the dominoes, but there are gaps! Put in the missing ones so the chain keeps going.', [
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      { id: 'mouse', type: 'mouse', x: x0 + 1, y: sh + 1, dir: 1 },
      ...rows.map((r, i): PartDef => ({ id: `row${i + 1}`, type: 'dominoes', x: r.x, y: sh + 1, n: r.n })),
      { id: 'star', type: 'ball', x: starX, y: sh + 2, kind: 'rubber' },
      goal(Math.floor(end) - 1, 0, 10, 6, 'star'),
    ], [{ part: { type: 'dominoes', n: 1 }, count: gaps }],
    rows.slice(0, gaps).map((r) => {
      const a = r.x + r.n - 1;
      return { slot: 0, space: space(a + 1, a + 2, sh + 1, sh + 1, [0], 1), hint: { x: a + 1, y: sh + 1, rot: 0 } };
    }), { maxRandom: 1, minNudge: 0.3 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ---------- 6.4 Turn Around: a wall sends the mouse back the long way; place the switch ----------
// The mouse is fixed (it can't be flipped), walking away from the dominoes towards a drop.
// (A falling domino is too light to press a button, so the last one pushes a marble off the
// ledge, and the marble lands on the button.)
const turnAround: Family = {
  id: 'turn-around', set: 'dominoes', count: 2, seed0: 173000,
  titles: ['Turn Around', 'U-Turn Mouse'],
  lessons: [
    { word: 'Bump and turn', text: 'When the mouse bumped the wall, the wall pushed back and turned it round. Bumpers and walls change which way things go.', quiz: { q: 'What turned the mouse round?', a: ['Bumping the wall', 'A gust of wind', 'It got bored'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const D = R.int(5, 8); // a raised floor, with a drop at each end
    const n = R.int(5, 7), rx = R.int(12, 16);
    const xl = rx - 2, xe = R.int(40, 44);
    const mx = rx + n + R.int(7, 10);
    if (mx > xe - 10) return null;
    const sx = R.int(xe + 7, 58);
    const c = cand(`turn-around-${seed}`, 'dominoes', 'The mouse is walking the wrong way! Stand a wall in its path to turn it round. Then put the button where the marble will land.', [
      plank('deck', (xl + xe) / 2, D, xe - xl, 0),
      { id: 'marble', type: 'ball', x: rx - 1.3, y: D + 1, kind: 'marble' },
      { id: 'row', type: 'dominoes', x: rx, y: D + 1, n },
      { id: 'mouse', type: 'mouse', x: mx, y: D + 1, dir: 1 },
      { id: 'hook', type: 'hook', x: sx, y: 34 },
      { id: 'star', type: 'ball', x: sx, y: R.int(18, 24), kind: 'rubber' },
      goal(sx - 5, 0, 10, 8, 'star'),
    ], [
      { part: { type: 'plank', rot: 6, len: 4 }, count: 1 },
      { part: { type: 'button' }, count: 1, ids: ['button'] },
    ], [
      { slot: 0, space: space(Math.ceil(xl), xe, D + 3, D + 3, [6], 1), hint: { x: Math.min(mx + 6, xe - 3), y: D + 3, rot: 6 } },
      { slot: 1, space: space(2, 62, 0, 0, [0], 1), hint: { x: Math.round(xl - 1), y: 0, rot: 0 } },
    ], { maxRandom: 0.2, minNudge: 0.6 }); // a wall raised a cell lets the mouse squeeze under
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

/** A star ball on a little pedestal at the end of a shelf: a marble or a rolling ball can't climb
 * it, but a falling domino's top reaches over and pushes the star off the far side. p0 = its left end. */
function pedestal(p0: number, sh: number): PartDef[] {
  return [plank('pedestal', p0 + 1.1, sh + 1, 2.2, 0), { id: 'star', type: 'ball', x: p0 + 0.8, y: sh + 3, kind: 'rubber' }];
}

// ---------- 6.5 Domino Stairs: domino → marble → ramp → domino ----------
const dominoStairs: Family = {
  id: 'domino-stairs', set: 'dominoes', count: 2, seed0: 174000,
  titles: ['Domino Stairs', 'Down and Down'],
  lessons: [
    { word: 'Chain reaction', text: 'In a chain reaction, each thing starts the next. Here it went domino, ball, domino: it doesn\'t matter what kind of thing, as long as each one passes the push on.', quiz: { q: 'In a chain reaction, what does each thing do?', a: ['Starts the next thing', 'Stops everything', 'Nothing'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = ver(seed);
    const H = v === 1 ? R.int(15, 19) : R.int(20, 24), L = v === 1 ? R.int(4, 6) : R.int(7, 9);
    const n1 = R.int(4, 5), ux = 12, last1 = ux + n1 - 1, xe = last1 + 2;
    const xs = xe + R.int(7, 10);
    const n2 = 5;
    const p0 = xs + R.int(9, 13);
    if (p0 + 12 > 64) return null;
    const c = cand(`domino-stairs-${seed}`, 'dominoes', 'The mouse starts the top dominoes, and they push the marble off. Make a ramp down to the low shelf, and set up dominoes to knock the star off its step!', [
      plank('ledge', (1 + xe) / 2, H, xe - 1, 0),
      { id: 'mouse', type: 'mouse', x: 3, y: H + 1, dir: 1 },
      { id: 'top', type: 'dominoes', x: ux, y: H + 1, n: n1 },
      { id: 'marble', type: 'ball', x: last1 + 1.3, y: H + 1, kind: 'marble' },
      plank('shelf', (xs + p0 + 0.6) / 2, L, p0 + 0.6 - xs, 0),
      ...pedestal(p0, L),
      goal(p0 + 1, 0, 10, Math.max(5, L), 'star'),
    ], [
      { part: { type: 'plank', rot: 0, len: 14 }, count: 1 },
      { part: { type: 'dominoes', n: n2 }, count: 1 },
    ], [
      { slot: 0, space: space(xe - 4, xs + 8, L + 3, H + 2, [20, 21, 22, 23]), hint: { x: Math.round((xe + xs) / 2), y: Math.round((H + L) / 2), rot: 21 } },
      { slot: 1, space: space(xs - 4, p0 + 2, L + 1, L + 1, [0], 1), hint: { x: p0 - n2, y: L + 1, rot: 0 } },
    ], { maxRandom: 0.25, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ---------- 6.6 Domino Doorbell: the last domino rings a bell, the bell opens a trapdoor ----------
// (A falling domino is too light to press a button, but it rings a bell: any trigger opens a door.)
const dominoDoorbell: Family = {
  id: 'domino-doorbell', set: 'dominoes', count: 2, seed0: 175000,
  titles: ['Domino Doorbell', 'Ding Dong!'],
  lessons: [
    { word: 'Toppling', text: 'A falling domino tips over its bottom edge and lands about its own height away. That\'s why the last one has to stand just the right distance from the bell.', quiz: { q: 'Where does a falling domino land?', a: ['About its own height away', 'Right on its own spot', 'Far across the room'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = ver(seed);
    const n = R.int(5, 7);
    const bx = R.int(28, 38) + 0.5;
    // version 2: the dominoes and the bell are up on a shelf (things standing on it are placed at f)
    const f = v === 1 ? 0 : R.int(6, 10) + 1;
    const by = (v === 1 ? 0 : f - 0.44) + 3.75; // 3.75 cells above what the dominoes stand on
    const hx = R.int(46, 52), S = R.int(18, 23);
    const parts: PartDef[] = [
      ...(v === 2 ? [plank('floor2', (bx + 4) / 2 + 1, f - 1, bx + 2, 0)] : []),
      { id: 'bell', type: 'bell', x: bx, y: by, note: R.int(0, 7), hang: 35.9 - by },
      plank('shelf', (hx - 9 + hx - 0.8) / 2, S, 8.2, 0),
      { id: 'door', type: 'flapdoor', x: hx, y: S, len: 5, rot: 0, openBy: 'bell' },
      wall('stop', hx + 5.5, S - 0.5, 3),
      { id: 'star', type: 'ball', x: hx + 2.5, y: S + 2, kind: 'rubber' },
      goal(hx - 1, 0, 8, 8, 'star'),
    ];
    const c = cand(`domino-doorbell-${seed}`, 'dominoes', 'The bell opens the trapdoor under the star. Set up the dominoes so the last one rings the bell, and send the mouse to start them!', parts, [
      { part: { type: 'mouse', dir: 1 }, count: 1 },
      { part: { type: 'dominoes', n }, count: 1 },
    ], [
      { slot: 0, space: space(2, Math.floor(bx) - n - 2, f, f, [0], 1), hint: { x: Math.round(bx - n - 6), y: f, rot: 0 } },
      { slot: 1, space: space(2, 60, f, f, [0], 1), hint: { x: Math.round(bx - 1.5 - n + 1), y: f, rot: 0 } },
    ], { maxRandom: 0.15, minNudge: 0.6 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ---------- 6.8 Delivery Mouse: the mouse pushes a load off the shelf, a chute takes it to the button ----------
const deliveryMouse: Family = {
  id: 'delivery-mouse', set: 'dominoes', count: 2, seed0: 176000,
  titles: ['Delivery Mouse', 'Special Delivery'],
  lessons: [
    { word: 'Push', text: 'A push can move things. The mouse\'s push was small, but it kept on pushing until the load went over the edge.', quiz: { q: 'What did the mouse do to the crate?', a: ['Pushed it', 'Ate it', 'Lifted it'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = ver(seed);
    const S = R.int(15, 20), se = R.int(18, 23);
    const bx = se + R.int(10, 14);
    const hx = R.int(Math.max(bx + 8, 48), 54);
    if (hx + 6 > 63) return null;
    const load: PartDef = v === 1 ? { id: 'load', type: 'crate', x: se - 2, y: S + 1.5 } : { id: 'load', type: 'ball', x: se - 2, y: S + 2, kind: 'bowling' };
    const c = cand(`delivery-mouse-${seed}`, 'dominoes', `The mouse can push the ${v === 1 ? 'crate' : 'bowling ball'} like a little truck! Put the mouse behind it, and make a chute down to the button.`, [
      plank('shelf', (2 + se) / 2, S, se - 2, 0),
      load,
      wall('curb', se + 5, 0, 3), // a dropped load stops here: it needs the chute to reach the button
      { id: 'button', type: 'button', x: bx, y: 0 },
      wall('bstop', bx + 3, 0, 3),
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'weight', type: 'weight', x: hx, y: 22 },
      { id: 'pulley', type: 'pulley', x: hx + 3, y: 32 },
      { id: 'star', type: 'crate', x: hx + 5, y: 1, star: true },
      goal(hx + 2, 18, 6, 8, 'star'),
    ], [
      { part: { type: 'mouse', dir: 1 }, count: 1 },
      { part: { type: 'plank', rot: 0, len: 14 }, count: 1 },
    ], [
      { slot: 0, space: space(2, 60, S + 1, S + 1, [0], 1), hint: { x: se - 7, y: S + 1, rot: 0 } },
      { slot: 1, space: space(se - 4, bx + 2, 3, S - 2, [20, 21, 22, 23]), hint: { x: Math.round((se + bx) / 2), y: Math.round(S / 2), rot: 21 } },
    ], { maxRandom: 0.2 });
    c.links = [
      { id: 'tether', type: 'rope', a: 'hook', b: 'weight', cutBy: 'button' },
      { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'weight', b: 'star' },
    ];
    if (!R.chance(0.5)) return c;
    // a pulley rope has a handedness: its first end hangs on the left of the wheel
    const m = mirror(c);
    m.links = [c.links[0], { id: 'lift', type: 'pulleyRope', pulley: 'pulley', a: 'star', b: 'weight' }];
    return m;
  },
};

// ---------- 6.7 Pendulum Push: the mouse jumps in a bowl, the bowl lets a pendulum go ----------
const pendulumPush: Family = {
  id: 'pendulum-push', set: 'dominoes', count: 2, seed0: 177000,
  titles: ['Pendulum Push', 'Big Swing'],
  lessons: [
    { word: 'Pendulum', text: 'A weight on a rope is called a pendulum. Let it go from the side, and it swoops down fastest at the very bottom of its swing.', quiz: { q: 'Where is a swinging pendulum fastest?', a: ['At the bottom', 'At the top', 'It\'s always the same'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = ver(seed);
    const D = R.int(3, 5), px = R.int(31, 36), n = 6;
    const Lr = 34 - D - 2.5; // the ball's lowest point skims the deck
    const a = (R.int(34, 40) * Math.PI) / 180;
    const bx = Math.round((px - Lr * Math.sin(a)) * 4) / 4, by = Math.round((34 - Lr * Math.cos(a)) * 4) / 4;
    const p0 = px + 1 + n, pe = p0 + 2.2;
    if (pe + 9 > 64) return null;
    const S = R.int(25, 28), se = R.int(9, 12);
    const cup = v === 1 ? se + 3 : se + 4; // version 2: the bowl sits lower down
    const cy = S - (v === 1 ? 6 : 9);
    const c = cand(`pendulum-push-${seed}`, 'dominoes', 'When something lands in the bowl, the scissors let the big ball swing. Send the mouse into the bowl, and stand the dominoes where the ball swings lowest!', [
      plank('perch', (2 + se) / 2, S, se - 2, 0),
      plank('cupshelf', cup, cy - 0.6, 5, 0),
      { id: 'bowl', type: 'bowl', x: cup, y: cy },
      { id: 'pivot', type: 'hook', x: px, y: 34 },
      { id: 'hold', type: 'hook', x: Math.max(2, bx - 8), y: by + 3 },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      plank('deck', (px - 6 + p0) / 2, D, p0 - px + 6, 0),
      plank('tunnel', (px + 3 + p0 - 1) / 2, D + TUNNEL, p0 - 1 - px - 3, 0),
      ...pedestal(p0, D),
      goal(Math.floor(pe), 0, 9, Math.max(6, D + 2), 'star'),
    ], [
      { part: { type: 'mouse', dir: -1 }, count: 1 },
      { part: { type: 'dominoes', n }, count: 1 },
    ], [
      { slot: 0, space: space(2, se, S + 1, S + 1, [12], 1), hint: { x: 4, y: S + 1, rot: 12 } },
      { slot: 1, space: space(2, 60, D + 1, D + 1, [0], 1), hint: { x: p0 - n, y: D + 1, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0.6, wrong: [[{ slot: 0, x: 4, y: S + 1, rot: 0 }, { slot: 1, x: p0 - n, y: D + 1, rot: 0 }]] });
    c.links = [
      { id: 'swing', type: 'rope', a: 'pivot', b: 'ball' },
      { id: 'tether', type: 'rope', a: 'hold', b: 'ball', cutBy: 'bowl' },
    ];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ---------- 6.9 Domino Toss: a tiny domino lets a big ball fall onto a seesaw ----------
// The last domino nudges a marble onto the player's button; the button snips the rope holding a
// bowling ball, which drops onto the seesaw, and the crate flies back over onto the shelf.
// (A domino can't push a bowling ball itself: it just leans on it.)
const dominoToss: Family = {
  id: 'domino-toss', set: 'dominoes', count: 2, seed0: 178000,
  titles: ['Domino Toss', 'Little Push, Big Toss'],
  lessons: [
    { word: 'Small start, big finish', text: 'The last domino only gave a tiny push, but it let the heavy ball fall, and the fall had lots of energy. Small triggers can let big energy go.', quiz: { q: 'What gave the big push to the seesaw?', a: ['The falling bowling ball', 'The tiny domino', 'The star'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const S = R.int(6, 8), x0 = R.int(12, 16), n = 5;
    const dx = x0 + 7, last = dx + n - 1, se = last + 2;
    const px = Math.round(se) + R.int(7, 9), len = 10, pivot = 3;
    const cx = px + len - pivot - 2;
    const cy = Math.ceil(3 - ((cx - px) * 0.2588) / 0.9659 + 0.42 + 1.6);
    const T = R.int(14, 17);
    const c = cand(`domino-toss-${seed}`, 'dominoes', 'Set up the dominoes to push the marble off the shelf, and put the button where it lands. Snip! The bowling ball drops on the seesaw and tosses the star crate!', [
      plank('shelf', (x0 + se) / 2, S, se - x0, 0),
      { id: 'mouse', type: 'mouse', x: x0 + 2, y: S + 1, dir: 1 },
      { id: 'marble', type: 'ball', x: last + 1.3, y: S + 1, kind: 'marble' },
      { id: 'hook', type: 'hook', x: px - 2.6, y: 34 },
      { id: 'ball', type: 'ball', x: px - 2.6, y: T, kind: 'bowling' },
      { id: 'saw', type: 'seesaw', x: px, y: 3, len, pivot },
      { id: 'star', type: 'crate', x: cx, y: cy, star: true },
      goal(x0, S + 1, 9, 9, 'star'),
    ], [
      { part: { type: 'dominoes', n }, count: 1 },
      { part: { type: 'button' }, count: 1, ids: ['button'] },
    ], [
      { slot: 0, space: space(x0 + 2, 60, S + 1, S + 1, [0], 1), hint: { x: dx, y: S + 1, rot: 0 } },
      { slot: 1, space: space(2, 62, 0, 0, [0], 1), hint: { x: Math.round(se) + 1, y: 0, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0.6 });
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'ball', cutBy: 'button' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ---------- 6.10 Moving Walkway: the mouse rides a running conveyor to reach a far row ----------
// The row is too far for the mouse to walk before it winds down (8 s ≈ 38 cells), unless the
// conveyor carries it too: the ball has to land in the bowl to wake the hamster first.
const movingWalkway: Family = {
  id: 'moving-walkway', set: 'dominoes', count: 2, seed0: 179000,
  titles: ['Moving Walkway', 'Speedy Mouse'],
  lessons: [
    { word: 'Adding speeds', text: 'The mouse walked, and the floor under it moved too. Walking the same way as a moving walkway makes you go faster, like at an airport.', quiz: { q: 'You walk the same way a moving floor goes. You go…', a: ['Faster', 'Slower', 'Backwards'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v = ver(seed);
    const C = R.int(12, 14), cx = 9, clen = R.int(34, 37), ce = cx + clen;
    const n = 5, dx = R.int(55, 56) - n - 2, last = dx + n - 1, starX = last + 2, end = starX + 0.5;
    const hx = R.int(20, 30);
    // the ball rolls off a high ramp and drops; the player puts the bowl where it lands
    const parts: PartDef[] = [
      // version 1: a short ramp near the corner; version 2: a long gentle one from across the room
      v === 1 ? plank('ramp', 10, 26, 12, 2) : plank('ramp', 22, 27, 38, 1),
      { id: 'ball', type: 'ball', x: v === 1 ? 14 : 38, y: v === 1 ? 30 : 33, kind: 'marble' },
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      { id: 'conveyor', type: 'conveyor', x: cx, y: C, len: clen },
      plank('shelf', (ce + 0.6 + end) / 2, C + 0.24, end - ce - 0.6, 0),
      { id: 'row', type: 'dominoes', x: dx, y: C + 1.24, n },
      { id: 'star', type: 'ball', x: starX, y: C + 2.5, kind: 'rubber' },
      goal(Math.floor(end) - 1, 0, 64 - Math.floor(end) + 1, 7, 'star'),
    ];
    const c = cand(`moving-walkway-${seed}`, 'dominoes', 'The dominoes are too far for the mouse to walk! Catch the ball in the bowl to start the hamster\'s conveyor, and let the mouse ride it.', parts, [
      { part: { type: 'bowl' }, count: 1, ids: ['bowl'] },
      { part: { type: 'mouse', dir: -1 }, count: 1 },
    ], [
      { slot: 0, space: space(2, 62, 0, 0, [0], 1), hint: { x: 3, y: 0, rot: 0 } },
      { slot: 1, space: space(cx + 1, ce - 2, C + 1, C + 1, [12], 1), hint: { x: cx + 2, y: C + 1, rot: 12 } },
    ], { maxRandom: 0.1, minNudge: 0.6 });
    c.links = [{ id: 'belt', type: 'belt', from: 'hamster', to: 'conveyor' }];
    c.wrong = [[{ slot: 0, x: 3, y: 0, rot: 0 }, { slot: 1, x: cx + 2, y: C + 1, rot: 0 }]];
    return c; // hamsters and conveyors have a handedness: not mirrored
  },
};

export const DOMINOES_FAMILIES: Family[] = [topple, windMeUp, mindTheDominoes, turnAround, dominoStairs, dominoDoorbell, deliveryMouse, pendulumPush, dominoToss, movingWalkway];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng | typeof wall);
