// Physics tests: each builds a tiny level, runs it, and checks the result is physically right.
// "Overlap" is the deepest any two touching shapes sank into each other at any tick.
// Usage: node --experimental-strip-types --no-warnings tools/physics-tests.mjs
import Box2DFactory from 'box2d3-wasm/compat';
import { Sim } from '../src/sim/sim.ts';
import { TEST_BENCH } from '../src/sim/level.ts';
import { BUTTON, CRATE, BALLS, PULLEY, HAMSTER, BOWL } from '../src/sim/geometry.ts';

const b2 = await Box2DFactory();
const MAX_OVERLAP = 0.006; // Box2D rests contacts at 0.5 cm overlap (half a pixel); allow no more
let failed = 0;

function run(parts, links = [], seconds = 4, onTick) {
  const sim = new Sim(b2, { name: 't', parts, links });
  for (let i = 0; i < seconds * 60; i++) {
    sim.step();
    sim.measureOverlap();
    onTick?.(sim);
  }
  return sim;
}

function check(name, ok, detail) {
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failed++;
}

const cm = (m) => `${(m * 100).toFixed(2)} cm`;
const who = (sim) => `${sim.worstSeparationPair.join(' vs ')} at ${(sim.worstSeparationTick / 60).toFixed(2)} s`;

// 1. The bug: a crate dropped on the button must land ON it, push it down, and trigger it.
{
  const sim = run([
    { id: 'button', type: 'button', x: 32, y: 0 },
    { id: 'crate', type: 'crate', x: 32, y: 8 },
  ]);
  const crate = sim.pose('crate');
  const capY = sim.poseOf(sim.parts.get('button').cap).y;
  const capTop = capY + BUTTON.cap.hh;
  const gap = crate.y - CRATE.hw - capTop;
  check('crate lands on top of the button', Math.abs(gap) < MAX_OVERLAP, `gap ${cm(gap)}`);
  check('button is pushed down and triggers', sim.parts.get('button').pressed, `cap moved ${cm(BUTTON.cap.y - capY)}`);
  check('nothing sinks in (button)', sim.worstSeparation > -MAX_OVERLAP, `worst ${cm(sim.worstSeparation)}, ${who(sim)}`);
}

// 1b. Something resting on the button keeps it all the way down; a marble is too light.
for (const [what, part, expect] of [
  ['crate', { id: 'o', type: 'crate', x: 32, y: 3 }, true],
  ['rubber ball', { id: 'o', type: 'ball', x: 32, y: 4, kind: 'rubber' }, true],
  ['marble', { id: 'o', type: 'ball', x: 32, y: 2, kind: 'marble' }, false],
]) {
  const sim = run([{ id: 'button', type: 'button', x: 32, y: 0 }, part], [], 3);
  const depth = BUTTON.cap.y - sim.poseOf(sim.parts.get('button').cap).y;
  const held = depth >= BUTTON.pressedAt;
  check(`${what} resting on the button ${expect ? 'holds it down' : 'is too light to press it'}`, held === expect, `pushed down ${cm(depth)}`);
}

// 1c. Fast loose-on-loose impacts (crate dropped from the ceiling onto a crate, ball onto it).
{
  const sim = run([
    { id: 'a', type: 'crate', x: 32, y: 1 },
    { id: 'b', type: 'crate', x: 32, y: 34 },
    { id: 'c', type: 'ball', x: 33, y: 30, kind: 'bowling' },
  ], [], 3);
  check('crate falling 8 m onto a crate does not sink in', sim.worstSeparation > -MAX_OVERLAP, `worst ${cm(sim.worstSeparation)}, ${who(sim)}`);
}

// 2. A crate dropped beside the button must NOT trigger it.
{
  const sim = run([
    { id: 'button', type: 'button', x: 32, y: 0 },
    { id: 'crate', type: 'crate', x: 40, y: 4 },
  ]);
  check('button ignores things that miss it', !sim.parts.get('button').pressed);
}

