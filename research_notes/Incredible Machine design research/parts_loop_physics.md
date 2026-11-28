# The Incredible Machine series and Contraption Maker: core loop, parts catalogue, physics model

Scope: TIM (1993) / Even More (1993) / TIM 2 (1994) / TIM 3.0 (1995) / Return of TIM: Contraptions (2000) / Even More Contraptions (2001), plus Contraption Maker (Spotkin, 2014). Mechanics only, not names or art to copy.

Main primary source: the 1994 Dynamix manual for the 3DO port of *The Incredible Machine* (208 puzzles, a 60-part Make A Machine bin, essentially the TIM/Even More content). I pulled its text from the archive.org OCR PDF: https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf. It is cited below as **[3DO Manual]**. Its OCR is noisy, so quotes have been lightly cleaned.

Source-access notes:
- The ModDB "Butterfly Effect" blog by Kevin Ryan, TV Tropes, Giant Bomb and Hardcore Gaming 101 returned 403 errors or maintenance pages. Claims from those sites come only from search-result snippets and are marked as such.
- The official contraptionmaker.com parts list and wiki "Parts" page returned 404.
- The tcrf.net Contraption Maker page served prompt-injection text instead of content. It was ignored and is not cited.

---

## 1. The core loop (puzzle screen, parts bin, fixed parts, goal, run, reset, success/failure, why it satisfies)

### Takeaway
The loop works like this:
1. Read a one-line goal.
2. Look at a partially built machine made of locked (fixed) parts.
3. Drag a limited set of spare parts from a bin and flip, stretch or connect them.
4. Press Run and watch the chain reaction play out with no input from you.
5. Stop, which returns everything to its start positions, then tweak and run again.

Because the simulation is deterministic and the parts are open-ended, several solutions are possible. Each failed run shows you exactly where the chain broke, which makes iterating feel productive rather than random.

### Cited Findings
**Structure of a puzzle**
- "You get a puzzle, a goal, and a bunch of spare parts. Your challenge is to figure out how the spare parts fit in to solve the puzzle." — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- A goal screen appears before the playfield, and the goal can be re-read at any time from the control menu. Goals were both written and spoken, and the voice could be turned off. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- The Parts Bin is "a panel of all the parts available for this puzzle." It can scroll, and each icon shows a count of how many of that part remain (e.g. "3 belts are still available"). — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- Each puzzle begins with "a goal, a partial machine of immovable parts, and spare parts waiting on the right side of the screen." Puzzles are "a dynamic physics simulation rather than a problem with a hard-coded solution," so many have multiple solutions, some that the designers never anticipated. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Bins include decoy parts. Search snippets say "a limited amount of tools … some tools being useless decoys." — [pixelatedarcade via search snippet](https://pixelatedarcade.com/games/the-incredible-machine). Contraption Maker's guide explicitly calls extra unlocked decoy parts "Red herrings." — [Steam guide: Contraption Maker Basics](https://steamcommunity.com/sharedfiles/filedetails/?id=167800821)

**Run and reset**
- The manual recommends: "Test the puzzle to see what happens before you add any parts." You hit the green Run arrow, "The Parts Bin will disappear and the puzzle will run. You can do this at any time … Hit [any button] to stop the test run and to bring back the Parts Bin." — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- A separate Clear command "Clears all parts you have put on the screen and places them back in the Parts Bin." It is a full reset of the player's placements, distinct from stopping a run. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- The Contraption Maker loop is the same: green start arrow, fast-forward, a flag to re-show the goal, and a restart that moves all parts back into the bin. "Everything in a contraption remains frozen in place until you turn it on." Stop "stop[s] the contraption and reset[s] everything." Fast-forward runs at 2x and 4x. — [Contraption Maker wiki: Getting Started](https://contraptionmaker.com/wiki/index.php?title=Getting_Started_Guide); [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=167800821)

**Success**
- After a solve, the menu offers: "Replay the puzzle solution," "Play the next puzzle," and "Return to the same puzzle and attempt a different solution." This explicitly invites re-solving. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- Puzzles can be played "in any order you choose," and "the puzzles get tougher the farther down the list you go." — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf). (The 3DO version uses a free-choice list. I could not verify whether PC versions gated progression, for example with codes.)

**Onboarding**
- There were 30 tutorial puzzles, each "named after the part (or parts) being demonstrated." The manual also suggests: "How does this darn part work? — check out the Tutorial Puzzle named after that part." — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- The first tutorial is a worked example: place a mouse motor, flip it, belt it to a conveyor, and drop a basketball on the cage. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- Some puzzles are larger than the screen. The manual mentions "20 scrolling puzzles … about four screens large, and will scroll automatically to follow the action." — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)

