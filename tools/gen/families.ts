// Puzzle families: each is a pattern (one idea, one lesson) that makes many different rooms.
// make(seed) builds a room and says where to search for the solution; judge.ts does the rest.
// Grid: 64 × 36 cells (1 cell = 0.25 m), y up. Planks are centred on (x, y).

import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';

export interface Lesson { word: string; text: string }
export interface Family {
  id: string;
  set: string;
  count: number;
  seed0: number;
  titles: string[];
  lessons: Lesson[];
  make(seed: number): Candidate | null;
}

// ---------- helpers ----------

export const plank = (id: string, x: number, y: number, len: number, rot = 0): PartDef => ({ id, type: 'plank', x, y, len, rot });
export const wall = (id: string, x: number, y0: number, len: number): PartDef => ({ id, type: 'plank', x, y: y0 + len / 2, len, rot: 6 });
export const goal = (x: number, y: number, w: number, h: number, target: string): PartDef => ({ id: 'goal', type: 'goal', x, y, w, h, target });
const ROOM: SearchSpace = { x: [2, 62], y: [2, 34], rots: [0] };
export const space = (x0: number, x1: number, y0: number, y1: number, rots: number[], step = 2): SearchSpace => ({ x: [Math.max(0, x0), Math.min(64, x1)], y: [Math.max(0, y0), Math.min(36, y1)], rots, step });

/** Mirror a whole candidate left ↔ right (not for conveyors, hamsters or pulleys: they have a handedness). */
export function mirror(c: Candidate): Candidate {
  const fx = (x: number) => 64 - x;
  const fr = (r: number) => (24 - r) % 24;
  const parts = c.parts.map((p): PartDef => {
    switch (p.type) {
      case 'goal': case 'water': return { ...p, x: 64 - p.x - p.w };
      case 'plank': case 'pin': case 'bar': case 'paper': case 'log': return { ...p, x: fx(p.x), rot: fr(p.rot) };
      case 'plane': return { ...p, x: fx(p.x), dir: p.dir === 1 ? -1 : 1 };
      case 'seesaw': return { ...p, x: fx(p.x), pivot: p.len - p.pivot };
      case 'fan': return { ...p, x: fx(p.x), dir: p.dir === 1 ? -1 : 1 };
      case 'tree': return { ...p, x: fx(p.x), dir: p.dir === 1 ? -1 : 1 };
      case 'dominoes': return { ...p, x: 64 - p.x - (p.n - 1) };
      case 'ball': return { ...p, x: fx(p.x), vx: p.vx ? -p.vx : p.vx };
      default: return { ...p, x: fx(p.x) };
    }
  });
  const bin = c.bin.map((s) => {
    const t = s.part;
    if (t.type === 'plank' || t.type === 'pin' || t.type === 'bar' || t.type === 'paper' || t.type === 'log') return { ...s, part: { ...t, rot: fr(t.rot) } };
    if (t.type === 'plane') return { ...s, part: { ...t, dir: (t.dir === 1 ? -1 : 1) as 1 | -1 } };
    if (t.type === 'seesaw') return { ...s, part: { ...t, pivot: t.len - t.pivot } };
    if (t.type === 'fan') return { ...s, part: { ...t, dir: (t.dir === 1 ? -1 : 1) as 1 | -1 } };
    return s;
  });
  const rotOf = (type: string, r: number) => (type === 'plank' || type === 'pin' || type === 'bar' || type === 'paper' || type === 'log' ? fr(r) : r);
  const search = c.search.map((s) => {
    const t = c.bin[s.slot].part;
    const type = t.type;
    // a row of dominoes is placed by its leftmost domino, so a mirrored row starts n-1 cells further left
    const w = type === 'dominoes' ? (t as { n: number }).n - 1 : 0;
    const xs: [number, number] = [fx(s.space.x[1]) - w, fx(s.space.x[0]) - w];
    return { ...s, space: { ...s.space, x: xs, rots: s.space.rots.map((r) => rotOf(type, r)) }, hint: s.hint && { x: fx(s.hint.x) - w, y: s.hint.y, rot: rotOf(type, s.hint.rot) } };
  });
  const wrong = c.wrong?.map((w) => w.map((p) => {
    const t = c.bin[p.slot].part;
    return { ...p, x: fx(p.x) - (t.type === 'dominoes' ? t.n - 1 : 0), rot: rotOf(t.type, p.rot) };
  }));
  return { ...c, parts, bin, search, wrong };
}

export function cand(id: string, set: string, goalText: string, parts: PartDef[], bin: BinSlot[], search: Candidate['search'], extra: Partial<Candidate> = {}): Candidate {
  return { id, set, title: '', goal: goalText, parts, links: [] as LinkDef[], bin, search, ...extra };
}

// ======================= The Workshop: ramps =======================

