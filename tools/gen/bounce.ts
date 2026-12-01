// Boing Boing: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, mirror, plank, space, wall, type Family } from './families.ts';

// 4.1 Boing (kept, trimmed): a rubber ball bounces off a tilted plank over a wall.
// Version 1 places one plank; version 2 (plus-one) puts a pond under the ball's path: two planks, two hops.
const boing: Family = {
  id: 'boing', set: 'bounce', count: 2, seed0: 140000,
  titles: ['Boing!', 'Boing Boing Boing'],
  lessons: [{
    word: 'Bounce', text: 'The rubber ball squashed when it hit, then sprang back into shape. That spring-back is what makes it bounce.',
    quiz: { q: 'Why did the rubber ball bounce so high?', a: ['It squashed like a spring', 'It was very heavy', 'It was painted red'] },
  }],
  make(seed) {
    const R = rng(seed);
    const two = (seed - 140000) % 2 === 1;
    const bx = R.int(4, 10), by = R.int(30, 34);
    if (!two) {
      const wx = R.int(Math.max(bx + 10, 22), 36), wh = R.int(6, 12);
      const parts: PartDef[] = [
        { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
        wall('wall', wx, 0, wh),
        goal(wx + 2, 0, 62 - wx, 10, 'ball'),
      ];
      const c = cand(`boing-${seed}`, 'bounce', 'Rubber balls bounce! Tilt the plank so the ball bounces over the wall.', parts,
        [{ part: { type: 'plank', rot: 0, len: R.pick([6, 8]) }, count: 1 }],
        [{ slot: 0, space: space(2, wx - 3, 2, by - 4, [20, 21, 22, 23, 1, 2]) }]);
      return R.chance(0.5) ? mirror(c) : c;
    }
    // a pond in the way: a ball that lands in the water stops, so it must hop twice, like a skimming stone
    const px0 = R.int(14, 18), wx = px0 + R.int(22, 26), wh = R.int(7, 9);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      { id: 'pond', type: 'water', x: px0, y: 0, w: wx - 2 - px0, h: 3 },
      wall('wall', wx, 0, wh),
      goal(wx + 2, 0, 62 - wx, 10, 'ball'),
    ];
    const c = cand(`boing-${seed}`, 'bounce', 'Don\'t let the ball fall in the pond! Bounce it off one plank, then the other, and over the wall.', parts,
      [{ part: { type: 'plank', rot: 0, len: 6 }, count: 2 }],
      [
        { slot: 0, space: space(2, px0 + 6, 2, by - 4, [20, 21, 22, 23]), hint: { x: bx + 1, y: by - 12, rot: 21 } },
        { slot: 0, space: space(px0 + 4, wx - 3, 2, 14, [21, 22, 23, 0, 1, 2]), hint: { x: (px0 + wx) >> 1, y: 6, rot: 0 } },
      ], { maxRandom: 0.1, sample: 1500 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 4.2 Pop Up: a bowling ball can't bounce, but a spring throws it anyway.
const popUp: Family = {
  id: 'pop-up', set: 'bounce', count: 2, seed0: 140100,
  titles: ['Pop Up', 'Jack in the Box'],
  lessons: [{
    word: 'Spring', text: 'A spring stores up push when it\'s squashed and lets it all out at once. That\'s how it threw even a heavy bowling ball.',
    quiz: { q: 'What does a squashed spring store?', a: ['A push', 'Water', 'Light'] },
  }],
  make(seed) {
    const R = rng(seed);
    const coils = R.pick([2, 3] as const);
    const sh = R.int(6, 9), shEnd = R.int(12, 16);
    const lh = coils === 2 ? R.int(6, 7) : R.int(9, 10); // the high ledge
    const lx = shEnd + R.int(13, 16);
    const parts: PartDef[] = [
      plank('shelf', shEnd / 2, sh, shEnd, 23),
      { id: 'ball', type: 'ball', x: 3, y: Math.ceil(sh + 2 + (shEnd / 2 - 3) * 0.27), kind: 'bowling' },
      plank('ledge', (lx + 64) / 2, lh, 64 - lx, 0),
      wall('ledgeWall', lx + 0.6, 0, lh - 0.6),
      goal(lx + 6, lh + 1, 64 - lx - 6, 8, 'ball'),
    ];
    const c = cand(`pop-up-${seed}`, 'bounce', 'Bowling balls don\'t bounce. Put the spring where the ball lands: it fires when something lands on it, and throws the ball up onto the ledge!', parts,
      [{ part: { type: 'spring', rot: 0, coils }, count: 1 }],
      [{ slot: 0, space: space(2, lx - 2, 0, 0, [0], 1) }], { maxRandom: 0.3 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 4.3 Aim the Spring: tilt the spring and it throws at an angle. Decoy: a plank (one bounce can't clear the wall).
const aimSpring: Family = {
  id: 'aim-spring', set: 'bounce', count: 2, seed0: 140200,
  titles: ['Aim the Spring', 'Tilt and Fire'],
  lessons: [{
    word: 'Aiming', text: 'A spring always pushes straight out from its plate. Tilt the plate, and you tilt the push, so the ball flies off at an angle.',
    quiz: { q: 'How do you make the spring throw sideways?', a: ['Tilt it', 'Paint it', 'Make it bigger'] },
  }],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(6, 12), by = R.int(7, 9);
    const wx = bx + R.int(10, 13), wh = by + R.int(1, 2);
    const gw = R.int(9, 12);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'rubber' },
      wall('wall', wx, 0, wh),
      wall('basket', wx + gw + 2, 0, 4),
      goal(wx + 1, 0, gw, 8, 'ball'),
    ];
    const c = cand(`aim-spring-${seed}`, 'bounce', 'Get the ball over the tall wall! A spring pushes the way its plate faces. Tilt it to aim.', parts,
      [{ part: { type: 'spring', rot: 0, coils: 3 }, count: 1 }, { part: { type: 'plank', rot: 0, len: 6 }, count: 1 }],
      [{ slot: 0, space: space(2, wx - 2, 1, 1, [21, 22, 23, 0, 1, 2], 1), hint: { x: bx, y: 0, rot: 22 } }],
      { maxRandom: 0.15 });
    c.wrong = [[{ slot: 0, x: bx, y: 0, rot: 0, n: 0 }], ...[21, 22, 23].flatMap((r) => [2, 4].map((y) => [{ slot: 1, x: bx + 1, y, rot: r, n: 0 }]))];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 4.4 (replaces Ceiling Bounce) Bumper: a spring works sideways too. Mounted on the end wall like a pinball
// bumper, it kicks the rolling bowling ball back the way it came, fast enough to roll up a ramp onto a ledge.
const bumper: Family = {
  id: 'bumper', set: 'bounce', count: 2, seed0: 140300,
  titles: ['Pinball Bumper', 'Pinball Wizard'],
  lessons: [{
    word: 'Bumper', text: 'A spring can push any way it faces, even sideways. On the wall it was a bumper, like in pinball: it kicked the ball back, fast!',
    quiz: { q: 'Which way does a spring push?', a: ['The way it faces', 'Always up', 'Always down'] },
  }],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(10, 14), sx0 = R.int(30, 36), sx1 = sx0 + R.int(10, 14);
    const lh = 3, lx0 = R.int(3, 6), lx1 = lx0 + R.int(10, 13);
    if (sx1 > 52) return null;
    const parts: PartDef[] = [
      plank('shelf', (sx0 + sx1) / 2, sh, sx1 - sx0, 23),
      { id: 'ball', type: 'ball', x: sx0 + 2, y: Math.ceil(sh + 2 + ((sx1 - sx0) / 2 - 2) * 0.27), kind: 'bowling' },
      plank('ledge', (lx0 + lx1) / 2, lh, lx1 - lx0, 0),
      wall('back', lx0 - 0.6, lh + 0.4, 3),
      wall('leg', lx0 + 1, 0, lh - 0.6),
      { id: 'ramp', type: 'plank', x: lx1 + 6.8, y: 1.95, len: 14, rot: 23, thin: true },
      goal(lx0, lh + 0.5, lx1 - lx0 - 2, 6, 'ball'),
    ];
    const c = cand(`bumper-${seed}`, 'bounce', 'The ball rolls the wrong way! Make a bumper: turn the spring on its side, so it kicks the ball back up the ramp to the star.', parts,
      [{ part: { type: 'spring', rot: 0, coils: 3 }, count: 1 }],
      [{ slot: 0, space: space(34, 63, 1, 8, [0, 6, 5], 1), hint: { x: 61, y: 2, rot: 6 } }], { maxRandom: 0.15 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 4.5 Soft Landing: the ball is so bouncy it would fly straight off the goal shelf; a crate stops it.
const softLanding: Family = {
  id: 'soft-landing', set: 'bounce', count: 2, seed0: 140400,
  titles: ['Soft Landing', 'Whoa There!'],
  lessons: [{
    word: 'Stopping', text: 'The crate pushed back on the ball and soaked up its speed. To stop something moving, you need something to push against it.',
    quiz: { q: 'What stopped the bouncing ball?', a: ['The crate pushing back', 'The ball got tired', 'Gravity turned off'] },
  }],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(5, 9), by = R.int(30, 33);
    const sx0 = R.int(34, 40), sx1 = sx0 + R.int(12, 15), sh = R.int(6, 9);
    const kind = 'rubber' as const; R.next(); // (keeps the seeds' rooms as judged: this once picked rubber or marble)
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: bx, y: by, kind },
      plank('shelf', (sx0 + sx1) / 2, sh, sx1 - sx0, 0),
      goal(sx1 - 5, sh + 0.5, 3, 3, 'ball'),
    ];
    const c = cand(`soft-landing-${seed}`, 'bounce', 'Bounce the ball onto the shelf. But it\'s so bouncy it will fly right off! Put something on the shelf to stop it.', parts,
      [{ part: { type: 'plank', rot: 0, len: 8 }, count: 1 }, { part: { type: 'crate' }, count: 1 }, { part: { type: 'drum' }, count: 1 }],
      [
        { slot: 0, space: space(2, sx0 - 4, 2, by - 4, [20, 21, 22, 23, 0, 1, 2]), hint: { x: bx + 1, y: by - 14, rot: 22 } },
        { slot: 1, space: space(sx1 - 2, sx1, sh + 2, sh + 2, [0], 1), hint: { x: sx1 - 1, y: sh + 2, rot: 0 } },
      ], { maxRandom: 0.1, sample: 1500 });
    (c as Candidate & { wrongSwap?: [number, number] }).wrongSwap = [1, 2];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 4.6 Spring Stairs: spring 1 pops the ball onto ledge 1; it rolls off into a pit, and spring 2 (the strong
// one) throws it up onto the high ledge. Two springs of different strengths: which goes where? (wrong = swapped)
const springStairs: Family = {
  id: 'spring-stairs', set: 'bounce', count: 2, seed0: 140500,
  titles: ['Spring Stairs', 'Hop Hop Up'],
  lessons: [{
    word: 'Stored energy', text: 'Each spring gave the ball a fresh push upward. Climbing up high takes energy, and the springs were full of it.',
    quiz: { q: 'Where did the ball get the energy to climb?', a: ['From the springs', 'From the ledges', 'From the star'] },
  }],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(8, 10), shEnd = R.int(8, 10);
    const l1 = R.int(5, 6), a1 = shEnd + R.int(10, 12), b1 = a1 + R.int(9, 12);
    const l2 = R.int(10, 11), a2 = b1 + R.int(10, 12);
    if (a2 > 52) return null;
    const kind = 'bowling' as const;
    const parts: PartDef[] = [
      plank('shelf', shEnd / 2, sh, shEnd, 23),
      { id: 'ball', type: 'ball', x: 3, y: Math.ceil(sh + 2 + (shEnd / 2 - 3) * 0.27), kind },
      plank('ledge1', (a1 + b1) / 2, l1, b1 - a1, 23),
      wall('wall1', a1 + 0.6, 0, l1 - 1.2),
      plank('ledge2', (a2 + 64) / 2, l2, 64 - a2, 0),
      wall('wall2', a2 + 0.6, 0, l2 - 0.6),
      goal(a2 + 4, l2 + 0.5, 60 - a2, 8, 'ball'),
    ];
    const c = cand(`spring-stairs-${seed}`, 'bounce', 'Up the stairs! Use one spring to reach the low ledge, then the other to reach the high one. The spring with more coils throws higher!', parts,
      [{ part: { type: 'spring', rot: 0, coils: 2 }, count: 1 }, { part: { type: 'spring', rot: 0, coils: 3 }, count: 1 }],
      [
        { slot: 0, space: space(shEnd + 1, a1 - 2, 1, 1, [0, 23, 1], 1), hint: { x: shEnd + 4, y: 1, rot: 0 } },
        { slot: 1, space: space(b1 + 1, a2 - 2, 1, 1, [21, 22, 23, 0, 1, 2], 1), hint: { x: (b1 + a2) >> 1, y: 1, rot: 0 } },
      ], { maxRandom: 0.1, sample: 600 });
    // the springs swapped round: the weak one can't reach the high ledge
    c.wrong = [[{ slot: 1, x: shEnd + 4, y: 1, rot: 0, n: 0 }, { slot: 0, x: (b1 + a2) >> 1, y: 1, rot: 0, n: 0 }]];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 4.7 Trip Wire: a loaded spring waits with the star crate on it until a button lets it go. The player
// places the button where the ball lands, and a slanted plank over the spring: the crate flies sideways into the star ball.
const tripWire: Family = {
  id: 'trip-wire', set: 'bounce', count: 2, seed0: 140600,
  titles: ['Trip Wire', 'Jack in the Crate'],
  lessons: [{
    word: 'Loaded', text: 'The spring was squashed and ready the whole time, like a jack-in-the-box. The button just let it go.',
    quiz: { q: 'What made the spring let go?', a: ['The button', 'The crate', 'The sun'] },
  }],
  make(seed) {
    const R = rng(seed);
    const rx1 = R.int(10, 13), stop = rx1 + R.int(9, 12);
    const spx = stop + R.int(5, 7), coils = 3 as const;
    const sh = R.int(6, 8), sx0 = spx + 2, sx1 = sx0 + R.int(10, 14);
    if (sx1 > 54) return null;
    const parts: PartDef[] = [
      plank('ramp', rx1 / 2 + 1, 7 + (rx1 / 2) * 0.27, rx1, 23),
      { id: 'ball', type: 'ball', x: 3, y: Math.ceil(7 + rx1 * 0.27 + 1.6), kind: 'bowling' },
      wall('stop', stop, 0, 3),
      { id: 'spring', type: 'spring', x: spx, y: 0, rot: 0, coils, startBy: 'button' },
      { id: 'crate', type: 'crate', x: spx, y: 2 },
      plank('shelf', (sx0 + sx1) / 2, sh, sx1 - sx0, 0),
      { id: 'star', type: 'ball', x: sx0 + 1.5, y: sh + 1.7, kind: 'rubber' },
      goal(sx1 + 1, 0, 62 - sx1 - 1, 6, 'star'),
    ];
    const c = cand(`trip-wire-${seed}`, 'bounce', 'This spring is loaded! A button lets it go. Put the button where the ball lands, and a slanted plank over the spring, so the crate flies sideways and knocks the star ball off its shelf.', parts,
      [{ part: { type: 'button' }, count: 1, ids: ['button'] }, { part: { type: 'plank', rot: 0, len: 8 }, count: 1 }],
      [
        { slot: 0, space: space(2, stop - 3, 0, 0, [0], 1), hint: { x: rx1 + 4, y: 0, rot: 0 } },
        { slot: 1, space: space(spx - 6, spx + 6, 6, 18, [0, 1, 2, 3, 4, 20, 21, 22, 23], 1), hint: { x: spx, y: sh + 3, rot: 3 } },
      ], { maxRandom: 0.1, sample: 600 });
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 4.8 Slam Dunk: throw the bowling ball up into a hanging pail; the heavy pail sinks and pulls the star up.
const slamDunk: Family = {
  id: 'slam-dunk', set: 'bounce', count: 2, seed0: 140700,
  titles: ['Slam Dunk', 'Nothing but Pail'],
  lessons: [{
    word: 'Up and down', text: 'The spring threw the heavy ball up into the pail, and then the pail\'s weight pulled the star up. Push up on one thing, and gravity can do the rest.',
    quiz: { q: 'Why did the star go up?', a: ['The pail got heavy', 'The star was a balloon', 'The wind lifted it'] },
  }],
  make(seed) {
    const R = rng(seed);
    const sh = R.int(8, 10), shEnd = R.int(9, 12);
    const px = shEnd + R.int(12, 16), py = R.int(6, 7);
    const parts: PartDef[] = [
      plank('shelf', shEnd / 2, sh, shEnd, 23),
      { id: 'ball', type: 'ball', x: 3, y: Math.ceil(sh + 2 + (shEnd / 2 - 3) * 0.27), kind: 'bowling' },
      { id: 'pulley', type: 'pulley', x: px, y: 31, big: true },
      { id: 'pail', type: 'pail', x: px + 2, y: py },
      { id: 'star', type: 'weight', x: px - 2, y: 1.2 },
      goal(px - 4.5, py, 5, 6, 'star'),
    ];
    const c = cand(`slam-dunk-${seed}`, 'bounce', 'Slam dunk! Throw the bowling ball into the hanging pail. The heavy pail sinks and pulls the star weight up. A backboard helps!', parts,
      [{ part: { type: 'spring', rot: 0, coils: 3 }, count: 1 }, { part: { type: 'plank', rot: 0, len: 6 }, count: 1 }],
      [
        { slot: 0, space: space(shEnd, px - 2, 1, 1, [20, 21, 22, 23, 0], 1), hint: { x: shEnd + 3, y: 1, rot: 22 } },
        { slot: 1, space: space(px + 3, px + 10, py, py + 10, [4, 5, 6, 7, 8], 1), hint: { x: px + 5, y: py + 5, rot: 6 } },
      ], { maxRandom: 0.1, sample: 600, minNudge: 0.6 }); // a slam dunk needs a fair aim
    c.links = [{ id: 'rope', type: 'pulleyRope', pulley: 'pulley', a: 'pail', b: 'star' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

export const BOUNCE_FAMILIES: Family[] = [boing, popUp, aimSpring, bumper, softLanding, springStairs, tripWire, slamDunk];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng | typeof wall);