**Scoring**
- Score tallies "relate to time and the number of puzzles completed." Digital Antiquarian advises ignoring them because the joy is in making machines work. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- A walkthrough lists two bonus values per puzzle (e.g. "Bonus 1: 400 pts Bonus 2: 300 pts") but never explains them. — [SierraHelp Even More walkthrough](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html). The bonuses are timed according to a search snippet. — [pixelatedarcade](https://pixelatedarcade.com/games/the-incredible-machine). The exact formula is UNVERIFIED.

**Why it satisfied**
- Working toward a solution in stages "is almost indescribably satisfying." The progression gives "the wonderful rush of feeling smart," and the game's lesson is that big problems break into smaller ones and that "trying" beats paralysis. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Kevin Ryan credits the open-endedness and the editor: "that it let people be creative on their own." He contrasts this with *Toons*, which was "kinda like telling the jokes," whereas TIM let players make their own. — [Steemit transcript, Interesting People #25](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Common Contraption Maker advice is to "hit play on the partially completed puzzle" first and to work backward from the goal. — [GeekDad](https://geekdad.com/2015/05/contraption-maker/)

**Frustration**
- Late puzzles get complex enough that "one may question where to even start." — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- A Contraption Maker user review criticizes some hard puzzles as frustratingly unsolvable. — [Metacritic via search snippet](https://www.metacritic.com/game/contraption-maker/)

### Inferences
- The loop has three phases that are cleanly separated: planning, where nothing moves; a hands-off run; and an instant reset to the exact starting state. Determinism (see section 4) is what makes the reset meaningful. Since the same setup gives the same result, every failure points to a specific fixable link, and this is the core of the "iterate-and-retry" pleasure.
- "Run the puzzle before adding anything" is a strong onboarding habit. It shows players the existing chain and where it stops, which tells them where to intervene. A kids' game could make this the explicit first step.
- Replaying a solution and inviting "a different solution" are cheap features that extend playtime. They come straight from the loop and are not TIM-specific expression.
- Most of this is generic to the genre: limited inventory, locked parts, a run/reset sandbox and decoys. Comparable games include Crazy Machines, Fantastic Contraption, Amazing Alex and the 1985 *Creative Contraptions* (see the Digital Antiquarian footnote).

### Gaps
- The bonus-point formula (time-based? parts-based?) could not be confirmed.
- Whether the PC versions locked puzzle progression could not be confirmed.
- I found no description of exactly when goal detection fires (immediately, or after the run settles).

---

## 2. Parts catalogue by mechanical category (TIM 1 / Even More baseline, from the 3DO manual unless noted)

### Takeaway
TIM's catalogue rests on a small number of energy types and connection types:
- **Gravity/impact:** balls and falling objects.
- **Rotation:** carried by belts. Producers are mouse/monkey motors, windmills and electric engines. Consumers are conveyors, gears, generators and the jack-in-the-box.
- **Pull/tension:** carried by ropes through pulleys. Ropes connect balloons, buckets, gun triggers, light switches, cages and teeter-totters.
- **Electricity:** carried by proximity "plug-in". Sources are switches, generators and solar panels. Loads are fans, vacuums, engines and lights.
- **Light/heat/fire:** light sources plus a magnifying glass light fuses, and candles light fuses and heat the teapot.
- **Air:** fans, bellows, steam, and balloons that respond to air pressure.
- **Agents:** animals and people with simple seek/flee rules.

Each part has only one or two inputs and outputs, and every connection is validated visually before running.

### Cited Findings (all from [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf) unless another source is given)

**A. Gravity objects (balls), each distinguished by mass, bounce and gravity response**
- Baseball: "Responds to gravity. Doesn't bounce a whole lot."
- Basketball: "Rolls, falls, and bounces prodigiously."
- Bowling ball: "Extremely heavy. Doesn't bounce."
- Cannon ball: "Extraordinarily heavy. Doesn't bounce."
- Tennis ball: "Moderately bouncy."
- Super ball: "Wildly unpredictable. Gains velocity with every bounce" (an energy gain).
- Eight ball: "Will not roll until it's hit by another object, at which time it will move in a perfectly straight line until it bumps into something else or exits the screen. It's immune to the forces of gravity." This is a scripted, non-physical rule. TV Tropes notes the same thing (pool balls ignore gravity) per a search snippet. — [TV Tropes, search snippet](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TheIncredibleMachine)
- Bucket: a container. You can "Put balls (or any part affected by gravity) inside it." Tie it by rope over pulleys, and the bucket "will become heavier" when loaded and lift a counterweighted object.
- Inference: the table above amounts to a mass/restitution/gravity-scale matrix. TIM 2 reportedly added a ball "you can customize the physics of." — [search snippet, unverified source](https://en.wikipedia.org/wiki/The_Incredible_Machine_2)

**B. Ramps, walls and static geometry**
- Walls (brick, wood, dirt, pipe, curved pipe) are stretchable in four directions. Each material differs in two ways: destructibility, and how things slide on it.
  - Brick and wood: "Dynamite will blast holes through it."
  - Pipe and curved pipe: "Dynamite has no effect"; curved pipe gives "rounded corners."
  - Dirt: "Things don't bounce, roll, or slide very well on this surface" (high friction, low bounce); dynamite-proof.
- Incline: "Inclines flip in either direction, and stretch to increase or decrease the angle." This means the angle is set by stretching, not by free rotation. Dynamite-proof.
- "All walls, conveyors, and inclines can be stretched or shrunk, but only so far."
- Pinball bumper: things hitting it "will be bounced off wildly in a random direction." The source says "random", but this conflicts with the claim that the engine uses no RNG (section 4). It is probably pseudo-random but deterministic; UNVERIFIED.
- Trampoline: "Anything dropped on this trampoline bounces higher and higher with each contact" (an energy gain).
- Teeter-totter (seesaw): "Drop something heavy on it, or bump it from underneath to make it change inclines." It can be roped to a balloon or a weight and "makes an excellent catapult: drop something heavy on the high end … hurl something into the air off the lower end." Walkthroughs use a seesaw to deflect balls into pipes. — [SierraHelp](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html)
- Nail: "Most useful for popping balloons. May also be arranged into steps" for the walking character.

**C. Power sources: animal motors and rotation producers**
- Mouse motor (a rodent in a cage on a wheel): "When the cage is bumped, he runs on his metal wheel and generates rotational energy. Attach a belt between this motor and any rotating part." The trigger is an impact (e.g. a ball dropped on it), and the output is continuous rotation. Digital Antiquarian calls these "hamster wheels." — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Monkey motor (a monkey on a bicycle): "Tie a rope to the shade and use another object to pull it open. When [the monkey] sees the banana she begins to pedal." The trigger is a rope pull, and the output is rotation on the front wheel via a belt.
- Windmill: driven by bellows or fan airflow, it outputs rotation via a belt. It must be "Flip[ped] in the direction of the wind source to make it work." The flip also selects the rotation direction. — [SierraHelp](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html)
- Electric engine: "Must be connected to an electrical outlet. Add a belt and use it to power rotational parts."
- Inference: the mouse motor turns a one-off impact into a sustained power output. That is the key "latch" concept, and kids grasp it easily.

**D. Electrical**
- Light switch and socket: "Plug something into the socket, then flip on the switch by hitting it with another object." The switch can power an engine, vacuum or fan. "The switch always starts in the OFF position regardless of which way it is flipped. You must hit the switch with another object to flip it to the ON position." A walkthrough adds: "The initial state of all plugs is off." — [SierraHelp](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html)
- Generator: "Use this to produce electrical energy from rotating parts (such as the mouse motor, the monkey motor, moving gears, and conveyor belts). Use a belt to connect it … then plug any electrical part into the generator's socket." This makes the chain animal → belt → generator → socket → appliance.
- Solar panel: takes light from a flashlight, light bulb or candle "and changes them into electrical energy" at its socket.
- Loads:
  - Fan: "Creates air currents that can be used to turn the windmill, blow out a candle, or push objects away."
  - Vacuum: "Sucks up all sorts of things."
  - Electric engine: outputs rotation.
- How plugging works: "The switch and socket must be placed on the screen before you set down the object you wish to power. A tiny black plug will appear in the socket when this is done correctly." "A power part will plug in only if you move it to a socket. You cannot move a plug to a power part." If the part is not plugged in, "the outlets will be empty and the part will not work." There are no drawn wires in TIM. Connection is by placing the part near a socket, and the socket shows the result. (Contraption Maker has a "wire" part; see section 5.)
- Light bulb: "Tie a rope to the string, then attach a heavy object … When the bucket falls, the light will switch on." Pulling the rope turns on the light. The bulb can then power a solar panel or, through a lens, light a fuse.
- Flashlight: "Drop something on the button to flick it on." It works as a light source for the solar panel or magnifier.

**E. Transmission (belts, gears, conveyors, ropes, pulleys)**
- Belt: "Belts may be used to connect any two 'rotating parts'." Rotating parts include "gears, windmills, generators, electric engines, monkey motors, conveyor belts and jack-in-the-boxes" (plus the mouse motor). Constraints:
  - "Belts can only be stretched a short distance."
  - "Only one belt may be used on each rotating part."
- Gears: "As many as necessary may be placed side to side or top to bottom … Each time a gear is placed against another, the direction of rotation is reversed." Gears mesh by adjacency and need no belt between them. A belt is needed only from the power source to the first gear. Turning gears also pop balloons. — [SierraHelp](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html)
- Conveyor: stretchable. When driven by a belt, it "carr[ies] objects or drop[s] things."
- Jack-in-the-box: belt-driven. It "takes a few turns of the handle before Jack pops out," which acts as a built-in delay/timer. The manual calls it "a good part to use for tricky timing puzzles," and it launches whatever sits on top.
- Rope: "Ropes … have unlimited length and may be stretched to any location on the screen." It ties to buckets, guns, teeter-totters, balloons, light bulbs, cages, eye hooks and monkey motors.
- Pulley: "You can run a rope through as many pulleys as you wish." To route a rope, attach one end to the first object, click each pulley in order, then tie the other end to the second object. "The two parts must be on the screen before a rope can be run through the pulley."
- Eye hook: an anchor that holds things in the air or tethers balloons.
- Connection UI: when the dragged belt or rope end is over a valid attachment point, the cursor changes and the line turns from red to green. You click to attach one end, stretch, and attach the second. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- Asymmetry: belts are short and one per part, while ropes are unlimited and can be routed. This is a deliberate design choice that makes rotation local and pulling long-range.

**F. Air and buoyancy**
- Balloon: tie a rope to it "and use it to pull on the teeter-totter, shoot the gun, trigger the boxing glove, or push the bellows." It pops on contact with scissors, candles, rocket flames, nails or moving gears. "It's greatly affected by gravity and air pressure!"
- Bellows: "Blows air when you drop an object on the handle or bump up on the handle from underneath. Especially useful for moving balloons and blowing out candles." It also drives the windmill.
- Fan: see section D.
- Teapot: "Place a candle under it and use the steam to push objects" (a heat-to-air conversion).
- Vacuum: suction is the inverse of the fan.

**G. Triggers, reactions and destructive parts**
- Scissors: "Drop something on the handles and use them to cut rope. Balloons will pop against the scissor tips."
- Boxing glove: "Hit the button on the back end … to trigger a spring-loaded punch." It can move objects, start the mouse motor and break the fish bowl. It can also be pulled by a balloon on a rope.
- Gun: "Tie one end of a rope to the trigger, and tie the other end to an object that will pull the rope." The shot breaks the fish bowl, "blow[s] up dynamite, and knock[s] objects out of the way."
- Magnifying glass: "May be placed in front of any light source to ignite fuses. Needs to be flipped in the correct direction to work."
- Candle: lit by a rocket, another candle, or a lens plus light. It heats the teapot and lights fuses. It can be blown out by a fan or bellows.
- Cannon: its fuse is lit by a candle, rocket, or light through a lens. It "Does not affect walls or inclines."
- Dynamite: lit the same way, or set off by a dynamite plunger ("Drop something on top of the plunger to cause an explosion"). It "blows holes in brick and wood walls, but not incline ramps or dirt walls."
- Rocket: "Flies straight into the air when its fuse is lit … It will light any part with a fuse or wick." This makes it a moving igniter that can chain-light other fuses.
- Cage: "Hang the cage from a rope, then cut the rope with a pair of scissors when the desired captive walks beneath it."
- Typical chain: flashlight → flipped magnifier → cannon fuse. — [SierraHelp](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html)

**H. Agents (characters with simple rules); this is where TIM's distinctive expression lives**
- Cat: "will chase [the mouse] whenever he sees him," and goes after the fish if close to the bowl or "if the bowl gets broken." — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf). "A broken fishbowl will attract [the cat]." — [SierraHelp](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html)
- Mouse: "Pursues cheese. Runs from [the cat]." Cheese is the attractor. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf). "Mice run toward nearby cheese." — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine_(series))
- When the cat catches the mouse, the mouse simply vanishes rather than showing carnage. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Fish in a bowl: if the bowl breaks while the cat is near, the fish is eaten.
- Walking man: "walks mindlessly in a straight line." He dies if he falls too far, nails can be arranged as steps for him, and his house is his "haven of safety" (a goal location).
- Alligator: eats the mouse or the man. It also "acts as a catapult — whenever something is dropped onto his tail or snout, he'll flick it into the air."
- The cat/mouse/cheese interaction is a tribute to the board game *Mouse Trap*. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Ryan describes the mix as "real physics" plus "AI cartoony physics." — [Steemit](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)

