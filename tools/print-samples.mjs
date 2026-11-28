import Box2DFactory from 'box2d3-wasm/compat';
import { runDeterminismScene } from '../src/sim/determinism-scene.ts';
const b2 = await Box2DFactory();
const r = runDeterminismScene(b2);
for (let i = 0; i < r.samples.length; i += 3) console.log(i / 3, r.samples.slice(i, i + 3).map(n => n.toFixed(3)).join('  '));
