// Grand Machines: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
// The first long chains: parts from every earlier set, two to four placements each, and the Sand Timer.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, hamsterMachine, mirror, plank, space, wall, type Family } from './families.ts';

const T15 = Math.tan(Math.PI / 12);
/** A plank from (x0, y0) running `dx` cells to the right at a 15° slope (down = -1, up = 1). */
const slope = (id: string, x0: number, y0: number, dx: number, dir: -1 | 1): PartDef =>
  plank(id, x0 + dx / 2, y0 + dir * dx * T15 / 2, dx / Math.cos(Math.PI / 12), dir === -1 ? 23 : 1);

// 9.4 Wait For It (introduces the Sand Timer): set the timer so the spring fires once the ball has arrived.
const waitForIt: Family = {
  id: 'wait-for-it', set: 'grand', count: 2, seed0: 210000,
  titles: ['Wait For It', 'Not Yet!', 'Perfect Timing'],
  lessons: [
    { word: 'Timer', text: 'A sand timer measures time: the sand always takes the same time to run through. It made the spring wait until the ball was ready.', quiz: { q: 'Why did the spring need to wait?', a: ['The ball wasn\'t there yet', 'The spring was sleepy', 'The sand was wet'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // two long slides: down to the right, back down to the left, and off the end onto a spring by the wall
    const y1 = R.int(24, 28), d1 = R.int(24, 28);
    const dx2 = d1 - 3.7, y2 = 4 + dx2 * T15;
    const tx = R.int(48, 56), ty = R.int(26, 30);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: 4, y: y1 + 1.9, kind: 'bowling' },
      slope('s1', 2, y1, d1, -1),
      wall('back1', d1 + 6, y2 - 1, y1 - d1 * T15 + 5 - y2),
      slope('s2', 9, 4, dx2, 1),
      wall('pit', 1, 0, 3),
      { id: 'spring', type: 'spring', x: 3, y: 0, rot: 0, coils: 3, startBy: 'timer' },
      goal(0, 12, 7, 7, 'ball'),
      { id: 'crate', type: 'crate', x: tx, y: ty },
    ];
    const c = cand(`wait-for-it-${seed}`, 'grand', 'The crate will start the sand timer, and when the sand runs out the spring fires. Tap the timer to set it: wait until the ball is on the spring!', parts,
      [{ part: { type: 'timer', secs: 2 }, count: 1, ids: ['timer'] }],
      [{ slot: 0, space: space(tx - 8, tx + 6, 4, ty - 4, [0, 1, 2, 3], 1), hint: { x: tx, y: ty - 8, rot: 2 } }], { maxRandom: 0.25 });
    c.wrong = [[{ slot: 0, x: tx, y: ty - 8, rot: 0 }]];
    return c;
  },
};

// 9.1 Grand Fan (revised): ramp the ball onto the button, which switches on the fan you placed.
const grandFan: Family = {
  id: 'grand-fan', set: 'grand', count: 2, seed0: 210100,
  titles: ['Button Breeze', 'Remote Control', 'Power Switch'],
  lessons: [
    { word: 'Switch', text: 'The button was a switch: when the ball pressed it, the fan turned on. Switches let one thing start another, far away.', quiz: { q: 'What switched the fan on?', a: ['The button', 'The star', 'The ball\'s color'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const bx = R.int(4, 10), by = R.int(29, 33);
    const btx = R.int(16, 26);
    const sh = R.int(8, 14), x0 = R.int(28, 34), end = R.int(48, 54);
    const ballX = R.int(x0 + 6, end - 5);
    const c = cand(`grand-fan-${seed}`, 'grand', 'The button switches the fan on. Get the ball onto the button, and point the fan so it blows the star ball off its shelf!', [
      { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 4, 0, 4),
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      { id: 'star', type: 'ball', x: ballX, y: sh + 2, kind: 'rubber' },
      goal(end - 1, 0, 64 - end + 1, 8, 'star'),
    ], [{ part: { type: 'plank', rot: 0, len: 14 }, count: 1 }, { part: { type: 'fan', dir: -1, startBy: 'button' }, count: 1 }],
    [
      { slot: 0, space: space(2, btx + 6, 3, by - 3, [20, 21, 22, 23, 0, 1]), hint: { x: bx + 5, y: by - 8, rot: 22 } },
      { slot: 1, space: space(x0 + 1, ballX - 3, sh, sh + 2, [0, 12], 1), hint: { x: ballX - 4, y: sh + 1, rot: 12 } },
    ], { maxRandom: 0.2 });
    return c;
  },
};

// 9.2 Grand Balloon (revised): the wind-up mouse topples your dominoes onto the button; snip, up goes the balloon.
const grandBalloon: Family = {
  id: 'grand-balloon', set: 'grand', count: 1, seed0: 210200,
  titles: ['Domino Balloon', 'Topple and Float'],
  lessons: [
    { word: 'Chain reaction', text: 'Mouse, dominoes, marble, button, scissors, balloon! A chain reaction is a row of things that each start the next one.', quiz: { q: 'What cut the balloon\'s rope?', a: ['The scissors', 'The mouse', 'The wind'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const n = R.int(6, 8);
    const btx = R.int(30, 36);
    // the row runs along a shelf to a little step with a marble on it: the mouse can't climb the step,
    // but the last domino nudges the marble off, down onto the button
    const sh = R.int(8, 12), x0 = R.int(2, 5);
    const p0 = btx - 1.5; // the step's left end
    const rx = Math.round(p0 - n);
    const wx = R.int(btx + 10, 56);
    const parts: PartDef[] = [
      plank('shelf', (x0 + p0) / 2, sh, p0 - x0, 0),
      plank('step', p0 + 1, sh + 1, 2, 0),
      { id: 'marble', type: 'ball', x: p0 + 0.6, y: sh + 1.9, kind: 'marble' },
      { id: 'button', type: 'button', x: Math.round(p0) + 3, y: 0 },
      wall('stop', Math.round(p0) + 6, 0, 3),
      { id: 'anchor', type: 'weight', x: wx, y: 2 },
      { id: 'star', type: 'balloon', x: wx, y: 12, colour: R.int(0, 3) },
      goal(wx - 6, 27, 12, 9, 'star'),
    ];
    const c = cand(`grand-balloon-${seed}`, 'grand', 'The button works the scissors. Line up the dominoes and wind up the mouse: the last domino nudges the marble down onto the button. Snip!', parts,
      [{ part: { type: 'mouse', dir: 1 }, count: 1 }, { part: { type: 'dominoes', n }, count: 1 }],
      [
        { slot: 0, space: space(x0 + 2, rx - 2, sh, sh + 1, [0, 12], 1), hint: { x: rx - 4, y: sh, rot: 0 } },
        { slot: 1, space: space(x0 + 4, rx, sh + 1, sh + 1, [0], 1), hint: { x: rx, y: sh + 1, rot: 0 } },
      ], { maxRandom: 0.15, minNudge: 0.4 });
    c.links = [{ id: 'string', type: 'rope', a: 'anchor', b: 'star', cutBy: 'button' }];
    return R.chance(0.5) ? mirror(c) : c;
  },
};

// 9.3 Grand Snack (revised): ramp the ball into the dominoes; they knock the snack off; put the bowl where it lands.
const grandSnack: Family = {
  id: 'grand-snack', set: 'grand', count: 1, seed0: 210300,
  titles: ['Domino Breakfast', 'Snack Attack'],
  lessons: [
    { word: 'Chain reaction', text: 'Ball, ramp, dominoes, snack, bowl, hamster, belt, star! Eight steps, one push. That\'s a chain reaction.', quiz: { q: 'What woke up the hamster?', a: ['A snack in its bowl', 'A loud bell', 'The sunshine'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const sh = R.int(8, 12);
    const x0 = R.int(6, 9), n = R.int(5, 6);
    const dx = x0 + 6, last = dx + n - 1, snackX = last + 2, end = snackX + 0.5;
    const bx = x0 + 1, by = R.int(30, 34); // right above the shelf: dropped straight down, it just lands and stops
    return {
      ...cand(`grand-snack-${seed}`, 'grand', 'Start the dominoes with the ball! They knock the snack off the shelf: put the bowl right where it lands, and the hamster does the rest.', [
        plank('shelf', x0 + (end - x0) / 2, sh, end - x0, 0),
        { id: 'row', type: 'dominoes', x: dx, y: sh + 1, n },
        { id: 'snack', type: 'ball', x: snackX, y: sh + 2, kind: 'rubber' },
        { id: 'ball', type: 'ball', x: bx, y: by, kind: 'bowling' },
        ...m.parts,
      ], [{ part: { type: 'plank', rot: 0, len: 10 }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(2, 30, 2, by - 3, [19, 20, 21, 22, 23, 0, 1, 2, 3]), hint: { x: bx + 4, y: Math.round((by + sh) / 2) + 2, rot: 21 } },
        { slot: 1, space: space(3, 31, 0, 0, [0], 1), hint: { x: Math.round(end) + 4, y: 0, rot: 0 } },
      ], { maxRandom: 0.1, sample: 400 }),
      links: m.links,
    };
  },
};

// 9.5 Morning Routine: mouse, dominoes, button, trapdoor, marble, bowl, hamster, winch, star. Plan it backwards!
const morningRoutine: Family = {
  id: 'morning-routine', set: 'grand', count: 2, seed0: 210400,
  titles: ['Morning Routine', 'Rise and Shine', 'Wake-Up Machine'],
  lessons: [
    { word: 'Plan backwards', text: 'Engineers often start at the end. Ask "what makes the star move?", then "what makes that happen?", all the way back to the start.', quiz: { q: 'Where\'s a good place to start planning a machine?', a: ['At the end', 'In the middle', 'Anywhere at random'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const n = R.int(5, 7);
    const btx = R.int(20, 24), ph = 4, pe = btx - 1, rx = Math.floor(pe - 1) - (n - 1); // the last domino tips off the platform onto the button
    // the trapdoor shelf holding the marble, high up in the middle
    const dh = R.int(18, 24), dx = R.int(26, 32);
    const hx = R.int(44, 47), wx = hx + R.int(9, 11);
    const parts: PartDef[] = [
      plank('platform', (2 + pe) / 2, ph, pe - 2, 0),
      { ...wall('kerb', pe - 2.5, ph + 0.4, 0.8), thin: true } as PartDef, // the mouse can't get past this, but dominoes topple over it
      { id: 'button', type: 'button', x: btx, y: 0 },
      wall('stop', btx + 3, 0, 3),
      plank('ledge', dx - 3.5, dh, 5, 0),
      { id: 'door', type: 'flapdoor', x: dx, y: dh, len: 4, rot: 0, openBy: 'button' },
      { id: 'snack', type: 'ball', x: dx + 2, y: dh + 1, kind: 'marble' },
      wall('lip', dx + 4.6, dh + 0.5, 2),
      { id: 'hamster', type: 'hamster', x: hx, y: 4, wakeBy: 'bowl' },
      { id: 'winch', type: 'winch', x: wx, y: 33 },
      { id: 'star', type: 'crate', x: wx - 1, y: 1, star: true },
      goal(wx - 4, 22, 7, 8, 'star'),
    ];
    const c = cand(`morning-routine-${seed}`, 'grand', 'Good morning, hamster! The button opens the trapdoor. Get the mouse, the dominoes and the snack bowl working together so the hamster wakes and winds up the star.', parts,
      [{ part: { type: 'mouse', dir: 1 }, count: 1 }, { part: { type: 'dominoes', n }, count: 1 }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(3, rx - 3, ph, ph + 1, [0, 12], 1), hint: { x: rx - 4, y: ph, rot: 0 } },
        { slot: 1, space: space(rx - 6, rx, ph + 1, ph + 1, [0], 1), hint: { x: rx, y: ph + 1, rot: 0 } },
        { slot: 2, space: space(btx + 5, hx - 5, 0, 0, [0], 1), hint: { x: dx + 2, y: 0, rot: 0 } },
      ], { maxRandom: 0.1, minNudge: 0.4, sample: 300 });
    c.links = [
      { id: 'belt', type: 'belt', from: 'hamster', to: 'winch' },
      { id: 'lift', type: 'winch', winch: 'winch', b: 'star', stop: 2 },
    ];
    return c;
  },
};

// 9.7 Pop, Press, Blow: a balloon carry a crate up a slanted ceiling; pop one over the bowl; the fan blows the ball onto your plank.
const popPressBlow: Family = {
  id: 'pop-press-blow', set: 'grand', count: 2, seed0: 210500,
  titles: ['Pop, Press, Blow', 'Balloon Courier', 'Pop and Drop Off'],
  lessons: [
    { word: 'Carrying', text: 'The balloons carried the crate up and across, then let it down right into the bowl. Moving something to the right place is half the job.', quiz: { q: 'What carried the crate to the bowl?', a: ['The balloons', 'The fan', 'The mouse'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const v2 = seed % 2 === 1;
    const bx = R.int(5, 8), cy0 = R.int(12, 14), cl = R.int(8, 10);
    const T30 = 1, cx1 = bx - 2 + cl, cy1 = cy0 + cl * T30; // the slanted ceiling's high end (45°)
    const btx = Math.round(cx1) - 1;
    const sh = R.int(8, 11), lx0 = btx + R.int(8, 11), lx1 = lx0 + 8; // the rubber ball's ledge
    const gx = lx1 + R.int(11, 13); // a deep basket the bouncing ball skips right over
    const parts: PartDef[] = [
      { id: 'carrier', type: 'balloon', x: bx - 1.3, y: 8, colour: R.int(0, 3) },
      { id: 'carrier2', type: 'balloon', x: bx + 1.3, y: 8.5, colour: R.int(0, 3) },
      { id: 'load', type: 'crate', x: bx, y: 4 },
      plank('ceiling', bx - 2 + cl / 2, cy0 + cl * T30 / 2, cl * Math.SQRT2, 3),
      wall('cap', cx1 + 1, cy1 - 2, 6),
      { id: 'bowl', type: 'bowl', x: btx, y: 0 },
      plank('ledge', (lx0 + lx1) / 2, sh, lx1 - lx0, 0),
      { id: 'star', type: 'ball', x: lx0 + 3, y: sh + 1, kind: 'marble' },
      wall('basketL', gx, 0, 3), wall('basketR', gx + 9, 0, 3),
      goal(gx + 0.5, 0, 8, 6, 'star'),
    ];
    const bin: BinSlot[] = [
      { part: { type: 'pin', rot: 0 }, count: 1 },
      { part: { type: 'plank', rot: 0, len: 8 }, count: 1 },
      { part: { type: 'crate' }, count: 1 },
    ];
    const search: Candidate['search'] = [
      { slot: 0, space: space(btx - 5, btx + 5, cy1 - 6, cy1 - 1, [0, 6, 12, 18], 1), hint: { x: Math.round(cx1) + 2, y: Math.round(cy1) - 1, rot: 6 } },
      { slot: 1, space: space(gx - 10, gx + 8, 2, sh - 2, [21, 22, 23, 1, 2, 3]), hint: { x: gx - 5, y: 4, rot: 23 } },
    ];
    if (v2) {
      bin.push({ part: { type: 'fan', dir: -1, startBy: 'bowl' }, count: 1 });
      search.push({ slot: 3, space: space(lx0, lx0 + 2, sh, sh + 2, [0, 12], 1), hint: { x: lx0 + 1, y: sh + 1, rot: 12 } });
    } else {
      parts.push({ id: 'fan', type: 'fan', x: lx0 + 0.5, y: sh + 0.4, dir: 1, startBy: 'bowl' });
    }
    const c = cand(`pop-press-blow-${seed}`, 'grand', v2
      ? 'Two balloons carry the crate up the slope. Pop one right over the bowl, and the crate sinks into it! The bowl switches on the fan, which blows the marble off its shelf: put a plank to roll it into the basket.'
      : 'Two balloons carry the crate up the slope. Pop one right over the bowl, and the crate sinks into it! The bowl switches on the fan, which blows the marble off its shelf: put a plank to roll it into the basket.', parts, bin, search, { maxRandom: 0.1, minNudge: v2 ? 0.5 : 0.6, sample: 400 });
    c.links = [{ id: 'tie', type: 'rope', a: 'carrier', b: 'load' }, { id: 'tie2', type: 'rope', a: 'carrier2', b: 'load' }];
    return c;
  },
};

// 9.6 The Long Way Round: the goal hides under an overhang that only opens on the far side. One plank bridges
// the gap in the high track, the other catches the ball as it drops off the end and slides it back in. A long plank is the decoy.
const longWay: Family = {
  id: 'long-way-round', set: 'grand', count: 2, seed0: 210600,
  titles: ['The Long Way Round', 'Maze Runner', 'Turn, Turn, Turn'],
  lessons: [
    { word: 'One step at a time', text: 'Big problems are easier in small pieces. You solved one turn, then the next, then the next, until the ball reached the star.', quiz: { q: 'What\'s a good way to solve a big problem?', a: ['One piece at a time', 'All at once', 'Give up'] } },
  ],
  make(seed) {
    const R = rng(seed);
    // a high track across the room with a gap in it; the goal hides under a low overhang below,
    // open only on its right side, so the ball has to go all the way past it and come back
    const hs = R.int(17, 26), ga = R.int(12, 19), gb = ga + R.int(7, 9), te = R.int(42, 50);
    const gx = Math.min(te - 10, Math.max(gb + 5, R.int(26, 36))), rh = R.int(5, 6);
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: 3, y: hs + 0.85 + 10 * T15 + 1.9, kind: 'bowling' },
      slope('start', 1, hs + 0.85 + 10 * T15, 10, -1),
      plank('trackA', (11 + ga) / 2, hs, ga - 11, 0),
      plank('trackB', (gb + te) / 2, hs, te - gb, 0),
      plank('overhang', gx + 2, rh, 12, 0),
      wall('back', gx - 3.5, 0, rh - 0.5),
      goal(gx - 3, 0, 7, rh - 0.5, 'ball'),
    ];
    const c = cand(`long-way-round-${seed}`, 'grand', 'The star is hiding under the overhang, and the only way in is from the far side! Get the ball across the gap, then turn it round and send it home.', parts,
      [{ part: { type: 'plank', rot: 0, len: 10 }, count: 2 }, { part: { type: 'plank', rot: 0, len: 16 }, count: 1 }],
      [
        { slot: 0, space: space(ga - 2, gb + 2, hs - 2, hs + 1, [0, 1, 23]), hint: { x: Math.round((ga + gb) / 2), y: hs, rot: 0 } },
        { slot: 0, space: space(te, 62, 1, 10, [1, 2, 3]), hint: { x: te + 7, y: 3, rot: 1 } },
      ], { maxRandom: 0.1, minNudge: 0.6, sample: 600 });
    return c;
  },
};

// 9.8 Two Stars: one bowling ball, two jobs. It rolls over the button you placed (snip: star 1 drops into
// its basket), keeps going off the shelf into the bowl you placed (the hamster's conveyor carries star 2).
const twoStars: Family = {
  id: 'two-stars', set: 'grand', count: 2, seed0: 210700,
  titles: ['Two Stars', 'Double Duty', 'Two for One'],
  lessons: [
    { word: 'Two jobs', text: 'The bowling ball pressed the button, then kept rolling and woke the hamster. One moving thing can do lots of work if you keep it moving.', quiz: { q: 'How many jobs did the bowling ball do?', a: ['Two', 'One', 'None'] } },
  ],
  make(seed) {
    const R = rng(seed);
    const m = hamsterMachine();
    const sy = R.int(27, 29), sx1 = R.int(13, 16); // the start chute's low end
    const sh = R.int(10, 13), x0 = sx1 + 7, end = R.int(27, 29); // the button shelf
    const parts: PartDef[] = [
      { id: 'ball', type: 'ball', x: 7.5, y: sy + (sx1 - 7.5) * T15 + 1.9, kind: 'bowling' },
      slope('chute', 6, sy + (sx1 - 6) * T15, sx1 - 6, -1),
      plank('shelf', (x0 + end) / 2, sh, end - x0, 0),
      wall('screen', sx1 + 4, sh + 8, 35.5 - sh - 8), // the ball flying off the chute hits this and drops
      { id: 'hook1', type: 'hook', x: 3, y: 34 },
      { id: 'star1', type: 'crate', x: 3, y: 22, star: true },
      { id: 'goal1', type: 'goal', x: 0.5, y: 0, w: 5, h: 6, target: 'star1' },
      wall('basket1', 5.6, 0, 4),
      ...m.parts.map((p) => (p.type === 'crate' ? { ...p, id: 'star2' } : p.type === 'goal' ? { ...p, id: 'goal2', target: 'star2' } : p)),
    ];
    const c = cand(`two-stars-${seed}`, 'grand', 'Two stars, one ball! The button snips star 1 down. The hamster\'s belt carries star 2. Get the bowling ball to do both jobs: ramp, button, bowl.', parts,
      [{ part: { type: 'plank', rot: 0, len: 10 }, count: 1 }, { part: { type: 'button' }, count: 1, ids: ['button'] }, { part: { type: 'bowl' }, count: 1, ids: ['bowl'] }],
      [
        { slot: 0, space: space(sx1 - 2, x0 + 2, sh + 1, sh + 6, [20, 21, 22, 23]), hint: { x: sx1 + 4, y: sh + 2, rot: 23 } },
        { slot: 1, space: space(x0 + 1, end - 1, sh, sh + 1, [0], 1), hint: { x: end - 4, y: sh + 1, rot: 0 } },
        { slot: 2, space: space(3, 31, 0, 0, [0], 1), hint: { x: end + 2, y: 0, rot: 0 } },
      ], { maxRandom: 0.1, minNudge: 0.6, sample: 500 });
    c.links = [...m.links, { id: 'rope1', type: 'rope', a: 'hook1', b: 'star1', cutBy: 'button' }];
    return c;
  },
};

export const GRAND_FAMILIES: Family[] = [waitForIt, grandFan, grandBalloon, grandSnack, popPressBlow, morningRoutine, longWay, twoStars];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng | typeof mirror | typeof hamsterMachine);