**Part counts and series evolution**
- TIM 1 had about 45 parts. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/). The 3DO edition's Make A Machine bin has 60 parts. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- *Even More* (1993) had 160 levels, about twice the original, and more parts. — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine_(series))
- TIM 2 (1994) brought "an extended assortment of parts," a new interface and two-player hotseat play. Its freeform mode let creators specify the parts and the conditions for a puzzle being solved. — [Wikipedia TIM2](https://en.wikipedia.org/wiki/The_Incredible_Machine_2)
- TIM 3.0 (1995) had the same levels as TIM 2, with an improved interface and CD music. Later re-releases were ports with "no new parts." — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine_(series))
- Return of TIM: Contraptions (2000) is a Windows 95 game at 800x600. Its 250 levels are mostly from TIM 2. *Even More Contraptions* (2001) added the "WonSwap" puzzle-sharing service. — [Wikipedia RoTIM](https://en.wikipedia.org/wiki/Return_of_the_Incredible_Machine:_Contraptions)
- TIM 2 holiday easter-egg parts unlock by system date (e.g. 14 Feb). — [cyberly cheat page, via search snippet](https://www.cyberly.org/game-cheats/pc/the-incredible-machine-2.html). Low reliability.

### Inferences
- Belts and gears carry rotation, ropes carry pulling, sockets carry electricity, light carries ignition, airflow carries push, and agents seek or flee. That makes roughly six energy types, a clean taxonomy to rebuild in original form. Converter parts are the most interesting, because they bridge energy types:
  - impact → rotation (mouse motor)
  - pull → rotation (monkey motor)
  - air → rotation (windmill)
  - rotation → electricity (generator)
  - light → electricity (solar panel)
  - electricity → air (fan)
  - electricity → rotation (engine)
  - heat → air (teapot)
  - light → fire (lens)
  - pull → light (bulb)
- "Latches" are parts that switch a state once and then stay that way: the switch always starts OFF, the mouse motor runs once bumped, and the jack-in-the-box releases after a few turns as a delay. These give chains their dominoes-like one-way progression.
- Generic genre staples include balls of varying bounce, ramps, seesaws, trampolines, conveyors, pulleys, gears, belts, scissors cutting rope, candles, fuses, explosives, balloons and fans.
- Distinctive TIM expression includes:
  - the named characters (the cat and mouse pair, the walking man and his house, the alligator, the bicycle monkey with banana and shade, the fish bowl)
  - the specific gags: the man dying from a fall, the alligator as a catapult, the cat chasing the fish when the bowl breaks
  - the "mouse in a cage on a wheel" visual
  - Avoid copying these. Seek/flee agents, attractor items and "fragile container releases a lure" are generic AI patterns.

### Gaps
- I found no complete, reliable TIM 2 / TIM 3 / Contraptions parts list. Parts I recall being added in later games (lasers/mirrors, a hairdryer, rope cutters and so on) are UNVERIFIED and omitted. A GameFAQs TIM 3 FAQ that likely has descriptions returned "file not found".
- There are no numeric values (masses, restitution coefficients, fan range).

---

## 3. Global level settings: gravity and air pressure

### Takeaway
Every TIM level stores two environment sliders, gravity and air pressure. They are adjustable in the editor and view-only in puzzles. Air pressure mainly decides what floats, especially balloons. Gravity scales how fast everything falls, and some puzzles use low or "lunar" gravity.

### Cited Findings
- In the Customizing menu, choose the Scale icon to change gravity, using an up/down slider ("move the red arrow on the left up or down"), and the Balloon icon to change air pressure ("red arrow on the right"). "In Make A Machine, you can change any of the atmospheric conditions … In Puzzle Play, you can only view the atmospheric conditions." Changes are saved per puzzle. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- The balloon is "greatly affected by gravity and air pressure!" — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- "The engine simulates object interactions and ambient effects such as air pressure and gravity." — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine_(series))
- "Later puzzles alter gravity and atmospheric pressure." — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Giant Bomb says each level has two physics settings, Gravity and Air Pressure, and that balloons drop on lunar-gravity levels. — [Giant Bomb, search snippet only (403 on fetch)](https://giantbomb.com/wiki/Games/The_Incredible_Machine)
- TV Tropes says air pressure decides which objects float. — [TV Tropes, search snippet only](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TheIncredibleMachine)
- Ryan recalls a child's creation using anti-gravity and fan-driven mice. This suggests extreme or negative settings were possible in the editor. Exact ranges are UNVERIFIED. — [Steemit](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)

### Inferences
- Buoyancy probably depends on air density compared with object density. A balloon rises in normal air and sinks in thin air, and with low air pressure ordinary objects would also meet less drag. This model is UNVERIFIED.
- Showing the settings but locking them in puzzles is a good pattern. A kids' game could show the environment as a visible icon (Earth/Moon/space) rather than a number.
- Gravity and atmosphere sliders are generic physics-sandbox features, not TIM-specific expression.

### Gaps
- Numeric ranges, the default values, whether gravity could go negative in shipped puzzles, and how air pressure affected non-balloon objects (drag?) were not documented in any source I could read.

---

## 4. The physics model: approximation, determinism, placement precision, quirks, exploits, goal strictness, fairness

### Takeaway
TIM used a custom fixed-point (integer) 2D engine. Ryan built it from his vehicle-simulation code, with physics and collision written first. It combined rigid-body-style motion of balls with many scripted special cases: the gravity-immune eight ball, energy-gaining super balls and trampolines, proximity plug-in, adjacency-meshing gears, and seek/flee agents. It used no random number generator, so it was fully deterministic.

Contraption Maker moved to Chipmunk (a Box2D-like engine) but converted it to integer math to keep determinism. Floats had made copy-pasted contraptions behave differently, and the team added automated determinism checks. Even with determinism, chaotic sensitivity (the "butterfly effect") means tiny placement changes can flip outcomes. This was a source of both delight and frustration.

### Cited Findings
**Engine origins and approach**
- Kevin Ryan's vehicle-simulator code from Dynamix gave the project its physics foundation, and he had a working engine within a few months. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/). It was programmed in nine months on a US$36,000 budget. — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine_(series))
- "There was no floating point, because floating point was not fast enough." Ryan built an integer system with "enough resolution to simulate all this stuff" and wrote integer sin/cos routines. His favourite optimization: "I could use the highest bit to throw away half the checks that I needed to do on the angles math." He built physics and collision first because "I knew I needed those." Development started with "a conveyor belt and a bowling ball," then walls, with collision code checked by hand on graph paper. Parts were added at about "a part every few days," and puzzles were designed alongside the parts. — [Steemit transcript](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Ryan describes the blend as "real physics" plus "AI cartoony physics." — [Steemit](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Scripted special cases are evident in the manual's part descriptions:
  - The eight ball ignores gravity and moves in a straight line.
  - The super ball gains velocity per bounce.
  - The trampoline adds energy.
  - The pinball bumper deflects "in a random direction."
  - Gears reverse direction by adjacency.
  - The jack-in-the-box fires after N turns.
  - Light-through-lens ignites fuses.
  - Dynamite destroys only certain wall materials.
  - Characters follow seek/flee rules.
  — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)

**Determinism**
- The engine "uses no random number generator, so a given machine always produces the same result." — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine_(series))
- Contraption Maker used Chipmunk, "amped it up a little bit," and converted it to integer math. The reason: with floats, "the resolution of floating-point changes the further you get from the origin … You can have something that runs well here and then you copy it and it won't run the same there." — [Steemit](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Ryan's 2015 Gamasutra piece, as summarized by SiliconANGLE, makes three points:
  - With many interacting parts over time the butterfly effect "becomes very obvious." "Move a tennis ball over by just 0.0001 units" and later bounces change.
  - Identical starting positions should make the contraption "always run exactly the same."
  - Cross-platform number handling could still break that. The team used an automated determinism check comparing runs against reference values to catch regressions in updates.
  — [SiliconANGLE](https://siliconangle.com/2015/04/03/how-chaos-theory-comes-into-play-in-designing-video-games/)
- Ryan's own ModDB post, "The Butterfly Effect – Deterministic Physics in The Incredible Machine and Contraption Maker" (2016), is the primary source here, but it returned 403. A search snippet says integer math was "the simplest fix for determinism." — [ModDB (not fetched)](https://www.moddb.com/members/kevryan/blogs/the-butterfly-effect-deterministic-physics-in-the-incredible-machine-and-contraption-maker)

**Placement precision**
- The 3DO port moves parts with a D-pad cursor. Stretching happens in steps "but only so far." — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- Walkthroughs describe placements in discrete "spots", e.g. place a trampoline "directly right of the one on screen and move it over two spots," and space guns "about one gun space apart." This suggests coarse grid snapping in PC TIM/Even More. That reading is my INFERENCE; no source explicitly says "grid." — [SierraHelp](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html)
- Contraption Maker instead offers free placement with zoom and pan, rotate and scale handles, and copy/paste of part groups. — [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=167800821)
- The "0.0001 units" remark implies effectively continuous positions in Contraption Maker. — [SiliconANGLE](https://siliconangle.com/2015/04/03/how-chaos-theory-comes-into-play-in-designing-video-games/)

**Connection validation**
- Belts and ropes turn green only when they are over a valid attachment point. A part is plugged in only when its plug appears in the socket. "If a part has not been properly plugged in … the part will not work." — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)

**Goal detection strictness**
- In TIM 1 / 3DO, "Solutions for Make A Machine puzzles are not recognized by the game. The player is on the honor system." Only built-in puzzles had machine-checked goals. — [3DO Manual](https://archive.org/download/Panasonic3DOManuals/Incredible%20Machine%2C%20The%20%28USA%29_text.pdf)
- TIM 2 added creator-defined solve conditions. — [Wikipedia TIM2](https://en.wikipedia.org/wiki/The_Incredible_Machine_2)
- Contraption Maker attaches goals to specific parts. There are "Location goals" (e.g. a ball off-screen) and "State goals" (e.g. "blow up the bomb"), and "All goals applied to a part must be met." — [CM wiki](https://contraptionmaker.com/wiki/index.php?title=Getting_Started_Guide)
- Example goals include releasing balloons, exploding bombs, knocking balls off the screen, turning on lights, firing rayguns and capturing a mouse. — [GeekDad](https://geekdad.com/2015/05/contraption-maker/)

**Unintended solutions and fairness**
- Because puzzles are simulations, players find solutions the designers never anticipated. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Contraption Maker puzzles have "a common way" to solve them, yet allow multiple solutions. — [Saving Content](https://www.savingcontent.com/2014/07/21/contraption-maker-review/)
- Walkthroughs warn that "Timing is everything," which signals timing-sensitive puzzles. — [SierraHelp](https://sierrahelp.com/Walkthroughs/TheEvenMoreIncredibleMachineWalkthrough.html)

### Inferences
- The recipe is a deterministic hybrid: simple rigid-body motion for projectiles and contacts, plus discrete event rules for everything that would be expensive or unpredictable to simulate (electricity, ignition, gear meshing, agents, destruction). Determinism makes iteration fair. A coarse placement grid, which TIM probably had, keeps butterfly-effect sensitivity low and keeps reported solutions reproducible ("two spots over").
- For a kids' game:
  - Use fixed-step, fixed-point or carefully deterministic physics.
  - Snap placements to a grid.
  - Avoid chaotic multi-bounce dependencies in required solutions.
  - Use "logical" connections (belt, rope, plug) that validate visually before the run.
  - Prefer state goals ("light turned on") or generous location goals (a big target zone) over pixel-precise ones.
- The pinball bumper's "random direction" is either a misdescription or a seeded pseudo-random value. If a game wants apparent randomness, seed it per level so it stays deterministic.

### Gaps
- I could not access a firsthand list of collision quirks, tunnelling, exploits or speedrun tricks. TV Tropes, the ModDB blog and HG101 were blocked, and no speedrun resource was found.
- The exact TIM grid resolution is unknown.
- I found no player commentary specific to the physics (fair or unfair) beyond the generic complaints that some puzzles are "unsolvable" and "where to even start."

---

## 5. How Contraption Maker (2014) changed or modernized the physics and parts

### Takeaway
Contraption Maker, made by Spotkin with original TIM creators Kevin Ryan and Brian Hahn, keeps TIM's loop almost exactly the same: bin, locked parts, goal, green Go, reset. It modernizes in several ways:
- An integer-converted Chipmunk engine.
- Free placement with rotate and scale handles.
- Per-part start-state editing.
- Part-attached location and state goals.
- Fast-forward, video recording, layers and scenery.
- 8-player co-op building, Steam Workshop sharing, and a JavaScript scripting editor.
- Over 100 parts and over 200 official puzzles.

### Cited Findings
- It has "HD graphics, a robust physics engine, over 200 official puzzles, over 100 parts, and Steam Workshop support." Ryan and Hahn returned. Early Access began in Aug 2013 and 1.0 shipped in July 2014. — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine_(series))
- Engine: Chipmunk converted to integer math for determinism, plus automated determinism tests. — [Steemit](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine); [SiliconANGLE](https://siliconangle.com/2015/04/03/how-chaos-theory-comes-into-play-in-designing-video-games/)
- Part tools:
  - Part help (a "?" node)
  - Flip, which cycles through set orientations
  - Handles to "rotate & scale certain parts"
  - A State editor (e.g. "the toaster can be set to make light, medium, or dark toast"; "a candle can be set to already be lit")
  - Goal assignment, lock/unlock, trash, and copy/paste of part groups across contraptions
  — [CM wiki](https://contraptionmaker.com/wiki/index.php?title=Getting_Started_Guide); [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=167800821)
- Make mode: parts are sorted into category tabs, plus a separate scenery bin. Scenery sits on layers in front of or behind the parts layer, each with opacity, visibility and lock. "Resize Puzzle" sets the playable boundary. Test Mode lets a creator play the puzzle as a player would. Undo and redo are available. — [CM wiki](https://contraptionmaker.com/wiki/index.php?title=Getting_Started_Guide)
- Sharing: you can publish a "puzzle" (with a goal and limited parts) or a "contraption" (no goal, a spectacle machine). — [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=167800821)
- Players can "make large elaborate endless machines" and "make your own games with the built-in JavaScript Editor using Contraption Maker's physics and parts." The game also offers online co-op for up to 8 in the "Maker Lab" and cross-platform multiplayer. — [Steam store](https://store.steampowered.com/app/241240/)
- Parts named in coverage include scissors, flashlights, magnifying glasses, conveyor belts, motors, pulleys, seesaws and balls, plus mice, cheese and switches. — [GeekDad](https://geekdad.com/2015/05/contraption-maker/); [Saving Content](https://www.savingcontent.com/2014/07/21/contraption-maker-review/)
- New mechanic: suspended balls that "drop when you press Go," meaning everything is frozen until start. — [GeekDad](https://geekdad.com/2015/05/contraption-maker/)
- A fan parts list (search snippet only) describes the balloon as flying up until it hits something or pops, the belt as powering parts "that require rotational energy," and the rope as attaching "to parts that use pulling energy." This is TIM's taxonomy made explicit. — [contraptionmaker.com complete-part-list, snippet only; page 404 on fetch](http://contraptionmaker.com/complete-part-list/)
- A Workshop comment says a "thread bobber" part converts rotation into pulling motion. — [Steam Workshop comment, snippet](https://steamcommunity.com/sharedfiles/filedetails/comments/2862725977). Low reliability.
- Complaints:
  - The editor "occasionally froze." — [Saving Content](https://www.savingcontent.com/2014/07/21/contraption-maker-review/)
  - A reviewer's "biggest complaint" was the timing of the animation once the contraption runs. — [search snippet of a review](https://www.geocities.ws/whatiplayedtoday/reviews/contraption/REVIEW.HTML)
  - The tutorial is "lengthy and involved" yet "cover[s] only the basics." — [Saving Content](https://www.savingcontent.com/2014/07/21/contraption-maker-review/)
- Educational framing appears in "Stealth Learning: The Secret Power of Contraption Maker" (not fetched). — [Pixelkin](https://pixelkin.org/2015/09/09/stealth-learning-the-secret-power-of-contraption-maker/)

### Inferences
- The modernization is mostly about authoring and sharing (layers, scripting, Workshop, co-op), not about changing the core loop. The core loop was evidently right the first time.
- Free placement plus continuous physics increases butterfly-effect sensitivity. Contraption Maker compensated with determinism engineering rather than snapping. For kids, snapping is the simpler fix.
- The state editor (start lit, toast darkness) and part-attached goals are worth borrowing generically, since they make goals explicit and checkable.
- "Puzzle vs contraption" (goal vs sandbox showcase) is a useful dual-mode structure.

### Gaps
- I could not obtain a complete Contraption Maker parts list or a description of its electrical system (wire part vs plug proximity). TCRF mentions wire exists, but that page was unusable.
- I found no data on Contraption Maker's grid/snap options or gravity settings.
