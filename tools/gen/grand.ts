// Grand Machines: puzzle families. Grid: 64 × 36 cells (1 cell = 0.25 m), y up.
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { PartDef, LinkDef } from '../../src/sim/level.ts';
import type { BinSlot } from '../../src/game/levels.ts';
import { rng, type Candidate, type SearchSpace } from './judge.ts';
import { cand, goal, hamsterMachine, plank, space, wall, type Family } from './families.ts';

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

export const GRAND_FAMILIES: Family[] = [grandFan, grandBalloon, grandSnack];
void (null as unknown as PartDef | LinkDef | BinSlot | Candidate | SearchSpace | typeof rng);
