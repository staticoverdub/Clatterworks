# Parts reference for level designers (version 2.0 parts)

How the new parts and engine features actually behave, as built (the design doc,
`docs/level-design.md`, says what they were meant to do; where they differ, this file wins).
Cells: 64 × 36 room, 1 cell = 0.25 m, y up. Test bench showing most of them: `MACHINE_BENCH` in
`src/sim/level.ts`.

## Triggers (T1, T8)

`startBy` (fan, vent, tap), `wakeBy` (hamster), `cutBy` (rope) and `openBy` (flap door) take a
`Trigger`: one id, or a list where ALL must have fired. Sources latch once fired:

- button: pressed · bowl: something landed in it · bell/drum/bar: struck at `STRIKE`+ ·
  bulb: lit · pail: full
- `sim.fired(id)`, `sim.firedAll(trigger)`. New sources just set `rt.fired = true`.
- Signal wires (red dashed) are drawn from any source, one per list item.
- A signal may take one tick to pass along (id order), as before.

## Placeable parts and bin `ids` (T2)

`button`, `flapdoor`, `winch` and `pail` (and balloon, pinwheel, waterwheel, motor, bowl) can go
in the bin with fixed `ids` so links can name them. Ropes / pulley ropes / winch ropes naming a
part still in the bin are skipped (no crash).

```json
{ "part": { "type": "button" }, "count": 1, "ids": ["button"] }
{ "part": { "type": "flapdoor", "len": 6, "rot": 0, "openBy": "button" }, "count": 1 }
```

Flip (placement `rot: 12`, like fans): winch → rope comes off the other side of the drum; flap
door → hinge at the other end, opens the other way (an upright one just opens the other way).
Placed buttons and bowls snap to whole cells, so on a shelf they float slightly above it.

## Heavy plate (T7)

```json
{ "id": "plate", "type": "button", "x": 30, "y": 0, "heavy": true }
```

4 cells wide iron plate labelled HEAVY. Pressed only under ≈ 2 kg held 30 ticks.
Presses: bowling ball + crate (2.07 kg), boulder + crate, 4 steel balls, a pail with ≥ 1.75 kg
of water. Does NOT press: a bowling ball alone (1.92 kg), even dropped from 5 m.

## Flap Door (trapdoor / drawbridge) (T3)

```json
{ "id": "door", "type": "flapdoor", "x": 32, "y": 20, "len": 6, "rot": 0, "openBy": ["button", "bell"] }
{ "id": "bridge", "type": "flapdoor", "x": 54, "y": 8, "len": 10, "rot": 6, "heldBy": "hold" }
```

- Origin = hinge pin; the panel reaches `len` cells in direction `rot` (15° steps): 0 right,
  12 left, 6 upright (drawbridge), 18 hanging.
- `swing`: −1 clockwise, 1 anticlockwise. Default: the free end drops; an upright door falls
  clockwise (to the right). Ceiling hatch: set `swing` so it opens upward.
- Locked solid until `openBy` fires OR the `heldBy` rope is cut/burned; swings ~90° and stays open.
- Panel is plank thickness: a door at the same `y` as a shelf is flush. End the shelf ≥ 1 cell
  from the hinge. A rope ties on 2 cells from the free end.

## Winch

```json
{ "id": "winch", "type": "winch", "x": 24, "y": 33 }
{ "id": "belt", "type": "belt", "from": "hamster", "to": "winch" }
{ "id": "lift", "type": "winch", "winch": "winch", "b": "star", "stop": 2 }
```

- Origin = drum axle; ceiling plate 2 cells above. Driven by any belt/mesh (hamster, motor,
  paddle wheel, pinwheel). Rope speed = 0.45 × belt speed (≈ 0.8 m/s behind a hamster,
  ≈ 0.54 m/s from a motor or full-breeze pinwheel).
- `dir: 1` (default): rope hangs off the drum's left, winds when the drum turns clockwise (the
  way a hamster runs). `dir: -1` mirrors. Ratchet: never unwinds. Stops with `stop` cells left.
- Lifts anything: a pail by its handle, a seesaw by its long arm. Winch ropes burn like ropes;
  `chain: true` prevents that.

## Pail

