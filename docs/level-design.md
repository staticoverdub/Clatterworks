# Clatterworks: level redesign

A plan to replace the current 319 puzzles (about 290 of which are "place one part of one type",
built from 1 to 7 room generators per set, each repeated 4 to 13 times) with 171 distinct
puzzle concepts in the 17 sets of `SETS`, at most 3 versions each, for about 313 puzzles.
113 of the concepts are new; the rest are kept families, trimmed to 1 or 2 versions and
given a second placed part (section 1.6).

How to read the concept entries:

- **D1 to D5** is difficulty. **×n** is how many versions to generate (never more than 3).
- **Chain** is the order of cause and effect in the solved run.
- **Fixed** is what is already in the room. **Bin** is what the player is given. **Place** is
  what a correct solution uses. Anything in the bin that is not in "Place" is a **decoy**.
- **Rotate / flip** notes say when the bin copy starts in the wrong orientation on purpose.
- **Lesson** is the win-card text. **Quiz** follows the code's convention: the first answer is
  the correct one (the game shuffles the buttons).
- Coordinates are cells (64 × 36 room, y up, 1 cell = 0.25 m). "Left wall" means x≈0. Unless a
  concept says otherwise, the start is on the left, the goal on the right, and every family may
  be mirrored (`mirror(c)`) for a cheap extra difference.
- New parts are in **bold** the first time a set uses them, and are specified in section 3.
  Small engine changes ("T1" to "T9") are listed in section 1.5.

---

## 1. Principles

### 1.1 What makes two puzzles different

Two puzzles are different when they have a different **chain** (the order in which things
cause each other) **and** a different **insight** (the thought the player has to have).
Moving a wall, changing a gap width or mirroring the room changes neither. Those are
*variation knobs*, and they make version 2 of a concept feel fresh, but they never make a new
concept. The test for a new concept: can you say its aha in one sentence that does not apply
to any other concept in the game? "Put the candle under the paper" fails that test the second
time it appears.

Good insight types to rotate through:

1. **Where** something goes (aim, landing spot). Use sparingly: it is the default insight and
   the cause of the current sameness.
2. **Which** part to use (mass, bounce, float, conduct, burn time). Decoys make this work.
3. **Which way** (flip a fan, a seesaw, a one-way flap, a mouse; rotate a spring or mirror).
4. **When** (a sand timer, a slow log against fast paper, a long route against a short one).
5. **Using a part in a surprising way** (a mouse as a delivery truck, a pail as a weight, a
   sunflower as a bridge, a bell as a doorbell, a stopped cart flinging its load).
6. **Two goals at once**, where one action has to serve both, or two parts must share a job.
7. **Stopping** something rather than starting it (water saves the rope, a flap traps a ball,
   a headwind brakes a ball, a stone block shields a crystal).

### 1.2 How difficulty ramps

| Lever | D1 | D2 | D3 | D4 | D5 |
|---|---|---|---|---|---|
| Parts to place | 1 | 2 | 2–3 | 3 | 3–4 |
| Part types to place | 1 | 1–2 | 2 | 2–3 | 3+ |
| Decoys in the bin | 0 | 0–1 | 1 | 1–2 | 2–3 |
| Must rotate or flip | no | sometimes | often | yes | yes, and it isn't obvious which |
| Timing matters | no | no | a little | yes | yes |
| Surprising use | no | no | sometimes | yes | yes |
| Links in the chain | 2–3 | 3–4 | 4–5 | 5–6 | 6–8 |

Rules of thumb:

- Single-part puzzles appear only as the first one or two concepts of an early set, or to
  introduce a brand new part. Everything else places 2 to 4 parts.
- A set's first puzzle introduces its new part alone; the second pairs it with something
  familiar; by the middle of the set the new part is used in an unexpected way; the set ends
  with one or two "grand" chains using it with parts from at least two earlier sets.
- Never more than one new idea per puzzle. If a puzzle needs a flip *and* a timer *and* a decoy,
  the player must already have met each of them separately.
- For 6 to 10 year olds, "hard" must mean "needs a good idea", never "needs a steady finger".
  Every solution must pass the judge's nudge test (most one-cell nudges still solve).

### 1.3 How the sets build

```
Workshop ─ Hamster House ─ Up and Away ─ Boing Boing ─ Tip and Toss ─ Domino Alley ─ Balloon Sky ─ Breezy Workshop ─ Grand Machines ─ Brain Busters
 ramps      wheels,belts    buttons,ropes   bounce,       levers         dominoes,      float,pins    air              mixing +          decoys, flips,
 Flip Flap  Winch           Flap Door,Pail  Pop-Up Spring                Wind-up Mouse                                Sand Timer        timing
                                                                                       ┌─ Splash Lab (Water Balloon, pail filling, rising tanks)
                                                                                       ├─ Music Room (strikes as triggers)
                    themed packs (any order, open after Grand Machines) ───────────────┼─ Spark Factory (Sunbeam kit)
                                                                                       ├─ Wild Garden
                                                                                       ├─ Windy Hill
                                                                                       └─ Hot Stuff (Sky Lantern, Magnifier) ── Block Quarry
```

- Each core set introduces at most two new parts, and from Tip and Toss on, every set's
  second half reuses at least two parts from earlier sets.
- Themed packs can be played in any order, so a pack's first two-thirds use only core parts
  and its own parts. Its last third has **crossover** concepts that borrow a sibling pack's
  part (a tap in Hot Stuff, a candle in Wild Garden). A crossover's goal text always says what
  the borrowed part does ("The tap pours water. Wet paper won't burn!"), so a child who hasn't
  played that pack can still solve it. Block Quarry opens after Hot Stuff, so it can use fire
  freely.

### 1.4 Notes for the generator and judge

- Multi-piece concepts: always give a `hint` (the intended spot) for every piece, and use
  `sample` only as a fallback. The judge's "every piece is needed" check is the guard that
  keeps the designed chain honest.
- Decoys are bin slots that are not in `search`. Where the lesson *is* the choice (log against
  paper, steel against marble, short against long timer), add a `wrongSwap` so the judge proves
  the decoy fails in the same spot.
- "Must flip" or "must rotate": put the bin template in the wrong orientation (fan `dir` the
  wrong way, spring at rot 0 when it needs rot 3, flap facing the wrong way), and list only the
  correct rotation in the search `rots`, plus the wrong one in `wrong`.
- Timing concepts: make the "too early" and "too late" outcomes miss by a wide margin (at least
  1 second). Timing must come from the choice of part (which timer, which fuel, which route),
  never from the exact cell a part sits in.
- Two-goal concepts use two `goal` parts (the sim already needs every goal met).
- Keep `maxRandom` at 0.15 or lower for D3 and up. Multi-piece puzzles are naturally hard to hit
  by chance.

### 1.5 Small engine changes (not new parts)

| # | Change | Why |
|---|---|---|
| T1 | **Any trigger can start anything.** `startBy`, `cutBy`, `wakeBy` and the new `openBy` accept any *trigger source*: a button (pressed), a bowl (occupied), a bell, drum or bar (struck at ≥ `STRIKE`), a bulb (lit), a Sun Panel (lit), a Sand Timer (run out), a Pail (full). Keep it data-only: the source exposes a `fired` flag that latches. | Turns the themed parts into machine parts: a bell can be a doorbell, a bulb can open a door. |
| T2 | **Placeable buttons.** Allow `button` in the bin with fixed `ids`, like the bowl. Links already refer to it by id. | "Where should the switch go?" becomes a puzzle. |
| T3 | **Rope-held doors.** A Flap Door may be held shut by a rope (`heldBy: ropeId`) instead of a trigger; it swings open when that rope is cut or burned. Mounted upright, it is a drawbridge. | Fire opens doors. |
| T4 | **A candle's flame follows its body.** Today `burn()` uses the candle's def position; use its body position so a candle can ride a mouse, cart or raft. Candles stay static unless placed on something that moves (give them a body that sleeps until pushed). | Moving fire. |
| T5 | **Tanks fill.** A `water` part with `fillTo` (cells) rises at 0.4 cells/s while a running tap pours into it, until it reaches `fillTo`. | Ducks and rafts can rise to high goals. |
| T6 | **Warm air.** A candle (and anything burning) makes a weak rising air column 1.5 m tall and 0.3 m wide (`VENT`-like, push 0.25, rise 1.5 m/s). Only pinwheels, Sky Lanterns, leaves and paper planes feel it. | Hot air turns pinwheels and fills lanterns, as in real life. |
| T7 | **Heavy plate.** `button` with `heavy: true` only presses under ≥ 2 kg (a bowling ball, a boulder, a full pail, two crates). Drawn as an iron plate. | Mass sorting without a new part. |
| T8 | **AND triggers.** `openBy`/`startBy` may be a list; all must have fired. | "Press both buttons" puzzles. |
| T9 | **Chains don't burn** (exists: `rope.chain`). Use it as a visible decoy: iron chain next to rope. | "Which one burns?" |

### 1.6 The plus-one rule for kept families

Many existing families are good first puzzles but place only one part. Two rules fix that
without throwing them away:

1. **Single-part puzzles are allowed only** for the hand-made puzzles, the first two concepts of
   each set, and the concept that introduces a new part.
2. **Version 2 and 3 of every single-part concept add one part** (the "plus-one"). Kept families
   that are *not* among their set's first two concepts use the plus-one in every version.

| Kept family (concept) | Plus-one part, and what it does |
|---|---|
| `wall-hop` (1.6) | a crate stopper on the landing shelf (the ball overshoots without it) |
| `snack-time` (2.4) | a bowl (version 2 already) |
| `cut-loose` (3.4) | a crate the ball rolls into, which then drops onto the button |
| `boing` (4.1) | a second plank (two bounces) |
| `toss` (5.1) | the seesaw itself is placed (and flipped) |
| `topple` (6.1) | the domino row is placed too |
| `float` (7.1) | a second plank |
| `release` (7.2) | a second balloon tied to the star (one can't lift it) |
| `breeze` (8.1) | a plank the ball must land on |
| `gust` (8.2) | a slanted ceiling plank to steer the freed balloon |
| `sink-or-float` (11.1) | a plank that routes the chosen ball into the tank |
| `float-free` (11.2) | a plank (the ball must cross a gap to reach the button) |
| `raft-bridge` (11.3) | a launch plank (the ball starts too slow to cross) |
| `duck-race` (11.5) | a second fan (a bend in the channel) |
| `ding` (12.1) | the bell is placed too (choose the note shown on the card) |
| `boom-ding` (12.2) | a plank to route the ball onto the drum |
| `toss-ding` (12.6) | the seesaw is placed too |
| `light-it` (13.1) | choose the steel ball (decoys: marble, rubber) |
| `conductor` (13.2) | a plank to route the chosen ball |
| `motor-run` (13.3) | a plank, and the motor is placed |
| `magnet-grab` (13.4) | a plank (the ball must be slowed first, or it flies past) |
| `series` (13.5) | already two balls: add a Flip Flap so ball 1 can't roll back out |
| `mushroom-hop` (14.1) | a plank to route the ball onto the mushroom |
| `leaf-drift` (14.2) | a fan to blow the leaf sideways on its way down |
| `apple-drop` (14.3) | a plank that catches the apple into the basket |
| `grow-up` (14.4) | a plank routing the ball onto the tap's button |
| `bounce-bonk` (14.5) | a second mushroom |
| `take-off` (15.1) | a launch-lip plank on the shelf end |
| `hangar` (15.2) | a vent (the hangar is higher than the glide) |
| `updraft` (15.3) | a fan to launch the plane into the vent's column |
| `sail-away` (15.4) | a plank bridge on the track |
| `wind-power` (15.5) | the pinwheel is placed too |
| `paper-trap` (16.1) | a plank that funnels the dropped ball into the goal |
| `fire-relay` (16.2) | the candle is placed too |
| `rocket-ding` (16.3) | the bell is placed too (choose the note) |
| `blast-wall` (17.1) | the candle is placed too |
| `sand-drop` (17.3) | a plank routing the falling sand onto the button |
| `cart-run` (17.4) | a stone block as the cart's end stop |
| `chain-blast` (17.5) | the candle is placed too |
| `block-stop` (17.6) | a plank routing the ball onto the ledge |

The result: about 40 of the ~313 puzzles (about 13%) place one part, against about 290 of 319
(91%) today. Most of the rest place two parts, usually of two types, and about 60 (a fifth)
place three or more parts or include decoys.

---

## 2. The sets

### 2.1 The Workshop (ramps and balls)

**Role:** learn to drag, tilt and press Go. Gravity, ramps, bounce, mass, momentum. Introduces
the **Flip Flap** (a one-way gate) at the end, so the first "which way?" puzzle comes early.
The five hand-made puzzles stay; `wall-hop` drops from 7 copies to 2.

#### 1.1 Roll Away (keep, hand-made) — D1 · ×1
- **Chain:** bowling ball falls → lands on plank → rolls right → into the goal on the floor.
- **Fixed:** ball top-left, floor goal right. **Bin → place:** 1 plank.
- **Aha:** a ramp turns falling into rolling sideways.
- **Lesson / quiz:** keep the existing ones.

#### 1.2 Zig Zag (keep) — D1 · ×1
- Two planks under a roof shelf. Keep as is, existing lesson and quiz.

#### 1.3 Bounce House (keep) — D1 · ×1
- One plank tilted so a rubber ball bounces over a wall. Keep.

#### 1.4 Mind the Gap (keep) — D2 · ×1
- One plank as a bridge, so the bowling ball keeps its speed and hits the star off a shelf. Keep.

#### 1.5 Pick a Ball (keep) — D2 · ×1
- Three balls, only the bowling ball pushes the star off. Keep.

#### 1.6 Wall Hop (existing family, trimmed) — D2 · ×2
- **Chain:** ball rolls down a fixed slide → off the end of the player's launch plank → over a wall → into goal.
- **Bin → place:** 1 plank, which must be tilted *upward* at the end (rot 2–3), not downward.
- **Aha:** a ramp that points up throws the ball.
- **Knobs:** wall height 6–10; wall distance 12–20; slide side.
- **Lesson – Launch:** A ramp that tips upward at the end throws the ball into the air. The faster it goes, the farther it flies.
  **Quiz:** What makes the ball fly farther? — **Going faster** / Being painted / Going slower

#### 1.7 Kiss Shot — D2 · ×2 · 2 parts, 1 type
- **Chain:** bowling ball rolls down a slide → player's plank 1 bridges it onto a middle shelf → it hits a marble resting at the shelf's edge → the marble shoots off and arcs → off player's plank 2 (a steep deflector) → down into a cup on the floor (goal targets the marble only). The bowling ball stops dead at the shelf edge (heavy, low restitution).
- **Fixed:** bowling ball on a high slide (left), middle shelf (x 24–40, y 12) with a marble on its right edge, cup (two short walls) on the floor at x 52–58, a tall back wall at x 62.
- **Bin → place:** 2 planks (len 10 and len 6).
- **Aha:** you can move a ball by hitting it with another ball; the hitter stops, the hit ball goes.
- **Knobs:** shelf height 10–16; cup position (under the shelf edge, or far right); marble against rubber target ball (a rubber ball bounces out of the cup unless the deflector is steeper).
- **Lesson – Passing the push:** When the big ball hit the little ball, it gave its push away. The big ball stopped, and the little ball zoomed off with the push.
  **Quiz:** After the hit, what did the big ball do? — **Stopped** / Flew away / Got bigger

#### 1.8 Catch Both — D2 · ×2 · 2 parts, 1 type
- **Chain:** a rubber ball (top-left) and a bowling ball (top-right) fall at the same time → the player builds a V of two planks → both roll to its bottom → into one basket (two goals, same zone, one per ball).
- **Fixed:** two balls high on opposite sides, a basket in the middle of the floor, a low shelf in the way on one side so a single plank can't catch both.
- **Bin → place:** 2 planks of equal length; one must tilt left, one right.
- **Aha:** two ramps leaning together make a funnel that catches from both sides.
- **Knobs:** basket x 24–40; balls' x spread; obstacle shelf side.
- **Lesson – Funnel:** Two ramps leaning together make a funnel. Whatever lands on either side rolls down to the same place in the middle.
  **Quiz:** Where does a funnel send things? — **To the middle** / Up in the air / Out the sides

#### 1.9 Higher Than You Started? — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player places the ball itself → it falls onto their plank → rolls down → across the floor → up a fixed ramp → over its lip → onto a high ledge with the goal.
- **Fixed:** a curved-up ramp ending at a ledge (y 12–16). A low ceiling over the left half so the ball can't be placed high there.
- **Bin → place:** 1 rubber ball, 1 plank. The ball must start *higher* than the ledge (only possible in the right-hand space), and the plank carries it left and down to the start of the run.
- **Aha:** a ball can't roll up higher than where it started, so start it high.
- **Knobs:** ledge height; where the high-ceiling region is; rubber or bowling ball (bowling loses less on the bumps).
- **Lesson – Energy:** A rolling ball can never climb higher than where it started. Starting high gives it the energy to roll up high.
  **Quiz:** Can a rolling ball climb higher than where it started? — **No** / Yes, always / Only on Tuesdays

#### 1.10 One Way Only (introduces Flip Flap) — D2 · ×2 · 1 part
- **Chain:** rubber ball rolls down a slide → through the Flip Flap, which swings open → bounces off the right wall → comes back → the flap is shut that way, so it stays in the pocket (goal).
- **Fixed:** slide, a pocket between x 50 and the right wall, floor gap where the flap's hinge goes (marked by a hanger bracket at the top of the pocket mouth).
- **Bin → place:** 1 **Flip Flap**, given facing the wrong way: it must be flipped.
- **Aha:** a door that only opens one way lets things in but not out.
- **Knobs:** pocket width 6–12; ball speed (slide height); flap mounted on the floor (opens upward) or hung from above.
- **Lesson – One-way gate:** The flap swings open when pushed from one side, but its stop won't let it swing the other way. Things get in, but they can't get out!
  **Quiz:** Which way can things pass the flap? — **Only one way** / Both ways / No way at all

#### 1.11 Ball Sorter — D3 · ×2 · 2 parts, 1 type, 1 decoy
- **Chain:** a bowling ball starts high on a long chute and a marble starts low on the same chute, so the bowling ball is going much faster when both reach the end → the player's launch lip sends both off the same edge → the fast bowling ball flies over a gap onto a far ledge, where the player's backstop stops it rolling off → the slow marble just drops into the near bin under the edge. Two goals: marble in the near bin, bowling ball on the far ledge.
- **Fixed:** chute top-left (bowling ball at its top; marble on a short, gentle stub of chute just above the end, so it arrives slowly), near bin under the chute end (x 28–34), far ledge (x 42–56, y 4) with no back wall.
- **Bin → place:** 2 planks: a short launch lip at the chute end (tilted up 1–2 steps), and a backstop standing on the far ledge's right end. **Decoy:** a Flip Flap (it looks like a sorter, but either ball can push it open).
- **Aha:** fast things fly farther off the same edge; slow things drop close.
- **Knobs:** gap width 6–12; far ledge height; rubber ball instead of marble (then the near bin needs a lid, which is fixed).
- **Lesson – Speed and distance:** Both balls left the same edge, but the faster ball flew much farther before gravity pulled it down.
  **Quiz:** Off the same edge, which ball lands farther away? — **The faster one** / The slower one / They land together

### 2.2 Hamster House (wheels, belts, gears)

**Role:** machines that *keep going* once started. Triggers, belts, gears turning opposite ways.
Introduces the **Winch** (a belt-driven drum that winds a rope in), so the hamster can lift
things, not only carry them. The three hand-made puzzles stay; `snack-time` drops from 6 to 2.

#### 2.1 Wake Up, Hamster! (keep) — D1 · ×1
#### 2.2 Snack Slide (keep) — D1 · ×1
#### 2.3 Hamster Express (keep) — D2 · ×1
- Keep all three with their existing lessons and quizzes.

#### 2.4 Snack Time (existing family, trimmed) — D1 · ×2
- **Chain:** ball → player's ramp → bowl → hamster wakes → conveyor carries the star off.
- **Bin → place:** 1 plank (version 1); 1 plank + 1 bowl (version 2, D2).
- **Knobs:** ball start; bowl fixed or placed; conveyor length.
- **Lesson – Trigger:** keep the existing "tiny trigger" lesson. **Quiz:** A small push that starts something bigger is called a… — **Trigger** / Pulley / Belt

#### 2.5 Hamster Lift (introduces Winch) — D1 · ×2 · 1 part
- **Chain:** marble drops from a hopper → lands in the player's bowl → hamster wakes → belt turns the **Winch** at the ceiling → its rope winds in → the star crate on the floor rises into a goal high on the wall.
- **Fixed:** hopper with a marble (top), hamster on a shelf, winch with its rope tied to the star crate, high goal around the winch's stopping point.
- **Bin → place:** 1 bowl, under the hopper's drop (the drop is deflected by a fixed slanted shelf, so it isn't straight down).
- **Aha:** a spinning wheel can pull a rope in, and a rope pulled in lifts things.
- **Knobs:** which side the hopper's shelf throws the marble; star size (crate or weight); winch height.
- **Lesson – Winch:** A winch is a drum that winds up a rope. Each turn pulls in a bit more rope, and whatever is tied on goes up.
  **Quiz:** What does a winch do with its rope? — **Winds it up** / Cuts it / Ties a bow

