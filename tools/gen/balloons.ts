// Balloon Sky: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
// Things that fall UP: balloons slide up slopes the way balls roll down them, lift adds up, and
// popping lets go of whatever a balloon was holding. Placed balloons are tied by ropes to fixed
// parts (bin `ids`); a rope is as long as the distance it was tied at.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, pinsAbove, plank, space, wall, type Family } from './families.ts';

/** A second goal (goal() always names its part 'goal'). */
const goal2 = (id: string, x: number, y: number, w: number, h: number, target: string): PartDef => ({ id, type: 'goal', x, y, w, h, target });
/** Version from the seed: gen-levels tries seed0, seed0+1, … so versions alternate. */
const ver = (seed: number) => seed % 2;

// 7.1 Float — D1. v1: one plank steers the balloon past the pins. v2 (plus-one): two planks, a staircase.
const balloonSteer: Family = {
  id: 'float', set: 'balloons', count: 2, seed0: 185000,
  titles: ['Float Away', 'Balloon Staircase'],
  lessons: [
    { word: 'Floating', text: 'The balloon is lighter than the air around it, so the air pushes it up. Under a tilted plank it slides up along it, like a ball rolling down a ramp, but upside down!',
      quiz: { q: 'Which way does a balloon go when you let it go?', a: ['Up', 'Down', 'Sideways'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const colour = R.int(0, 3);
    if (ver(seed) === 0) {
      const bx = R.int(14, 24), by = R.int(3, 8);
      const len = R.pick([12, 14]);
      const c = cand(`float-${seed}`, 'balloons', 'Balloons float up, but the pins will pop it! Tilt a plank so the balloon slides over to the star.', [
        { id: 'star', type: 'balloon', x: bx, y: by, colour },
        ...pinsAbove(Math.max(1, bx - 9), bx + 7),
        goal(bx + 10, 26, 64 - bx - 10, 10, 'star'),
      ], [{ part: { type: 'plank', rot: 0, len }, count: 1 }],
      [{ slot: 0, space: space(bx - 4, bx + 10, 12, 26, [1, 2, 3]), hint: { x: bx + 5, y: 18, rot: 2 } }]);
      return R.chance(0.5) ? mirror(c) : c;
    }
    // two planks: one alone can't carry the balloon far enough
    const bx = R.int(8, 16), by = R.int(3, 6);
    const len = 12;
    const gx = bx + 12;
    const c = cand(`float-${seed}`, 'balloons', 'The star is far away, and the pins pop balloons! Use two planks to make a staircase the balloon can slide up.', [
      { id: 'star', type: 'balloon', x: bx, y: by, colour },
      ...pinsAbove(1, gx - 2),
      ...pinsAbove(gx + 12, 63).map((p, i) => ({ ...p, id: `pinR${i}` })),
      goal(gx, 24, 10, 12, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len }, count: 2 }],
    [
      { slot: 0, space: space(bx - 8, bx + 14, 6, 18, [2, 3]), hint: { x: bx + 2, y: 10, rot: 3 } },
      { slot: 0, space: space(bx - 4, bx + 20, 10, 22, [2, 3]), hint: { x: bx + 8, y: 18, rot: 3 } },
    ], { maxRandom: 0.15 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 7.2 Release — D1. v1: drop the ball on the button: snip! v2 (plus-one): the star is a crate, and
// one balloon can't lift it, so tie on a second balloon too.
const balloonCut: Family = {
  id: 'release', set: 'balloons', count: 2, seed0: 185500,
  titles: ['Let It Fly', 'Snip and Lift'],
  lessons: [
    { word: 'Tied down', text: 'The balloon was pulling up the whole time, but a rope held it down. When the scissors cut the rope, nothing held it back, so up it went!',
      quiz: { q: 'What held the balloon down?', a: ['A rope', 'Glue', 'A magnet'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 9), by = R.int(28, 33);
    const btx = R.int(18, 28);
    const wx = R.int(44, 54);
    const colour = R.int(0, 3);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'anchor', type: 'weight', x: ver(seed) === 0 ? wx : wx + 2.5, y: 2 },
    ];
    const rampSearch = { slot: 0, space: space(2, btx + 2, 3, by - 3, [21, 22, 23, 20]), hint: { x: bx + 5, y: by - 8, rot: 22 } };
    const bin: BinSlot[] = [{ part: { type: 'plank', rot: 0, len: R.pick([12, 14]) }, count: 1 }];
    if (ver(seed) === 0) {
      parts.push({ id: 'star', type: 'balloon', x: wx, y: R.int(10, 14), colour }, goal(wx - 6, 26, 12, 10, 'star'));
      const c = cand(`release-${seed}`, 'balloons', 'The button works the scissors. Drop the ball on the button to cut the balloon free!', parts, bin, [rampSearch]);
      c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'button' }];
      return c;
    }
    parts.push(
      { id: 'star', type: 'crate', x: wx, y: 1, star: true },
      { id: 'b1', type: 'balloon', x: wx - 1, y: 8, colour },
      goal(wx - 6, 24, 12, 12, 'star'),
    );
    bin.push({ part: { type: 'balloon', colour: (colour + 1) % 4 }, count: 1, ids: ['b2'] });
    const c = cand(`release-${seed}`, 'balloons', 'Cut the rope with the button! But one balloon is too weak to lift the star crate. Tie on a second balloon too.', parts, bin,
      [rampSearch, { slot: 1, space: space(wx - 6, wx + 6, 5, 16, [0]), hint: { x: wx + 2, y: 9, rot: 0 } }], { maxRandom: 0.2 });
    c.links = [
      { id: 'tie1', type: 'rope', a: 'star', b: 'b1' },
      { id: 'tie2', type: 'rope', a: 'star', b: 'b2' },
      { id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'button' },
    ];
    return c;
  },
};

// 7.3 Two to Lift — D2. Balloons, tied to the star where the player puts them, lift it up through a
// hole in the ceiling. One can't. v2: the star is a heavy pail, and it takes three.
const twoToLift: Family = {
  id: 'two-to-lift', set: 'balloons', count: 2, seed0: 186000,
  titles: ['Two to Lift', 'Balloon Team'],
  lessons: [
    { word: 'Adding up', text: 'Each balloon pulls up a little. One balloon alone was too weak, but balloons pulling together added up to enough to lift the load!',
      quiz: { q: 'Why did more balloons work when one didn\'t?', a: ['Their pulls added up', 'They were brighter', 'The load got lighter'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(17, 21);
    const cx = R.int(14, 30);
    const pail = ver(seed) === 1;
    const gx = cx + R.int(-1, 1); // middle of the hole
    const gw = pail ? 4 : 3; // half the hole
    const n = pail ? 3 : 2;
    const parts: PartDef[] = [
      pail ? { id: 'star', type: 'pail', x: cx, y: 0 } : { id: 'star', type: 'crate', x: cx, y: 1, star: true },
      plank('shelfL', (gx - gw) / 2, sh, gx - gw, 0),
      plank('shelfR', (gx + gw + 64) / 2, sh, 64 - gx - gw, 0),
      goal(gx - 6, sh + 1, 12, 35 - sh, 'star'),
    ];
    const ids = ['b1', 'b2', 'b3'].slice(0, n);
    const binIds = pail ? [...ids, 'b4'] : ids; // one spare for the pail: how many does it need?
    const c = cand(`two-to-lift-${seed}`, 'balloons', pail
      ? 'Lift the heavy pail up through the hole! Tie on balloons. How many does it need?'
      : 'Tie balloons to the star crate to lift it up through the hole. One balloon is not enough!', parts,
    [{ part: { type: 'balloon', colour: R.int(0, 3) }, count: binIds.length, ids: binIds }],
    ids.map((_, i) => ({ slot: 0, space: space(cx - 14, cx + 14, 4, sh - 3, [0]), hint: { x: Math.round(cx - (n - 1) * 1.5 + i * 3), y: 9, rot: 0 } })),
    { maxRandom: 0.35 });
    c.links = binIds.map((b, i) => ({ id: `tie${i + 1}`, type: 'rope', a: 'star', b }));
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 7.6 (replaces "Ceiling Slide", whose dangling load was too weak and fussy to knock anything off a
// ledge) Balloon Walk — D2. The wind-up mouse from Domino Alley takes the star balloon for a walk on
// its string. Flip the mouse to face the star, and tie the balloon at the right distance: a long string
// lets it float up into the pins, a short one keeps it too low for the star.
const balloonWalk: Family = {
  id: 'balloon-walk', set: 'balloons', count: 2, seed0: 186500,
  titles: ['Balloon Walk', 'Walkies!'],
  lessons: [
    { word: 'String length', text: 'A balloon on a string floats up until the string is tight. A long string lets it go high, a short string keeps it low. The mouse pulled it along like a pet!',
      quiz: { q: 'How high can a balloon on a string float?', a: ['As high as its string', 'Always to the ceiling', 'Not at all'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const roof = ver(seed) ? R.int(27, 31) : R.int(16, 19); // pins hang from a roof: low (short string) or high (long string)
    const gx = R.int(44, 50), gy = roof - R.int(9, 11), gh = 5;
    const c = cand(`balloon-walk-${seed}`, 'balloons', 'Take the balloon for a walk! Tie it to the wind-up mouse and send the mouse the right way. Not too high, or the pins pop it!', [
      plank('roof', 32, roof, 64, 0),
      ...pinsAbove(2, 62).map((p) => ({ ...p, y: roof - 0.4 })),
      goal(gx, gy, 12, gh, 'star'),
    ], [
      { part: { type: 'mouse', dir: -1 }, count: 1, ids: ['mouse'] },
      { part: { type: 'balloon', colour: R.int(0, 3) }, count: 1, ids: ['star'] },
    ], [
      { slot: 0, space: space(2, 24, 0, 0, [12, 0], 1), hint: { x: 8, y: 0, rot: 12 } },
      { slot: 1, space: space(2, 26, 3, roof - 3, [0]), hint: { x: 9, y: gy + 2, rot: 0 } },
    ], { maxRandom: 0.3, wrong: [[{ slot: 0, x: 8, y: 0, rot: 0 }, { slot: 1, x: 9, y: gy + 2, rot: 0 }]] });
    c.links = [{ id: 'string', type: 'rope', a: 'mouse', b: 'star' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 7.8 Hatch — D2. A ball rolls onto the button and a trapdoor in the ceiling drops open. Tie a second
// balloon to the star (one can't lift it) and the two carry it up through the hatch into the attic.
// (A hatch that opens upward falls shut again: the balloons are too weak to hold it, so it opens down.)
const hatch: Family = {
  id: 'hatch', set: 'balloons', count: 2, seed0: 187000,
  titles: ['Hatch', 'Open the Lid'],
  lessons: [
    { word: 'Always pulling', text: 'A balloon pulls up all the time. The closed hatch was in the way, but once the button opened it, nothing could stop the balloons going up.',
      quiz: { q: 'What did the button do?', a: ['Opened the hatch', 'Popped the balloon', 'Turned on a fan'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(18, 22);
    const hx = R.int(36, 44), hl = 6; // hinge, and how long the hatch is
    const sx = hx + hl / 2;
    const bx = R.int(3, 6), by = sh - 2;
    const btx = R.int(18, 26);
    const colour = R.int(0, 3);
    const c = cand(`hatch-${seed}`, 'balloons', 'The button opens the hatch in the ceiling. Roll the ball onto the button, and tie another balloon to the star: one can\'t lift it!', [
      plank('roofL', (hx - 1) / 2, sh, hx - 1, 0),
      plank('roofR', (hx + hl + 64.5) / 2, sh, 63.5 - hx - hl, 0),
      { id: 'hatch', type: 'flapdoor', x: hx, y: sh, len: hl, rot: 0, openBy: 'button' },
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'star', type: 'ball', x: sx, y: 1.2, kind: 'rubber' },
      { id: 'b1', type: 'balloon', x: sx - 1, y: R.int(6, 8), colour },
      goal(hx - 3, sh + 2, hl + 6, 34 - sh, 'star'),
    ], [
      { part: { type: 'plank', rot: 0, len: 12 }, count: 1 },
      { part: { type: 'balloon', colour: (colour + 2) % 4 }, count: 1, ids: ['b2'] },
    ], [
      { slot: 0, space: space(2, btx, 2, by - 3, [20, 21, 22, 23]), hint: { x: bx + 4, y: by - 6, rot: 22 } },
      { slot: 1, space: space(sx - 8, sx + 8, 4, sh - 3, [0]), hint: { x: sx + 1, y: 7, rot: 0 } },
    ], { maxRandom: 0.2 });
    c.links = [{ id: 'tie1', type: 'rope', a: 'star', b: 'b1' }, { id: 'tie2', type: 'rope', a: 'star', b: 'b2' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 7.4 Pop and Drop — D3. (A balloon can't hold up a bowling ball, so here its string holds a trapdoor
// shut instead; and a seesaw toss needs the ball to land within a cell or two, too fussy, so the ball
// works the scissors instead.) Pop the balloon with the pin (it comes pointing up: turn it round), the
// trapdoor drops the bowling ball, a plank sends it rolling onto the button, and snip! the star
// balloon floats free. Pop one balloon to free another.
const popAndDrop: Family = {
  id: 'pop-and-drop', set: 'balloons', count: 2, seed0: 187500,
  titles: ['Pop and Drop', 'Pop, Drop, Snip'],
  lessons: [
    { word: 'Let go', text: 'The balloon\'s string was holding the trapdoor shut. When the balloon popped, nothing held the trapdoor, so it swung open and gravity pulled the ball down.',
      quiz: { q: 'What happened when the balloon popped?', a: ['The trapdoor opened', 'The ball floated', 'The ball got lighter'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const ts = R.int(22, 26); // trapdoor shelf
    const hx = R.int(8, 14), dl = 5; // trapdoor hinge; the panel points right
    const tip = hx + dl;
    const fall = hx + 3.5; // where the ball comes down
    const btx = Math.round(fall) + R.int(12, 16);
    const wx = btx + R.int(10, 14);
    const colour = R.int(0, 3);
    const c = cand(`pop-and-drop-${seed}`, 'balloons', 'The red balloon\'s string holds the trapdoor shut. Pop it with the pin! Then roll the ball onto the button to snip the star balloon free.', [
      plank('ledge', (hx - 1) / 2, ts, hx - 1, 0),
      { id: 'door', type: 'flapdoor', x: hx, y: ts, len: dl, rot: 0, heldBy: 'string' },
      { id: 'ball', type: 'ball', x: hx + 1.5, y: ts + 1.85, kind: 'bowling' },
      { id: 'b1', type: 'balloon', x: tip + 6, y: ts - 1, colour: 0 },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      { id: 'anchor', type: 'weight', x: wx, y: 2 },
      { id: 'star', type: 'balloon', x: wx, y: R.int(8, 12), colour: 1 + (colour % 3) },
      goal(wx - 6, 26, 12, 10, 'star'),
    ], [
      { part: { type: 'pin', rot: 0 }, count: 1 },
      { part: { type: 'plank', rot: 0, len: 12 }, count: 1 },
    ], [
      { slot: 0, space: space(tip - 2, tip + 8, ts + 2, 34, [12, 11, 13, 0]), hint: { x: tip + 4, y: ts + 7, rot: 12 } },
      { slot: 1, space: space(Math.round(fall) - 6, btx, 2, ts - 4, [22, 23, 21, 1, 2]), hint: { x: Math.round(fall) + 3, y: 8, rot: 22 } },
    ], { maxRandom: 0.15, sample: 40 });
    c.links = [
      { id: 'string', type: 'rope', a: 'door', b: 'b1' },
      { id: 'tether', type: 'rope', a: 'anchor', b: 'star', cutBy: 'button' },
    ];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 7.5 Up the Chimney — D3. A balloon carries the star apple up a chimney into the attic, slides along
// the sloping roof, and pops on the player's pin; the apple rolls back down the attic floor towards
// the chimney hole. A Flip Flap laid flat over the hole (it comes hanging: turn it) lets the balloon
// push up through it but won't open downward, so the apple rolls over it to the star.
// (Design said marble + plank bridge: a marble is too heavy for one balloon to open the flap, and a
// plank over the hole would block the balloon too.)
const upTheChimney: Family = {
  id: 'up-the-chimney', set: 'balloons', count: 2, seed0: 188000,
  titles: ['Up the Chimney', 'Attic Express'],
  lessons: [
    { word: 'Lift', text: 'The balloon is lighter than the air around it, so the air pushes it up, and it carried the little apple with it, like an elevator. The pin was the stop button!',
      quiz: { q: 'Why does a balloon float up?', a: ['It\'s lighter than the air', 'It has wings', 'It is very heavy'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const hx = R.int(24, 30), cx = hx + 1.7; // the hatch's hinge, and the chimney's middle
    const fy = R.int(16, 19); // attic floor
    const colour = R.int(0, 3);
    // sloping attic floor right of the hole (down towards it), flat floor left of it
    const sx0 = hx + 3.6, sx1 = hx + 17, srise = (sx1 - sx0) * Math.tan(Math.PI / 12);
    // sloping roof: from over the hole up to the right
    const rx0 = hx - 1, rx1 = hx + 15, ry0 = fy + 7, rr = (rx1 - rx0) * Math.tan(Math.PI / 6);
    const c = cand(`up-the-chimney-${seed}`, 'balloons', 'The balloon carries the apple up the chimney. Pop it in the attic so the apple rolls to the star, and don\'t let the apple fall back down the hole!', [
      wall('chimL', hx - 0.5, 0, fy - 1),
      wall('chimR', hx + 3.9, 0, fy - 1),
      plank('floorL', (hx - 0.7) / 2, fy, hx - 0.7, 0),
      plank('floorR', (sx0 + sx1) / 2, fy + srise / 2, Math.hypot(sx1 - sx0, srise), 1),
      plank('floorR2', (sx1 + 64.6) / 2, fy + srise, 63.4 - sx1, 0),
      plank('roof', (rx0 + rx1) / 2, ry0 + rr / 2, Math.hypot(rx1 - rx0, rr), 2),
      { id: 'star', type: 'apple', x: cx, y: 1 },
      { id: 'b1', type: 'balloon', x: cx, y: 5, colour },
      goal(hx - 10, fy - 2, 11, 6, 'star'),
    ], [
      { part: { type: 'pin', rot: 0 }, count: 1 },
      { part: { type: 'flipflap', rot: 0, dir: 1 }, count: 1 },
    ], [
      { slot: 0, space: space(hx + 3, rx1 + 2, fy + 4, 34, [6, 7, 8, 9]), hint: { x: rx1 - 2, y: Math.round(ry0 + rr - 1), rot: 8 } },
      { slot: 1, space: space(hx - 1, hx + 1, fy - 1, fy + 1, [6, 0], 1), hint: { x: hx, y: fy, rot: 6 } },
    ], { maxRandom: 0.15, sample: 40, minNudge: 0.6 }); // the flap only fits flush in its hole: raised a cell, the apple slips under it
    c.links = [{ id: 'tie', type: 'rope', a: 'star', b: 'b1' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 7.7 One Pin, Two Pops — D3. Two balloons carry two star apples up from the two ends of the room.
// Half of a pointed roof is there; the player adds the other half (a plank) and one pin at the peak.
// Both balloons slide up to the highest point, pop on the same pin, and both apples drop into the
// basket under it. (Apples, not crates: one balloon lifts an apple quickly.)
const onePinTwoPops: Family = {
  id: 'one-pin-two-pops', set: 'balloons', count: 2, seed0: 188500,
  titles: ['One Pin, Two Pops', 'Meet at the Top'],
  lessons: [
    { word: 'Highest point', text: 'Balloons always try to go up. Under a pointed roof, both slid up to the very highest spot, which is where the pin was waiting.',
      quiz: { q: 'Under a pointy roof, where do balloons end up?', a: ['At the highest point', 'At the lowest point', 'On the floor'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const pk = R.int(28, 36), py = R.int(25, 28); // the peak
    const half = 11, drop = half, gap = 1.7; // 45° roof halves; a gap at the peak lets balloons up to the pin
    const c1 = R.int(0, 3), c2 = (c1 + 1 + R.int(0, 2)) % 4;
    const b1x = pk - R.int(9, 11), b2x = pk + R.int(11, 13);
    const c = cand(`one-pin-two-pops-${seed}`, 'balloons', 'Both balloons must pop so both apples drop into the basket. You only have one pin! Use a plank to steer the other balloon under the pointy roof too, so they meet at the top.', [
      plank('roofL', pk - gap - half / 2, py - drop / 2, Math.hypot(half, drop), 3),
      wall('topL', pk - gap, py + 0.6, 35.4 - py), // a little chimney over the peak, up to the ceiling
      wall('topR', pk + gap, py + 0.6, 35.4 - py),
      plank('lip', pk + gap + 3.5, py - 3.5, 10, 21), // the top of the right half; the player adds the rest
      { id: 'star', type: 'apple', x: b1x, y: 0.6 },
      { id: 'b1', type: 'balloon', x: b1x, y: 5, colour: c1 },
      { id: 'star2', type: 'apple', x: b2x, y: 0.6 },
      { id: 'b2', type: 'balloon', x: b2x, y: 5, colour: c2 },
      wall('basketL', pk - 6.5, 0, 3),
      wall('basketR', pk + 6.5, 0, 3),
      goal(pk - 6, 0, 12, 5, 'star'),
      goal2('goal2', pk - 6, 0, 12, 5, 'star2'),
    ], [
      { part: { type: 'pin', rot: 0 }, count: 1 },
      { part: { type: 'plank', rot: 0, len: 15 }, count: 1 },
    ], [
      { slot: 0, space: space(pk - 1, pk + 1, py + 1, 35, [12, 0], 1), hint: { x: pk, y: py + 5, rot: 12 } },
      { slot: 1, space: space(pk + 8, pk + 20, py - 16, py - 6, [20, 21, 22, 23]), hint: { x: pk + 14, y: py - 12, rot: 21 } },
    ], { maxRandom: 0.15, sample: 40 });
    c.links = [{ id: 'tie1', type: 'rope', a: 'star', b: 'b1' }, { id: 'tie2', type: 'rope', a: 'star2', b: 'b2' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// ======================= Breezy Workshop: fans =======================

export const BALLOONS_FAMILIES: Family[] = [balloonSteer, balloonCut, twoToLift, hatch, balloonWalk, popAndDrop, upTheChimney, onePinTwoPops];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