```json
{ "id": "pail", "type": "pail", "x": 28, "y": 12 }
{ "id": "pulley", "type": "pulley", "x": 30, "y": 32, "big": true }
{ "id": "r", "type": "pulleyRope", "pulley": "pulley", "a": "pail", "b": "star" }
```

- Origin = bottom centre. 3 cells wide inside (a bowling ball fits), 3.8 outside. Empty 0.25 kg.
  Ropes tie on at the handle top, 3.6 cells up.
- Fills under a tap's stream at 0.5 kg/s up to 2.5 kg; fires (trigger) when full.
- Tipped past 70° it spills: the splash puts out / prevents fire, waters pots 2 s, adds 1 kg to
  a pail it lands in. A rising pail tips when its rim catches a fixed part.
- Use `big: true` pulleys (1 m wheel, plate 3 cells above the axle) for pails: on a normal pulley
  the two sides hit each other.
- Star crate (0.15 kg) is lighter than an empty pail: for "heavier wins" use a weight (0.55 kg) as
  the star. Against a weight: marble or rubber ball + pail stays down; steel, bowling, or all four
  light balls lift it.

## Fire (changed in 2.0)

Paper and logs catch where the heat touches them and the fire creeps along them: paper
0.022 m/tick level, logs 0.006; uphill × (1 + 1.6 × slope), downhill slower. Each bit burns for
the part's burn time after the front reaches it; the part is gone once the last bit has burned.
Only the burning stretch lights neighbours. A standing paper strip is a fast upward fuse; a
level one is a slow sideways fuse.

## Flip Flap (one-way gate)

```json
{ "id": "flap", "type": "flipflap", "x": 30, "y": 4, "rot": 0, "dir": 1 }
```
Bin: `{ "part": { "type": "flipflap", "rot": 0, "dir": -1 }, "count": 1 }`

- Origin = hinge pin. `rot` 0/6/12/18 (quarter turns; 0 = board hanging down). `dir: 1` swings
  anticlockwise: at rot 0 things pass going right. `rot: 6, dir: 1` = floor hatch that opens
  upward (balloons up, nothing down); `rot: 6, dir: -1` opens downward.
- Board 3.4 cells long; opens 90°, falls shut by gravity in every orientation. Hung 4 cells above
  a floor it leaves a 0.15 m gap (no marble fits under); a bowling ball fits under the hinge at
  full swing. A marble at ≈ 1 m/s or a rubber ball at ≈ 1.2 m/s pushes through. The hinge bracket
  is solid: keep balls below it. Upright (rot 12) it only lets through things that push it high
  up; rubber balls rolling on the floor bounce off.
- Player: ⟲ ⟳ quarter turns, ⇆ flips which way it opens. Placement rot = rot + 24 when flipped
  from the bin (rot 30 = a quarter turn, flipped): use these values in judge `rots`/`wrong`.

## Pop-Up Spring

```json
{ "id": "spring", "type": "spring", "x": 20, "y": 0, "rot": 0, "coils": 2 }
{ "id": "trap", "type": "spring", "x": 30, "y": 0, "rot": 0, "coils": 1, "startBy": "button" }
```
Bin: `{ "part": { "type": "spring", "rot": 0, "coils": 3 }, "count": 1 }` (one slot per strength
offered; no tap-to-cycle).

- Origin = bottom centre; at rot 0 the plate top is 1 cell up. `rot` in 15° steps −90°…+90°
  (stored 18…23, 0…6): rot 6 faces left (a bumper on the right wall), rot 18 faces right.
- Fires ONCE, the instant a loose thing touches the plate's face (within 60° of its axis), or when
  `startBy` (any Trigger) fires (then touching does nothing; it fires even if empty). Sets the speed
  along its axis to 5 / 6.5 / 8 m/s (1/2/3 coils), keeps the sideways part, clears spin.
- Heights (centre rise, same for marble and bowling ball): 1 coil 1.25 m ≈ 5 cells; 2 coils
  2.11 m ≈ 8.4 cells; 3 coils 3.2 m ≈ 12.8 cells.