#### 2.6 Back and Forth — D2 · ×2 · 2 parts, 2 types
- **Chain:** ball → player's bowl → hamster wakes → top conveyor moves right, carrying the star crate → crate drops off its end → player's plank chute guides it onto the lower conveyor, which is meshed by a gear and so moves *left* → crate travels back under everything → drops into the goal on the far left.
- **Fixed:** hamster, top conveyor (belted), lower conveyor joined to the top one by a `mesh` gear pair, goal bottom-left, ball top-left with a fixed slide.
- **Bin → place:** 1 bowl (at the slide's landing), 1 plank (a steep chute between the conveyors so the crate doesn't topple off).
- **Aha:** meshed gears turn opposite ways, so the second belt runs backwards.
- **Knobs:** conveyor lengths and overlap; goal left or right (mirror); star crate or rubber ball as cargo (a ball needs a fixed lip on the lower conveyor).
- **Lesson – Gears:** When two gears touch, their teeth push each other, so one turns one way and the other turns the opposite way.
  **Quiz:** Two touching gears turn… — **Opposite ways** / The same way / Not at all

#### 2.7 Raise the Gate — D2 · ×2 · 2 parts, 2 types
- **Chain:** rubber ball → player's plank → bowl → hamster wakes → winch lifts a heavy weight that hangs as a gate across a lane → a bowling ball that was leaning against the gate on a gentle slope rolls under it → into the goal.
- **Fixed:** hamster, winch with its rope to the gate weight, the sloped lane with the bowling ball resting against the gate, goal at the lane's end.
- **Bin → place:** 1 bowl, 1 plank.
- **Aha:** the hamster's job isn't to move the star; it moves what's in the star's way.
- **Knobs:** lane on a high shelf or the floor; two gates in a row both on one winch rope (version 3, D3); where the ball starts.
- **Lesson – Clear the way:** The bowling ball wanted to roll all along, because the slope pulled it. Lifting the gate didn't push it; it just let gravity do the work.
  **Quiz:** What made the bowling ball roll once the gate lifted? — **Gravity on the slope** / The hamster pushed it / Magic

#### 2.8 Bounce Snack — D2 · ×2 · 2 parts, 2 types
- **Chain:** rubber ball falls → bounces off the player's tilted plank → arcs over a low wall → into the player's bowl → hamster wakes → conveyor delivers the star.
- **Fixed:** wall between the drop and the hamster area, hamster, conveyor, star.
- **Bin → place:** 1 plank, 1 bowl. The bowl must go where the bounce lands, which the child has to watch first.
- **Aha:** place the ramp, press Go, watch where it lands, then put the bowl there.
- **Knobs:** wall height; drop height; bowl area on a shelf or on the floor.
- **Lesson – Watch and learn:** Engineers try things, watch what happens, and change one thing at a time. Watching where the ball landed told you where the bowl should go.
  **Quiz:** What's a good way to find where the ball lands? — **Try it and watch** / Close your eyes / Ask the hamster

#### 2.9 Two Hamsters — D3 · ×2 · 3 parts, 2 types
- **Chain:** marble → bowl A → hamster A runs conveyor A → conveyor A carries a rubber ball off its end → ball drops into bowl B → hamster B wakes → hamster B's winch lifts the star.
- **Fixed:** both hamsters (wakeBy bowlA, bowlB), conveyor A with the rubber ball on it, winch and star, marble on a fixed slide.
- **Bin → place:** 2 bowls (ids bowlA, bowlB) and 1 plank (to steer the rubber ball, which overshoots without it).
- **Aha:** one machine's job can be to start another machine.
- **Knobs:** order on screen (A left/B right or stacked); B drives a conveyor instead of a winch; plank needed at the first or second stage.
- **Lesson – Relay:** Hamster A's job was to wake up hamster B. Big machines are made of small machines passing the job along, like runners in a relay race.
  **Quiz:** What did hamster A's machine do? — **Woke up hamster B** / Lifted the star / Ate all the snacks

