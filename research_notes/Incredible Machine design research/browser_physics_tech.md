# Browser Physics Tech for a Deterministic Contraption Puzzle Game (TypeScript, GitHub Pages, late 2026)

Research date: 2026-11-28. Version numbers and publish dates were read directly from the npm registry (`https://registry.npmjs.org/<pkg>`) on that date. Claims tagged **[unverified]** come from background knowledge and were not confirmed against a source in this session.

## 1. Engine comparison as of 2026 (Matter.js, Planck.js, Box2D v3 WASM, Rapier, p2, Jolt)

### Takeaway
There are three real candidates. Box2D v3 via `box2d3-wasm` 6.0.0 (Oct 2026) has the best solver, stacking, CCD, conveyor support and cross-platform determinism by design, but a C-style API that needs manual `.delete()`. Rapier 0.21.0 (Sep 2026) has an official cross-platform deterministic WASM build, good TypeScript typings and a byte-level snapshot hash. Planck.js 1.5.1 (Oct 2026) is pure TypeScript and the only one with Box2D v2's pulley, gear and rope joints, but it is deterministic only within a single JS runtime. Matter.js (last release June 2024, no CCD) and p2 (abandoned) are poor fits for "precise" physics. Jolt is a 3D engine.

### Cited Findings

**Version and maintenance snapshot (npm registry, 2026-11-28)**
| Package | Latest | Published | License | Types | Unpacked npm size |
|---|---|---|---|---|---|
| `matter-js` | 0.20.0 | 2024-06-23 | MIT | none bundled (community `@types/matter-js` **[unverified]**) | 0.93 MB |
| `planck` (v1 line; old `planck-js` deprecated) | 1.5.1 | 2026-10-12 | MIT | bundled `index.d.ts` | 9.1 MB (includes docs/sources) |
| `box2d3-wasm` | 6.0.0 | 2026-10-26 | MIT | bundled `entry.d.mts` | 3.6 MB |
| `@dimforge/rapier2d` | 0.21.0 | 2026-09-25 | Apache-2.0 | bundled `rapier.d.ts` | 4.1 MB |
| `@dimforge/rapier2d-deterministic` | 0.21.0 | 2026-09-25 | Apache-2.0 | bundled | 4.1 MB |
| `@dimforge/rapier2d-deterministic-compat` (WASM inlined as base64) | 0.21.0 | 2026-09-25 | Apache-2.0 | bundled | 12.2 MB |
| `p2` | 0.7.1 | 2015-11-21 | n/a | none | n/a |
| `p2-es` (maintained fork) | 1.2.3 | 2023-11-01 | MIT | bundled | 0.67 MB |
| `@box2d/core` (TS port of Box2D v2.4) | 0.11.0 | 2024-08-17 | MIT | bundled | 0.93 MB |
| `jolt-physics` | 1.1.2 | 2026-11-21 | MIT | bundled | 46.8 MB |
Source: npm registry JSON for each package, e.g. [matter-js](https://registry.npmjs.org/matter-js), [planck](https://registry.npmjs.org/planck), [box2d3-wasm](https://registry.npmjs.org/box2d3-wasm), [@dimforge/rapier2d-deterministic](https://registry.npmjs.org/@dimforge/rapier2d-deterministic), [jolt-physics](https://registry.npmjs.org/jolt-physics), [p2-es](https://registry.npmjs.org/p2-es), [@box2d/core](https://registry.npmjs.org/@box2d/core). Unpacked npm size includes all build flavors, docs and maps, so it is **not** the shipped bundle size. Real gzip transfer sizes were not measured (see Gaps).

**Matter.js**
- MIT; GitHub shows 233 open issues and 47 open PRs. No release since 0.20.0 (June 2024). — [GitHub liabru/matter-js](https://github.com/liabru/matter-js); [npm registry](https://registry.npmjs.org/matter-js)
- No continuous collision detection: fast bodies tunnel through thin obstacles. Workarounds are more iterations or substeps (often not enough) or writing your own swept test. — [html5gamedevs thread](https://www.html5gamedevs.com/topic/41091-matterjs-collision-breaks-at-high-speed); [Phaser forum](https://phaser.discourse.group/t/matterjs-fast-moving-objects/10486)
- It has generic "Constraints" (distance/spring style) rather than a set of named joints. — [GitHub README](https://github.com/liabru/matter-js)
- Known weaknesses in stacking stability and no cross-platform determinism guarantee. **[unverified: widely reported, not checked this session]**

**Planck.js (JS/TS rewrite of Box2D v2.x, by Ali Shakiba)**
- Active: 1.5.1 released 2026-10-12. Snyk rates the `planck` package Healthy, while `planck-js` is deprecated in favor of `planck`. — [npm](https://registry.npmjs.org/planck); [Snyk planck](https://snyk.io/advisor/npm-package/planck); [Snyk planck-js](https://snyk.io/advisor/npm-package/planck-js)
- Documented limits (inherited from Box2D v2): "Stacking heavy bodies on top of much lighter bodies is not stable. Stability degrades as the mass ratio passes 10:1"; "Chains of bodies connected by joints may stretch if a lighter body is supporting a heavier body"; "Continuous collision does not handle joints." — [planck limitations.md](https://app.unpkg.com/planck@1.5.1/files/docs/pages/limitations.md)
- CCD with time of impact, plus a per-body `bullet` flag for fast bodies (secondary blog source). — [salivity planck.js article](https://salivity.github.io/planck.js/article/what-is-tunneling-in-planck-js-and-how-is-it-fixed)
- Joints: distance, friction, gear, motor, mouse, prismatic, **pulley**, revolute, **rope**, weld, wheel. This is the Box2D v2.4 joint set and the broadest built-in joint set of any candidate. **[unverified against the Planck API docs this session]**

**Box2D v3 (C17, Erin Catto) and `box2d3-wasm`**
- Box2D 3.1 added cross-platform determinism, rolling resistance, tangent speed, faster CCD with less clipping into chain shapes, per-segment chain surface materials, and sensors that no longer depend on body type or sleep state. — [Box2D 3.1.0 release notes](https://box2d.org/documentation/md_release__notes__v310.html)
- The current docs are Box2D 3.2.0. The v3 joint types are **distance** (spring with hertz/damping, min/max length, motor), **filter** (disables collision between a pair of bodies), **revolute** (motor with `motorSpeed` and `maxMotorTorque`; zero speed with a small torque gives joint friction), **prismatic**, **weld** (can be soft), **motor**, and **wheel** (suspension spring plus a rotational motor). **No pulley, gear or rope joint is described in v3.** — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html); [Box2D joint group 3.2.0](https://box2d.org/documentation/group__joint.html)
- By default, CCD stops dynamic bodies tunneling through static bodies. Bullets get CCD against all body types except other bullets. Use bullets sparingly. — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- "You can set a shape's tangent speed to make it act as a conveyor belt", and this is "basically free in the solver." — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- Use a fixed time step of 1/60 s, with 4 sub-steps recommended. More sub-steps reduce stretch in long joint chains. — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- Unity 6.3 LTS ships Box2D v3 as its low-level 2D physics API, a strong signal of production maturity. — [AlternativeTo news, Dec 2025](https://alternativeto.net/news/2025/12/unity-6-3-lts-arrives-with-hybrid-2d-3d-scenes-box2d-v3-and-cross-platform-toolkit); [Unity discussion](https://discussions.unity.com/t/low-level-2d-physics-in-unity-6-3/1683247)
- In mid-2026 Erin Catto announced Box3D, a 3D sibling forked from Box2D (MIT, C17). This shows the codebase is still actively developed. — [Phoronix](https://phoronix.com/news/Box3D-Open-Source-3D-Physics); [GitHub erincatto/box3d](https://github.com/erincatto/box3d)
- `box2d3-wasm` 6.0.0 (MIT) wraps the Box2D v3.2 API. It ships two flavors:
  - **deluxe**: SIMD plus threads. It needs SharedArrayBuffer, which requires COOP `same-origin` and COEP `require-corp` headers.
  - **compat**: no SIMD, no threads, no isolation needed. The default import falls back to compat automatically, and importing `box2d3-wasm/compat` directly keeps the threaded worker out of the bundle.
  - `.wasm` must be served as `application/wasm`.
  - Owned objects must be freed with `.delete()` (Emscripten embind style).
  - The README mentions `b2World_GetSnapshot`, `b2World_RestoreFromSnapshot` and `b2World_GetStateHash`.
  - The demos are hosted on GitHub Pages.
  — [box2d3-wasm README 6.0.0](https://cdn.jsdelivr.net/npm/box2d3-wasm@6.0.0/README.md); [GitHub Birch-san/box2d3-wasm](https://github.com/Birch-san/box2d3-wasm)
- The wrapper repo is small (about 69 stars, 422 commits), so it is effectively a single maintainer. — [GitHub](https://github.com/Birch-san/box2d3-wasm)

**Rapier (Rust compiled to WASM, Dimforge)**
- 0.21.0 was released 2026-09-25 across all flavors. Apache-2.0 license. — [npm](https://registry.npmjs.org/@dimforge/rapier2d)
- Flavors: standard, `-simd`, `-deterministic`, and `-compat` (WASM embedded in the JS, so it is bigger but works with more bundlers). The standard build is only locally deterministic. — [rapier.rs determinism guide](https://rapier.rs/docs/user_guides/javascript/determinism); [rapier3d-deterministic README](https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-deterministic@0.19.3/README.md)
- JS joints: fixed, revolute, prismatic (with limits), spherical (3D), plus others through `GenericJoint`. Revolute and prismatic joints support motors via a PD controller (`configureMotorVelocity`, `configureMotorPosition`, `configureMotor`). The joints page does not mention pulleys or gears. — [rapier.rs JS joints](https://rapier.rs/docs/user_guides/javascript/joints)
- Rope joints (`JointData.rope`) and spring joints (`JointData.spring`) exist in rapier.js, and CCD is enabled per body with `RigidBodyDesc.setCcdEnabled(true)`. **[unverified this session]**
- Real genre example: `scribblerig` is a browser 2D physics sandbox "in the spirit of The Incredible Machine" built with Vite, TypeScript, React and Rapier 2D WASM. — [GitHub JosNun/scribblerig](https://github.com/JosNun/scribblerig)

**p2.js**
- The original `p2` stopped at 0.7.1 in 2015. The `p2-es` fork's last release was 1.2.3 in 2023. Treat both as unmaintained. — [npm p2](https://registry.npmjs.org/p2); [npm p2-es](https://registry.npmjs.org/p2-es)

**Jolt**
- `jolt-physics` (JoltPhysics.js) 1.1.2, Nov 2026, MIT, 46.8 MB unpacked. — [npm](https://registry.npmjs.org/jolt-physics)
- It is a 3D engine. 2D play would mean locking degrees of freedom to a plane. **[unverified: EAllowedDOFs approach]** It is overkill here and was not evaluated further.

### Inferences
- **Joint coverage vs needs.** Planck has every TIM-relevant joint natively, including pulley, gear and rope. Box2D v3 and Rapier lack pulley and gear, so you must build them yourself (see Section 3). That is quite doable, but it is extra code.
- **Stacking and CCD quality** ranks roughly Box2D v3 (soft step solver, sub-stepping) ≥ Rapier > Planck (v2 solver) >> Matter. This is based on the documented v2 mass-ratio limits and the v3 sub-stepping design. No 2026 head-to-head benchmark was found.
- **API ergonomics.** Planck and Rapier give idiomatic TypeScript. `box2d3-wasm` is a thin embind C API, and forgetting `.delete()` leaks WASM heap, which matters when you rebuild the world on every Run.

### Gaps
- No 2025-2026 independent benchmark compares these engines in browsers. The often-cited old benchmarks are outdated.
- Shipped minified and gzipped sizes were not measured. Rough guesses: Planck around 60-80 KB gz, Rapier2D WASM around 0.5-0.8 MB gz, box2d3-wasm compat a few hundred KB. **[all unverified]** Measure with `vite build` before deciding.
- I could not confirm whether Rapier 0.21 added any pulley or gear helpers.

## 2. Determinism, fixed timestep and replayable simulations

### Takeaway
In practice, only two engines give a cross-platform guarantee in the browser: Rapier's `-deterministic` build, which is explicitly documented for the WASM/JS binding, and Box2D v3 by design. Box2D's native guarantee is clearly documented; WASM was not explicitly addressed, but WASM float arithmetic is IEEE-strict, so it very likely holds (inference). Pure-JS engines (Planck, Matter) are deterministic only within one JS runtime. Whatever the engine, your own code must avoid `Math.sin`/`Math.cos`/`atan2` in simulation inputs, use a fixed dt, keep creation order identical, and rebuild the world from scratch for each run.

### Cited Findings
- **Rapier.** "The WASM/TypeScript/JavaScript version of Rapier is fully cross-platform deterministic." The same version and the same initial conditions (bodies, colliders and joints created and added or removed in the same order) give identical results across browsers, OSes and CPUs. An MD5 of `world.takeSnapshot()` after N steps matches on every machine. Caveat: inputs must be deterministic too, because "transcendental functions like Math.sin, Math.cos… may give different results on different platforms." — [rapier.rs JS determinism](https://rapier.rs/docs/user_guides/javascript/determinism)
- **Rapier, which package.** The cross-platform build is `@dimforge/rapier2d-deterministic` (also available as `-deterministic-compat`). It is less optimized than the standard and SIMD builds. An older 0.17 README attributes the guarantee differently, so prefer the current docs. — [rapier.rs determinism template](https://rapier.rs/docs/user_guides/templates/determinism/); [unpkg rapier2d 0.17.3 README](https://unpkg.com/@dimforge/rapier2d@0.17.3/README.md)
- **Box2D v3, how it is achieved.** Cross-platform determinism across x64 and ARM and across MSVC, GCC and Clang comes from three choices: no fast-math, FMA contraction disabled (`-ffp-contract=off`), and custom `sinf`/`cosf`/`atan2f`. The custom trig is used only in `b2MakeRot()`, and `sqrtf` tested deterministic. There is no noticeable performance cost. — [Erin Catto, "Determinism" (box2d.org, 2024)](https://box2d.org/posts/2024/08/determinism/)
- **Box2D v3, caveats.** Determinism is brittle across code and compiler versions. Roll-back determinism is not supported because of internal state. Results on one machine can depend on object pool order, so "recreating the world may be needed to repeat results." — [box2d.org determinism post](https://box2d.org/posts/2024/08/determinism/)
- **Box2D v3 docs.** It is deterministic across thread counts and platforms, with order based on creation order. Event results are deterministic too. Determinism is always on. "Box2D determinism does not make your application deterministic." — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- **Box2D state hash and snapshots.** `b2World_GetStateHash` and snapshot/restore are referenced in the box2d3-wasm README, which makes cheap cross-device verification possible. — [box2d3-wasm README](https://cdn.jsdelivr.net/npm/box2d3-wasm@6.0.0/README.md) **[unverified whether these are in upstream Box2D 3.2 or the fork]**
- **Planck.** "For the same input, and same javascript runtime, Box2D/Planck.js will reproduce any simulation." On whether results are identical across platforms: "The answer is no." — [planck limitations.md](https://app.unpkg.com/planck@1.5.1/files/docs/pages/limitations.md)
- **Fix Your Timestep (Glenn Fiedler).** Add frame time to an accumulator, run fixed-dt updates while `accumulator >= dt`, and render by interpolating the previous and current states with `alpha = accumulator / dt`. — [Gaffer On Games](https://gafferongames.com/post/fix_your_timestep/)
- **Timer jitter** can cause an extra update about once every 1000 frames. Snap measured frame times close to vsync multiples. — [Tyler Glaiel, Medium](https://medium.com/@tglaiel/how-to-make-your-game-run-at-60fps-24c61210fe75)
- **Fixed timestep without interpolation** is an alternative design, and input sampling inside fixed ticks needs care. — [Jakub Tomsu, fixed timestep without interpolation](https://jakubtomsu.github.io/posts/fixed_timestep_without_interpolation); [Jakub Tomsu, input in fixed timestep](https://jakubtomsu.github.io/posts/input_in_fixed_timestep)

### Inferences
**Recommended loop.** Physics always steps at exactly 1/60 s, with 4 sub-steps for Box2D. Rendering interpolates between states. Cap catch-up at about 5 steps per frame so a slow Chromebook enters slow motion instead of a spiral of death. Never pass the measured frame time to `world.step`. Puzzle outcome must depend only on the tick count, never on wall-clock time.

```ts
const DT = 1 / 60; let acc = 0, last = performance.now();
function frame(now: number) {
  acc += Math.min((now - last) / 1000, 0.25); last = now;
  let steps = 0;
  while (acc >= DT && steps < 5) { saveprev(); sim.step(); tick++; acc -= DT; steps++; }
  if (steps === 5) acc = 0;           // drop time rather than spiral
  render(acc / DT);                    // interpolate prev->curr
  requestAnimationFrame(frame);
}
```

**Determinism rules for game code** (apply to every engine):
- Store level geometry as numbers already in the units the engine uses, such as rotation as an angle that the engine converts with its own deterministic trig. In Box2D v3, `b2MakeRot` uses Box2D's custom trig. In Rapier, pass the angle and let Rust do the trig.
- Do not call `Math.sin`/`Math.cos` in custom forces (fans, balloons). Use pre-computed direction vectors, or a small polynomial or lookup-table trig of your own.
- Iterate game objects in a stable order: arrays sorted by id, not `Map` or `Set` populated in a nondeterministic way.
- Collision and sensor events must be processed in the order the engine returns them, inside the fixed tick.
- No `Math.random()` during a run. Use a seeded PRNG such as mulberry32, stored in the level.
- Never mutate the world from rendering or input callbacks during Run mode. Queue actions with a tick number.
- Pure-JS engines: V8 is the only JS engine on ChromeOS, so Planck within Chrome is very likely consistent. However, `Math.sin` and similar functions are implementation-defined in ECMAScript, and Firefox and Safari can differ. If levels or solutions are shared across browsers, or validated by a server or CI, a WASM engine is the safer guarantee.
- **"Works once, always works."** Rebuild the world from JSON on every Run, with no reuse or pooling, as Box2D's "recreate the world" caveat requires. Store a golden state hash after N ticks for each shipped solution and check it in CI with headless Node plus Playwright Chrome, Firefox and WebKit.

### Gaps
- I found no published test of Box2D v3 WASM builds (box2d3-wasm) across browsers. WASM float semantics make it likely but not documented. Also, the compat and deluxe builds might not be bitwise identical to each other, so pick one flavor and pin it.
- Whether Rapier `-deterministic` performance on low-end ARM Chromebooks is acceptable was not benchmarked.

## 3. Implementing contraption mechanics

### Takeaway
Most TIM parts reduce to a few engine primitives:
- revolute joints with motors
- distance or rope joints
- prismatic joints
- sensors
- tangent-speed surfaces
- custom per-tick forces

The main engine-specific gaps are pulleys and gears, which exist natively only in Planck and in Box2D v2-derived ports. In Box2D v3 or Rapier you implement them as small custom constraints, or approximate them with kinematic coupling.

### Cited Findings
- **Conveyor belts.** Box2D v3 shape tangent speed turns a shape into a conveyor, and it is "basically free in the solver." — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html); [3.1 release notes](https://box2d.org/documentation/md_release__notes__v310.html)
- **Motors** (wheel-in-a-cage animal, electric motor, crank). Box2D revolute joint with `enableMotor`, `motorSpeed`, `maxMotorTorque`, adjustable every step. Zero speed with a small max torque gives friction or a brake. — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- **Rapier motors.** PD motors on revolute and prismatic joints (`configureMotorVelocity(targetVel, damping)`). — [rapier.rs joints](https://rapier.rs/docs/user_guides/javascript/joints)
- **Springs.** Box2D distance joint with `enableSpring`, `hertz` and `dampingRatio`, plus min/max length (which also works for rope-like slack). The weld joint can be soft. The wheel joint has a suspension spring. — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- **Ropes.** Long joint chains stretch, especially when a light body supports a heavy one (over 10:1 mass ratio). More sub-steps reduce stretch in v3. — [planck limitations](https://app.unpkg.com/planck@1.5.1/files/docs/pages/limitations.md); [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- **Sensors and triggers.** Box2D v3 sensors emit begin/end overlap events after each step, to be processed "after the world step and before other game logic". Both shapes must enable sensor events. — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- **Filter joint.** It disables collision between two specific bodies, which is useful for gear meshes, axles and pulley wheels touching their ropes. — [Box2D 3.1 release notes](https://box2d.org/documentation/md_release__notes__v310.html)
- **Fast balls (bullets).** Mark cannonballs and bowling balls as bullets in Box2D to get CCD against dynamic bodies too. Static CCD is on by default. — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- **Kinematic-driven parts.** Catto prefers driving a kinematic body with `b2Body_SetTargetTransform` and connecting it with a motor joint, which suits scripted machines. — [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)

### Inferences (implementation recipes; design guidance, not sourced facts)
- **Rope.**
  - Rendered rope plus a single physics constraint: use a distance joint with `maxLength` (Box2D v3) or a rope joint (Planck/Rapier). This is robust and cheap. Draw it as a sagging curve when slack, such as a catenary or a few verlet points simulated only for visuals. Render-only verlet does not affect determinism if it is excluded from game logic.
  - When the rope must wrap around pegs or collide: use a chain of 8-20 capsule segments with revolute joints, filtered to not self-collide. Raise sub-steps to 8 and keep the end mass ratio under 10:1.
- **Cutting a rope** (scissors, candle). Destroy the joint, or the middle segment joint, at a tick boundary from your event queue. Keep segment ids stable so replays cut the same joint.
- **Pulley.**
  - Planck has `PulleyJoint` natively (with a ratio).
  - Box2D v3 or Rapier: write a tiny custom constraint applied each sub-step, or approximate it: the two bodies hang on prismatic joints, and the game reads one body's displacement and drives the other with a motor joint or target velocity. Or use rope segments over a free-spinning wheel with high friction.
  - TIM-style pulleys are usually two ropes over one wheel, so modeling them as a "belt-like length constraint" `lenA + ratio·lenB = const` is the classic approach (Box2D v2 b2PulleyJoint math).
- **Gears and belts linking rotating parts.**
  - Planck has `GearJoint` (coupling two revolute or prismatic joints).
  - Elsewhere, couple angular velocities each sub-step: the follower is a revolute motor with `motorSpeed = -ratio·ω_driver` and a large torque budget. Note this is one-way unless you add reaction torque.
  - For TIM-style belts (belt between pulley wheels), the same coupling with a positive ratio works. Render the belt separately.
  - Avoid modelling gear teeth physically: it is jittery and nondeterminism-prone in practice.
- **Conveyor.**
  - Box2D v3: static or kinematic box with tangent speed.
  - Rapier: there is no direct tangent speed. Use contact modification hooks, or a kinematic body with surface velocity. **[unverified: Rapier has contact modification hooks in Rust; JS exposure is limited]**
  - Planck: set the contact's tangent speed in `pre-solve` (`contact.setTangentSpeed`, Box2D v2 API). **[unverified]**
- **Trampolines.** Prefer restitution about 0.9-1.0 on a static or kinematic surface for predictable bounces, and clamp the outgoing speed. A spring-loaded plate (prismatic joint plus a soft distance or prismatic spring) looks better but is more sensitive. Use a restitution threshold so resting objects do not jitter.
- **Balloons.** Each tick apply `F = (ρ_air·V − m)·g` upward, plus a linear drag `−k·v`. Pop on a sensor overlap with sharp objects by destroying the body and spawning a "popped" visual.
- **Buoyancy.** For a water region, compute submerged area by polygon clipping against the waterline, then apply buoyancy at the submerged centroid plus drag. Box2D samples have shown this in v2. For a puzzle game, circle and box approximations are fine.
- **Fans and air.** Use a sensor region (a cone or rectangle in front of the fan). Each tick, for each overlapping dynamic body, apply force along the fan direction, scaled by distance falloff and the body's exposed width. Precompute the direction vector at level-build time so there is no trig per tick.
- **Animal running in a wheel** (hamster, mouse motor). Use a revolute joint between the wheel and the frame, with a motor that is enabled only while the "animal" is triggered awake. The animal sprite is purely visual. Connect it to other machines through a belt or gear coupling.
- **Breakable objects.** Pre-fracture into pieces welded with weld joints. Each tick, read the joint reaction force (Box2D `b2Joint_GetConstraintForce`) or the contact impulse. If it exceeds a threshold, destroy the welds. **[API name unverified for v3]** Alternatively, swap the intact body for a pre-made fragment set on an impact event.
- **Triggers and switches** (light switch, button, mousetrap). Use a sensor or a prismatic button with a spring, and emit game events processed in the fixed tick, keyed by tick number.

### Gaps
- No 2026 tutorials were found that are specific to pulley or gear constraints in Box2D v3 or Rapier JS. Check the Box2D v3 issue tracker and Discord for community pulley implementations.

## 4. Edit mode vs run mode, snap placement, level JSON

### Takeaway
Treat the level JSON as the only source of truth. Edit mode manipulates plain data, never the physics world. Pressing Run builds a fresh physics world deterministically from the data, and Stop or Reset discards it.

### Cited Findings
- Box2D: "recreating the world may be needed to repeat results", because pool and creation order affect results. — [box2d.org determinism](https://box2d.org/posts/2024/08/determinism/)
- Rapier: determinism requires bodies, colliders and joints to be created and added in the exact same order. — [rapier.rs determinism](https://rapier.rs/docs/user_guides/javascript/determinism)

### Inferences
- **Schema sketch.**
  ```
  { version, engine:"box2d-3.2"|"rapier-0.21", seed, grid:{cell:0.25},
    parts:[{id, type, x, y, rot90|rotIdx, flipX, params:{...}}],
    links:[{id, type:"rope"|"belt"|"pulley", a:{part,anchor}, b:{part,anchor}}],
    locked:[ids], inventory:{type:count}, goals:[...] }
  ```
- **Coordinates.** Store positions as integer grid units, such as quarter-meter cells or 1/32-meter sub-grid. Store rotation as an integer index (90° or 15° steps), converted with a fixed lookup table of exact cos/sin values. That avoids `Math.sin` drift and makes snapping trivial.
- **Build order.** On Run, sort parts by id, create bodies in that order, then create joints sorted by link id. Use `engine` and version pins in the JSON so a solved level replays with the exact same build.
- **Edit mode.** Do hit-testing, grid snap and overlap validation in your own geometry code, or in a separate static "edit world" used only for queries. Show the ghost preview from the part definitions.
- **Run mode.** Use read-only UI. Optional fast-forward runs N fixed ticks per frame. Pause and step frame by frame helps players debug machines. Finish with a goal check on sensor events.
- **Persistence.** Save to `localStorage` or IndexedDB. Share via URL hash (compressed JSON, for example with lz-string) on a static host. Validate solutions offline by replaying to the goal tick and comparing the state hash.
- **Part registry.** Each part type has a `build(world, def)` that returns the body and joint handles, `tick(ctx)` for custom forces or logic, and `render(...)`. Keep the engine behind a thin adapter interface so you can swap Planck, Box2D or Rapier.

### Gaps
- No public TIM-style level format specification was found to copy.

## 5. Rendering, input, tooling, deployment and genre examples

### Takeaway
PixiJS v8 (8.23.0, Nov 2026, MIT) is the safe choice for WebGL rendering with a Canvas fallback story. A puzzle scene of dozens to a few hundred sprites is also easily within plain Canvas 2D's reach. Vite plus GitHub Actions deploys to Pages, but Pages cannot set COOP/COEP headers, so multi-threaded WASM builds (box2d3-wasm deluxe) are out unless you use a service-worker shim. Use single-threaded builds.

### Cited Findings
- `pixi.js` 8.23.0 published 2026-11-11, MIT, bundled types. — [npm registry](https://registry.npmjs.org/pixi.js)
- Canvas 2D is mostly CPU-bound, and performance degrades with scene complexity. — [TU Graz survey, fast web graphics (2025)](https://courses.isds.tugraz.at/iaweb/surveys/ws2025/iaweb-ws2025-g4-survey-fast-web-graphics.pdf)
- Anecdotally, on integrated GPUs, PixiJS and WebGL renderers outperformed Canvas renderers. — [Phaser discourse](https://phaser.discourse.group/t/phaser-3-low-performance-with-integrated-gpu/13433)
- WebGL context hints: `powerPreference` and `antialias:false` for constrained devices. — [Chromium graphics-dev](https://groups.google.com/a/chromium.org/g/graphics-dev/c/OYnvvfhS8h4); [Amazon WebGL best practices](https://developer.amazon.com/docs/vega/0.23/webview-webgl-best-practices.html)
- `box2d3-wasm` deluxe needs SharedArrayBuffer, so it needs the COOP and COEP headers. Compat needs none, and `.wasm` must be served as `application/wasm`. — [box2d3-wasm README](https://cdn.jsdelivr.net/npm/box2d3-wasm@6.0.0/README.md)
- GitHub Pages does not allow custom response headers. The common workaround is `coi-serviceworker`, which injects COOP/COEP via a service worker. **[unverified this session]** GitHub Pages serves `.wasm` with the correct MIME type. **[unverified, widely relied upon; box2d3-wasm's own demos run on github.io]**
- `vite-plugin-pwa` registers its service worker with a scope that defaults to Vite `base`. For a project page, set `base: '/<repo>/'`. Offline support comes from the Workbox precache manifest. There are past issues with `base` combined with `injectManifest` (#656), and with waiting service workers leaving stale caches (#33). Use `registerType: 'autoUpdate'` or a prompt-to-reload flow. — [vite-plugin-pwa types 1.2.0](https://cdn.jsdelivr.net/npm/vite-plugin-pwa@1.2.0/dist/index.d.ts); [issue #33](https://github.com/vite-pwa/vite-plugin-pwa/issues/33); [vite-pwa docs](https://vite-pwa-org.netlify.app/examples)
- **Genre examples.**
  - `scribblerig`: TIM-spirited sandbox, Vite + TS + React + Rapier2D. — [GitHub](https://github.com/JosNun/scribblerig)
  - OpenTIM: a reimplementation of TIM/TEMIM, mostly Rust, Python and C, which reproduces the original non-rigid-body "TIM physics". — [GitHub marlyser/OpenTIM](https://github.com/marlyser/OpenTIM)
  - Thingymajigsaw: Godot, early. — [itch.io](https://doubi88.itch.io/thingymajigsaw)
  - Contraption Maker: commercial spiritual successor by original TIM designers. — [Steam](https://store.steampowered.com/app/241240/); [GOG](https://www.gog.com/game/contraption_maker)
  - No mature open-source JS TIM clone with a puzzle library was found.

### Inferences
- The Vite setup is `vite` + TypeScript template. Import the WASM engine via its ESM entry, or use the `-compat` package if the bundler trips on `.wasm`. Deploy with the official `actions/deploy-pages` workflow from `dist/`, and set `base` correctly.
- The original TIM used custom, non-rigid-body "game physics" (OpenTIM is reproducing it). A modern rigid-body engine is a design choice that adds chaos sensitivity. Coarse grids and rotation steps, plus forgiving goals, help puzzles feel fair.

### Gaps
- Exact Vite major version: the registry query output for `vite` was truncated, so it is not confirmed here. Vite 7.x is current as of 2026 **[unverified]**.

## 6. Low-end Chromebook constraints: performance, touch input, high-DPI, offline PWA

### Takeaway
On low-end ARM and Celeron Chromebooks, budget about 4-6 ms per frame for physics and about 6-8 ms for rendering at 60 Hz. Single-threaded WASM (Box2D compat or Rapier deterministic) or Planck will all handle a TIM-sized scene of under 200 bodies. Use a WebGL renderer (PixiJS) with DPR capped at about 2, unified Pointer Events, `touch-action: none` on the canvas, a custom two-finger pinch and rotate gesture, and a Workbox-precached PWA so the game works offline at school.

### Cited Findings
- WebGL and Pixi are faster than Canvas 2D on integrated GPUs (anecdotal), and Canvas 2D is CPU-bound. — [Phaser discourse](https://phaser.discourse.group/t/phaser-3-low-performance-with-integrated-gpu/13433); [TU Graz survey](https://courses.isds.tugraz.at/iaweb/surveys/ws2025/iaweb-ws2025-g4-survey-fast-web-graphics.pdf)
- Use `antialias:false` and sensible `powerPreference` for constrained devices. — [Amazon WebGL best practices](https://developer.amazon.com/docs/vega/0.23/webview-webgl-best-practices.html)
- The deterministic Rapier build is "less optimized" than the SIMD and standard builds. — [rapier.rs determinism template](https://rapier.rs/docs/user_guides/templates/determinism/)
- box2d3-wasm compat (no SIMD, no threads) works without cross-origin isolation, which is the only option on plain GitHub Pages without a SW shim. — [box2d3-wasm README](https://cdn.jsdelivr.net/npm/box2d3-wasm@6.0.0/README.md)
- PWA offline via vite-plugin-pwa and Workbox precache, scoped to `base`. — [vite-plugin-pwa types](https://cdn.jsdelivr.net/npm/vite-plugin-pwa@1.2.0/dist/index.d.ts)

### Inferences (best-practice guidance; web-platform facts below are standard but were not re-fetched this session **[unverified]**)
- **Performance budget.**
  - Target 60 fps, and degrade gracefully to 30 fps rendering while physics still runs at a fixed 60 Hz.
  - Engine choice: WASM engines are typically 2-5x faster than pure-JS Box2D ports at equal settings. **[unverified magnitude]** At TIM scale (tens of bodies, a few rope chains), even Planck stays well under budget, so CPU speed is not the deciding factor. Determinism and features are.
  - Watch the JS-to-WASM boundary: read body transforms in bulk once per frame, not via hundreds of small getters.
  - Use sleeping, avoid per-tick allocations to reduce GC pauses in pure JS, keep rope segment counts modest, and use 4 sub-steps (Box2D), increased only for rope-heavy levels.
  - Provide a "low quality" toggle: lower DPR, no particle effects, no shadows.
- **Rendering.**
  - Use PixiJS v8 WebGL with sprite sheets or a texture atlas, and batch static scenery into one cached container (`cacheAsTexture`). Redraw only dynamic sprites.
  - Avoid per-frame Graphics re-tessellation of ropes. Use a mesh rope (`MeshRope`) or a small number of segments.
  - Canvas 2D is acceptable for an MVP if the scene is small, but WebGL scales better on weak CPUs.
- **High-DPI.**
  - Set the canvas backing size to `cssSize × min(devicePixelRatio, 2)`. In Pixi, use `resolution: Math.min(devicePixelRatio, 2)` with `autoDensity: true`.
  - Listen for DPR changes (`matchMedia('(resolution: Xdppx)')`) and `ResizeObserver` with `devicePixelContentBoxSize` for crisp sizing.
  - Many Chromebooks have DPR 1.25-2. Capping keeps the fill rate manageable.
- **Pointer Events** (unified mouse, touch, pen and trackpad):
  - Use `pointerdown`/`pointermove`/`pointerup`/`pointercancel`, `setPointerCapture` during drags, and track active pointers in a `Map<pointerId,…>`.
  - Use `event.pointerType` to enlarge hit targets for touch, for example 44-48 CSS px minimum, and use `getCoalescedEvents()` for smooth drags.
  - Trackpad pinch arrives in Chrome as `wheel` events with `ctrlKey=true`. Handle it as zoom and call `preventDefault()` in a non-passive listener.
- **Suppressing browser gestures.**
  - Put `touch-action: none` on the game canvas so the browser does no pan or zoom there.
  - Use `overscroll-behavior: none` on `html, body` to stop pull-to-refresh and scroll chaining.
  - Use `user-select: none` and `-webkit-touch-callout: none` on the UI, and suppress `contextmenu` on long-press.
  - Use a viewport meta `width=device-width, initial-scale=1`. Avoid relying on `user-scalable=no`, since browsers may ignore it, and rely on `touch-action` instead.
  - Use a full-viewport fixed layout using `100dvh`.
  - Use `@media (pointer: coarse)` for touch-friendly UI sizes.
- **Multi-touch rotate and zoom.**
  - With two active pointers, compute the distance ratio for zoom and the `atan2` delta for rotation of the camera or a selected part.
  - In edit mode, snap the rotation result to the grid's rotation steps. This trig is edit-time only and never enters the simulation, so it does not threaten determinism. The level stores the snapped integer rotation index.
  - Also provide on-screen rotate and flip buttons, because two-finger rotate is hard for young kids.
- **Offline PWA on GitHub Pages.**
  - Use `vite-plugin-pwa` with `base:'/<repo>/'`, a `manifest` with `start_url` and `scope` equal to the base, icons at 192 and 512 px, and `display: 'standalone'` or `'fullscreen'`.
  - Precache `**/*.{js,css,html,wasm,png,webp,json,ogg}`. Raise `maximumFileSizeToCacheInBytes` so the WASM binary is precached.
  - Use `registerType: 'prompt'` so a mid-puzzle update doesn't reload. Store progress in IndexedDB.
  - Note that managed school Chromebooks may restrict PWA install, but service-worker offline caching still works in a normal tab.
  - Using `coi-serviceworker` for threads would conflict and compete with the PWA service worker. Another reason to stay single-threaded.

### Gaps
- No 2025-2026 benchmark of these physics engines or of PixiJS on specific low-end Chromebooks (MediaTek Kompanio, Celeron N4500) was found. Plan to profile on a real device early.
- Whether school device-management policies commonly block service workers or WebGL was not researched.

## 7. Recommendation

### Takeaway
Primary recommendation: **Box2D v3 via `box2d3-wasm` 6.x (compat flavor, pinned exact version)** behind a thin engine-adapter interface. The rest of the stack: PixiJS v8 rendering, a fixed 60 Hz step with 4 sub-steps and interpolated rendering, rebuild the world from integer-grid JSON on every Run, Vite plus vite-plugin-pwa deployed with GitHub Actions to Pages. Strong alternative: **Rapier `@dimforge/rapier2d-deterministic` 0.21** if you value an officially documented WASM cross-browser determinism guarantee, idiomatic TS, and `takeSnapshot()` hashing over Box2D's conveyor, CCD and stacking strengths. Fallback for speed of prototyping: **Planck.js 1.5**, which has native pulley, gear and rope joints and pure TS, accepting same-runtime-only determinism. That is acceptable if everyone is on Chrome/ChromeOS, which is your Chromebook target.

### Cited Findings
- Box2D v3 offers cross-platform determinism by design, CCD by default plus bullets, conveyor tangent speed, sub-stepping for stable stacks and chains, sensors, and motor/spring joints. It lacks pulley and gear joints. — [box2d.org determinism](https://box2d.org/posts/2024/08/determinism/); [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html)
- The compat build needs no special headers, which suits GitHub Pages. — [box2d3-wasm README](https://cdn.jsdelivr.net/npm/box2d3-wasm@6.0.0/README.md)
- Rapier's deterministic WASM is explicitly cross-browser, at some performance cost. — [rapier.rs](https://rapier.rs/docs/user_guides/javascript/determinism)
- Planck is deterministic only per runtime but has the richest joint set and is actively maintained. — [planck limitations](https://app.unpkg.com/planck@1.5.1/files/docs/pages/limitations.md); [npm](https://registry.npmjs.org/planck)

### Inferences (tradeoffs)
- **Box2D v3 / box2d3-wasm.**
  - Pros: best simulation quality for TIM-style stacking, balls and dominoes. Built-in conveyors. Determinism is always on. State hash available. Also used by Unity 6.3.
  - Cons: the wrapper depends on a single maintainer. Embind API ergonomics and manual memory management, so wrap it in a typed adapter and destroy the whole world on Reset. WASM determinism is not explicitly documented by the wrapper, so verify with a CI hash test across Chrome, Firefox and WebKit. Pulley and gear must be custom-built.
- **Rapier deterministic.**
  - Pros: an official, documented cross-browser guarantee. Polished TS. A two-company-backed org (Dimforge). Rope and spring joints. A genre precedent (scribblerig).
  - Cons: slower deterministic build. No native conveyor or tangent speed in JS. No pulley or gear. The PD-style motors feel different from Box2D's torque-limited motors.
- **Planck.**
  - Pros: zero WASM, smallest bundle, the full v2 joint zoo (pulley, gear, rope, wheel), easy debugging, quick prototype.
  - Cons: v2 solver stacking and chain limits, and determinism only within the same JS engine. Low risk if you target ChromeOS (V8 only), but risky for cross-browser shared solutions.
- **Avoid:** Matter.js (stagnant since 2024, no CCD, weaker stacking), p2 (abandoned), Jolt (3D, 47 MB package).
- **Architecture regardless of engine.**
  - Data-only edit mode, integer grid and rotation indices, and a build function sorted by id.
  - Fixed dt with interpolation, a seeded PRNG, and deterministic custom forces (no `Math.sin` in the simulation).
  - Events processed in-tick, with a golden state hash per solution checked in CI.
  - Pointer Events with `touch-action: none`, PixiJS at capped DPR, and a precached PWA.
  - Prototype the 5 hardest parts (rope cut, pulley, gear/belt, conveyor, bullet ball) in the chosen engine on a real low-end Chromebook in week one before committing.

### Gaps
- No head-to-head 2026 browser benchmark exists. Bundle sizes and Chromebook frame times must be measured locally.
- The cross-browser bit-identity of box2d3-wasm is unconfirmed and must be tested.
