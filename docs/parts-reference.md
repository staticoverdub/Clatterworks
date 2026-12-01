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