#### 2.10 Lift and Roll — D3 · ×2 · 2 parts, 2 types
- **Chain:** ball → bowl → hamster → winch pulls up the long end of a seesaw (pivot near its left end), which starts tipped down 15° with a bowling ball resting against its end lip → as the winch lifts that end to +15°, the slope reverses → the bowling ball rolls back over the pivot → off the short end → into the goal.
- **Fixed:** hamster, winch (rope tied to the seesaw's long end), the seesaw (len 16, pivot 3), bowling ball against its lip, goal below and beyond the short end.
- **Bin → place:** 1 bowl, 1 plank (catching the bowling ball as it rolls off and turning it into the goal).
- **Aha:** lifting one end of a board turns it into a ramp.
- **Knobs:** which end is lifted; goal on the near or far side; ball type.
- **Lesson – Tilt:** Lifting one end of the board made it slope. Things on a slope roll downhill, so the ball rolled toward the low end.
  **Quiz:** Which way does a ball roll on a slope? — **Downhill** / Uphill / It stays still

### 2.3 Up and Away (buttons, ropes, pulleys)

**Role:** pulls and switches. Ropes only pull, scissors cut, pulleys turn a pull around, heavier
wins. Introduces the **Flap Door** (a trapdoor opened by a trigger) and the **Pail** (a bucket
that hangs on a rope and carries what you drop in). The three hand-made puzzles stay;
`cut-loose` drops from 6 to 2.

#### 3.1 Snip! (keep) — D1 · ×1
#### 3.2 Up We Go (keep) — D1 · ×1
#### 3.3 The Big Machine (keep) — D3 · ×1
- Keep, with existing lessons and quizzes.

#### 3.4 Cut Loose (existing, trimmed) — D1 · ×2
- **Bin → place:** version 1: 1 plank; version 2: 1 plank + 1 crate (the crate presses the button, the plank steers the ball into the crate).
- **Lesson – Tension:** keep. **Quiz:** What can a rope do? — **Only pull** / Only push / Push and pull

#### 3.5 Open Sesame (introduces Flap Door) — D1 · ×2 · 1 part
- **Chain:** bowling ball rolls down → player's plank steers it onto a button → the **Flap Door** under the star ball swings open → star drops into the goal below.
- **Fixed:** ball and slide, button, a high shelf whose middle is a Flap Door (openBy: button) with the star sitting on it, goal below.
- **Bin → place:** 1 plank.
- **Aha:** a button can open a door far away.
- **Knobs:** door hinge left or right (the star rolls the way it opens); button on floor or shelf; star is a ball or a crate.
- **Lesson – Trapdoor:** A trapdoor is a floor that can swing open. When nothing holds it up, gravity swings it down, and whatever was on top falls through.
  **Quiz:** What swung the trapdoor open? — **Gravity** / The wind / A hamster

#### 3.6 Heavier Wins (introduces Pail) — D2 · ×2 · 2 parts, 2 types, 2 decoys
- **Chain:** the player's chosen ball drops from a hook-shelf → the player's plank funnels it into the **Pail** → the pail gets heavier than the star crate on the other side of the pulley → pail sinks, star rises into a high goal.
- **Fixed:** pulley at the ceiling, pail on one side (a ledge stops it swinging), star crate on the other, high goal. A drop shelf over a fixed slanted roof, so a ball can't fall straight into the pail.
- **Bin → place:** 1 bowling ball + 1 plank. **Decoys:** marble, rubber ball (both too light: `wrongSwap`).
- **Aha:** on a pulley the heavier side goes down, so make the pail heavier than the star.
- **Knobs:** star mass (crate or weight); version 3 (D3): bin has 3 marbles + 1 rubber ball and no bowling ball, so the child must use *all* of them (and 2 planks).
- **Lesson – Heavier wins:** A pulley is like a tug of war between its two sides. The heavier side pulls down, and that lifts the lighter side up.
  **Quiz:** On a pulley, which side goes down? — **The heavier side** / The lighter side / The left side

#### 3.7 Two Ropes — D2 · ×2 · 2 parts, 1 type
- **Chain:** ball 1 → button A → rope A snips (star swings but still hangs from rope B) → ball 2 → button B → rope B snips → star drops into the goal.
- **Fixed:** star hanging from two ropes (cutBy A, cutBy B) from two hooks, two buttons in different places, two balls on different shelves. If only rope A is cut, the star swings and hangs off-centre.
- **Bin → place:** 2 planks (one route per ball).
- **Aha:** a thing held by two ropes needs both cut.
- **Knobs:** ropes of different lengths (the swing); buttons on the same side or opposite sides; version 3 (D3): one ball must press both buttons in turn (they lie in a row), and the player only gets 1 plank and 1 Flip Flap to keep the ball rolling the right way.
- **Lesson – Sharing the load:** Two ropes were sharing the star's weight. Cutting one wasn't enough; the other rope held it all by itself.
  **Quiz:** The star hung on two ropes. How many had to be cut? — **Both** / One / None

#### 3.8 Double Click — D3 · ×2 · 2 parts, 2 types
- **Chain:** player's crate drops on button 1 → Flap Door 1 opens under a bowling ball → it falls onto a fixed slide → player's plank steers it onto button 2 → button 2 snips the tether on the counterweight → pulley lifts the star.
- **Fixed:** button 1, door 1 with the bowling ball, slide, button 2, tether, pulley, star, goal high.
- **Bin → place:** 1 crate, 1 plank.
- **Aha:** a button can start a second button.
- **Knobs:** door 1 hinge side; button 2 on a ledge (needs a bridge instead of a steer).
- **Lesson – Switch:** A button is a switch: a small press that turns something else on. One switch can set off the next switch, and the next.
  **Quiz:** What is a button? — **A switch** / A wheel / A rope

#### 3.9 Pail Elevator — D3 · ×2 · 2 parts, 2 types
- **Chain:** the star (a rubber ball) sits in a pail on the floor; the pail is on a pulley with a heavy weight tied down by a tether → the player's plank steers a ball onto the button → tether snips → the weight drops → the pail rises with the star in it → at the top, the pail's rim catches on a fixed peg and tips → the star rolls out onto a high shelf → along the player's second plank into the goal.
- **Fixed:** pail with star, pulley, weight and tether, button, tipping peg near the ceiling (the Pail spec tips when its rim meets a fixed part while rising), high shelf, goal.
- **Bin → place:** 2 planks (one at the bottom, one at the top).
- **Aha:** a pail can be an elevator for the star, and tipping a bucket pours it out.
- **Knobs:** high shelf side; peg side (decides which way it pours); star is a marble (needs a narrow chute) or a rubber ball.
- **Lesson – Elevator:** An elevator is a box on a rope, lifted by a weight going down the other side. Real lifts in buildings use a heavy counterweight just like this.
  **Quiz:** What went down to lift the pail? — **A heavy weight** / A balloon / A feather

### 2.4 Boing Boing (bounce)

**Role:** bounce and stored energy. Angle in equals angle out, soft things soak up bounce,
springs store a push for later. Introduces the **Pop-Up Spring** (a loaded launcher that fires
when something lands on it or a trigger fires, at a fixed speed, aimed by rotating it).
The 13-copy `boing` family drops to 2.

#### 4.1 Boing (existing, trimmed) — D1 · ×2 · 1 part
- Rubber ball bounces off one tilted plank over a wall. Keep the existing lesson.
- **Quiz:** Why did the rubber ball bounce so high? — **It squashed like a spring** / It was very heavy / It was painted red

#### 4.2 Pop Up (introduces Pop-Up Spring) — D1 · ×2 · 1 part
- **Chain:** bowling ball rolls along a shelf → falls off the end → lands on the player's **Pop-Up Spring** → spring fires → the ball shoots up onto a high ledge → rolls into the goal.
- **Fixed:** shelf and ball, high ledge with goal, nothing bouncy anywhere.
- **Bin → place:** 1 spring (rot 0).
- **Aha:** a bowling ball doesn't bounce, but a spring throws it anyway.
- **Knobs:** ledge height 10–16; landing spot; spring power (1, 2 or 3 coils).
- **Lesson – Spring:** A spring stores up push when it's squashed and lets it all out at once. That's how it threw even a heavy bowling ball.
  **Quiz:** What does a squashed spring store? — **A push** / Water / Light

#### 4.3 Aim the Spring — D2 · ×2 · 1 part, must rotate, 1 decoy
- **Chain:** rubber ball drops from a hopper → onto the spring → the spring is tilted, so it fires the ball up *and sideways* → over a tall wall → into a basket.
- **Fixed:** hopper, tall wall in the middle, basket on the far side.
- **Bin → place:** 1 spring, needs rot 2–3 (30–45°) toward the wall. **Decoy:** a plank (a plank bounce can't clear the tall wall).
- **Aha:** tilt the spring and it throws at an angle.
- **Knobs:** wall height and distance; basket height; mirror.
- **Lesson – Aiming:** A spring always pushes straight out from its plate. Tilt the plate, and you tilt the push, so the ball flies off at an angle.
  **Quiz:** How do you make the spring throw sideways? — **Tilt it** / Paint it / Make it bigger

#### 4.4 Ceiling Bounce — D2 · ×2 · 2 parts, 1 type
- **Chain:** rubber ball rolls off a shelf → bounces off the player's low plank, which throws it up and right → hits the player's high plank, tilted under the ceiling → bounces down at an angle → into a pocket tucked under an overhang, which a ball can't reach by falling straight.
- **Fixed:** starting shelf, overhang roof over the pocket, pocket with goal.
- **Bin → place:** 2 planks, one low, one high and upside-down-tilted.
- **Aha:** a bounce off the ceiling can get under an overhang.
- **Knobs:** overhang length; pocket depth; plank lengths.
- **Lesson – Angles:** A ball bounces away at the same angle it came in, like light off a mirror. Steep in, steep out; shallow in, shallow out.
  **Quiz:** A ball comes in steep. How does it bounce away? — **Steep** / Flat / It doesn't bounce

#### 4.5 Soft Landing — D2 · ×2 · 2 parts, 2 types, 1 decoy
- **Chain:** rubber ball falls a long way → bounces off the player's plank toward the goal shelf → but it's so bouncy it would bounce straight off the shelf again → the player puts a crate on the shelf as a backstop → the ball stops against it, inside the goal.
- **Fixed:** high drop, goal shelf with no back wall.
- **Bin → place:** 1 plank, 1 crate. **Decoy:** a drum (makes it worse).
- **Aha:** sometimes the job is to *stop* the bounce.
- **Knobs:** shelf width; drop height; ball rubber or marble.
- **Lesson – Stopping:** The crate pushed back on the ball and soaked up its speed. To stop something moving, you need something to push against it.
  **Quiz:** What stopped the bouncing ball? — **The crate pushing back** / The ball got tired / Gravity turned off

#### 4.6 Spring Stairs — D3 · ×2 · 2 parts, 1 type
- **Chain:** ball falls on spring 1 → pops up onto ledge 1 → rolls along it → drops onto spring 2 → pops up onto ledge 2 (higher) → goal.
- **Fixed:** two ledges stepping up to the right, ball on a start shelf.
- **Bin → place:** 2 springs (one must be tilted, the other straight).
- **Aha:** one jump can lead to the next.
- **Knobs:** ledge heights; which spring is tilted; a third ledge with a fixed spring already there (version 3).
- **Lesson – Stored energy:** Each spring gave the ball a fresh push upward. Climbing up high takes energy, and the springs were full of it.
  **Quiz:** Where did the ball get the energy to climb? — **From the springs** / From the ledges / From the star

#### 4.7 Trip Wire — D3 · ×2 · 2 parts, 2 types
- **Chain:** marble rolls onto a button → the button triggers a Pop-Up Spring (startBy) that has a crate already sitting on it → the crate flies up → knocks the star ball off a high shelf → star falls into the goal.
- **Fixed:** button (on the floor, left), spring with crate (startBy button), high shelf with star near its edge, goal below the far side.
- **Bin → place:** 1 plank (steers the marble onto the button), 1 plank (a deflector above the spring so the crate is thrown sideways into the star rather than straight up).
- **Aha:** a spring can wait, loaded, until a button tells it to go.
- **Knobs:** spring under the shelf or beside it; star a ball or a crate.
- **Lesson – Loaded:** The spring was squashed and ready the whole time, like a jack-in-the-box. The button just let it go.
  **Quiz:** What made the spring let go? — **The button** / The crate / The sun

#### 4.8 Slam Dunk — D3 · ×2 · 2 parts, 2 types
- **Chain:** bowling ball rolls off a shelf → onto the player's tilted spring → is thrown up and sideways → drops into a pail hanging high on a pulley → the pail is now heavier than the star crate on the other side → pail sinks, star rises into the high goal.
- **Fixed:** start shelf, pulley near the ceiling with an empty pail on one side (high, near the pulley) and the star crate on the floor on the other side, goal high above the star.
- **Bin → place:** 1 spring (needs rot 1–2), 1 plank (a backboard behind the pail; without it the ball flies past).
- **Aha:** to make the high side heavy, throw the weight up into it.
- **Knobs:** pail height; which side the pail is on; star crate or weight.
- **Lesson – Up and down:** The spring threw the heavy ball up into the pail, and then the pail's weight pulled the star up. Push up on one thing, and gravity can do the rest.
  **Quiz:** Why did the star go up? — **The pail got heavy** / The star was a balloon / The wind lifted it

### 2.5 Tip and Toss (levers)

**Role:** levers. Drop on the short end and the long end flings; the heavier the drop, the
bigger the toss; a lever can be a bridge or a gate. Seesaws must often be **flipped**. Starts
mixing in earlier parts (bowl, pail, Flap Door). The 10-copy `toss` family drops to 2.

#### 5.1 Toss (existing, trimmed) — D1 · ×2 · 1 part
- Plank rolls the bowling ball onto the short end; the star crate flies up onto a shelf. Keep.
- **Lesson – Lever:** keep the existing one. **Quiz:** Where should the heavy thing land to toss the crate? — **The short end** / The long end / The middle

#### 5.2 Which End? — D2 · ×2 · 1 part, must flip
- **Chain:** bowling ball drops from a hopper → onto the short end of the player's seesaw → the long end flicks up → the star crate on it flies onto the high shelf.
- **Fixed:** hopper, star crate resting on a little stand at the height the long end reaches (it sits on the seesaw once placed), high shelf.
- **Bin → place:** 1 seesaw, given with the pivot on the wrong side; it must be flipped so the short end is under the hopper.
- **Aha:** the short side must take the hit; the long side does the throwing.
- **Knobs:** hopper left or right; shelf height; seesaw length 12–16.
- **Lesson – Long arm:** When the short end goes down a little, the long end goes up a lot, and fast. That speed is what throws the crate.
  **Quiz:** The short end goes down a little. What does the long end do? — **Goes up a lot** / Goes down too / Stays still

#### 5.3 Tipping Bridge — D2 · ×2 · 2 parts, 2 types
- **Chain:** bowling ball rolls off a high shelf → onto the player's seesaw, whose near end is tipped up level with the shelf → the ball rolls past the pivot → its weight tips the seesaw the other way → the far end goes down to a low shelf → the ball rolls off onto it → along the player's plank → goal.
- **Fixed:** high shelf (left), low shelf (right) with a gap between, goal at the low shelf's end, a pit under the gap.
- **Bin → place:** 1 seesaw (flip so the near end starts up), 1 plank (a short ramp from the seesaw's low end onto the low shelf).
- **Aha:** a seesaw can carry a ball from high to low by tipping under it.
- **Knobs:** height difference 3–5 cells; gap width; ball rubber (needs a fixed lip on the low shelf so it doesn't bounce off).
- **Lesson – Balance point:** A seesaw tips toward the heavier side. When the ball rolled past the middle, it made the other side heavier, so the seesaw tipped.
  **Quiz:** Which way does a seesaw tip? — **Toward the heavier side** / Toward the lighter side / It never tips

#### 5.4 Double Toss — D3 · ×2 · 2 parts, 1 type
- **Chain:** bowling ball drops on seesaw 1's short end → seesaw 1 tosses a crate → the crate lands on seesaw 2's short end → seesaw 2 tosses the star (a rubber ball) up into a high basket.
- **Fixed:** hopper with bowling ball, the crate (resting where seesaw 1's long end will be), star ball (resting where seesaw 2's long end will be), basket.
- **Bin → place:** 2 seesaws, one flipped relative to the other.
- **Aha:** one toss can start another toss.
- **Knobs:** seesaws side by side or the second one on a shelf; basket left or right.
- **Lesson – Passing it on:** The first seesaw passed the push to the crate, and the crate passed it to the second seesaw. Energy moves along from one thing to the next.
  **Quiz:** How did the second seesaw get its push? — **The crate landed on it** / The wind blew it / The star pushed it

#### 5.5 Toss to the Hamster — D2 · ×2 · 2 parts, 2 types
- **Chain:** crate drops on the seesaw's short end → the long end flips a marble up in an arc → the marble lands in the player's bowl → hamster wakes → winch lifts the star.
- **Fixed:** hopper with crate, marble on a stand, hamster, winch, star, goal.
- **Bin → place:** 1 seesaw, 1 bowl (where the marble lands; there's a wall the marble must arc over).
- **Aha:** a seesaw can throw a snack.
- **Knobs:** wall height; bowl on a shelf; marble or rubber ball (rubber bounces out unless the bowl is placed exactly at the top of its arc's fall).
- **Lesson – Arc:** Anything thrown flies in a curved path called an arc. It goes up, slows down, then gravity pulls it back down.
  **Quiz:** What is the curved path of a thrown ball called? — **An arc** / A circle / A line

#### 5.6 Heavy Hitter — D2 · ×2 · 2 parts, 2 types, 2 decoys
- **Chain:** the chosen ball rolls down a slide → along the player's plank → drops onto the short end of a fixed seesaw → the star crate flies onto a shelf.
- **Fixed:** seesaw with star crate, shelf, slide.
- **Bin → place:** 1 bowling ball + 1 plank. **Decoys:** a marble and a rubber ball (`wrongSwap`: both toss the crate, but not high enough).
- **Aha:** a heavier hit makes a bigger toss.
- **Knobs:** shelf height; slide start; version 3: crate instead of bowling ball as the right answer (crate dropped from higher).
- **Lesson – Heavier hits harder:** The heavy ball pushed the seesaw down much harder than the light balls could, so the crate flew much higher.
  **Quiz:** Which ball made the biggest toss? — **The heaviest one** / The smallest one / The bounciest one

#### 5.7 Lift the Barrier — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player's crate drops onto one end of a long seesaw → its other end, which was blocking a lane, swings up → a rubber ball that was resting against it rolls through → into the goal.
- **Fixed:** seesaw (len 16, centred pivot, tipped so one end blocks the lane), ball resting against it on a slope, goal.
- **Bin → place:** 1 crate, 1 plank (catches the crate from its starting shelf and drops it on the right end).
- **Aha:** push one end of a lever down and the other end goes up out of the way.
- **Knobs:** lane on the floor or on a shelf; which end blocks; two seesaws side by side (version 3, D3).
- **Lesson – Lever:** A lever turns a push down on one end into a lift up on the other end. Push here, and up goes something over there!
  **Quiz:** Push one end of a lever down. What does the other end do? — **Goes up** / Goes down / Falls off

#### 5.8 Trapdoor Toss — D3 · ×2 · 2 parts, 2 types
- **Chain:** the player's crate lands on a button → a Flap Door opens under a bowling ball high above → it falls a long way → onto the short end of the player's seesaw → the star flies into a high goal.
- **Fixed:** button, high Flap Door with bowling ball (openBy button), star crate on a stand, high goal.
- **Bin → place:** 1 crate (dropped onto the button through a fixed chute: the crate must go in the chute mouth), 1 seesaw (flip as needed).
- **Aha:** the higher something falls from, the harder it lands.
- **Knobs:** drop height; door hinge side (the ball falls with a sideways drift toward the hinge's far side).
- **Lesson – Falling faster:** The longer something falls, the faster it goes. The bowling ball fell from very high, so it hit the seesaw really hard.
  **Quiz:** Something falls from very high. How does it land? — **Fast and hard** / Slow and soft / It floats down

### 2.6 Domino Alley (dominoes)

**Role:** chain reactions and passing a push along. Introduces the **Wind-up Mouse**, a toy
that walks in the way it faces and turns around when it bumps a wall: the first part that
*moves on its own* and can be aimed by flipping. `topple` and `mind-the-dominoes` drop to 2 each.

#### 6.1 Topple (existing, trimmed) — D1 · ×2 · 1 part
- Plank sends a bowling ball into the first domino. Keep.
- **Lesson – Chain reaction:** keep. **Quiz:** Each domino knocked over the… — **Next one** / First one / Star

#### 6.2 Mind the Dominoes (existing, trimmed) — D2 · ×2 · 2 parts
- Two gaps in the row, two single dominoes to fill them (today one row placement; change the bin to 2 single-domino rows, n = 1). Keep the lesson.
- **Quiz:** Why did the dominoes stop at the gap? — **Nothing to knock over** / They got tired / The star was asleep

#### 6.3 Wind Me Up (introduces Wind-up Mouse) — D1 · ×2 · 1 part, must flip
- **Chain:** the **Wind-up Mouse** walks right → bumps the first domino → the row falls → the last domino knocks the star ball off a ledge → star rolls into the goal.
- **Fixed:** domino row on the floor, ledge with star, goal.
- **Bin → place:** 1 mouse, facing left; it must be flipped.
- **Aha:** the mouse walks the way its nose points.
- **Knobs:** row on the left or right (mirror); mouse space on a shelf (it walks off the end and drops onto the row: version 2).
- **Lesson – Wind-up:** Winding the toy twists a spring inside it. As the spring unwinds, it turns the wheels and the mouse walks.
  **Quiz:** What makes the wind-up mouse walk? — **A spring unwinding** / A tiny battery / The wind

#### 6.4 Turn Around — D2 · ×2 · 2 parts, 2 types
- **Chain:** mouse walks right (away from the dominoes, the only way it fits) → bumps the player's wall → turns round → walks all the way left → into the domino row → the row falls → last domino presses a button → scissors snip → star drops into goal.
- **Fixed:** low ceiling over the left part of the floor so the mouse can only be placed on the right; domino row on the left; button; star on a rope.
- **Bin → place:** 1 mouse, 1 plank (stood upright as a wall, rot 6).
- **Aha:** a wall turns the mouse round, so you can send it the long way.
- **Knobs:** row length; which side is roofed; version 3: the mouse starts on a shelf, walks off its end, and the wall must stand on the floor below.
- **Lesson – Bump and turn:** When the mouse bumped the wall, the wall pushed back and turned it round. Bumpers and walls change which way things go.
  **Quiz:** What turned the mouse round? — **Bumping the wall** / A gust of wind / It got bored

#### 6.5 Domino Stairs — D2 · ×2 · 2 parts, 2 types
- **Chain:** upper domino row falls → its last domino pushes a marble off the upper ledge → the marble rolls down the player's ramp → into the first domino of the player's lower row → lower row falls → last domino knocks the star off a step.
- **Fixed:** upper ledge with its row and marble, a mouse (fixed) to start it, step with the star at the bottom right.
- **Bin → place:** 1 plank, 1 domino row (n = 5) on the floor.
- **Aha:** a chain reaction can change from dominoes to a ball and back.
- **Knobs:** ledge height; lower row length (3–6); marble or rubber ball.
- **Lesson – Chain reaction:** In a chain reaction, each thing starts the next. Here it went domino, ball, domino: it doesn't matter what kind of thing, as long as each one passes the push on.
  **Quiz:** In a chain reaction, what does each thing do? — **Starts the next thing** / Stops everything / Nothing

#### 6.6 Domino Doorbell — D2 · ×2 · 2 parts, 2 types
- **Chain:** mouse walks into a domino row → last domino falls on a button → a Flap Door under the star ball opens → star drops onto a slide → rolls into the goal.
- **Fixed:** button, Flap Door with star, slide, goal.
- **Bin → place:** 1 mouse, 1 domino row (the player chooses where the row goes so its last domino lands on the button: the row must end one domino-height before the button).
- **Aha:** the last domino must *land* on the button, so measure the row from the button backwards.
- **Knobs:** button on the floor or a shelf; row length; door hinge side.
- **Lesson – Toppling:** A falling domino tips over its bottom edge and lands one domino-length away. That's why the last one has to stand just the right distance from the button.
  **Quiz:** Where does a falling domino land? — **About its own height away** / Right on its own spot / Far across the room

#### 6.7 Pendulum Push — D3 · ×2 · 2 parts, 2 types
- **Chain:** a heavy ball hangs on a rope from a hook, held off to the side by a crate on a ledge → the mouse pushes the crate off the ledge → the ball swings down → at the bottom of its swing it smashes into the player's domino row → the row falls → last domino knocks the star into the goal.
- **Fixed:** hook, rope, bowling ball held back by the crate, ledge, star.
- **Bin → place:** 1 mouse (on the ledge, facing the crate), 1 domino row (under the swing's lowest point).
- **Aha:** let go of a pendulum and it swings back down to where it hangs, at full speed.
- **Knobs:** rope length; swing side; row length.
- **Lesson – Pendulum:** A weight on a rope is called a pendulum. Let it go from the side, and it swoops down fastest at the very bottom of its swing.
  **Quiz:** Where is a swinging pendulum fastest? — **At the bottom** / At the top / It's always the same

#### 6.8 Delivery Mouse — D2 · ×2 · 2 parts, 2 types
- **Chain:** mouse walks along a shelf pushing a crate ahead of it → the crate falls off the shelf's end → down the player's chute → onto a button → the button snips a tether → the pulley's weight drops → the star rises into a high goal.
- **Fixed:** shelf with crate, button below and to the side, pulley, weight, tether, star.
- **Bin → place:** 1 mouse (behind the crate, facing it), 1 plank (chute to the button).
- **Aha:** the mouse can push a load, like a little truck.
- **Knobs:** crate or bowling ball as the load (a ball rolls ahead on its own, so it needs a shelf with a slight uphill); button position.
- **Lesson – Push:** A push can move things. The mouse's push was small, but it kept on pushing until the crate went over the edge.
  **Quiz:** What did the mouse do to the crate? — **Pushed it** / Ate it / Lifted it

#### 6.9 Domino Toss — D3 · ×2 · 2 parts, 2 types
- **Chain:** mouse starts the row → last domino pushes a bowling ball off a shelf → it drops onto the short end of the player's seesaw → the star crate is tossed onto a high shelf.
- **Fixed:** mouse (fixed), row, bowling ball at the shelf edge, star crate, high shelf.
- **Bin → place:** 1 seesaw (flip as needed), 1 plank (a deflector that turns the ball's fall straight down onto the short end).
- **Aha:** a little domino can unleash a big fall.
- **Knobs:** shelf height; seesaw side; star shelf side.
- **Lesson – Small start, big finish:** The last domino only gave a tiny push, but it let the heavy ball fall, and the fall had lots of energy. Small triggers can let big energy go.
  **Quiz:** What gave the big push to the seesaw? — **The falling bowling ball** / The tiny domino / The star

#### 6.10 Moving Walkway — D3 · ×2 · 2 parts, 2 types, must flip
- **Chain:** ball → player's bowl → hamster wakes → conveyor moves right → the player's mouse, standing on the conveyor facing right, walks along it, going extra fast → reaches the domino row at the far end → row falls → star knocked off.
- **Fixed:** hamster, conveyor (slower than the mouse), domino row at its far end, a pit at its near end.
- **Bin → place:** 1 bowl, 1 mouse (given facing left: if not flipped, it walks off the back into the pit).
- **Aha:** walking on a moving floor adds the two speeds together.
- **Knobs:** conveyor direction (mirror); bowl on a shelf; a second domino row on the far side of the pit (wrong answer topples the wrong row).
- **Lesson – Adding speeds:** The mouse walked, and the floor under it moved too. Walking the same way as a moving walkway makes you go faster, like at an airport.
  **Quiz:** You walk the same way a moving floor goes. You go… — **Faster** / Slower / Backwards

### 2.7 Balloon Sky (balloons and pins)

**Role:** things that fall *up*. Balloons slide up slopes the way balls slide down; lift adds
up; popping lets go of whatever a balloon was holding. Placed balloons are tied by rope links
to fixed parts (bin `ids`), and the rope's length is set by where the player puts the balloon,
so "how far away" becomes part of the puzzle. `float` and `release` drop to 2 each.

#### 7.1 Float (existing, trimmed) — D1 · ×2 · 1 part
- A tilted plank steers the balloon past ceiling pins to the star. Keep.
- **Lesson – Floating:** keep. **Quiz:** Which way does a balloon go when you let it go? — **Up** / Down / Sideways

#### 7.2 Release (existing, trimmed) — D1 · ×2 · 1 part
- Drop the ball on the button to snip the balloon's tether. Keep.
- **Quiz:** What held the balloon down? — **A rope** / Glue / A magnet

#### 7.3 Two to Lift — D2 · ×2 · 2 parts, 1 type
- **Chain:** the player places two balloons above a star crate (each is tied to it by a rope whose length is how far away it was placed) → together they lift the crate → it rises through a gap in a shelf → into the goal above.
- **Fixed:** star crate on the floor, shelf with a gap, goal in the attic. One balloon's lift is a bit less than the crate's weight.
- **Bin → place:** 2 balloons (ids b1, b2, ropes to the star). Both must be placed so their ropes lead up through the gap (placed above the shelf, the ropes snag on the shelf edge and the crate swings into the shelf).
- **Aha:** one balloon can't, two together can.
- **Knobs:** gap position; heavier star (3 balloons, version 3, D3: bin has 4, one decoy colour tied to nothing).
- **Lesson – Adding up:** Each balloon pulls up a little. Two balloons pulling together add up to enough to lift the crate.
  **Quiz:** Why did two balloons work when one didn't? — **Their pulls added up** / They were brighter / The crate got lighter

#### 7.4 Pop and Drop — D3 · ×2 · 2 parts, 2 types
- **Chain:** a balloon holding a bowling ball rises under a slanted ceiling → slides along it → reaches the player's pin and pops → the bowling ball falls → onto the short end of the player's seesaw → the star crate flies onto a high shelf.
- **Fixed:** balloon and bowling ball (tied), slanted ceiling, star crate on its stand, high shelf.
- **Bin → place:** 1 pin (pointing down or sideways, so it needs rotating), 1 seesaw (flip as needed). The pin's position decides where the ball drops, so pin and seesaw must agree.
- **Aha:** where you pop the balloon is where the weight drops.
- **Knobs:** ceiling slope direction; shelf side; pin given pointing up (must rotate to point at the ceiling side).
- **Lesson – Let go:** The balloon was holding the bowling ball up. When it popped, nothing held the ball, so gravity pulled it straight down.
  **Quiz:** What happened when the balloon popped? — **The ball fell** / The ball floated / The ball got lighter

#### 7.5 Up the Chimney — D3 · ×2 · 2 parts, 2 types
- **Chain:** a balloon tied to a marble floats up a narrow chimney → out the top into an attic → hits the player's pin → pops → the marble drops onto the attic floor → rolls along the player's plank → into the goal at the attic's far end.
- **Fixed:** chimney (two tall walls), attic floor with a hole over the chimney, goal.
- **Bin → place:** 1 pin (pointing down from near the attic ceiling: rot 12), 1 plank (bridges the chimney hole so the marble doesn't fall back down it).
- **Aha:** a balloon can be an elevator, and a pin is the stop button.
- **Knobs:** chimney x; attic floor slope; version 3: replace the plank with a Flip Flap laid flat over the hole (the balloon pushes up through it, and it won't open downward for the marble).
- **Lesson – Lift:** The balloon is lighter than the air around it, so the air pushes it up. It carried the little marble up with it.
  **Quiz:** Why does a balloon float up? — **It's lighter than the air** / It has wings / It is very heavy

#### 7.6 Ceiling Slide — D2 · ×2 · 2 parts, 2 types
- **Chain:** a balloon tied to a crate on a long rope rises → hits the player's slanted plank → slides *up* the slope sideways → the crate dangling below swings along → knocks the star ball off a high ledge → star falls into the goal.
- **Fixed:** balloon and crate (tied), star on a ledge, goal.
- **Bin → place:** 1 plank (as a slanted ceiling), 1 balloon (b2, tied to the crate: one balloon can't carry it high enough to reach the ledge).
- **Aha:** a balloon slides up a slope the way a ball rolls down one.
- **Knobs:** ledge side and height; rope length.
- **Lesson – Falling up:** A ball rolls down a slope; a balloon slides up one. It's like gravity in reverse, because the air pushes the balloon up.
  **Quiz:** Under a sloping roof, a balloon slides… — **Up the slope** / Down the slope / Nowhere

#### 7.7 One Pin, Two Pops — D3 · ×2 · 2 parts, 2 types
- **Chain:** two balloons, each tied to a star crate, are released at the two ends of the room → they rise to a roof shaped like an upside-down V (a peak in the middle) → balloon 1 slides up the left half to the peak → pops on the player's pin → star 1 drops into basket 1 → balloon 2 slides up the right half (the player's plank) to the same peak → pops → star 2 drops into basket 2.
- **Fixed:** the left half of the ceiling slope, both balloons and stars, both baskets.
- **Bin → place:** 1 pin (pointing up into the peak), 1 plank (the right half of the slope).
- **Aha:** make a peak, and everything rising meets at the top.
- **Knobs:** peak position; basket widths; star crates or balls.
- **Lesson – Highest point:** Balloons always try to go up. Under a pointed roof, both slid up to the very highest spot, which is where the pin was waiting.
  **Quiz:** Under a pointy roof, where do balloons end up? — **At the highest point** / At the lowest point / On the floor

#### 7.8 Hatch — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player's plank steers a rolling ball onto a button → a Flap Door in the ceiling (a hatch) swings open → the balloon below it, which was pressing against the hatch, rises through → carrying the star (a rubber ball tied below it) up into the attic goal.
- **Fixed:** button, ceiling hatch (openBy button), balloon with tied star, attic goal.
- **Bin → place:** 1 plank, 1 balloon (b2, also tied to the star: one balloon alone can only lift it to just under the hatch).
- **Aha:** the balloon was always pulling; the hatch was in the way.
- **Knobs:** hatch hinge side; button position; star mass (1 or 2 balloons needed).
- **Lesson – Always pulling:** The balloon was pushing up on the hatch the whole time. As soon as the hatch opened, up it went, with nothing stopping it.
  **Quiz:** What was the balloon doing before the hatch opened? — **Pushing up on it** / Sleeping / Pulling down

### 2.8 Breezy Workshop (fans)

**Role:** air pushes. A push can start things, slow things, and sort light from heavy. Fans must
be flipped. Fans switched on by triggers. `breeze` and `gust` drop to 2 each.

#### 8.1 Breeze (existing, trimmed) — D1 · ×2 · 1 part
- Fan blows a ball off a shelf to the star. Keep.
- **Lesson – Air push:** keep. **Quiz:** What did the fan blow on the ball? — **Air** / Water / Sand

#### 8.2 Gust (existing, trimmed) — D1 · ×2 · 1 part
- Fan blows a stuck balloon out from under a roof. Keep.
- **Quiz:** What got the balloon unstuck? — **Air from the fan** / A pin / A rope

#### 8.3 Headwind — D2 · ×2 · 1 part, must flip, 1 decoy
- **Chain:** rubber ball rolls fast down a long slide → would roll straight over the goal shelf and off the far end → the player's fan, blowing *against* it, slows it → it stops on the goal.
- **Fixed:** long slide, goal shelf with no walls.
- **Bin → place:** 1 fan (given blowing the same way the ball rolls: it must be flipped). **Decoy:** a plank. The shelf is exactly goal-width and is roofed low, so a plank can't stand on it as a wall; a plank laid as a backstop beyond it is outside the room's floor (the shelf ends at a pit).
- **Aha:** a push the other way slows things down.
- **Knobs:** slide height; shelf length; ball marble (stops sooner) or rubber.
- **Lesson – Headwind:** Wind blowing against you is called a headwind. It pushes the other way, so it slows you down, like riding a bike into the wind.
  **Quiz:** What does a headwind do? — **Slows you down** / Speeds you up / Lifts you up

#### 8.4 Domino Breeze — D2 · ×2 · 2 parts, 2 types
- **Chain:** the fan blows the first domino over → the row falls → the last domino pushes a marble onto a button → button snips a tether → the pulley lifts the star.
- **Fixed:** button, tether, pulley, weight, star, a marble at the row's end (the row's end position is fixed by a domino already standing there).
- **Bin → place:** 1 fan (flip), 1 domino row (fills from the fan to the fixed domino; it must be spaced right).
- **Aha:** wind can start a chain reaction.
- **Knobs:** row length; fan on the left or right; fan on a shelf above the row (it blows the tops over).
- **Lesson – Pushing the top:** The fan pushed the top of the domino. Pushing high up on a tall thing tips it over much more easily than pushing near the bottom.
  **Quiz:** Where is it easiest to push a tall thing over? — **Near the top** / Near the bottom / In the middle

#### 8.5 Light or Heavy? — D3 · ×2 · 2 parts, 2 types
- **Chain:** a hopper drops a marble and a bowling ball one after the other → both fall through the player's fan stream → the light marble is blown sideways into basket A → the heavy bowling ball barely moves and falls into basket B → the player's plank funnels the bowling ball into B (it would otherwise land on B's rim).
- **Fixed:** hopper, two baskets side by side with a divider; two goals.
- **Bin → place:** 1 fan (flip), 1 plank.
- **Aha:** the same push moves light things a lot and heavy things hardly at all.
- **Knobs:** which basket is near; marble vs rubber ball as the light one; drop height.
- **Lesson – Mass:** The fan gave both balls the same push. The light marble flew sideways, but the heavy bowling ball barely moved. Heavy things are harder to push.
  **Quiz:** The same push hits a light ball and a heavy ball. Which moves more? — **The light ball** / The heavy ball / Neither moves

#### 8.6 Breeze and Boing — D2 · ×2 · 2 parts, 2 types
- **Chain:** fan blows a bowling ball along a shelf → off the end → onto the player's spring → spring fires it up → onto a high ledge with the goal.
- **Fixed:** shelf with ball, high ledge, goal.
- **Bin → place:** 1 fan, 1 Pop-Up Spring.
- **Aha:** a fan gets it moving, a spring gets it climbing.
- **Knobs:** ledge side (spring tilt needed or not); shelf height.
- **Lesson – Teamwork:** No single part could do it. The fan made the ball move sideways, and the spring sent it up. Machines work best when each part does one job.
  **Quiz:** Which part sent the ball up high? — **The spring** / The fan / The shelf

#### 8.7 Switch On the Wind — D3 · ×2 · 2 parts, 2 types
- **Chain:** the mouse walks into a domino row → the last domino presses a button → the fan (startBy button) switches on → it blows the balloon out from under a roof → the balloon floats up to the star.
- **Fixed:** button, fan (startBy, fixed position), balloon under the roof, goal.
- **Bin → place:** 1 mouse (flip), 1 domino row.
- **Aha:** a fan can wait for a signal.
- **Knobs:** button on a shelf; fan high or low; balloon tied to a light crate (heavier version).
- **Lesson – Switch:** The fan only started when the button was pressed. A switch lets one part of a machine tell another part when to start.
  **Quiz:** What told the fan to start? — **The button** / The balloon / The star

#### 8.8 Blow the Snack — D3 · ×2 · 2 parts, 2 types
- **Chain:** the fan blows a marble off a high shelf → it flies in an arc → lands in the player's bowl → the hamster wakes → its winch lifts the star.
- **Fixed:** marble on shelf, hamster, winch, star.
- **Bin → place:** 1 fan, 1 bowl. Where the bowl goes depends on where the fan sends the marble: close to the shelf edge means a gentler push (the fan is placed further back from the marble, so it's weaker).
- **Aha:** a fan further away pushes more gently.
- **Knobs:** shelf height; a wall between shelf and hamster area.
- **Lesson – Distance:** Air from a fan spreads out and slows down as it goes. Close up, a fan pushes hard; far away, it only pushes gently.
  **Quiz:** When is a fan's push strongest? — **Close up** / Far away / It's always the same

#### 8.9 Balloon Pinball — D3 · ×2 · 2 parts, 1 type, must flip one
- **Chain:** balloon is released → rises → the first fan pushes it right past a pin-studded overhang → the second fan, higher up and facing the other way, pushes it back left through a gap → it rises into the goal.
- **Fixed:** balloon, two overhangs with pins on their edges, goal.
- **Bin → place:** 2 fans; the bin gives both facing right, so one must be flipped.
- **Aha:** two pushes in turn make a zigzag.
- **Knobs:** number of zigzags (2 or 3 fans: version 3, D4); overhang lengths.
- **Lesson – Steering:** The balloon went whichever way the air pushed it. Pushing first one way and then the other steered it through the zigzag.
  **Quiz:** What steered the balloon? — **Pushes from the fans** / The pins / The ceiling

### 2.9 Grand Machines (mixing it all)

**Role:** the first long chains, using parts from every earlier set, three or four placements
each. Introduces the **Sand Timer**, a trigger that fires a set time after it's knocked, so
"when" becomes a puzzle. The three old grand families stay but get a second placed part each.

#### 9.1 Grand Fan (revised) — D3 · ×2 · 2 parts, 2 types
- **Chain:** ball → player's plank → button → fan switches on → blows a rubber ball into the goal.
- **Bin → place:** 1 plank, 1 fan (today only one of these is placed). Keep the existing lesson.
- **Quiz:** What switched the fan on? — **The button** / The star / The ball's color

#### 9.2 Grand Balloon (revised) — D3 · ×1 · 2 parts, 2 types
- **Chain:** mouse → dominoes → button → snip → balloon rises to the star.
- **Bin → place:** 1 mouse, 1 domino row. Keep the lesson.
- **Quiz:** What cut the balloon's rope? — **The scissors** / The mouse / The wind

#### 9.3 Grand Snack (revised) — D3 · ×1 · 2 parts, 2 types
- **Chain:** dominoes → snack ball → bowl → hamster → conveyor → star.
- **Bin → place:** 1 domino row, 1 bowl. Keep the lesson.
- **Quiz:** What woke up the hamster? — **A snack in its bowl** / A loud bell / The sunshine

#### 9.4 Wait For It (introduces Sand Timer) — D2 · ×2 · 1 part, set the dial
- **Chain:** at the start, a crate drops onto the player's **Sand Timer** and starts it → meanwhile a rubber ball rolls down a long zig-zag slide (about 5 seconds) and settles on a Pop-Up Spring → the timer runs out → the spring (startBy timer) fires → the ball flies up into the goal.
- **Fixed:** crate on a drop shelf, the zig-zag slide, spring (startBy timer), goal above it.
- **Bin → place:** 1 Sand Timer under the crate's drop, set to 6 seconds (tap it to change how much sand is in the top: 2, 4, 6 or 8 s). The 2-second setting is the `wrong` answer: the spring fires empty before the ball gets there.
- **Aha:** sometimes the trick is to *wait*.
- **Knobs:** slide length (right setting 4, 6 or 8 s); goal side.
- **Lesson – Timer:** A sand timer measures time: the sand always takes the same time to run through. It made the spring wait until the ball was ready.
  **Quiz:** Why did the spring need to wait? — **The ball wasn't there yet** / The spring was sleepy / The sand was wet

#### 9.5 Morning Routine — D4 · ×2 · 3 parts, 3 types
- **Chain:** mouse walks into dominoes → last domino presses a button → a Flap Door drops a marble → the marble lands in the player's bowl → the hamster wakes → the winch lifts the star up to the goal.
- **Fixed:** button, Flap Door with marble, hamster, winch, star.
- **Bin → place:** 1 mouse, 1 domino row, 1 bowl.
- **Aha:** plan backwards from the star: winch, hamster, bowl, marble, door, button, dominoes, mouse.
- **Knobs:** door high or low (bowl position changes); mouse on a shelf.
- **Lesson – Plan backwards:** Engineers often start at the end. Ask "what makes the star move?", then "what makes *that* happen?", all the way back to the start.
  **Quiz:** Where's a good place to start planning a machine? — **At the end** / In the middle / Anywhere at random

#### 9.6 The Long Way Round — D4 · ×2 · 4 parts, 1 type, 1 decoy
- **Chain:** a rubber ball starts top-left → plank 1 → hits a fixed Flip Flap → plank 2 → drops on a fixed spring → flies up to the top-right → plank 3 → plank 4 turns it back left → into the goal hidden under an overhang in the middle.
- **Fixed:** start, flap, spring, overhang, goal.
- **Bin → place:** 4 planks (two len 10, two len 6). **Decoy:** one len 14 plank.
- **Aha:** the room is a maze; each plank solves one turn.
- **Knobs:** mirror; the flap's direction; spring position.
- **Lesson – One step at a time:** Big problems are easier in small pieces. You solved one turn, then the next, then the next, until the ball reached the star.
  **Quiz:** What's a good way to solve a big problem? — **One piece at a time** / All at once / Give up

#### 9.7 Pop, Press, Blow — D3–D4 · ×2 · 2–3 parts, 2–3 types, 1 decoy
- **Chain:** a balloon carrying a bowling ball rises → the player's pin pops it right above a button → the bowling ball drops on the button → the fan (startBy button) switches on → it blows a rubber ball off a ledge → the ball bounces off the player's plank → into the goal.
- **Fixed:** balloon with bowling ball, button, fan, rubber ball on its ledge, goal.
- **Bin → place:** 1 pin, 1 plank, 1 fan in version 2 (the fan becomes a placed part, and the fixed fan is removed). **Decoy:** 1 crate.
- **Aha:** the balloon carries the weight to where it's needed.
- **Knobs:** button directly below the balloon's rise, or off to the side under a fixed slanted ceiling (the pin must go at the slope's top end); ledge height.
- **Lesson – Carrying:** The balloon carried the heavy ball up and across, then let it go right over the button. Moving something to the right place is half the job.
  **Quiz:** What carried the bowling ball over the button? — **The balloon** / The fan / The mouse

#### 9.8 Two Stars — D4 · ×2 · 3 parts, 3 types
- **Chain:** a bowling ball drops on the short end of the player's seesaw → the seesaw tosses a crate onto a button → the button snips star 1 down into its goal → meanwhile the bowling ball rolls off the seesaw's end → along the player's plank → into the player's bowl → the hamster wakes → the conveyor carries star 2 off to its goal.
- **Fixed:** hopper, crate on its stand, button, star 1 on a rope, hamster, conveyor, star 2. Two goals.
- **Bin → place:** 1 seesaw, 1 plank, 1 bowl.
- **Aha:** one ball can do two jobs if it keeps going after the first.
- **Knobs:** which star is high; seesaw side.
- **Lesson – Two jobs:** The bowling ball pushed the seesaw, then kept rolling and woke the hamster. One moving thing can do lots of work if you keep it moving.
  **Quiz:** How many jobs did the bowling ball do? — **Two** / One / None

### 2.10 Brain Busters (thinking puzzles)

**Role:** the hardest core set. Decoy-heavy bins, AND-triggers, parts used in odd orientations,
the order of events. Retire `predict` (now 2.8 Bounce Snack), `snip-toss` (now 5.8 Trapdoor
Toss), `domino-relay` (now 6.2) and `switch-gust` (now 8.7). Keep `bank-shot` and `zigzag`.

#### 10.1 Bank Shot (keep) — D3 · ×2 · 2 parts, 1 type
- Two planks bounce the rubber ball over one wall, then another. Keep.
- **Lesson – Plan the path:** keep existing. **Quiz:** How many bounces did the ball need? — **Two** / One / None

#### 10.2 Pin Alley (was `zigzag`) — D3 · ×1 · 2 parts, 1 type
- Two planks steer a balloon under a pin-studded ceiling. Keep.
- **Quiz:** What would happen if the balloon touched a pin? — **It would pop** / It would bounce / It would grow

#### 10.3 One Ball, Two Buttons — D3 · ×2 · 2 parts, 1 type, 1 decoy
- **Chain:** a bowling ball rolls along an upper shelf, over button A → off the shelf's end → the player's plank 1 drops it to the floor heading back the other way → plank 2 guides it over button B → the Flap Door (openBy [A, B], T8) under the star opens → the star falls into the goal.
- **Fixed:** upper shelf with button A, floor button B under the far end of the upper shelf, Flap Door with star.
- **Bin → place:** 2 planks. **Decoy:** 1 crate (dropping it on B is a `wrong` answer: A is never pressed).
- **Aha:** both buttons have to be pressed, and one ball can press both if its path goes over both.
- **Knobs:** buttons on the same level (then 1 plank + 1 Flip Flap to turn the ball back); door hinge side.
- **Lesson – Both at once:** This door needed two switches, like a lock with two keys. Pressing just one did nothing. Both had to be pressed.
  **Quiz:** How many buttons did the door need? — **Two** / One / Three

#### 10.4 Toolbox — D4 · ×2 · 3 parts, 3 types, 3 decoys
- **Chain:** a rubber ball rolls off a shelf → onto the player's tilted spring → over a tall wall → bounces off the player's plank → into a pocket under an overhang, whose doorway was blocked by a balloon stuck under the overhang → the player's fan, placed to blow from the start, has already pushed the balloon out of the doorway and away.
- **Fixed:** shelf and ball, tall wall, overhang, pocket with goal, stuck balloon.
- **Bin → place:** 1 spring, 1 plank, 1 fan. **Decoys:** 1 seesaw, 1 bowl, 1 balloon.
- **Aha:** pick the right tool for each job: one to jump, one to turn, one to clear the way.
- **Knobs:** which side the pocket opens; the blocker (balloon, or a light crate the fan can't move: then the decoy seesaw becomes the right tool to flip it away, version 3).
- **Lesson – The right tool:** Every tool is good at one job. Springs throw, ramps turn, fans push air. Choosing the right tool is half of being an engineer.
  **Quiz:** What is a spring good at? — **Throwing things up** / Cutting ropes / Making music

#### 10.5 Bumper — D3 · ×2 · 2 parts, 2 types, must rotate
- **Chain:** a bowling ball rolls right along the floor → hits the player's spring, mounted sideways on the right wall (rot 6) → the spring fires it back left much faster → up the player's launch ramp → over a wall → into the goal on the left.
- **Fixed:** ball on a gentle slope, a right wall, a wall on the left with the goal behind it.
- **Bin → place:** 1 spring (given upright: rotate a quarter turn), 1 plank.
- **Aha:** a spring on its side is a bumper that sends things back faster.
- **Knobs:** ball start; wall height; mirror.
- **Lesson – Bumper:** A bumper is a spring standing sideways. When the ball squashed it, the spring pushed back hard and sent the ball zooming the other way.
  **Quiz:** What did the sideways spring do to the ball? — **Sent it back faster** / Stopped it dead / Made it float

#### 10.6 Mouse Maze — D4 · ×2 · 3 parts, 2 types, must flip
- **Chain:** the player's mouse walks right along the top shelf → drops off the end onto the middle shelf, still walking right → hits the player's wall → turns round and walks left → crosses a gap on the player's bridge plank → drops off the left end to the floor → walks into a domino row → last domino knocks the star off its step.
- **Fixed:** three shelves stacked like a zigzag, gap in the middle shelf, domino row and star on the floor.
- **Bin → place:** 1 mouse (facing left, must flip), 2 planks (one wall, one bridge).
- **Aha:** use walls and bridges to steer something that only walks straight.
- **Knobs:** number of levels (3 or 4); where the gap is; row on the left or right.
- **Lesson – Program it:** The mouse just walks straight and turns at walls. By putting walls and bridges in the right places, you programmed its path, like a robot.
  **Quiz:** What does the mouse do when it bumps a wall? — **Turns around** / Stops forever / Jumps over

#### 10.7 Double Trouble — D5 · ×2 · 3 parts, 3 types
- **Chain:** the mouse pushes a bowling ball off a shelf → it lands on the player's tilted spring → is thrown up into a pail on a pulley → the pail sinks, lifting star 1 into its goal → the pail lands on the player's button → the fan (startBy button) switches on → it blows star 2 (a balloon) out from under a roof → star 2 floats up to goal 2.
- **Fixed:** shelf with bowling ball, pulley with pail and star 1, fan, balloon under the roof, two goals.
- **Bin → place:** 1 mouse, 1 spring, 1 button (T2, placeable).
- **Aha:** the pail's landing spot is where the next switch should go.
- **Knobs:** pail side; fan direction (the button position changes with it); version 3 adds a decoy plank.
- **Lesson – Domino effect:** One thing set off the next, which set off the next, all the way to two stars. People call that a domino effect, even when there are no dominoes!
  **Quiz:** One thing setting off the next, and the next, is called a… — **Domino effect** / Magic trick / Lucky day

#### 10.8 Who Goes First? — D4 · ×2 · 2 parts, 1 type, order matters
- **Chain:** two balls start rolling at the same moment down two equal slides → ball A must reach spring A first: it is thrown up and knocks a lid off a high shelf → ball B, arriving later, lands on spring B → is thrown up through the gap where the lid was → into the goal. If B arrives first, it hits the lid and bounces back.
- **Fixed:** two slides of equal length, springs A and B, the lid on the high shelf, the goal above it.
- **Bin → place:** 2 planks: one bridges ball A straight onto spring A; the other makes a switchback for ball B that adds about 2 seconds. The same planks the other way round (detour on A) is the `wrong` answer.
- **Aha:** a longer path is a way to make something wait.
- **Knobs:** which ball is on which side; detour shape (switchback or a bounce off a wall).
- **Lesson – Order:** In a machine, the order things happen matters. Clear the path first, then send the ball through. A longer path made ball B wait its turn.
  **Quiz:** What had to happen first? — **Knock off the lid** / Launch ball B / Ring a bell

#### 10.9 Team Weight — D3 · ×2 · 2 parts, 1 type, 1 decoy
- **Chain:** a bowling ball and a crate start in different places → the player's two planks bring both onto an iron heavy plate (T7) → neither alone is heavy enough, but together they press it → the Flap Door opens → the star falls into the goal.
- **Fixed:** bowling ball on a left shelf, crate on a right shelf, heavy plate in the middle (wide), Flap Door with star.
- **Bin → place:** 2 planks. **Decoy:** 1 Flip Flap.
- **Aha:** weights add up.
- **Knobs:** which is on which side; plate on a ledge; star elsewhere (plate starts a fan instead).
- **Lesson – Weight adds up:** The heavy plate needed lots of weight. The ball wasn't enough and the crate wasn't enough, but together their weights added up.
  **Quiz:** Two things sit on a scale together. Their weights… — **Add up** / Cancel out / Disappear

### 2.11 Splash Lab (water)

**Role:** floating and sinking, water that pushes and weighs. Introduces the **Water Balloon**
and adds filling (Pail fills under a tap; tanks rise, T5). Retire `tap-switch` (folded into
11.4) and `float-choice` (folded into 11.1). Crossover: water puts out fire is used in Hot Stuff
(16.8), not here.

#### 11.1 Sink or Float (keep, absorbs float-choice) — D1 · ×2 · 1 part, 2 decoys
- Pick the ball that sinks to press the button at the bottom of the tank. Keep.
- **Lesson – Sink or float:** keep existing. **Quiz:** Which ball sank to the button? — **The heavy one** / The light one / The duck

#### 11.2 Float Free (keep) — D1 · ×1
- **Quiz:** Why did the duck rise when the string was cut? — **Ducks float** / Ducks fly / The water pushed it down

#### 11.3 Raft Bridge (keep) — D2 · ×2
- **Quiz:** What held the ball up on the water? — **The floating raft** / A rope / Magic

#### 11.4 Paddle Power (keep paddle-wheel + grand-water) — D2 · ×2 · 1–2 parts
- Version 1: place the paddle wheel on the correct side of the stream. Version 2: also route the ball to the tap's button.
- **Lesson – Water power:** keep existing. **Quiz:** What turned the paddle wheel? — **Falling water** / A hamster / The wind

#### 11.5 Duck Race (keep) — D2 · ×1
- **Quiz:** What pushed the duck along? — **The fan's wind** / A wave / A fish

#### 11.6 Fill the Pail — D2 · ×2 · 2 parts, 2 types
- **Chain:** ball → player's plank → button → the player's tap (startBy button) pours → into the pail on the pulley → the pail fills and gets heavier than the star → the pail sinks, the star rises to its goal.
- **Fixed:** button, pulley with pail and star, ball.
- **Bin → place:** 1 plank, 1 tap (spout, startBy button: it must be placed right over the pail).
- **Aha:** water is heavy.
- **Knobs:** star mass (fill time); pail swings (place the tap over its resting spot).
- **Lesson – Water is heavy:** A bucket of water is surprisingly heavy! As the pail filled up, it got heavier and heavier, until it was heavier than the star.
  **Quiz:** What made the pail heavy? — **The water in it** / The air / Its color

#### 11.7 Rising Tide — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player's fan blows the duck off a shelf → it drops into an empty deep tank → the player's tap fills the tank (T5) → the duck floats up with the water → bobs into the goal at the rim.
- **Fixed:** shelf with duck, the tank (walls, `fillTo` its rim), goal at the rim.
- **Bin → place:** 1 fan, 1 tap.
- **Aha:** make the water come to the duck.
- **Knobs:** tank height; a crate in the tank as a decoy floater (crates sink: lesson repeat); version 3: the duck is replaced by a raft carrying the star ball.
- **Lesson – Floating up:** Things that float always stay at the top of the water. When the water rose, the duck rose with it.
  **Quiz:** The water gets deeper. What does a floating duck do? — **Rises with it** / Sinks / Stays at the bottom

#### 11.8 Splash Down (introduces Water Balloon) — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player's **Water Balloon** rolls down a slide → over a pin the player placed at the slide's end → bursts → its water splashes into a pail on a pulley → the heavier pail sinks → the star rises.
- **Fixed:** slide, pulley with pail and star, a roof over the pail (so the balloon can't simply be dropped in).
- **Bin → place:** 1 water balloon, 1 pin.
- **Aha:** the water inside the balloon can be poured exactly where you pop it.
- **Knobs:** slide side; pail far from the slide (a plank is added to the bin to steer the balloon).
- **Lesson – Splash:** A water balloon is a stretchy bag of water. Pop it, and the water falls out, right where it was.
  **Quiz:** What came out when the water balloon popped? — **Water** / Air / Sand

#### 11.9 Ferry — D3 · ×2 · 2 parts, 2 types
- **Chain:** a ball rolls down a slide onto the player's raft → the player's fan blows the raft across the pond → the raft bumps the far dock → the ball rolls off onto the dock (the dock is level with the raft's deck, sloping slightly away) → into the goal.
- **Fixed:** slide, pond, low dock on the far side, goal.
- **Bin → place:** 1 raft, 1 fan.
- **Aha:** a raft can carry things across water if something pushes it.
- **Knobs:** pond width; slide on the left or right; ball rubber or bowling (bowling sinks the raft lower).
- **Lesson – Boats:** A raft floats and can carry things that would sink on their own. Push the raft, and its cargo goes along for the ride.
  **Quiz:** Why didn't the ball sink? — **The raft carried it** / Balls always float / The fan held it

#### 11.10 Water Winch — D3 · ×2 · 2 parts, 2 types
- **Chain:** ball → player's plank → button → tap pours → onto the player's paddle wheel → the wheel is belted to a winch → the winch lifts the star.
- **Fixed:** button, tap (startBy), winch (belt from the wheel id), star.
- **Bin → place:** 1 plank, 1 paddle wheel (wheel id `wheel`), on the side of the stream that turns it the winch's way.
- **Aha:** falling water can lift things up.
- **Knobs:** winch side; tap height.
- **Lesson – Water mill:** Long ago, people used falling water to turn big wheels that ground flour and lifted heavy loads. Your paddle wheel did the same job.
  **Quiz:** What did people long ago use water wheels for? — **Doing heavy work** / Making it rain / Catching fish

#### 11.11 Low Bridge — D3 · ×2 · 2 parts, 2 types, 1 decoy
- **Chain:** a raft with the star crate on it floats toward a low bridge → it's floating too high to fit under → the player puts a bowling ball on the raft → the raft sinks lower → the player's fan pushes it under the bridge → it reaches the goal on the far side.
- **Fixed:** raft with star crate, pond, low bridge.
- **Bin → place:** 1 bowling ball (placed on the raft), 1 fan. **Decoy:** 1 rubber ball (too light: `wrongSwap`).
- **Aha:** a heavier boat sits lower in the water.
- **Knobs:** bridge height; pond length.
- **Lesson – Floating lower:** The heavier a boat's load, the deeper it sits in the water. Big ships sit low when they're full and high when they're empty.
  **Quiz:** A boat gets a heavy load. It sits… — **Lower in the water** / Higher in the water / On the bottom

### 2.12 Music Room (sound)

**Role:** sound from hits. Shorter bars ring higher, harder hits ring louder, a bell can be a
doorbell (T1: a struck bell, drum or bar is a trigger). `ding`, `scale` and `boom-ding` stay
with fewer copies.

#### 12.1 Ding (keep) — D1 · ×1
- **Quiz:** What made the bell ring? — **The ball hit it** / The wind / A mouse sang

#### 12.2 Boom-Ding (keep) — D2 · ×2
- **Quiz:** Why did the ball bounce so high off the drum? — **The drum skin is springy** / The ball was angry / The drum was hot

#### 12.3 Scale (keep) — D2 · ×2
- **Quiz:** On a xylophone, which bars play high notes? — **The short ones** / The long ones / The red ones

#### 12.4 Pick the Note — D2 · ×2 · 1 part, 2 decoys
- **Chain:** marble rolls down a slide → off the end → onto the player's bar → plays a note → the tune is done only if it is the high note shown on the tune card.
- **Fixed:** slide, tune card (`tune` with the high note), a catch basket.
- **Bin → place:** the 4-cell bar. **Decoys:** the 8-cell and 12-cell bars (`wrongSwap`).
- **Aha:** match length to pitch.
- **Knobs:** which note is asked (low, middle, high).
- **Lesson – Pitch:** A short bar shakes very fast and makes a high sound. A long bar shakes slowly and makes a low sound. How high or low a sound is called pitch.
  **Quiz:** A short bar makes a… — **High sound** / Low sound / No sound

#### 12.5 Two Bells (keep) — D2 · ×1
- **Quiz:** How many bells rang? — **Two** / One / None

#### 12.6 Toss Ding (keep) — D2 · ×1
- **Quiz:** What threw the ball up to the bell? — **The seesaw** / The bell / A balloon

#### 12.7 Doorbell — D3 · ×2 · 2 parts, 2 types
- **Chain:** a bowling ball falls → onto the player's tilted spring → is thrown up into a bell → the bell rings → the hamster wakes up (wakeBy bell, T1) → its conveyor carries the star off.
- **Fixed:** ball, bell, hamster, conveyor, star.
- **Bin → place:** 1 spring, 1 plank (a deflector so the ball, falling back, doesn't land on the conveyor and knock the star the wrong way).
- **Aha:** a bell can be an alarm clock.
- **Knobs:** bell height; hamster side; drum instead of spring (version 3).
- **Lesson – Sound travels:** When the bell rang, it shook the air, and the shaking travelled all the way to the hamster's ears. Sound is shaking air.
  **Quiz:** What is sound? — **Shaking air** / Tiny balls / Light

#### 12.8 Drum Roll — D2 · ×2 · 2 parts, 2 types, 1 decoy
- **Chain:** the chosen ball drops onto the player's drum → bounces → lands on the drum again → and again → three drum hits complete the tune (tune notes [drum, drum, drum]).
- **Fixed:** a hopper with a choice slot: the player places the ball in it. Walls either side of the drum.
- **Bin → place:** 1 drum, 1 rubber ball. **Decoy:** 1 bowling ball (it hits once and stops).
- **Aha:** bouncy things keep coming back for more hits.
- **Knobs:** number of hits (3 or 4); drop height.
- **Lesson – Bouncing back:** The rubber ball kept bouncing, so it hit the drum again and again. Each bounce was a little lower, because some of its energy turned into sound.
  **Quiz:** Why did each bounce get lower? — **Energy turned into sound** / The drum got smaller / Gravity got stronger

#### 12.9 Bell to Bell — D3 · ×2 · 2 parts, 2 types
- **Chain:** the player's spring launches a bowling ball sideways into bell 1 → bell 1 swings hard on its chain → it swings into bell 2 → both ring, in order (ordered tune [bell1, bell2]).
- **Fixed:** two bells hanging close together, ball on a shelf.
- **Bin → place:** 1 spring (tilted), 1 plank (route the ball onto the spring).
- **Aha:** a bell can ring another bell.
- **Knobs:** chain lengths; bell order left to right; distance between them.
- **Lesson – Swing:** The ball's push set the first bell swinging, and the swinging bell carried that push to the next bell. Ding, dong!
  **Quiz:** What rang the second bell? — **The first bell hit it** / The ball hit it / The wind

#### 12.10 Marble Melody — D3 · ×2 · 3 parts, 1 type (3 sizes)
- **Chain:** a marble rolls down three slopes in a zigzag → each slope ends with a gap where a bar goes → the marble rolls over bar 1, bar 2, bar 3 in turn → the tune plays low, middle, high (ordered).
- **Fixed:** the zigzag slopes, tune card.
- **Bin → place:** bars of 12, 8 and 4 cells; each fits any gap, but only one order plays the tune.
- **Aha:** put the long bars first for a tune that goes up.
- **Knobs:** tune going up, down, or low-high-middle.
- **Lesson – Melody:** A melody is notes played in an order. Change the order, and you get a different tune, even with the same notes.
  **Quiz:** What makes a melody? — **Notes in an order** / One loud note / Silence

#### 12.11 Loud and Soft — D2 · ×2 · 2 parts, 1 type
- **Chain:** the player places the marble high up → it falls a long way → the player's plank turns it sideways into the bell at speed → ding. A fixed marble already sits on a low shelf by the bell, rolling gently into it at the start: its tap is below `STRIKE`, so it makes no sound (it shows the problem).
- **Fixed:** bell, the low shelf with the slow marble, a roof over the bell (so the player's marble can't drop straight onto it).
- **Bin → place:** 1 marble, 1 plank.
- **Aha:** a faster hit makes a louder sound.
- **Knobs:** bell height; the drum version (a soft drop doesn't count as a beat).
- **Lesson – Loud and soft:** A hard, fast hit makes a big shake and a loud sound. A gentle tap makes a small shake and a quiet sound.
  **Quiz:** How do you make a bell ring louder? — **Hit it harder** / Hit it softer / Paint it

#### 12.12 Encore — D4 · ×2 · 3 parts, 3 types
- **Chain:** ball drops on the player's drum (beat 1) → bounces up into a bell (beat 2) → the bell opens a Flap Door (openBy bell, T1) → a marble drops onto the player's slanted bar (beat 3) → rolls off into the player's bowl → hamster wakes → winch lifts the star (tune and star both needed).
- **Fixed:** ball, bell, Flap Door with marble, hamster, winch, star, tune [drum, bell, bar] ordered.
- **Bin → place:** 1 drum, 1 bar, 1 bowl.
- **Aha:** music can run a machine.
- **Knobs:** order of instruments; bar length shown on the card.
- **Lesson – Rhythm:** Boom, ding, ting! Sounds spaced out in time make a rhythm. Your machine was a drummer, a bell ringer and a xylophone player all at once.
  **Quiz:** Sounds spaced out in time make a… — **Rhythm** / Rainbow / Rope

### 2.13 Spark Factory (electricity, magnets, light)

**Role:** circuits (a loop, series, parallel), conductors, electromagnets, and light. Introduces
the **Sunbeam kit**: a fixed Sun Window that shines a beam, placeable Mirrors, and a Sun Panel
that closes a circuit while lit. Light is the first "invisible" chain, so the beam is drawn
clearly and shown in edit mode.

#### 13.1 Light It (keep) — D1 · ×2
- **Lesson – Circuit:** keep existing. **Quiz:** What does electricity need to flow? — **A complete loop** / A broken wire / A bell

#### 13.2 Conductor (keep) — D2 · ×1
- **Quiz:** Which ball let electricity through? — **The steel one** / The glass one / The rubber one

#### 13.3 Motor Run (keep) — D2 · ×1
- **Quiz:** What does a motor do with electricity? — **Makes it spin** / Makes it light / Makes it cold

#### 13.4 Magnet Grab (keep) — D2 · ×2
- **Quiz:** What does a magnet pull on? — **Iron and steel** / Glass / Wood

#### 13.5 Series (keep) — D3 · ×1
- **Quiz:** The bulb had two sockets in a row. How many needed a ball? — **Both** / One / None

#### 13.6 Either Way — D2 · ×2 · 2 parts, 2 types, 2 decoys
- **Chain:** the player places a steel ball → it rolls down a slide → the player's plank turns it into socket B → the bulb lights. The bulb has two wires from the battery, one through socket A and one through socket B (parallel). Socket A is under a roof where no ball can reach.
- **Fixed:** battery, bulb (need), sockets A and B, two wires, slide.
- **Bin → place:** 1 steel ball, 1 plank. **Decoys:** a marble and a rubber ball (`wrongSwap`).
- **Aha:** the electricity has two ways round; you only need to close one.
- **Knobs:** which socket is reachable; version 3 (D3): both are reachable but socket A's path needs the decoy plank, so the cheaper path wins.
- **Lesson – Parallel:** This bulb had two paths for the electricity, side by side. Closing either path is enough. That's called a parallel circuit.
  **Quiz:** In a parallel circuit, how many paths need closing? — **Just one** / All of them / None

#### 13.7 Sunbeam (introduces the Sunbeam kit) — D2 · ×2 · 1 part, must rotate
- **Chain:** sunlight shines straight across the room from the Sun Window → hits the player's **Mirror** → bounces down onto the **Sun Panel** on the floor → the panel closes the motor's circuit → the motor turns the conveyor → the star rides off the end.
- **Fixed:** Sun Window (left wall, beam horizontal), Sun Panel on the floor, motor, conveyor, star.
- **Bin → place:** 1 mirror; given flat, it must be turned to 45°.
- **Aha:** a tilted mirror turns light round a corner.
- **Knobs:** panel position; beam height; panel on the ceiling (mirror tilts the other way).
- **Lesson – Reflection:** Light travels in straight lines until it hits something. A mirror bounces it off at the same angle it came in, so a tilted mirror turns the light.
  **Quiz:** What does a mirror do to light? — **Bounces it** / Eats it / Paints it

#### 13.8 Periscope — D3 · ×2 · 2 parts, 1 type
- **Chain:** the beam hits mirror 1 → goes up over a tall wall → hits mirror 2 → goes down to the Sun Panel → the panel switches on the magnet → the magnet pulls the steel star ball across a gap into the goal.
- **Fixed:** window, tall wall, panel, magnet, steel ball rolling toward the gap.
- **Bin → place:** 2 mirrors.
- **Aha:** two mirrors can take light up and over.
- **Knobs:** wall height; beam height; magnet side.
- **Lesson – Periscope:** A periscope uses two mirrors to see over walls. Submarines use one to look above the water while they stay hidden below.
  **Quiz:** How many mirrors does a periscope use? — **Two** / One / Ten

#### 13.9 Shadow Switch — D3 · ×2 · 2 parts, 2 types
- **Chain:** at the start, sunlight falls on the panel, so the electromagnet is on, holding the steel star ball up against it under the ceiling → the player's balloon floats up → the player's slanted plank steers it into the beam → its shadow falls on the panel → the panel turns off → the magnet lets go → the star drops into the goal below.
- **Fixed:** window, panel, magnet (wired via the panel) with steel star stuck to it, goal below.
- **Bin → place:** 1 balloon, 1 plank (as a slanted ceiling).
- **Aha:** blocking light is a way to switch something off.
- **Knobs:** beam height; balloon start (rope tethered to the floor and released by a button in version 3).
- **Lesson – Shadows:** Light can't go through solid things, so they make a shadow behind them. The balloon's shadow made the panel go dark.
  **Quiz:** What is a shadow? — **Where light is blocked** / A dark balloon / Black paint

#### 13.10 Magnet Sorter — D3 · ×2 · 2 parts, 2 types
- **Chain:** a steel ball and a glass marble roll down the same slide → past the player's magnet → the magnet pulls the steel ball sideways into the socket beside it → the bulb lights → the marble, which the magnet ignores, rolls on along the player's plank into the goal (bulb and marble goal both needed).
- **Fixed:** slide, socket on the floor, battery, bulb (need), goal far right.
- **Bin → place:** 1 magnet (wired directly to the battery), 1 plank.
- **Aha:** a magnet can tell steel from glass.
- **Knobs:** order of the balls; socket depth; marble goal height.
- **Lesson – Magnetic:** Magnets only pull on some metals, like iron and steel. Glass, wood and rubber don't feel the pull at all.
  **Quiz:** Will a magnet pull a glass marble? — **No** / Yes / Only on Sundays

#### 13.11 Motor Winch — D2 · ×2 · 2 parts, 2 types
- **Chain:** ball → player's plank → button → motor (placed, belted to the winch) → the winch lifts the star.
- **Fixed:** button, battery, wire (battery → motor via button), winch, star.
- **Bin → place:** 1 plank, 1 motor (id `motor`: the belt and wire refer to it; it must stand on the floor below the winch so the belt reaches).
- **Aha:** a motor is a hamster that runs on electricity.
- **Knobs:** button position; winch side.
- **Lesson – Electric motor:** A motor uses electricity to spin. Spinning things can wind ropes, turn belts and drive wheels.
  **Quiz:** What does a motor need to spin? — **Electricity** / Snacks / Water

#### 13.12 Blocked Beam — D3 · ×2 · 2 parts, 2 types
- **Chain:** a crate on a shelf blocks the sunbeam → the player's mouse pushes the crate off the shelf → the beam shines on → hits the player's mirror → onto the panel → the magnet switches on → it grabs the steel star ball rolling toward a pit and pulls it to safety in the goal.
- **Fixed:** window, the shelf with the crate in the beam, panel, magnet, steel ball on a slope toward the pit.
- **Bin → place:** 1 mouse, 1 mirror.
- **Aha:** move the thing in the way, then aim the light.
- **Knobs:** crate on the left or right (mouse flip); mirror angle.
- **Lesson – Light blocked:** Light can't go through a crate. When the mouse moved the crate, the light could shine through to the mirror.
  **Quiz:** Why couldn't the light reach the mirror at first? — **The crate blocked it** / It was night / The mirror was asleep

#### 13.13 Chain of Sparks — D4 · ×2 · 2 parts, 2 types
- **Chain:** steel ball A drops into socket 1 → socket 1 switches on the magnet → the magnet pulls steel ball B off its shelf → ball B rolls down the player's plank into socket 2 → socket 2 completes the bulb's circuit → the bulb lights.
- **Fixed:** ball A on a slide, socket 1, ball B on its shelf, socket 2, battery, bulb (need), wires.
- **Bin → place:** 1 magnet (wired via socket 1), 1 plank. The magnet must be close enough to pull B off the shelf but placed so B falls short of it, onto the plank.
- **Aha:** one circuit can switch on another.
- **Knobs:** shelf heights; which side the bulb is on.
- **Lesson – Electromagnet:** An electromagnet is only a magnet while electricity flows through it. Switch the electricity on, and it pulls. Switch it off, and it stops.
  **Quiz:** When does an electromagnet pull? — **When electricity flows** / Always / Never

#### 13.14 Bright Idea — D5 · ×2 · 3 parts, 2 types
- **Chain:** sunlight → mirror 1 → mirror 2 → panel → motor → conveyor carries a steel ball → it drops into a socket → the bulb lights → the lit bulb switches on a fan (startBy bulb, T1) → the fan blows the star balloon out from under a roof → up to the goal.
- **Fixed:** window, panel, motor, conveyor, steel ball, socket, bulb, fan, balloon.
- **Bin → place:** 2 mirrors, 1 plank (the conveyor throws the ball past the socket without it).
- **Aha:** light makes electricity, electricity makes motion, motion makes light again.
- **Knobs:** wall between window and panel or not; fan side.
- **Lesson – Energy changes:** Energy keeps changing form: sunlight became electricity, electricity became movement, and movement turned the bulb on. It never disappears; it just changes.
  **Quiz:** What happens to energy? — **It changes form** / It disappears / It gets heavier

### 2.14 Wild Garden (plants and nature)

**Role:** living parts: bouncy mushrooms, drifting leaves, apple trees, sunflowers that grow and
push. Crossover in the last third: a Water Balloon waters a plant. Existing families stay with
fewer copies.

#### 14.1 Mushroom Hop (keep) — D1 · ×2
- **Quiz:** Why did the bowling ball bounce on the mushroom? — **The mushroom is springy** / The ball was light / It was windy

#### 14.2 Leaf Drift (keep) — D1 · ×2
- **Quiz:** Why does a leaf fall slowly? — **The air holds it up** / It's heavy / It's sleepy

#### 14.3 Apple Drop (keep) — D2 · ×2
- **Quiz:** What made the apple fall? — **The tree was bumped** / The apple jumped / It was night

#### 14.4 Grow Up (keep) — D2 · ×2
- **Quiz:** What does a plant need to grow? — **Water** / Sand / Noise

#### 14.5 Bounce Bonk (keep) — D2 · ×1
- **Quiz:** What did the ball bounce off before hitting the tree? — **The mushroom** / The apple / The sun

#### 14.6 Beanstalk Elevator — D3 · ×2 · 2 parts, 2 types
- **Chain:** ball → button → tap pours → into the player's pot → the sunflower grows → lifts a rubber ball sitting on its head → the ball meets the player's slanted plank (a ceiling) → it is pushed off the head sideways onto a high shelf → rolls along it → bumps the tree trunk → the apple falls into the goal.
- **Fixed:** button and its ball, tap (startBy button), a rubber ball resting at the spot the pot must go (it sits on a fixed peg until the head reaches it), high shelf, tree, goal.
- **Bin → place:** 1 pot (grow 10), 1 plank.
- **Aha:** a growing plant can be an elevator.
- **Knobs:** shelf height; tree side; the ball's cargo (bowling ball: then it bumps the tree harder and can reach a tree further away).
- **Lesson – Growing:** Plants grow toward the light, and they can lift things as they grow. A sunflower can grow taller than a grown-up in one summer!
  **Quiz:** What can a growing plant do? — **Lift things up** / Fly / Sing

#### 14.7 Rain Dance (crossover: Water Balloon) — D3 · ×2 · 2 parts, 2 types
- **Chain:** the player's Water Balloon rolls off a branch-shelf → falls onto the player's pin → bursts right over the pot → the splash waters the flower (T: a splash waters for 2 s) → the sunflower grows a little → lifts the apple on its head into the goal.
- **Fixed:** the shelf, the pot with an apple on its head, a roof over the pot so nothing can be dropped straight in, goal.
- **Bin → place:** 1 water balloon, 1 pin. Goal text: "A water balloon is full of water. Pop it with the pin over the flower pot!"
- **Aha:** you can water a plant from far away.
- **Knobs:** pot position; how many cells the goal is above the head (one balloon's worth of growth, or two balloons: version 3).
- **Lesson – Rain:** Plants drink water through their roots. Rain soaks into the soil, and the roots suck it up so the plant can grow.
  **Quiz:** How do plants drink water? — **Through their roots** / Through their petals / They don't drink

#### 14.8 Two Trees — D3 · ×2 · 2 parts, 2 types
- **Chain:** a bowling ball rolls off a shelf → bounces off the player's mushroom → lands on tree 1's leafy crown (bump: apple 1 falls into basket 1) → rolls off the crown → onto the player's plank → rolls into tree 2's trunk (bump: apple 2 falls into basket 2).
- **Fixed:** start shelf, two trees, two apples, two baskets.
- **Bin → place:** 1 mushroom, 1 plank.
- **Aha:** one ball, two bumps: keep it going after the first.
- **Knobs:** tree spacing; tree 2 facing either way; heights.
- **Lesson – Keep going:** After bumping the first tree, the ball still had lots of energy left, enough to bump another one.
  **Quiz:** How many trees did one ball bump? — **Two** / One / Three

#### 14.9 Sunflower Lever — D3 · ×2 · 2 parts, 2 types
- **Chain:** the tap pours from the start → the player's pot, placed under the low end of a seesaw (held down by a crate), catches the water → the sunflower grows → slowly pushes that end up → the other end goes down → onto the player's button → the button snips the tether on a pulley's counterweight → the weight drops → the star rises into the high goal.
- **Fixed:** seesaw with the crate on one end, tap, pulley with counterweight (tether cutBy the player's button) and star, high goal.
- **Bin → place:** 1 pot, 1 button (T2).
- **Aha:** growing plants push hard, slowly.
- **Knobs:** seesaw length; which end; star a ball or crate.
- **Lesson – Plant power:** Growing plants push very slowly but very strongly. Tree roots can even crack a sidewalk!
  **Quiz:** What can growing tree roots do? — **Crack a sidewalk** / Run away / Make music

#### 14.10 Apple Snack — D3 · ×2 · 2 parts, 2 types
- **Chain:** a bowling ball → bounces off the player's mushroom → into the tree → the apple falls → into the player's bowl → the hamster wakes (an apple is a fine snack) → its winch lifts the star.
- **Fixed:** ball, tree, apple, hamster, winch, star.
- **Bin → place:** 1 mushroom, 1 bowl.
- **Aha:** the apple is the snack.
- **Knobs:** tree direction (apple falls left or right); bowl on a shelf.
- **Lesson – Food is fuel:** Food gives animals energy to move. The apple gave the hamster the energy to run, and its running lifted the star.
  **Quiz:** What gives animals energy? — **Food** / Rain / Shadows

### 2.15 Windy Hill (wind and flight)

**Role:** wind as a source of power and flight: lift from speed, rising air, sails, pinwheels.
Existing families stay with fewer copies.

#### 15.1 Take-Off (keep) — D1 · ×2
- **Quiz:** What holds a paper plane up? — **Air flowing past its wings** / A string / Magnets

#### 15.2 Hangar (keep) — D2 · ×1
- **Quiz:** A plane glides. Which way does it slowly go? — **Down** / Up / Backwards

#### 15.3 Updraft (keep) — D2 · ×2
- **Quiz:** What did the vent's air do to the plane? — **Lifted it up** / Pushed it down / Nothing

#### 15.4 Sail Away (keep) — D2 · ×1
- **Quiz:** What does a sail catch? — **The wind** / Fish / Rain

#### 15.5 Wind Power (keep) — D2 · ×2
- **Quiz:** What spun the pinwheel? — **The wind** / A motor / A hamster

#### 15.6 Spring Glider — D3 · ×2 · 2 parts, 2 types, must rotate
- **Chain:** a ball rolls onto a button → the player's Pop-Up Spring (startBy button) fires → the paper plane the player set on it is launched fast at an angle → its speed gives it lift → it glides right across the room into the hangar.
- **Fixed:** button and ball, hangar on the far side, a hedge (tall wall) halfway.
- **Bin → place:** 1 spring (tilt 30°), 1 plane (on the spring's plate, nose forward: flip if needed).
- **Aha:** a fast launch gives a plane lift.
- **Knobs:** hangar height; hedge position; a fan headwind (version 3).
- **Lesson – Speed makes lift:** The faster a plane goes, the more the air pushes up on its wings. A strong launch gave it lots of speed, and lots of lift.
  **Quiz:** What gives a plane more lift? — **Going faster** / Being heavier / Going slower

#### 15.7 Pinwheel Winch — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player's fan blows on the player's pinwheel → the pinwheel spins → its belt turns the winch → the winch lifts the star.
- **Fixed:** winch (belt from pinwheel id), star, goal.
- **Bin → place:** 1 fan, 1 pinwheel (must be placed where the belt reaches: within a marked range below the winch).
- **Aha:** wind can lift things, with a little help.
- **Knobs:** fan direction (flip); a wall between them (version 3: a vent below the pinwheel instead).
- **Lesson – Windmill:** A windmill catches the wind and turns it into spinning. People have used windmills for hundreds of years to pump water and grind grain.
  **Quiz:** What does a windmill turn wind into? — **Spinning** / Rain / Light

#### 15.8 Sail Button — D3 · ×2 · 2 parts, 2 types
- **Chain:** the player's fan blows the sail cart along a track → the cart rolls onto a button → the vent switches on → the rising air lifts the paper plane off its shelf → up into the high hangar.
- **Fixed:** cart, track, button, vent (startBy button) under a shelf with the plane.
- **Bin → place:** 1 fan, 1 plank (the track has a gap; the plank bridges it).
- **Aha:** one wind starts another wind.
- **Knobs:** cart going left or right; hangar side.
- **Lesson – Sailing:** A sail catches moving air, and the air's push moves the cart. Sailboats have crossed whole oceans pushed only by the wind.
  **Quiz:** What pushes a sailboat? — **The wind** / A motor / The fish

#### 15.9 Plane Strike — D3 · ×2 · 2 parts, 2 types
- **Chain:** the player's fan launches the plane off a high shelf → it glides down and hits the top of the first domino → the row falls → the last domino presses a button → a Flap Door drops the star into the goal.
- **Fixed:** plane on its shelf, button, Flap Door with star.
- **Bin → place:** 1 fan, 1 domino row (placed where the plane's glide comes down to domino height).
- **Aha:** find where the glide path meets the dominoes.
- **Knobs:** shelf height (glide distance); row length.
- **Lesson – Glide path:** A gliding plane comes down slowly in a long, gentle slope. Its path is called a glide path, and pilots use it to land.
  **Quiz:** A gliding plane comes down… — **Slowly, in a long slope** / Straight down / Not at all

#### 15.10 Two Planes, One Fan — D4 · ×2 · 2 parts, 2 types
- **Chain:** the player's fan blows both planes off two stacked shelves at once → plane 1 glides down into the low hangar → plane 2 flies over the player's vent → the rising air lifts it into the high hangar.
- **Fixed:** two shelves stacked 2 cells apart (both in one fan's stream), low hangar, high hangar. Two goals.
- **Bin → place:** 1 fan, 1 vent.
- **Aha:** one push for both, then a lift for one.
- **Knobs:** hangar order; shelves facing left or right.
- **Lesson – Rising air:** Warm air rising from the ground makes updrafts. Birds and gliders ride them to climb high without flapping.
  **Quiz:** What do birds ride to climb without flapping? — **Rising air** / Rain / Clouds' shadows

### 2.16 Hot Stuff (fire)

**Role:** fire needs fuel, heat and air; paper burns fast and logs burn slow; heat rises and can
lift and spin things; water stops fire; fire can be carried. Introduces the **Sky Lantern** and
the **Magnifier** (the Sunbeam kit's fire tool; mirrors appear here fixed or placeable, with goal
text explaining them).

Rules kept: exactly one "jump the gap" concept (16.2) and exactly one "candle burns a support so
something drops" concept (16.1). Everything else is a different kind of fire chain: fire that
climbs, carries, races, lifts, spins, is aimed by sunlight, or is stopped by water.
Retire `fire-climb` (candle-under-the-right-fuse is another "make it drop"), `grand-fire` (a
second burn-the-support), and fold `rocket-apple` into 16.3.

#### 16.1 Candle Trap (keep `paper-trap`: the one "burn the support") — D1 · ×2 · 1 part
- Candle on the little ledge burns the paper floor; the ball drops into the star. Keep.
- **Lesson – Burning:** keep existing. **Quiz:** What happened to the paper in the flame? — **It burned away** / It got wet / It grew

#### 16.2 Fire Relay (keep: the one "jump the gap") — D2 · ×2 · 1 part
- Lay paper across the gap between two logs so the fire reaches the fuse. Keep.
- **Lesson – Spreading:** keep existing. **Quiz:** Why did the fire stop at the gap? — **Nothing to burn there** / It got tired / It was too dark

#### 16.3 Rocket Ding (keep, absorbs `rocket-apple`) — D2 · ×2 · 1 part
- Stand the rocket by the candle under the right bell; version 3 aims it at the apple tree instead. Keep.
- **Lesson – Thrust:** keep existing. **Quiz:** The rocket pushed hot gas down. Which way did the rocket go? — **Up** / Down / Sideways

#### 16.4 Counterweight Burn — D2 · ×2 · 2 parts, 1 type, must rotate
- **Chain:** a candle burns on the floor → the player's paper strip, stood upright beside it, catches → the fire climbs to the top → lights the player's second strip, laid flat across to the counterweight's tether rope → the tether burns through → the heavy weight falls → the pulley lifts the star *up* into a high goal.
- **Fixed:** candle, pulley with weight (tethered by a rope to a floor ring) and star, high goal. The pulley rope itself is an iron chain (T9), so burning near it does nothing.
- **Bin → place:** 2 paper strips (one must be rotated upright: rot 6).
- **Aha:** burning a rope can make something go *up*.
- **Knobs:** tether height; candle side; version 3: a second, decoy tether made of iron chain hangs nearer the candle, so the obvious spot is wrong.
- **Lesson – Heat rises:** Hot air rises, so flames climb upward. The fire ran up your paper to the rope, and once the rope burned, the heavy weight pulled the star up.
  **Quiz:** Which way does fire climb? — **Up** / Down / It doesn't move

#### 16.5 Angel Chimes — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player's candle warms the air above it (T6) → the warm air rises → spins the player's pinwheel, set right above the flame → its belt turns the winch → the winch lifts the star.
- **Fixed:** winch (belt from the pinwheel id), star, goal; no fans or vents anywhere.
- **Bin → place:** 1 candle, 1 pinwheel (within a marked belt range under the winch).
- **Aha:** a candle can make wind, by heating air.
- **Knobs:** winch side; a shelf for the candle so the pinwheel must go high.
- **Lesson – Warm air:** Warm air is lighter than cold air, so it rises. Rising air can spin things, like the little angel chimes some families light at holiday time.
  **Quiz:** Warm air is lighter, so it… — **Rises** / Sinks / Freezes

#### 16.6 Light the Sky (introduces Sky Lantern) — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player sets the **Sky Lantern** above a candle → the lantern fills with hot air → rises → bumps into the player's slanted plank → slides up it to a high shelf → the little flame under the lantern lights the fuse of a rocket waiting on the shelf → the rocket shoots up → rings the bell.
- **Fixed:** candle on the floor, high shelf with a rocket whose fuse hangs over its edge, bell above, tune [bell].
- **Bin → place:** 1 lantern, 1 plank (as a slanted ceiling).
- **Aha:** the lantern carries fire up to where it's needed.
- **Knobs:** shelf side; plank slope; rocket replaced by a hanging paper fuse to a tether (version 3: then a balloon tied to the star with an iron chain rises when the tether burns).
- **Lesson – Hot air lifts:** Heating the air inside the lantern makes it lighter than the air outside, so the lantern floats up, just like a hot-air balloon.
  **Quiz:** What makes a hot-air balloon rise? — **Hot air inside it** / Cold water / Heavy sand

#### 16.7 Keep It Warm — D3 · ×2 · 2 parts, 2 types, 1 decoy
- **Chain:** a far-off candle lights a long paper fuse, already laid → the fuse burns along the floor to a stone hearth under a lantern → whatever fuel the player put on the hearth catches → the lantern needs about 2 seconds of heat to fill → a log burns long enough, and the lantern rises → it hits the player's slanted plank → slides through a chimney → floats up into the sky goal.
- **Fixed:** candle, fuse, hearth (a small stone ledge), lantern on it, chimney opening off to one side, goal above.
- **Bin → place:** 1 log (on the hearth), 1 plank. **Decoy:** 1 paper sheet (`wrongSwap`): it flares and is gone before the lantern is full.
- **Aha:** slow fuel gives long heat.
- **Knobs:** chimney side; fuse length; lantern tied to a marble to carry up (version 3, needs the log *and* a second log).
- **Lesson – Slow and fast fuel:** Paper burns fast and is gone in a flash. A log burns slowly and gives off heat for a long time. That's why campfires use logs.
  **Quiz:** Which burns longer? — **A log** / A sheet of paper / They're the same

#### 16.8 Fire Fork (crossover: tap) — D3 · ×2 · 2 parts, 2 types
- **Chain:** a candle lights a paper fuse that splits in two → the short branch races toward a rope holding a sandbag above the star crate (if it burns, the sandbag lands on the star and pins it down) → the player's plank sends a rolling ball onto a button → the tap (placed by the player over the short branch, startBy button) pours and soaks it → wet paper won't burn, so the fire stops there → the long branch climbs to the counterweight's tether → the tether burns → the star rises to its goal.
- **Fixed:** candle, forked fuse, sandbag on a rope, pulley, counterweight with tether, star, button and ball. Goal text: "The tap pours water. Wet paper won't burn!"
- **Bin → place:** 1 tap (over the short branch), 1 plank.
- **Aha:** water can choose which way the fire goes.
- **Knobs:** which branch is the bad one; ball route length (it must win the race to the button with a clear margin).
- **Lesson – Water stops fire:** Water cools things down, and soaked things won't burn. That's why firefighters spray water: it takes away the heat a fire needs.
  **Quiz:** Why does water put out fire? — **It cools it down** / It's blue / It's heavy

#### 16.9 Sunspot (introduces Magnifier) — D3 · ×2 · 2 parts, 2 types, must rotate
- **Chain:** sunlight comes in through a high window → hits the player's mirror → goes down through the player's **Magnifier** → the lens bends the light to a hot spot → the hot spot lands on a paper fuse → the fuse burns up to the tether holding a balloon down → the tether burns through → the balloon (tied to the star crate with an iron chain) floats up, lifting the star into the attic goal.
- **Fixed:** Sun Window, the paper fuse, balloon with tether and chained star, attic goal. Goal text: "A magnifying glass bends sunlight into one hot spot. Only grown-ups should ever try this!"
- **Bin → place:** 1 mirror (rotate), 1 magnifier (its hot spot is 4 cells beyond it, drawn as a dotted circle in edit mode).
- **Aha:** the sun can start a fire, if you gather its light to a point.
- **Knobs:** window height; fuse position; version 3: no mirror needed, but the lens must be tilted.
- **Lesson – Lens:** A magnifying glass is a lens. It bends sunlight so it all meets at one tiny spot, and that spot gets very hot. Never try this without a grown-up!
  **Quiz:** What does a magnifying glass do to sunlight? — **Bends it to one spot** / Makes it cold / Turns it blue

#### 16.10 Drawbridge — D4 · ×2 · 3 parts, 3 types, must flip
- **Chain:** the player puts a candle on the wind-up mouse's back (T4) → the mouse, which fits only facing away from the castle, walks into the player's wall → turns round → walks through a low tunnel → its flame reaches the rope holding the castle's drawbridge up (a Flap Door standing upright, `heldBy` that rope, T3) → the rope burns → the drawbridge swings down across the moat → the star ball that was resting against it rolls across → into the castle goal.
- **Fixed:** low tunnel, the rope (from the drawbridge's top down to a ring beside the tunnel exit, so it passes at flame height), moat, drawbridge, star ball, castle goal.
- **Bin → place:** 1 mouse, 1 candle (placed on the mouse), 1 plank (the wall).
- **Aha:** fire can go where your hand can't, if something carries it.
- **Knobs:** tunnel length; wall position; castle on the left or right.
- **Lesson – Carrying fire:** Long ago, people carried fire from place to place with torches and lanterns. Your mouse carried the flame through the tunnel.
  **Quiz:** How did the flame get through the tunnel? — **The mouse carried it** / It jumped / The wind blew it

#### 16.11 Rocket Race — D3 · ×2 · 2 parts, 1 type, order matters
- **Chain:** one candle lights two fuses at once: a paper fuse (fast) and a log fuse (slow) → each leads to a rocket → the rocket on the paper fuse launches first, then the other → each rocket rings the bell the player hung above it → the tune must go low then high.
- **Fixed:** candle, both fuses, both rockets, two bell mounts, tune [low, high] ordered.
- **Bin → place:** the low bell and the high bell (bells are placeable). Low over the paper-fuse rocket, high over the log-fuse rocket. Swapped is the `wrong` answer.
- **Aha:** the fast fuse rings first, so put the first note there.
- **Knobs:** which side is paper; tune high then low.
- **Lesson – Race:** The paper fuse burned faster than the log, so its rocket launched first. Fast fuel and slow fuel are a way to make things happen in order.
  **Quiz:** Which fuse burned faster? — **The paper one** / The log one / They tied

#### 16.12 Grand Fireworks — D4 · ×2 · 3 parts, 3 types
- **Chain:** the player's rocket, stood by the candle, is lit → it shoots up → rings the player's bell → the bell opens a Flap Door (openBy bell, T1) → a bowling ball drops → rolls down the player's plank → into a pail on a pulley → the pail sinks → the star rises.
- **Fixed:** candle, Flap Door with bowling ball, pulley with pail and star.
- **Bin → place:** 1 rocket, 1 bell, 1 plank.
- **Aha:** fire, sound, gravity and a pulley in one chain.
- **Knobs:** door position; pail side; bell note.
- **Lesson – Fireworks:** Fireworks are rockets packed with special powder. Real fireworks are dangerous, and only trained grown-ups set them off.
  **Quiz:** Who should set off real fireworks? — **Trained grown-ups** / Kids / Hamsters

### 2.17 Block Quarry (blocks, kegs, carts)

**Role:** materials. Dirt, sand and wood break; stone doesn't; sand falls; wood burns; a blast
pushes; carts carry and fling. Opens after Hot Stuff, so fire is free to use. Existing families
stay with fewer copies.

#### 17.1 Blast Wall (keep) — D1 · ×2
- **Quiz:** What can a blast break? — **Dirt, sand and wood** / Stone / Nothing

#### 17.2 Block Bridge (keep) — D2 · ×2
- **Quiz:** Which blocks stay put in mid-air? — **Dirt, stone and wood** / Sand / Crystal

#### 17.3 Sand Drop (keep) — D2 · ×1
- **Quiz:** What did the sand do when the wood burned? — **Fell down** / Floated / Melted

#### 17.4 Cart Run (keep) — D2 · ×1
- **Quiz:** What did the cart need to start rolling? — **The block moved away** / A push from a fan / A bell

#### 17.5 Chain Blast (keep) — D3 · ×1
- **Quiz:** What lit the second keg? — **The first blast** / A candle / The sun

#### 17.6 Block Stop (keep) — D1 · ×1
- **Quiz:** What stopped the ball? — **The block** / The wind / Nothing

#### 17.7 Stone Shield — D3 · ×2 · 2 parts, 2 types, 1 decoy
- **Chain:** the candle lights the player's keg → boom → the dirt wall breaks and the boulder behind it rolls out into its goal → the crystal star on a wooden shelf right next to the wall survives, because the player's stone block stood between it and the keg (the blast doesn't pass through stone: engine note in 3.11).
- **Fixed:** candle, dirt wall with boulder behind, wooden shelf with crystal, two goals (boulder at the exit, crystal still on its shelf).
- **Bin → place:** 1 keg, 1 stone block. **Decoy:** 1 dirt block (`wrongSwap`: it breaks too).
- **Aha:** use the strong material as a shield.
- **Knobs:** shelf above or beside the keg; version 3: two stone blocks to make a bridge that must survive the blast.
- **Lesson – Strong materials:** Stone is much harder than dirt or wood. Builders choose strong materials for the parts that must not break.
  **Quiz:** Which block survived the blast? — **Stone** / Dirt / Wood

#### 17.8 Blast Off — D2 · ×2 · 2 parts, 2 types
- **Chain:** the player's candle lights the player's keg, set right behind a mine cart → boom → the blast shoves the cart → up a steep ramp → over the hump → the cart rolls down the far side into the goal with the crystal inside.
- **Fixed:** cart with crystal at the bottom of the ramp, hump, goal.
- **Bin → place:** 1 keg, 1 candle.
- **Aha:** a blast is a big push.
- **Knobs:** ramp height (keg closer = bigger push); cart facing left or right.
- **Lesson – Explosion:** An explosion pushes everything around it away, very fast. Miners used careful blasts to move rock, but it's very dangerous.
  **Quiz:** What does an explosion do to things nearby? — **Pushes them away** / Pulls them in / Makes them sleep

#### 17.9 Lit on the Go — D3 · ×2 · 2 parts, 2 types
- **Chain:** a mine cart rolls down a long rail with the player's keg in it → passes the player's candle, standing beside the rail → the keg's fuse is lit as it goes by → the cart keeps rolling → stops against the dirt wall at the bottom → the fuse burns down → boom → the wall breaks → the crystal that was stuck behind it falls into the goal.
- **Fixed:** cart at the top of the rail, the rail, dirt wall at the bottom, crystal behind it, goal below.
- **Bin → place:** 1 keg (in the cart), 1 candle (beside the rail, low enough that the keg passes through its flame). If the candle is too near the top, the keg goes off halfway down: a `wrong` answer.
- **Aha:** light the fuse on the way, close enough to the end.
- **Knobs:** rail length; rail direction; wall height.
- **Lesson – Fuse:** A fuse is a slow-burning string. It gives a delay between lighting it and the bang, so there is time to get away, or to roll somewhere.
  **Quiz:** What does a fuse give you? — **Time before the bang** / A bigger bang / Light

#### 17.10 Fill the Hole — D3 · ×2 · 2 parts, 2 types
- **Chain:** the player's candle lights the player's keg under a dirt shelf piled with sand blocks → boom → the shelf breaks and the dirt block holding back the mine cart breaks too → the sand falls into the pit below and fills it level → the cart rolls down and over the filled pit → into the goal.
- **Fixed:** dirt shelf with sand blocks above the pit, cart held by a dirt block, pit, goal.
- **Bin → place:** 1 keg (where its reach covers both the shelf and the cart's block), 1 candle.
- **Aha:** one blast, two jobs: drop the sand and free the cart.
- **Knobs:** pit width (number of sand blocks); cart side.
- **Lesson – Fill it in:** Sand pours and piles up, so it fills holes. Builders fill holes with sand and gravel to make the ground flat and strong.
  **Quiz:** Why did the sand fill the hole? — **It falls and piles up** / It floats / It's sticky

#### 17.11 Boulder Bowling — D3 · ×2 · 2 parts, 2 types
- **Chain:** the candle lights the player's keg → boom → the dirt plug breaks → the boulder rolls down a long slope → into the player's domino row → the row falls → the last domino presses a button → the motor runs the winch → the winch lifts the crystal into the goal.
- **Fixed:** candle, plug and boulder, slope, button, battery, motor, winch, crystal.
- **Bin → place:** 1 keg, 1 domino row (far enough from the keg that the blast doesn't knock it over early).
- **Aha:** keep the dominoes out of the blast, but in the boulder's path.
- **Knobs:** slope length; keg side of the plug.
- **Lesson – Rolling stone:** Once a heavy boulder starts rolling downhill, it's very hard to stop. It knocked the dominoes over easily.
  **Quiz:** What made the boulder roll? — **Gravity on the slope** / The dominoes / The crystal

#### 17.12 Grand Quarry — D5 · ×2 · 3 parts, 3 types
- **Chain:** the mouse carries the player's candle (T4) into a tunnel → the flame lights a keg at the tunnel's end → boom → the dirt floor above breaks → the mine cart that was sitting on it drops onto a lower rail → rolls down → hits the player's stone block stop → the cart stops dead, but the crystal in it keeps going → flies out → into the goal.
- **Fixed:** tunnel and keg, dirt floor with cart and crystal, lower rail, goal beyond the end of the rail.
- **Bin → place:** 1 mouse, 1 candle, 1 stone block.
- **Aha:** stop the cart and the load keeps going.
- **Knobs:** rail direction; where the stop goes (it decides how far the crystal flies).
- **Lesson – Inertia:** Moving things keep moving until something stops them. The cart was stopped, but nothing stopped the crystal, so it flew on. That's why we wear seat belts!
  **Quiz:** Why do we wear seat belts? — **We keep moving when the car stops** / They look nice / To stay warm

---

## 3. New parts

Ten parts (the Sunbeam kit counts as one: it's one idea in four pieces). Each one was picked
because it creates a *kind* of puzzle the game can't make today, not just another way to move a
ball. Sizes are cells (1 cell = 0.25 m); forces are SI, matching `geometry.ts`. Every part is
deterministic: no randomness, all state changes on ticks, all thresholds fixed.

### 3.1 Flip Flap (one-way gate) — introduced in The Workshop

- **What it does:** a little hinged door that swings open when pushed from one side, and won't
  open from the other side. Things get through one way only.
- **Physics:** a thin plank 3 cells long (`PLANK.thinHh`), density 0.5, on a revolute joint at its
  top end (the hinge), mounted on a small fixed bracket. Joint limits 0° to +80° (opens away from
  the "in" side only); light joint friction (0.02 N·m) so it swings shut by gravity after a ball
  passes. The bracket is static; only the flap moves.
- **Player:** place; tap to rotate in 90° steps (hanging down, or lying flat as a floor/ceiling
  hatch); flip to choose which side it opens toward (stored as rot 12, like fans).
- **Used in:** Workshop (1.10, decoy in 1.11), Up and Away (3.7 v3), Balloon Sky (7.5 v3),
  Grand Machines (9.6), Brain Busters (10.3 v2, decoy in 10.9).
- **Why:** it gives the first "which way?" puzzle with no power or timing involved, and it lets
  puzzles *trap* things (stopping, not starting). Lying flat, it lets balloons up but nothing down.

### 3.2 Winch — introduced in Hamster House

- **What it does:** a drum on a ceiling bracket that winds in its rope when something turns it
  (a belt from a hamster, motor, paddle wheel or pinwheel). Whatever is tied on goes up.
- **Physics:** a static drum, radius 0.2 m (1.6 cells across), with a new link
  `{ type: 'winch', winch, b }`: a Box2D rope (max-distance) joint from the drum's bottom to `b`.
  While the belt source turns, the joint's max length shrinks at 0.4 m/s × (source speed ÷ its
  normal speed), down to 0.5 m, then stops. It never unwinds (ratchet). Belts already link a
  source to a target, so `belt from: hamster to: winch` just works.
- **Player:** usually fixed. Placeable later (Brain Busters) with a fixed id.
- **Used in:** Hamster House (2.5, 2.7, 2.9, 2.10), Tip and Toss (5.5), Breezy (8.8), Grand (9.5),
  Splash (11.10), Music (12.12), Spark (13.11), Garden (14.10), Windy (15.7), Hot Stuff (16.5),
  Quarry (17.11).
- **Why:** today every power source (hamster, motor, paddle wheel, pinwheel) can only drive a
  conveyor, so every powered puzzle ends with "the star slides off the belt". The winch gives
  every one of them a second, vertical job and makes "lift" puzzles possible.

### 3.3 Flap Door (trapdoor) — introduced in Up and Away

- **What it does:** a floor panel that swings down and open when a trigger fires (or when the
  rope holding it shut burns or is cut). Mounted upright, it is a drawbridge that falls outward.
- **Physics:** a plank 4–8 cells long, hinged at one end by a revolute joint. While closed, the
  joint is locked (limits 0°, 0°). When `openBy` fires (T1: any trigger; T8: a list means all of
  them), the limits change to 0° to −90° and gravity swings it open. With `heldBy: ropeId` (T3),
  it opens when that rope is cut or burned. It stays open.
- **Player:** usually fixed. Placeable when its `openBy` names a fixed trigger (the template
  carries the field). Flip chooses the hinge end.
- **Used in:** Up and Away (3.5, 3.8), Tip and Toss (5.8), Domino Alley (6.6), Balloon Sky (7.8
  as a ceiling hatch), Grand (9.5), Brain Busters (10.3, 10.9), Music (12.12), Windy (15.9), Hot
  Stuff (16.10, 16.12).
- **Why:** a button can then make something *fall from a place the player can't reach*, which
  connects distant parts of a room. And it turns the result of any trigger (a bell, a bulb, a
  heavy plate, two buttons) into motion.

### 3.4 Pail — introduced in Up and Away

- **What it does:** an open bucket with a handle. It catches things dropped into it, hangs from
  ropes and pulleys, and fills with water under a running tap. Heavier pail, heavier side.
- **Physics:** a U of three rounded boxes: inner width 2 cells, wall height 2 cells, wall
  thickness 0.4 cells; density gives 0.4 kg empty. A rope point at the top of the handle (use it
  as `a` or `b` in `rope`/`pulleyRope`). Water: while a tap's stream enters its mouth, add
  0.5 kg/s of "water mass" (`b2Body_SetMassData`) up to 2.5 kg, drawn as a rising water line. If
  it tilts past 70°, the water spills (mass back to empty), and a spill acts as a splash (3.8).
  **Tipping on a peg:** if its rim hits a fixed part while it is rising, the off-centre contact
  tips it (plain Box2D: the handle is a single rope point, so it rotates freely). Counts as a
  trigger source (T1) when full.
- **Player:** placeable (with a fixed id if a rope refers to it), or fixed on a pulley.
- **Used in:** Up and Away (3.6, 3.9), Boing (4.8), Brain Busters (10.7), Splash (11.6, 11.8),
  Hot Stuff (16.12).
- **Why:** it makes **mass a thing you can add**: drop in balls, fill with water, splash a water
  balloon. "Make one side heavier" is a fresh insight, and it joins water to pulleys.

### 3.5 Pop-Up Spring — introduced in Boing Boing

- **What it does:** a loaded spring under a plate. When something lands on the plate (or a
  trigger fires, if it has `startBy`), it fires once and throws whatever is on the plate.
- **Physics:** a static base 2 cells wide × 1 cell tall with a plate 2 cells wide on a prismatic
  joint. Fires when the plate is pressed 0.03 m for 6 ticks (if no `startBy`), or when its
  `startBy` trigger fires (then pressing does nothing). On firing: every loose body touching the
  plate gets its velocity set (not an impulse) to `v` along the spring's axis, where `v` is 5,
  6.5 or 8 m/s for 1, 2 or 3 coils (about 5, 8 and 13 cells of height). Setting velocity makes
  launches identical for a marble and a bowling ball, which is what keeps it predictable. It
  stays sprung afterwards (the plate up, drawn with a slack coil).
- **Player:** placeable; rotate in 15° steps from −90° to +90° (sideways = a wall bumper).
- **Used in:** Boing (4.2–4.8), Breezy (8.6), Grand (9.4, 9.6), Brain Busters (10.4, 10.5, 10.7,
  10.8), Music (12.7, 12.9), Windy (15.6).
- **Why:** an *aimable* launch with a fixed speed. Planks and mushrooms bounce only bouncy things
  and depend on how they're hit; the spring throws anything, the same every time, in the
  direction you choose. Triggered springs also make timing puzzles possible.

### 3.6 Wind-up Mouse — introduced in Domino Alley

- **What it does:** a clockwork toy mouse that walks the way it faces, turns round when it bumps
  a wall, pushes light things ahead of it, and can carry a candle on its back.
- **Physics:** a capsule body 1.2 cells long × 0.6 cells tall on two small wheels, mass 0.3 kg,
  rotation locked upright. Drive: a wheel motor holds 1.2 m/s with a force cap of 3 N (enough to
  push a crate along or topple a domino; not enough to push a bowling ball uphill). Runs for 8 s,
  then stops (the key stops turning). Turns round when a contact on its nose has a normal within
  30° of horizontal (10-tick cooldown so it doesn't jitter). Climbs slopes up to 20°; walks off
  edges and lands on its feet. Its back is flat with a socket: a candle placed within 1 cell
  above it snaps on and rides along (T4: the candle's flame follows its body).
- **Player:** place; flip to choose direction (rot 12).
- **Used in:** Domino Alley (6.3–6.10), Breezy (8.7), Grand (9.2, 9.5), Brain Busters (10.6,
  10.7), Spark (13.12), Hot Stuff (16.10), Quarry (17.12).
- **Why:** it's the first self-moving, steerable part. Puzzles about *programming a path* (walls
  and bridges), *delivery* (push a crate, carry fire), and *relative motion* (on a conveyor)
  come from it. Kids love it on sight.

### 3.7 Sand Timer — introduced in Grand Machines

- **What it does:** an hourglass. Knock it (or trigger it) and the sand starts running; when the
  top is empty, it counts as a trigger (T1) for anything that names it.
- **Physics:** a body 1 × 2 cells, static when standing on a surface. Starts when hit at
  ≥ `STRIKE` (0.6 m/s) or when its own `startBy` fires. Fires exactly `secs × 60` ticks later.
  `secs` is 2, 4, 6 or 8, set by the player tapping it (stored in rot 0–3; drawn as the amount of
  sand in the top bulb, with a little number).
- **Player:** place; tap to change the time.
- **Used in:** Grand (9.4); available as a delay in later sets (keep its use rare so it stays
  special).
- **Why:** it turns "when" into a choice instead of a fiddly position, which is the only fair
  kind of timing for young kids.

### 3.8 Water Balloon — introduced in Splash Lab

- **What it does:** a stretchy balloon full of water. It's heavy, so it falls and rolls; pop it
  (pin, hard landing, flame) and it splashes.
- **Physics:** a circle of radius 0.25 m (2 cells across), density 1, restitution 0.1, rolling
  friction like a rubber ball. Bursts on touching a pin tip (same test as balloons), on any impact
  ≥ 3 m/s, or in a heat zone. A burst removes the body and creates a **splash** for 30 ticks: a
  box 1.5 m wide × 1 m tall centred 0.25 m below the burst point. A splash soaks burnables
  (`soaked`), counts as watering for any pot in it for 2 s (`wetTicks`), and adds 1 kg of water
  to a pail whose mouth is in it.
- **Player:** place; can be tied by rope links (fixed ids).
- **Used in:** Splash (11.8), Garden (14.7). Optional in Hot Stuff as a decoy to the tap.
- **Why:** it is *portable water*: water that can roll, fall and be delivered by a machine,
  where a tap can only pour straight down from where it is fixed.

### 3.9 Sunbeam kit (Sun Window, Mirror, Sun Panel, Magnifier) — introduced in Spark Factory, Magnifier in Hot Stuff

- **What it does:** a window shines a beam of sunlight in a straight line. Mirrors bounce it.
  Sun Panels close a circuit (and fire a trigger) while lit. A Magnifier focuses it into a hot
  spot that lights things.
- **Physics:** no bodies are pushed by light. Each tick, cast a ray from the Sun Window along its
  direction (rot, 15° steps). If it hits a Mirror's silvered face, reflect it (angle in = angle
  out) and continue, up to 8 bounces. If it hits any other solid shape (including balloons,
  crates, the mouse), it stops: that's a shadow. A Magnifier lets it pass and marks a hot spot
  (a heat zone 0.3 m across, like a candle's) 4 cells beyond the lens along the beam; it lights
  burnables, rope and fuses, but only after 30 ticks in the same place (so a moving beam can't
  flicker things alight). A Sun Panel whose face the beam reaches is "lit" (acts like a closed
  switch in a wire's `via`, and as a T1 trigger the moment it's first lit; optional `whenDark`
  inverts it for 13.9-style puzzles). Ray casts use Box2D's `b2World_CastRay` in a fixed order,
  so the result is deterministic.
  - Sun Window: fixed, 2 × 2 cells on a wall.
  - Mirror: placeable, a 2-cell static thin plank with one silvered face; rot in 15° steps (45°
    turns the beam a right angle).
  - Sun Panel: fixed, 2 cells wide, static; one face lit-side.
  - Magnifier: placeable, a lens on a stand, 1.5 cells; rot in 15° steps (its axis follows the
    beam; the beam must enter within 30° of its axis or it passes through unfocused).
- **Player:** place and rotate mirrors and magnifiers. The beam is always drawn, in edit mode
  too, so cause and effect is visible before pressing Go.
- **Used in:** Spark (13.7, 13.8, 13.9, 13.12, 13.14), Hot Stuff (16.9).
- **Why:** it's a completely new kind of chain: invisible-made-visible, instant, geometric. Kids
  can *see* the answer forming while they rotate a mirror, which suits younger players. And it
  connects to both electricity (solar) and fire (magnifier).

### 3.10 Sky Lantern — introduced in Hot Stuff

- **What it does:** a paper lantern that fills with hot air over a flame, floats up for a while
  carrying a small flame of its own, then cools and drifts down.
- **Physics:** a rounded box 1.5 × 2 cells, density 0.2, linear damping 2, rotation limited to
  ±15°. It has a `warmth` counter: +1 per tick while it overlaps a heat zone (candle, burning
  thing, T6 warm air, a magnifier's hot spot), −1 otherwise (not below 0). At warmth 120 (2 s)
  it becomes buoyant: gravity scale −0.7 for 8 s, then 0 for 2 s, then 1. While buoyant it
  carries a small heat zone 0.2 m below its base (it lights fuses, ropes and rockets it rises
  into, and does not burn itself: it's fire-safe paper). It can lift about 0.2 kg on a rope (a
  marble or a duck, not a crate). It slides up slopes like a balloon and tears on pins.
- **Player:** place; can be tied by rope links.
- **Used in:** Hot Stuff (16.6, 16.7).
- **Why:** heat that *lifts* and *carries fire upward* is a new verb for the fire set, which
  today only has "burn this" and "launch that". The 2-second warm-up gives a natural reason to
  care about slow versus fast fuel.

### 3.11 Engine notes for the new puzzles

- **Blast shadow:** a keg's blast doesn't affect blocks behind a stone block. Cast a ray from the
  keg to each target's centre; if it crosses a stone block, skip that target (17.7).
- **Splash and pots:** a splash counts as watering (see 3.8).
- **Tunes with repeats:** `tune.notes` may repeat an id (`['drum','drum','drum']`): each hit
  counts once, at least 10 ticks apart (12.8).
- **Placed parts in links:** parts the player places can be named by links when the bin gives
  them `ids` (already done for bowls). Needed for balloons (7.3, 7.6, 7.8), pinwheels (15.7,
  16.5), paddle wheels (11.10), motors (13.11), buttons (T2) and Flap Doors.
- **Ropes from placed balloons:** a rope link's length is set from the parts' positions when the
  world is built (already true), so where a balloon is placed decides its rope length. Show a
  dotted rope while dragging.

### 3.12 Considered and left out

- **Portals.** They break the core promise that you can watch every cause lead to its effect,
  and there's no real physics to teach. Left out.
- **Trampoline.** The mushroom and drum already are trampolines. The Pop-Up Spring adds what
  they lack (aim, a fixed speed, a trigger).
- **Catapult arm with trigger.** A seesaw plus a triggered spring covers it.
- **Balance scale that tips at a weight.** The seesaw plus the heavy plate (T7) covers the ideas
  with no new part.
- **Funnel.** Two planks make one (1.8), and a funnel part would make "where to put it" puzzles
  too forgiving.
- **Lift / elevator platform.** The winch and the pail (3.9) cover lifting with simpler physics.
- **Periscope part.** Two mirrors make one (13.8), which is a better puzzle.

---

## 4. Totals

Counts come from the concept headers above (×n summed). "Today" is the current puzzle count
from `tools/audit-levels.mjs`.

| # | Set | New parts | Concepts | of which new | Puzzles | Today |
|---|---|---|---|---|---|---|
| 1 | The Workshop | Flip Flap | 11 | 5 | 17 | 12 |
| 2 | Hamster House | Winch | 10 | 6 | 17 | 9 |
| 3 | Up and Away | Flap Door, Pail | 9 | 5 | 15 | 9 |
| 4 | Boing Boing | Pop-Up Spring | 8 | 7 | 16 | 13 |
| 5 | Tip and Toss | | 8 | 7 | 16 | 10 |
| 6 | Domino Alley | Wind-up Mouse | 10 | 8 | 20 | 13 |
| 7 | Balloon Sky | | 8 | 6 | 16 | 13 |
| 8 | Breezy Workshop | | 9 | 7 | 18 | 13 |
| 9 | Grand Machines | Sand Timer | 8 | 8 | 14 | 13 |
| 10 | Brain Busters | | 9 | 7 | 17 | 21 |
| 11 | Splash Lab | Water Balloon | 11 | 6 | 20 | 34 |
| 12 | Music Room | | 12 | 7 | 21 | 25 |
| 13 | Spark Factory | Sunbeam kit | 14 | 9 | 25 | 28 |
| 14 | Wild Garden | | 10 | 5 | 19 | 27 |
| 15 | Windy Hill | | 10 | 5 | 18 | 26 |
| 16 | Hot Stuff | Sky Lantern, Magnifier | 12 | 9 | 24 | 27 |
| 17 | Block Quarry | | 12 | 6 | 20 | 28 |
| | **Total** | **10** | **171** | **113** | **313** | **319** |

("Of which new" counts revised grand families and absorbed families as new, since their chains
change.)

Spread of difficulty (by puzzle): D1 16%, D2 40%, D3 35%, D4 7%, D5 2%. Every set has at least
one D3. The D4–D5 puzzles sit in Grand Machines, Brain Busters and the finales of five
themed packs (Music, Spark, Windy, Hot Stuff, Quarry). If the kids find it easy, the cheapest
way up is to add a decoy to D2/D3 concepts and raise them a step.

Suggested build order for the engineer, so each step unlocks the most puzzles:

1. T1 (any trigger), T2 (placeable buttons), T8 (AND triggers), bin `ids` for more part types.
2. Flap Door, Winch, Pail: together they unlock about 40 concepts across every set.
3. Pop-Up Spring and Wind-up Mouse (about 30 concepts).
4. Flip Flap, Sand Timer, heavy plate (T7).
5. Themed-pack parts: Water Balloon and tank filling (T5), Sunbeam kit, Sky Lantern with warm air
   (T6), moving candles (T4), rope-held doors (T3), blast shadows.
6. Lesson quizzes for every concept (the `quiz` field already exists; `a[0]` is the right
   answer).