const overTheWall: Family = {
  id: 'wall-hop', set: 'workshop', count: 6, seed0: 1000,
  titles: ['Over the Fence', 'Hop It', 'Up and Over', 'Long Jump', 'The Big Leap', 'Clear the Wall', 'Fly Over'],
  lessons: [
    { word: 'Momentum', text: 'The ball rolled off the plank so fast it flew right over the wall. Moving things keep on moving: that\'s momentum.' },
    { word: 'Gravity', text: 'Gravity pulls the ball down the whole time it flies, so its path bends into a curve, like a rainbow.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 12), by = R.int(27, 33);
    const wx = R.int(26, 40), wh = R.int(5, 9);
    const gw = R.int(10, 16);
    const len = R.pick([14, 16, 18]);
    const c = cand(`wall-hop-${seed}`, 'workshop', 'There\'s a wall in the way! Put the plank where it will send the ball flying over.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      wall('wall', wx, 0, wh),
      goal(64 - gw, 0, gw, 8, 'ball'),
    ], [{ part: { type: 'plank', rot: 0, len }, count: 1 }],
    [{ slot: 0, space: space(2, wx - 2, 4, by - 3, [21, 22, 23]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Hamster House: wake the hamster =======================

/** The hamster machine from "Wake Up, Hamster!": the conveyor carries the star crate to the goal. */
export function hamsterMachine(): { parts: PartDef[]; links: LinkDef[] } {
  return {
    parts: [
      { id: 'hamster', type: 'hamster', x: 36, y: 4, wakeBy: 'bowl' },
      { id: 'conveyor', type: 'conveyor', x: 42, y: 11, len: 17 },
      { id: 'star', type: 'crate', x: 46, y: 13, star: true },
      goal(58, 0, 6, 8, 'star'),
    ],
    links: [{ id: 'belt', type: 'belt', from: 'hamster', to: 'conveyor' }],
  };
}

const bowlRoute: Family = {
  id: 'snack-time', set: 'hamster', count: 6, seed0: 2000,
  titles: ['Snack Time', 'Breakfast Run', 'Seed Delivery', 'Lunch Is Served', 'Hungry Hamster', 'Midnight Snack', 'Room Service'],
  lessons: [
    { word: 'Trigger', text: 'The ball landing in the bowl woke the hamster, and the hamster ran the whole machine. A tiny trigger can start something big!' },
    { word: 'Energy', text: 'The hamster turned its snack into running, and the running turned the belt. Energy moves from one thing to the next.' },
    { word: 'Gravity', text: 'Gravity always pulls straight down. Your ramp turned that pull sideways, so the ball rolled where the bowl was.' },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const bx = R.int(4, 14), by = R.int(28, 33);
    const kind = R.pick(['bowling', 'rubber'] as const);
    if (R.chance(0.5)) {
      // The bowl is fixed; steer the ball into it with a plank.
      const bowlx = R.int(Math.min(bx + 8, 26), 27);
      return { ...cand(`snack-time-${seed}`, 'hamster', 'The hamster wakes up when a snack lands in its bowl. Steer the ball into the bowl!', [
        { id: 'ball', type: 'ball', x: bx, y: by, kind },
        { id: 'bowl', type: 'bowl', x: bowlx, y: 0 },
        ...m.parts,
      ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
      [{ slot: 0, space: space(2, 32, 4, by - 3, [21, 22, 23, 20]) }]), links: m.links };
    }
    // A fixed ramp sends the ball somewhere: put the bowl where it lands.
    const rx = bx + R.int(3, 6), ry = R.int(10, by - 6);
    return { ...cand(`snack-time-${seed}`, 'hamster', 'Where will the ball land? Put the snack bowl there to wake the hamster.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind },
      plank('ramp', rx, ry, R.pick([8, 10, 12]), R.pick([21, 22])),
      ...m.parts,
    ], [{ part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
    [{ slot: 0, space: space(2, 30, 0, 0, [0], 1) }], { maxRandom: 0.4 }), links: m.links };
  },
};

// ======================= Up and Away: buttons and ropes =======================

const snipRoute: Family = {
  id: 'cut-loose', set: 'pulleys', count: 6, seed0: 3000,
  titles: ['Cut Loose', 'Drop Zone', 'Ready, Set, Snip', 'Let It Go', 'Snip Snap', 'Hanging Around', 'Down It Comes'],
  lessons: [
    { word: 'Tension', text: 'The rope was pulling up on the star the whole time. Ropes can only pull. Cut the rope, and gravity wins!' },
    { word: 'Gravity', text: 'As soon as the rope was cut, gravity pulled the star straight down. Everything falls at the same speed, heavy or light.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 10), by = R.int(28, 33);
    const btx = R.int(16, 32);
    const hx = R.int(44, 56), sy = R.int(16, 24);
    const c = cand(`cut-loose-${seed}`, 'pulleys', 'The button works the scissors. Get the ball onto the button to cut the rope!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'star', type: 'crate', x: hx, y: sy, star: true },
      goal(hx - 6, 0, 12, 8, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
    [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }]);
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'star', cutBy: 'button' }];
    return c;
  },
};

// ======================= Boing Boing: bounces =======================

const bounceOver: Family = {
  id: 'boing', set: 'bounce', count: 13, seed0: 4000,
  titles: ['Boing!', 'Bounce Back', 'Spring Thing', 'Super Bounce', 'Up, Up, Over', 'Hop Scotch', 'Rebound', 'Trampoline', 'Ping', 'Pong', 'Bouncy Castle', 'Kangaroo', 'Pogo', 'High Jump', 'Skip'],
  lessons: [
    { word: 'Bounce', text: 'The rubber ball squashed when it hit, then sprang back into shape. That spring-back is what makes it bounce.' },
    { word: 'Angles', text: 'A ball bounces off a slope at an angle. Tilt the plank more, and the ball bounces off in a new direction.' },
    { word: 'Energy', text: 'A bouncing ball never goes quite as high as where it started. A little of its energy turns into sound and heat each bounce.' },
    { word: 'Elastic', text: 'Rubber is elastic: it stretches and squashes, then snaps back. A bowling ball isn\'t, so it just goes thud.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(5, 16), by = R.int(30, 34);
    const wx = R.int(Math.max(bx + 10, 22), 38), wh = R.int(6, 12);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      wall('wall', wx, 0, wh),
      goal(wx + 2, 0, 62 - wx, 10, 'ball'),
    ];
    if (R.chance(0.35)) parts.push(plank('roof', wx, wh + R.int(9, 13), R.pick([10, 14]), 0));
    const c = cand(`boing-${seed}`, 'bounce', 'Rubber balls bounce! Tilt a plank so the ball bounces over the wall.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([6, 8, 10]) }, count: 1 }],
      [{ slot: 0, space: space(2, wx - 3, 2, by - 4, [20, 21, 22, 23, 1, 2]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Tip and Toss: levers =======================

/** Ball resting on the long end of a seesaw: where it sits (cells). */
export function catapultScene(R: ReturnType<typeof rng>) {
  const px = R.int(22, 34), len = R.pick([10, 11, 12]), pivot = 3; // long arm ≤ 9 cells, or it would reach the floor
  const arm = len - pivot; // long side to the right
  const bxx = px + arm - 2;
  // beam surface under the crate: pivot height 3 cells, tipped 15° down to the right
  const surf = 3 - (bxx - px) * 0.2588 / 0.9659 + 0.42;
  const by = Math.ceil(surf + 1.6);
  return { px, len, pivot, ball: { x: bxx, y: by } };
}

const catapult: Family = {
  id: 'toss', set: 'levers', count: 13, seed0: 5000,
  titles: ['Catapult', 'Toss It', 'Flip Flop', 'Launch Pad', 'See-Saw Shot', 'Up She Goes', 'Lever Launch', 'Fling', 'Sky Toss', 'Pop Up', 'Tip Top', 'Whee!', 'Yeet', 'Moon Shot', 'Tossed Salad'],
  lessons: [
    { word: 'Lever', text: 'A seesaw is a lever. Push the short side down a little, and the long side swings up a lot, and fast!' },
    { word: 'Leverage', text: 'The crate sat far from the pivot, so it went up much faster than the short end came down. That\'s leverage.' },
    { word: 'Mass', text: 'The heavy ball landing on the short side gave the seesaw a big push. A marble is too light to toss anything.' },
    { word: 'Pivot', text: 'The seesaw turns around its pivot, the pin in the middle of the stand. One side goes down, so the other side goes up.' },
  ],
  make(seed) {
    const R = rng(seed);
    const s = catapultScene(R);
    const sh = R.int(10, 20), shx0 = R.int(0, 6), shLen = R.int(14, 20);
    const parts: PartDef[] = [
      { id: 'saw', type: 'seesaw', x: s.px, y: 3, len: s.len, pivot: s.pivot },
      { id: 'star', type: 'crate', x: s.ball.x, y: s.ball.y, star: true },
      plank('shelf', shx0 + shLen / 2, sh, shLen, 0),
      wall('lip', shx0 + shLen - 1, sh + 1, 3),
      goal(shx0, sh + 1, shLen - 2, 8, 'star'),
    ];
    let c: Candidate;
    if (R.chance(0.55)) {
      c = cand(`toss-${seed}`, 'levers', 'Drop something heavy on the short end of the seesaw to toss the star crate up onto the shelf!', parts,
        [{ part: { type: 'ball', kind: 'bowling' }, count: 1 }, { part: { type: 'ball', kind: 'marble' }, count: 1 }],
        [{ slot: 0, space: space(s.px - 6, s.px + 2, 8, 34, [0], 1) }]);
      c.wrong = []; // filled in after the search (the marble at the bowling ball's spot) — see judge
      (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [0, 1];
    } else {
      parts.push({ id: 'drop', type: 'ball', x: R.int(4, s.px - 4), y: R.int(30, 34), kind: 'bowling' });
      c = cand(`toss-${seed}`, 'levers', 'Use the plank to roll the bowling ball onto the short end of the seesaw. Up goes the crate!', parts,
        [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
        [{ slot: 0, space: space(2, s.px + 2, 6, 30, [21, 22, 23, 1, 2, 3]) }]);
    }
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Domino Alley =======================

function dominoShelf(R: ReturnType<typeof rng>) {
  const sh = R.int(8, 16);
  const x0 = R.int(14, 22), x1 = R.int(46, 54);
  const n = R.int(6, 9);
  const dx = R.int(x0 + 6, x1 - n - 4);
  const last = dx + n - 1;
  const starX = last + 2;
  const shelfEnd = starX + 0.5;
  return { sh, x0, shelfEnd, dx, n, last, starX };
}

const dominoStart: Family = {
  id: 'topple', set: 'dominoes', count: 7, seed0: 6000,
  titles: ['Topple', 'Knock Knock', 'Domino Day', 'Tip Tip Tip', 'Fall in Line', 'Clickety-Clack', 'One Push', 'All Fall Down', 'Toppling Time'],
  lessons: [
    { word: 'Chain reaction', text: 'Each domino knocked over the next one. One push at the start traveled all the way down the line!' },
    { word: 'Balance', text: 'A domino is tall and thin, so it is easy to tip. Once its middle leans past its bottom edge, over it goes!' },
    { word: 'Energy', text: 'Every falling domino passes its energy on to the next, like a whisper passed down a line of friends.' },
  ],
  make(seed) {
    const R = rng(seed);
    const d = dominoShelf(R);
    const shelfLen = d.shelfEnd - d.x0;
    const bx = R.int(3, d.x0 - 2), by = R.int(28, 34);
    const c = cand(`topple-${seed}`, 'dominoes', 'Start the chain reaction! Get the bowling ball rolling into the first domino.', [
      plank('shelf', d.x0 + shelfLen / 2, d.sh, shelfLen, 0),
      { id: 'row', type: 'dominoes', x: d.dx, y: d.sh + 1, n: d.n },
      { id: 'star', type: 'ball', x: d.starX, y: d.sh + 2, kind: 'rubber' },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      goal(Math.floor(d.shelfEnd) - 1, 0, 10, 6, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }],
    [{ slot: 0, space: space(2, d.dx, d.sh + 3, by - 3, [21, 22, 23, 20]) }]);
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const dominoGap: Family = {
  id: 'mind-the-dominoes', set: 'dominoes', count: 6, seed0: 6500,
  titles: ['Fill the Gaps', 'Missing Pieces', 'Bridge the Line', 'Keep It Going', 'Gap Toothed', 'Plug the Holes', 'Next in Line'],
  lessons: [
    { word: 'Chain reaction', text: 'A chain reaction only works if every link is there. Your dominoes filled the gaps, so the push could keep going.' },
    { word: 'Spacing', text: 'Dominoes must be close enough that each one reaches the next as it falls. Too far apart, and the chain stops.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(6, 14);
    const x0 = R.int(3, 8);
    const n1 = R.int(3, 5), g1 = R.int(3, 5), n2 = R.int(3, 4), g2 = R.int(3, 5), n3 = R.int(3, 4);
    const d1 = x0 + 6, d2 = d1 + n1 + g1, d3 = d2 + n2 + g2;
    const last = d3 + n3 - 1, starX = last + 2, end = starX + 0.5;
    if (end > 56) return null;
    const len = end - x0;
    const c = cand(`mind-the-dominoes-${seed}`, 'dominoes', 'There are gaps in the dominoes! Put in the missing ones so the chain keeps going.', [
      plank('shelf', x0 + len / 2, sh, len, 0),
      { id: 'pusher', type: 'ball', x: x0 + 2, y: sh + 1, kind: 'marble', vx: 2 }, // light: it starts the chain but can't roll on through it
      { id: 'row1', type: 'dominoes', x: d1, y: sh + 1, n: n1 },
      { id: 'row2', type: 'dominoes', x: d2, y: sh + 1, n: n2 },
      { id: 'row3', type: 'dominoes', x: d3, y: sh + 1, n: n3 },
      { id: 'star', type: 'ball', x: starX, y: sh + 2, kind: 'rubber' },
      goal(Math.floor(end) - 1, 0, 10, 6, 'star'),
    ], [{ part: { type: 'dominoes', n: g1 }, count: 1 }, { part: { type: 'dominoes', n: g2 }, count: 1 }],
    [
      // dominoes stand on the shelf, so the search stays on the shelf's row
      { slot: 0, space: space(d1 + n1 - 1, d2 - 1, sh + 1, sh + 1, [0], 1), hint: { x: d1 + n1, y: sh + 1, rot: 0 } },
      { slot: 1, space: space(d2 + n2 - 1, d3 - 1, sh + 1, sh + 1, [0], 1), hint: { x: d2 + n2, y: sh + 1, rot: 0 } },
    ], { maxRandom: 1, minNudge: 0.3 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Balloon Sky =======================

export function pinsAbove(x0: number, x1: number): PartDef[] {
  const out: PartDef[] = [];
  for (let x = x0, i = 0; x <= x1; x += 3, i++) out.push({ id: `pin${i}`, type: 'pin', x, y: 36, rot: 12 });
  return out;
}

const balloonSteer: Family = {
  id: 'float', set: 'balloons', count: 7, seed0: 7000,
  titles: ['Float Away', 'Watch the Pins!', 'Up the Ramp', 'Steer Clear', 'Sky High', 'Pointy Ceiling', 'Balloon Ride', 'Drift', 'Lift Off'],
  lessons: [
    { word: 'Buoyancy', text: 'The balloon is lighter than the air around it, so the air pushes it up. That push is called buoyancy.' },
    { word: 'Upside-down ramp', text: 'A balloon rolls UP a ramp, the way a ball rolls down one. Your plank was a ramp for something that falls upward!' },
    { word: 'Air', text: 'Air is all around us, even though we can\'t see it. A balloon floats on it, like a boat floats on water.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(14, 40);
    const right = bx < 28;
    const parts: PartDef[] = [
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 8), colour: R.int(0, 3) },
      ...pinsAbove(Math.max(1, bx - 6), Math.min(63, bx + 6)),
      right ? goal(bx + 9, 26, 64 - bx - 9, 10, 'star') : goal(0, 26, bx - 9, 10, 'star'),
    ];
    const c = cand(`float-${seed}`, 'balloons', 'Balloons float up, but the pins will pop it! Tilt a plank to steer the balloon to the star.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
      [{ slot: 0, space: space(bx - 10, bx + 10, 12, 30, [1, 2, 3, 21, 22, 23]) }]);
    return c;
  },
};

const balloonCut: Family = {
  id: 'release', set: 'balloons', count: 6, seed0: 7500,
  titles: ['Let It Fly', 'Free the Balloon', 'Up It Goes', 'Snip and Float', 'Tied Down', 'Bye Bye Balloon', 'Liftoff'],
  lessons: [
    { word: 'Buoyancy', text: 'The balloon was pulling up on its string the whole time. When the rope was cut, nothing held it down, so up it floated!' },
    { word: 'Forces', text: 'The heavy weight pulled down harder than the balloon pulled up, so it stayed put. Cut the rope and the balloon wins.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 10), by = R.int(28, 33);
    const btx = R.int(18, 32);
    const wx = R.int(44, 56);
    const c = cand(`release-${seed}`, 'balloons', 'The button works the scissors. Drop the ball on the button to cut the balloon free!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'anchor', type: 'weight', x: wx, y: 2 },
      { id: 'star', type: 'balloon', x: wx, y: R.int(10, 14), colour: R.int(0, 3) },
      goal(wx - 6, 27, 12, 9, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14, 16]) }, count: 1 }],
    [{ slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]) }]);
    c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'button' }];
    return c;
  },
};

// ======================= Breezy Workshop: fans =======================

const fanPush: Family = {
  id: 'breeze', set: 'fans', count: 7, seed0: 8000,
  titles: ['Gone With the Wind', 'Blow It Over', 'Breezy', 'Puff!', 'Air Mail', 'Windy Day', 'Whoosh', 'Big Blow', 'Gust'],
  lessons: [
    { word: 'Force', text: 'The fan pushes the air, and the air pushes the ball. A push or a pull is called a force.' },
    { word: 'Light and heavy', text: 'The same push moves a light thing a lot and a heavy thing hardly at all. A fan can\'t budge a bowling ball!' },
    { word: 'Air', text: 'You can\'t see air, but it can push things. That\'s why kites fly and leaves blow down the street.' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(6, 16);
    const x0 = R.int(4, 14), end = R.int(36, 50);
    const ballX = R.int(x0 + 12, end - 6);
    const c = cand(`breeze-${seed}`, 'fans', 'Put the fan where it can blow the ball off the shelf and down to the star.', [
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      wall('back', x0 + 1, sh + 1, 4),
      { id: 'star', type: 'ball', x: ballX, y: sh + 2, kind: 'rubber' },
      goal(end - 1, 0, 12, 8, 'star'),
    ], [{ part: { type: 'fan', dir: 1 }, count: 1 }],
    [{ slot: 0, space: space(x0 + 3, end - 2, sh - 4, sh + 2, [0, 12], 1) }], { maxRandom: 0.45 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const fanBalloon: Family = {
  id: 'gust', set: 'fans', count: 6, seed0: 8500,
  titles: ['Blown Free', 'Under the Roof', 'Fan Mail', 'Breeze Block', 'Push and Float', 'Air Traffic', 'Windswept'],
  lessons: [
    { word: 'Two pushes', text: 'The air pushed the balloon up, and the fan pushed it sideways. Two pushes at once sent it out from under the roof.' },
    { word: 'Force', text: 'A balloon is so light that even a little breeze moves it a long way. Light things are easy to push around.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(20, 44);
    const rh = R.int(10, 16), rl = R.pick([12, 14, 16]);
    const right = R.chance(0.5);
    const c = cand(`gust-${seed}`, 'fans', 'The balloon is stuck under the roof! Blow it out with the fan so it can float up to the star.', [
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 6), colour: R.int(0, 3) },
      plank('roof', bx, rh, rl, 0),
      ...pinsAbove(right ? 1 : bx + rl / 2 + 2, right ? bx - rl / 2 - 2 : 63),
      right ? goal(bx + rl / 2 + 1, 26, 63 - bx - rl / 2, 10, 'star') : goal(0, 26, bx - rl / 2, 10, 'star'),
    ], [{ part: { type: 'fan', dir: 1 }, count: 1 }],
    [{ slot: 0, space: space(bx - rl / 2 - 8, bx + rl / 2 + 8, 0, rh - 1, [0, 12]) }]);
    return c;
  },
};

// ======================= Grand Machines: two-part contraptions =======================

const grandFan: Family = {
  id: 'grand-fan', set: 'grand', count: 5, seed0: 9000,
  titles: ['Button Breeze', 'Click and Blow', 'Remote Control', 'Power Switch', 'Fan Club', 'Switcheroo'],
  lessons: [
    { word: 'Switch', text: 'The button was a switch: when the ball pressed it, the fan turned on. Switches let one thing start another, far away.' },
    { word: 'Chain reaction', text: 'Ball, ramp, button, fan, star! Your machine passed the push along, one part to the next.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 10), by = R.int(29, 33);
    const btx = R.int(16, 26);
    const sh = R.int(8, 14), x0 = R.int(28, 34), end = R.int(48, 54);
    const ballX = R.int(x0 + 6, end - 5);
    const c = cand(`grand-fan-${seed}`, 'grand', 'The button switches the fan on. Get the ball onto the button, and aim the fan at the star!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      { id: 'star', type: 'ball', x: ballX, y: sh + 2, kind: 'rubber' },
      goal(end - 1, 0, 64 - end + 1, 8, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: 14 }, count: 1 }, { part: { type: 'fan', dir: 1, startBy: 'button' }, count: 1 }],
    [
      { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23]), hint: { x: bx + 5, y: by - 8, rot: 22 } },
      { slot: 1, space: space(x0 + 1, ballX - 3, sh, sh + 2, [0], 1), hint: { x: ballX - 4, y: sh + 1, rot: 0 } },
    ], { maxRandom: 0.2 });
    return c;
  },
};

const grandBalloon: Family = {
  id: 'grand-balloon', set: 'grand', count: 4, seed0: 9300,
  titles: ['Domino Balloon', 'Topple and Float', 'Long Way Up', 'The Whole Shebang', 'Ripple Effect'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, dominoes, button, scissors, balloon! A chain reaction is a row of things that each start the next one.' },
    { word: 'Machines', text: 'You built a machine where every part has a job. Engineers design machines like this, one step at a time.' },
  ],
  make(seed) {
    const R = rng(seed);
    // dominoes on the floor end on a button; the button cuts a balloon's string.
    const dx = R.int(16, 24), n = R.int(6, 8);
    const btx = dx + n + 1;
    const wx = R.int(btx + 10, 56);
    const bx = R.int(3, 8), by = R.int(29, 33);
    const c = cand(`grand-balloon-${seed}`, 'grand', 'Start the dominoes so the last one presses the button. Snip! Up goes the balloon.', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'row', type: 'dominoes', x: dx, y: 0, n },
      { id: 'button', type: 'button', x: btx, y: 0 },
      { id: 'anchor', type: 'weight', x: wx, y: 2 },
      { id: 'star', type: 'balloon', x: wx, y: 12, colour: R.int(0, 3) },
      goal(wx - 6, 27, 12, 9, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: 12 }, count: 1 }],
    [{ slot: 0, space: space(2, dx, 2, by - 3, [21, 22, 23, 20]) }]);
    c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'button' }];
    return c;
  },
};

const grandSnack: Family = {
  id: 'grand-snack', set: 'grand', count: 4, seed0: 9600,
  titles: ['Domino Breakfast', 'Snack Attack', 'Wake-Up Call', 'Rise and Shine', 'Morning Routine'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, ramp, dominoes, snack, bowl, hamster, belt, star! Eight steps, one push. That\'s a chain reaction.' },
    { word: 'Energy', text: 'The falling ball\'s energy went into the dominoes, the snack, the hamster and the belt. Energy is never lost, it just moves along.' },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const sh = R.int(8, 12);
    const x0 = R.int(5, 8), n = R.int(5, 6);
    const dx = x0 + 6, last = dx + n - 1, snackX = last + 2, end = snackX + 0.5;
    const bx = R.int(2, 4), by = R.int(30, 34);
    return {
      ...cand(`grand-snack-${seed}`, 'grand', 'Start the dominoes! They knock the snack into the bowl, and the hamster does the rest.', [
        plank('shelf', x0 + (end - x0) / 2, sh, end - x0, 0),
        { id: 'row', type: 'dominoes', x: dx, y: sh + 1, n },
        { id: 'snack', type: 'ball', x: snackX, y: sh + 2, kind: 'rubber' },
        { id: 'bowl', type: 'bowl', x: Math.round(end) + 2, y: 0 },
        { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
        ...m.parts,
      ], [{ part: { type: 'plank', rot: 0, len: 10 }, count: 1 }],
      [{ slot: 0, space: space(2, dx, sh + 3, by - 3, [21, 22, 23, 20]) }]),
      links: m.links,
    };
  },
};

// ======================= Brain Busters: harder, multi-step puzzles =======================

const doubleBank: Family = {
  id: 'bank-shot', set: 'advanced', count: 5, seed0: 10000,
  titles: ['Bank Shot', 'Double Boing', 'Two Walls', 'Trick Shot', 'Ricochet', 'Ping Ping'],
  lessons: [
    { word: 'Angles', text: 'Two bounces! Each plank turned the ball a new way. Pool players call this a bank shot: they plan the angles before they hit.' },
    { word: 'Energy', text: 'A bouncing ball never goes quite as high as where it started. A little of its energy turns into sound and heat each bounce.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(3, 8), by = R.int(30, 34);
    const wx1 = R.int(15, 20), wh1 = R.int(6, 9);
    const wx2 = wx1 + R.int(16, 22), wh2 = R.int(7, 11);
    if (wx2 > 50) return null;
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      wall('wall1', wx1, 0, wh1),
      wall('wall2', wx2, 0, wh2),
      goal(wx2 + 2, 0, 62 - wx2, 10, 'ball'),
    ];
    if (R.chance(0.6)) parts.push(plank('roof', (wx1 + wx2) / 2, Math.max(wh1, wh2) + R.int(9, 12), wx2 - wx1 - 4, 0));
    const c = cand(`bank-shot-${seed}`, 'advanced', 'Two walls! Use both planks to bounce the rubber ball over one wall, then the other.', parts,
      [{ part: { type: 'plank', rot: 0, len: R.pick([6, 8]) }, count: 2 }],
      [
        { slot: 0, space: space(2, wx1 - 3, 2, by - 4, [20, 21, 22, 23, 1, 2]), hint: { x: bx + 2, y: by - 10, rot: 22 } },
        { slot: 0, space: space(wx1 + 3, wx2 - 3, 1, 12, [20, 21, 22, 23, 1, 2, 3]), hint: { x: (wx1 + wx2) >> 1, y: 3, rot: 22 } },
      ], { maxRandom: 0.08, sample: 2500 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const snipToss: Family = {
  id: 'snip-toss', set: 'advanced', count: 5, seed0: 10500,
  titles: ['Drop and Toss', 'Snip, Thud, Whee!', 'Domino Effect', 'Long Story', 'The Relay', 'Ball Drop'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, button, scissors, bowling ball, seesaw, crate! Each part passed its push to the next. That\'s a chain reaction.' },
    { word: 'Lever', text: 'A seesaw is a lever. Push the short side down a little, and the long side swings up a lot, and fast!' },
  ],
  make(seed) {
    const R = rng(seed);
    // A bowling ball hangs over the short end of a seesaw; cutting its rope tosses the star crate onto the shelf.
    const px = R.int(28, 34), len = R.pick([10, 11, 12]), pivot = 3;
    const cx = px + len - pivot - 2;
    const cy = Math.ceil(3 - (cx - px) * 0.2588 / 0.9659 + 0.42 + 1.6);
    const sh = R.int(12, 18), shLen = R.int(14, 18);
    const hx = px - 2;
    const bx = R.int(40, 48), by = R.int(30, 34);
    const btx = R.int(52, 57);
    const c = cand(`snip-toss-${seed}`, 'advanced', 'Press the button to drop the heavy ball on the seesaw, and toss the star crate up onto the shelf!', [
      { id: 'saw', type: 'seesaw', x: px, y: 3, len, pivot },
      { id: 'star', type: 'crate', x: cx, y: cy, star: true },
      plank('shelf', shLen / 2, sh, shLen, 0),
      wall('lip', shLen - 1, sh + 1, 3),
      goal(0, sh + 1, shLen - 2, 8, 'star'),
      { id: 'hook', type: 'hook', x: hx, y: 34 },
      { id: 'heavy', type: 'ball', x: hx, y: R.int(16, 22), kind: 'bowling' },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', Math.min(btx + 4, 62), 0, 4),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12]) }, count: 1 }],
    [{ slot: 0, space: space(36, btx + 2, 3, by - 3, [21, 22, 23, 20]) }], { maxRandom: 0.4 }); // the long chain is the puzzle
    c.links = [{ id: 'rope', type: 'rope', a: 'hook', b: 'heavy', cutBy: 'button' }];
    return c;
  },
};

const bounceBowl: Family = {
  id: 'predict', set: 'advanced', count: 3, seed0: 11000,
  titles: ['Guess Where', 'Landing Zone', 'Called It', 'Prediction', 'Bullseye'],
  lessons: [
    { word: 'Prediction', text: 'You had to guess where the ball would land before you put the bowl down. Scientists call a careful guess a prediction.' },
    { word: 'Trigger', text: 'The ball landing in the bowl woke the hamster, and the hamster ran the whole machine. A tiny trigger can start something big!' },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const bx = R.int(3, 7), by = R.int(30, 34);
    const wx = R.int(13, 18), wh = R.int(5, 8);
    return {
      ...cand(`predict-${seed}`, 'advanced', 'Send the ball over the wall, and put the snack bowl right where it lands to wake the hamster.', [
        { id: 'ball', type: 'ball', x: bx, y: by, kind: R.pick(['bowling', 'bowling', 'rubber'] as const) },
        wall('wall', wx, 0, wh),
        ...m.parts,
      ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12]) }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(2, wx - 3, 3, by - 4, [20, 21, 22, 23]), hint: { x: bx + 3, y: by - 8, rot: 22 } },
        { slot: 1, space: space(wx + 3, 30, 0, 0, [0], 1), hint: { x: wx + 8, y: 0, rot: 0 } },
      ], { maxRandom: 0.08, sample: 2500 }),
      links: m.links,
    };
  },
};

const dominoRelay: Family = {
  id: 'domino-relay', set: 'advanced', count: 3, seed0: 11500,
  titles: ['Broken Chain', 'Start and Fix', 'Two Jobs', 'Mend the Line', 'Restart'],
  lessons: [
    { word: 'Chain reaction', text: 'A chain reaction only works if every link is there. Your dominoes filled the gaps, so the push could keep going.' },
    { word: 'Machines', text: 'Every part of a machine has to work, or the whole thing stops. You fixed the start and the middle!' },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(8, 14);
    const x0 = R.int(14, 20);
    const n1 = R.int(3, 4), g = R.int(3, 4), n2 = R.int(3, 5);
    const d1 = x0 + 6, d2 = d1 + n1 + g, last = d2 + n2 - 1, starX = last + 2, end = starX + 0.5;
    if (end > 54) return null;
    const bx = R.int(3, x0 - 3), by = R.int(29, 34);
    const c = cand(`domino-relay-${seed}`, 'advanced', 'Two jobs: fill the gap in the dominoes, then start the chain with the ball!', [
      plank('shelf', x0 + (end - x0) / 2, sh, end - x0, 0),
      { id: 'row1', type: 'dominoes', x: d1, y: sh + 1, n: n1 },
      { id: 'row2', type: 'dominoes', x: d2, y: sh + 1, n: n2 },
      { id: 'star', type: 'ball', x: starX, y: sh + 2, kind: 'rubber' },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: R.pick(['marble', 'rubber'] as const) },
      goal(Math.floor(end) - 1, 0, 10, 6, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: R.pick([10, 12, 14]) }, count: 1 }, { part: { type: 'dominoes', n: g }, count: 1 }],
    [
      { slot: 0, space: space(2, d1, sh + 3, by - 3, [21, 22, 23, 20]), hint: { x: bx + 4, y: by - 8, rot: 22 } },
      { slot: 1, space: space(d1 + n1 - 1, d2 - 1, sh + 1, sh + 1, [0], 1), hint: { x: d1 + n1, y: sh + 1, rot: 0 } },
    ], { maxRandom: 0.1, minNudge: 0.4, sample: 2500 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

const balloonZigzag: Family = {
  id: 'zigzag', set: 'advanced', count: 3, seed0: 12000,
  titles: ['Zig Zag Sky', 'Balloon Maze', 'Up and Around', 'Threading', 'Escape Route'],
  lessons: [
    { word: 'Buoyancy', text: 'The balloon always wants to go up. Your planks didn\'t fight that push, they just pointed it the right way.' },
    { word: 'Upside-down ramp', text: 'A balloon rolls UP a ramp, the way a ball rolls down one. Your plank was a ramp for something that falls upward!' },
  ],
  make(seed) {
    const R = rng(seed);
    const re = R.int(38, 46), rl = R.int(12, 16), ry = R.int(14, 18);
    const bx = re - R.int(4, Math.floor(rl / 2));
    const c = cand(`zigzag-${seed}`, 'advanced', 'The balloon is stuck under the roof, and the ceiling is full of pins! Use two planks to steer it to the star.', [
      { id: 'star', type: 'balloon', x: bx, y: R.int(3, 5), colour: R.int(0, 3) },
      plank('roof', re - rl / 2, ry, rl, 0),
      ...pinsAbove(1, 52),
      goal(55, 26, 9, 10, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: 10 }, count: 2 }],
    [
      { slot: 0, space: space(re - rl, re + 2, 6, ry - 2, [1, 2, 3]), hint: { x: re - 2, y: ry - 4, rot: 2 } },
      { slot: 0, space: space(re, 60, ry + 2, 32, [1, 2, 3]), hint: { x: re + 6, y: ry + 8, rot: 2 } },
    ], { maxRandom: 0.08, sample: 2500 });
    return c;
  },
};

const switchGust: Family = {
  id: 'switch-gust', set: 'advanced', count: 5, seed0: 12500,
  titles: ['Remote Breeze', 'Switch and Float', 'Air Lift', 'Push Button Sky', 'The Long Way Up'],
  lessons: [
    { word: 'Switch', text: 'The button was a switch: when the ball pressed it, the fan turned on. Switches let one thing start another, far away.' },
    { word: 'Two pushes', text: 'The air pushed the balloon up, and the fan pushed it sideways. Two pushes at once sent it out from under the roof.' },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 8), by = R.int(29, 33);
    const btx = R.int(16, 22);
    const bx2 = R.int(38, 46), rh = R.int(10, 13), rl = R.pick([12, 14]);
    const c = cand(`switch-gust-${seed}`, 'advanced', 'The button switches the fan on. Roll the ball onto the button, and put the fan where it will blow the balloon free!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'star', type: 'balloon', x: bx2, y: R.int(3, 5), colour: R.int(0, 3) },
      plank('roof', bx2, rh, rl, 0),
      ...pinsAbove(1, bx2 - rl / 2 - 2),
      goal(bx2 + rl / 2 + 1, 26, 63 - bx2 - rl / 2, 10, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: 14 }, count: 1 }, { part: { type: 'fan', dir: 1, startBy: 'button' }, count: 1 }],
    [
      { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23]), hint: { x: bx + 5, y: by - 8, rot: 22 } },
      { slot: 1, space: space(bx2 - rl / 2 - 8, bx2, 2, rh - 1, [0], 1), hint: { x: bx2 - rl / 2 - 3, y: rh - 3, rot: 0 } },
    ], { maxRandom: 0.08, sample: 2500 });
    return c;
  },
};

export const FAMILIES: Family[] = [overTheWall, bowlRoute, snipRoute, bounceOver, catapult, dominoStart, dominoGap, balloonSteer, balloonCut, fanPush, fanBalloon, grandFan, grandBalloon, grandSnack, doubleBank, snipToss, bounceBowl, dominoRelay, balloonZigzag, switchGust];
void ROOM;