- A straight spring keeps a rolling ball's sideways speed, so it arcs on. Plate 2 cells wide: a
  ball centre within ≈ ±0.55 m still fires it. Things dropped a long way onto a 30–45° spring fly
  lower: drop things gently onto tilted springs.
- Player: ⟲ ⟳ tilt 15° (refuses past ±90°).

## Wind-up Mouse

```json
{ "id": "mouse", "type": "mouse", "x": 4, "y": 0, "dir": 1 }
{ "id": "candle", "type": "candle", "x": 4, "y": 1 }
```
Bin: `{ "part": { "type": "mouse", "dir": -1 }, "count": 1 }` (⇆ flips it; placement rot 12 =
flipped from the bin).

- Origin = bottom centre; ≈ 2 × 1.4 cells, 0.53 kg. Its back is 1 cell up: `candle.y = mouse.y + 1`
  rides on it (a candle up to 1 cell above and within 1 cell either side snaps on). The flame,
  heat and rope burning follow it (T4). The editor lets a candle overlap its mouse.
- 1.2 m/s = 4.8 cells/s relative to what it stands on (on a conveyor the speeds add). Runs 8 s
  (≈ 38 cells), then brakes. `busy()` stays true until then.
- Turns round when its nose bumps something fixed, another mouse, or a domino (the bump topples
  the row cleanly; it needs ≈ 0.9 m/s, so start ≥ half a cell away), or when stuck.
- Climbs 15° slopes, not 30°. Can't climb steps: a plank end lying on the floor or a button base
  acts as a wall. A ramp must start flush with the ground (thin 15° ramp of len 16 sits flush at
  y ≈ 1.92). Pushes crates and balls on the flat, not a bowling ball up a slope. Walks off
  edges, lands upright, carries on.
- `mirror()` in tools/gen must flip `dir` for mouse and flap and use (24 − rot) % 24 for spring
  and flap rot.
---

Themed-pack parts (build step 5). Test benches: `SUN_BENCH` (sunbeam kit, warm air, sky lantern)
and `SPLASH_BENCH` (sand timer, tank, water balloon, blast shadow, drum roll) in `src/sim/level.ts`.
New trigger sources: a sand timer (run out) and a sun panel (lit) set `rt.fired`, so `startBy`,
`openBy`, `wakeBy`, `cutBy` and wire `via` lists can name them like any other source.

## Sand Timer

```json
{ "id": "timer", "type": "timer", "x": 30, "y": 0, "secs": 6 }
{ "id": "timer", "type": "timer", "x": 30, "y": 0, "secs": 4, "startBy": "button" }
{ "part": { "type": "timer", "secs": 4 }, "count": 1, "ids": ["timer"] }
{ "id": "spring", "type": "...", "startBy": "timer" }
```

- Origin = bottom centre. 1.5 × 2.5 cells, static (stands where it's put, can't be knocked over).
- Starts when anything hits it at `STRIKE` (0.6 m/s) or more (a crate dropped 1 cell is plenty), or
  when its `startBy` fires. Fires exactly `secs × 60` ticks later ("Time's up! The sand ran out").
- `secs`: 2, 4, 6 or 8. The player changes it with the ⏳ button (one button, cycles 2 → 4 → 6 → 8 →
  2). In a placement (and in `wrong`) `rot` is the number of taps from the bin's setting:
  bin `secs: 4`, `rot: 1` → 6 s, `rot: 3` → 2 s.
- Drawn: sand in the top bulb (more for longer settings), running into the bottom; dots on its foot,
  one per 2 s.
- `busy()` while the sand runs, so tools wait for it.

## Water Balloon

```json
{ "id": "wb", "type": "waterballoon", "x": 31, "y": 20 }
{ "part": { "type": "waterballoon" }, "count": 1 }
```

- Origin = centre, 2 cells across, 0.2 kg; rolls like a rubber ball but hardly bounces.
- Bursts on a pin's point (same test as balloons), on a hit at **6 m/s** or more (a straight drop
  of about 7 cells; landings off a long slide can count, since the slide's speed adds up), or in any
  heat zone (candle, fire, hot spot, a lit lantern).
