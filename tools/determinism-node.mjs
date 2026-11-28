// Runs the determinism scene several times in Node and prints the hashes.
// Usage: node --experimental-strip-types tools/determinism-node.mjs
import Box2DFactory from 'box2d3-wasm/compat';
import { runDeterminismScene } from '../src/sim/determinism-scene.ts';

const results = [];
for (let i = 0; i < 5; i++) {
  // Fresh wasm instance each time, as a browser page reload would be.
  const b2 = await Box2DFactory();
  results.push(runDeterminismScene(b2).hash);
}
console.log('hashes:', results.join(' '));
console.log(new Set(results).size === 1 ? 'DETERMINISTIC ✓' : 'MISMATCH ✗');