// 3. Fast marble at 40 m/s must not pass through a thin rod.
{
  let maxX = 0;
  const sim = run(
    [
      { id: 'm', type: 'ball', x: 4, y: 2, kind: 'marble', vx: 40 },
      { id: 'rod', type: 'plank', x: 20, y: 4, rot: 6, len: 8, thin: true },
    ],
    [],
    2,
    (s) => (maxX = Math.max(maxX, s.pose('m').x)),
  );
  check('fast marble cannot tunnel through a thin rod', maxX < 5.0 - 0.04, `furthest x ${maxX.toFixed(3)} m, rod face at ${(5 - 0.04).toFixed(3)}`);
  check('nothing sinks in (fast marble)', sim.worstSeparation > -MAX_OVERLAP, `worst ${cm(sim.worstSeparation)}, ${who(sim)}`);
}

// 4. A ball dropped on the hamster wheel bounces off its rim; it can't pass into the wheel.
{
  let minDist = Infinity;
  const sim = run(
    [
      { id: 'h', type: 'hamster', x: 32, y: 12, wakeBy: 'none' },
      { id: 'ball', type: 'ball', x: 32, y: 24, kind: 'rubber' },
    ],
    [],
    3,
    (s) => {
      const b = s.pose('ball');
      minDist = Math.min(minDist, Math.hypot(b.x - 8, b.y - 3) - HAMSTER.wheelR - BALLS.rubber.r);
    },
  );
  check('ball cannot enter the hamster wheel', minDist > -MAX_OVERLAP, `closest gap ${cm(minDist)}`);
  check('nothing sinks in (hamster wheel)', sim.worstSeparation > -MAX_OVERLAP, `worst ${cm(sim.worstSeparation)}, ${who(sim)}`);
}

// 5. A crate dropped on the pulley wheel sits on it rather than falling through.
{
  const sim = run([
    { id: 'p', type: 'pulley', x: 32, y: 16 },
    { id: 'c', type: 'crate', x: 32, y: 24 },
  ], [], 1);
  const c = sim.pose('c');
  check('pulley wheel is solid', c.y > 4 + PULLEY.r, `crate at y ${c.y.toFixed(3)}`);
}

// 6. A ball resting in the bowl stays in and does not sink through the floor.
{
  const sim = run([
    { id: 'bowl', type: 'bowl', x: 32, y: 4 },
    { id: 'ball', type: 'ball', x: 32, y: 14, kind: 'bowling' },
  ]);
  const b = sim.pose('ball');
  check('heavy ball rests on the bowl floor', Math.abs(b.y - (1 + 2 * BOWL.t + BALLS.bowling.r)) < MAX_OVERLAP, `ball bottom ${cm(b.y - BALLS.bowling.r - 1 - 2 * BOWL.t)} from floor`);
  check('bowl detects it', sim.parts.get('bowl').occupied);
}

// 7. Stacked crates on the floor do not sink into each other.
{
  const sim = run([
    { id: 'a', type: 'crate', x: 32, y: 1 },
    { id: 'b', type: 'crate', x: 32, y: 3 },
    { id: 'c', type: 'crate', x: 32, y: 5 },
    { id: 'w', type: 'weight', x: 32, y: 8 },
  ], [], 4);
  check('stack of crates + heavy weight holds its shape', sim.worstSeparation > -MAX_OVERLAP, `worst ${cm(sim.worstSeparation)}, ${who(sim)}`);
}

// 8. The whole test bench: solves, nothing sinks in, deterministic.
{
  const hashes = [];
  let sim;
  for (let k = 0; k < 2; k++) {
    sim = new Sim(b2, JSON.parse(JSON.stringify(TEST_BENCH)));
    for (let i = 0; i < 14 * 60; i++) {
      sim.step();
      sim.measureOverlap();
    }
    hashes.push(sim.stateHash());
  }
  check('test bench solves', sim.success, `goal at ${(sim.successTick / 60).toFixed(2)} s`);
  check('nothing sinks in (whole bench)', sim.worstSeparation > -MAX_OVERLAP, `worst ${cm(sim.worstSeparation)}, ${who(sim)}`);
  check('test bench is deterministic', hashes[0] === hashes[1], hashes.join(' '));
  for (const e of sim.events) console.log(`    [${(e.tick / 60).toFixed(2)}s] ${e.text}`);
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