- The splash: a box 1.5 m wide (6 cells) from 1 cell above the burst point down **12 cells**
  (falling water), for 30 ticks. It soaks burnables in it (they won't burn), waters any pot in it for
  2 s (the sunflower grows about 4.8 cells, up to its `grow`), and adds 1 kg of water to a pail
  whose mouth is in it (only once per pail).
- Ropes tied to it (fixed `ids`) go slack when it bursts.
- Gotchas: a drum makes everything bounce (restitution mixes as the max), so a water balloon dropped
  on a drum bounces and can burst on the way down. A roof over a pot doesn't keep a splash out: the
  splash box ignores solids.

## Filling tank (T5)

```json
{ "id": "water", "type": "water", "x": 42, "y": 0, "w": 12, "h": 1, "fillTo": 10 }
```

- A `water` part with `fillTo` (cells, the depth it fills to; `h` is how deep it starts, 0 = empty).
- Rises 0.4 cells/s (0.1 m/s) while a running tap pours into it: the tap's x is inside the pool,
  the tap is above the water, and its stream lands on the water (or on something floating in it). A
  shelf over the tank stops it.
- Everything floats on the rising surface (ducks, rafts, crates ride up). "The tank is filling up" /
  "The tank is full". It does not fire as a trigger.
- The pool has no walls: put planks either side, as for any water.
- Filling from 1 to 10 cells takes 22.5 s: keep tanks shallow or start them part full.

## Sunbeam kit (Sun Window, Mirror, Sun Panel, Magnifier)

```json
{ "id": "win", "type": "sunwindow", "x": 1, "y": 20, "rot": 0 }
{ "id": "panel", "type": "sunpanel", "x": 40, "y": 0 }
{ "id": "panel2", "type": "sunpanel", "x": 40, "y": 34, "rot": 12, "whenDark": true }
{ "id": "w", "type": "wire", "from": "battery", "to": "motor", "via": ["panel"] }
{ "part": { "type": "mirror", "rot": 0 }, "count": 1 }
{ "part": { "type": "magnifier", "rot": 0 }, "count": 1 }
```

- **Sun Window**: origin = centre, 2 × 2 cells, solid. The beam leaves along `rot` (15° steps:
  0 right, 6 up, 12 left, 18 down) from just outside the frame. Several windows are fine.
- **The beam** is traced every tick (and while building, so it shows and moves as kids turn a
  mirror): Box2D ray casts in id order, square roots only. Any solid thing stops it (shadow):
  planks, crates, balloons, lanterns, the floor. Ropes, wires, water and goals don't.
- **Mirror** (placeable, rotates in 15° steps like a plank): origin = centre, **4 cells long**, thin.
  Its silver face is the top at `rot: 0`; the beam bounces off that side (angle in = angle out, up to
  8 bounces); its wooden back blocks it. So a beam going right is turned **down** by a mirror at
  `rot: 9` (135°) and **up** at `rot: 3`; at `rot: 21` the back faces the beam and it's blocked
  (a good `wrong`). A beam going down is turned LEFT at `rot: 3` and RIGHT at `rot: 21` (checked by tracing).
  The mirror reflects a little in front of its middle (it's 0.05 m thick): a 45° mirror at x sends
  the beam down at about x − 0.3 cells.
- **Sun Panel** (fixed): origin = middle of its back, **4 cells wide**, face = the top at `rot: 0`
  (`rot: 12` = on the ceiling, facing down). Lit while the beam reaches its face. Lit = a closed
  switch in any wire's `via` (switches off again when the beam is blocked), and a trigger the first
  time it's lit ("The sun panel lit up!"). `whenDark: true` turns it round: closed and fired while
  it is NOT lit (shadow puzzles: a balloon drifting into the beam switches a magnet off… use `via`,
  since a trigger latches).
- **Magnifier** (placeable, rotates in 15° steps; only the lens turns, the stand stays upright):
  origin = bottom centre of the stand, about 3 cells tall, lens middle 2.1 cells up. The whole
  magnifier is see-through to the beam. A beam passing within 0.36 m (1.4 cells) of the lens's
  middle and within 30° (2 steps) of its axis (`rot`: 0 = level, so a level beam; 6 = upright, for
  a beam going down) is focused to a **hot spot 4 cells beyond the lens**, or on the first surface
  up to 5.6 cells beyond it (a surface closer than 4 cells gets the spot too). Outside 30° it passes
  through unfocused (the `wrong` for "must rotate").
- The hot spot is a heat zone 0.3 m across (like a candle's) once it has stayed put for 30 ticks:
  it lights paper, logs, wood blocks, planes, ropes, rocket fuses and kegs, warms lanterns and bursts
  water balloons. "The magnifier made a hot spot!". Drawn as a dotted circle while building.
- Gotchas: diagonal nudges of a 45° mirror shift the reflected beam 2 cells (that's why panels are
  4 cells wide); put a lens 3–4 cells from what it should light, so one-cell nudges either way
  still work. A paper strip across the beam is a good "blind" that a lens burns away.

## Sky Lantern

```json
{ "id": "lantern", "type": "lantern", "x": 10, "y": 5 }
{ "part": { "type": "lantern" }, "count": 1, "ids": ["lantern"] }
{ "id": "tie", "type": "rope", "a": "lantern", "b": "marble" }
```

- Origin = centre, 1.5 × 2 cells, about 50 g, never tips (rotation locked), slippery.
- Warmth: +1 per tick while it overlaps heat (a candle's heat zone, anything burning, a hot spot, or
  warm air above a flame), −1 otherwise. At 120 (2 s of heat) it fills: "Up, up and away!". It then
  rises for **10 s** (about 2 m/s straight up; along a 30° slanted ceiling about 0.5 m/s), hovers
  2 s, cools ("The lantern cooled down") and drifts down at 0.8 m/s. It can fill again.
- Put it on top of a candle (it rests on the wax) or anywhere up to about 6 cells above one. A burning
  log under it keeps it warm long enough; burning paper flares out too soon (16.7).
- While rising and hovering it carries a little flame: a heat zone round the lantern (1 cell each
  side, 1.2 cells above, 1 cell below) that lights fuses, ropes, rockets and paper it rises into or
  past. A rocket on a shelf whose edge the lantern rises past gets lit.
- It lifts about 0.12 kg on a rope (tie point = the bottom of the lantern): a marble (slowly) or a
  duck, not a crate or a rubber ball. A lantern's own string is fire-safe (doesn't burn even over
  the candle).
- Tears on a pin ("Rip!"): gone, ropes slack.
- Gotchas: a slanted ceiling must reach a cell or more past the lantern on its low side, or the
  lantern can wedge against the plank's end. `busy()` while it warms or is aloft.

## Warm air (T6)

- A column of rising air above every candle flame and every burning stretch (paper, log, wood
  block, plane): 1.5 m tall, 0.8 m wide at the flame, widening as it rises (to 1.6 m). Solids above
  the flame block it. One place computes a candle's flame point: `Sim.candleFlame(rt)`.
- Only light things feel it: **pinwheels** (it spins them: up to 12 rad/s right over the flame,
  weaker higher up; enough to turn a winch), **lanterns** (it warms them), **leaves** (pushed up
  0.25 N per metre of width: they hover and fall slowly) and **paper planes** (1.5 m/s of rising
  air, like a weak vent).
- A pinwheel standing on the floor 3 cells from a candle (closest they fit) spins well; 4 cells
  away it doesn't.

## Blast shadow

- A keg's blast skips any **block** (breaking or pushing) when the straight line from the keg to the
  block's middle crosses a stone block. Kegs, balls and other loose things are not shielded.
- A crystal on a plank shelf 5 cells from a keg is barely pushed anyway (the push fades to nothing
  at 5.6 cells); shielding matters most for dirt, sand and wood blocks that would break.

## Tunes with repeats

```json
{ "id": "tune", "type": "tune", "x": 0, "y": 0, "notes": ["drum", "drum", "drum"] }
```

- An id may repeat. Each hit counts once, and hits of the same note count only 10 or more ticks
  apart (one bounce = one hit). Ordered tunes work too (`["bell", "drum", "bell"]`).
- The tune card fills one bubble per hit.
- Gotcha (12.8): a bowling ball bounces on a drum almost as well as a rubber ball (the skin's
  restitution wins; so does anything else), so it is NOT a working decoy for a drum roll: pick a
  decoy that can't reach the drum at all.
