// Traces a crate landing on the button tick by tick (for tuning contact behaviour).
import Box2DFactory from 'box2d3-wasm/compat';
import { Sim } from '../src/sim/sim.ts';
import { BUTTON, CRATE } from '../src/sim/geometry.ts';
const b2 = await Box2DFactory();
const sim = new Sim(b2, { name: 't', parts: [
  { id: 'button', type: 'button', x: 32, y: 0 },
  { id: 'crate', type: 'crate', x: 32, y: 8 },
], links: [] });
for (let i = 0; i < 50; i++) {
  sim.step();
  const sep = sim.measureOverlap();
  if (sim.tick < 28) continue;
  const c = sim.pose('crate');
  const cap = sim.poseOf(sim.parts.get('button').cap);
  const v = b2.b2Body_GetLinearVelocity(sim.parts.get('crate').body);
  const geomGap = (c.y - CRATE.hw) - (cap.y + BUTTON.cap.hh);
  console.log(`t${sim.tick} crateBottom ${(c.y - CRATE.hw).toFixed(4)} vy ${v.y.toFixed(2)} capTop ${(cap.y + BUTTON.cap.hh).toFixed(4)} geomGap ${(geomGap*100).toFixed(2)}cm manifoldSep ${(sep*100).toFixed(2)}cm`);
  v.delete();
}
