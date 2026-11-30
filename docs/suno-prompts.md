# Clatterworks soundtrack prompts (Suno)

## How the music works in the game
- One looping track per **level set**, plus a title theme, a level-select tune and a finale.
- The track keeps playing through Go / Stop / Reset. Kids press Go dozens of times per level,
  so the music must never restart on them.
- Sound effects (clunks, boings, snips, win jingle) sit on top. They come from ElevenLabs,
  not Suno, so leave space in the mix: mid-tempo, uncluttered, no constant loud hits.

## How to make each track
1. Use **Custom** mode, turn **Instrumental** on, paste the style prompt into **Styles**.
2. Paste the shared "exclude" list into **Exclude styles** (under advanced options).
3. Generate a few, keep the best, then use **Extend** to grow it to **3–5 minutes**.
   Extend from a point in the middle of the piece, never from an ending.
4. Throw away any take that fades out, slows down or "finishes". A clean loop needs a steady end.
5. Export MP3 (or WAV if offered) into `audio/music/`, named like `set1-workshop.mp3`.
   I'll find a seamless loop point, trim, balance the volumes and wire up the mute button.

Never put an artist or game name in a prompt: Suno blocks it, and it keeps the music ours.
Rights: Suno's free plan is non-commercial. Fine for the kids; for any real public release,
make the final tracks on a paid plan.

## Shared sound (keeps all tracks feeling like one game)
Warm acoustic workshop band: marimba, pizzicato strings, clarinet, upright bass, brushed
drums, woodblock and clock-tick percussion, glockenspiel, toy piano. Bright, curious, kind.
Each set adds one or two signature instruments on top of that core.

**Exclude styles (paste into every track):**
vocals, singing, choir, humming, spoken word, lyrics, fade out, outro, ending, ritardando,
intro build-up, EDM, drops, dubstep, heavy bass, distorted guitar, rock drums, trap hi-hats,
dark, scary, sad, epic orchestral, cinematic trailer

---

## 1. Title theme (`title.mp3`)
Instrumental whimsical workshop theme for a children's puzzle game about building
chain-reaction machines. Playful chamber jazz led by marimba and pizzicato strings, with a
memorable, hummable clarinet melody that returns often. Walking upright bass, light brushed
snare, woodblock ticking steadily like clockwork, glockenspiel sparkles on the off-beats,
occasional toy piano answers. Bright major key, 112 BPM, swung eighths. Curious, cheerful,
a little mischievous, warm and cozy, like a sunny attic full of gadgets. Even energy from
start to finish, starts straight on the groove, no intro build-up, no outro, no fade out,
steady throughout so it loops seamlessly. Clean, dry acoustic recording, uncluttered mix.

## 2. Level select (`levels.mp3`)
Instrumental light strolling tune for a kids' game menu where you pick the next puzzle.
Ukulele strumming and plucked marimba, a cheerful whistled melody (whistling only, no
singing), glockenspiel twinkles, soft shaker, walking upright bass, gentle brushed drums.
Sunny and inviting, like a stroll past workbenches. Major key, 104 BPM, relaxed bouncy feel.
Short friendly phrases that repeat with small variations. Consistent energy, no intro, no
outro, no fade out, steady throughout so it loops seamlessly. Simple, uncluttered, soft
enough to talk over.

## 3. Set 1 · The Workshop (`set1-workshop.mp3`): ramps, balls, planks
Instrumental gentle thinking music for a children's physics puzzle game, played while kids
place ramps and balls and work out a solution. Soft marimba ostinato as the steady base,
muted upright bass, light brushed drums, gentle woodblock clock ticks, occasional warm
clarinet phrases, glockenspiel accents, pizzicato strings taking a turn at the melody in
the middle section. Calm, focused, curious and cozy; quietly happy, never sleepy. Major
key, 96 BPM, medium swing. Unobtrusive background music with consistent energy, small
variations every few bars so it doesn't get boring, no big builds, no drops, no climaxes.
No intro, no outro, no fade out, steady throughout so it loops seamlessly. Leave space in
the mix for sound effects.

## 4. Set 2 · Hamster House (`set2-hamster.mp3`): hamster wheels, belts, conveyors, gears
Instrumental bouncy scurrying tune for a children's puzzle game where a hamster running in
its wheel powers belts and conveyors. Ragtime-flavoured staccato toy piano and pizzicato
strings, quick xylophone runs like little feet, a playful tuba bassline, snappy brushed
snare, wooden ratchet and clicking gear percussion, a cheeky clarinet that answers the
piano. Comic, cheerful and busy like a cartoon chase, but never frantic or loud. Major key,
126 BPM, bouncy two-beat feel. Repeating patterns with small variations, consistent energy,
no big builds, no drops. No intro, no outro, no fade out, steady throughout so it loops
seamlessly. Leave space in the mix for sound effects.

## 5. Set 3 · Up and Away (`set3-pulleys.mp3`): ropes, pulleys, buttons, balloons
Instrumental airy floating tune for a children's puzzle game about ropes, pulleys and
balloons lifting things into the air. Celesta and harp arpeggios, soft flute melody,
marimba keeping the gentle pulse, pizzicato strings, upright bass, light brushed drums with
soft rim clicks, occasional slide whistle flourishes that rise playfully. Light, hopeful,
wondering, a feeling of things rising and swinging. Major key, 100 BPM, lilting 6/8 sway.
Consistent energy with gentle variations, no big builds, no drops, no climaxes. No intro,
no outro, no fade out, steady throughout so it loops seamlessly. Leave space in the mix for
sound effects.

## 6. Free play / sandbox (`sandbox.mp3`): every part, no goal, just building
Instrumental relaxed tinkering music for a children's building sandbox where there are no
rules and you just make silly machines. Laid-back acoustic jazz trio feel: marimba and
vibraphone trading melodies, upright bass, brushed drums, occasional ukulele and toy piano,
soft clock-tick woodblock. Easygoing, content, playful, like a lazy Saturday in the
workshop. Major key, 90 BPM, gentle swing. Long, meandering but steady, many small
variations so it can play for a long time without getting tiring. No intro, no outro, no
fade out, steady throughout so it loops seamlessly. Soft, uncluttered mix.

## 7. Finale (`finale.mp3`): finishing a whole level set
Instrumental triumphant celebration for a child finishing every puzzle in a level set.
Starts right away on a joyful march: a small brass band (trumpet, trombone, tuba) joins the
game's marimba, pizzicato strings and clarinet, snare rolls, crash cymbal swells, a bright
glockenspiel counter-melody, one rising key change for a big happy lift. Proud, giddy,
parade-like, like confetti going off. Major key, 120 BPM. 60–90 seconds is plenty; this one
plays once and is allowed a big ending.
(For this track only, leave "ending" and "outro" out of the exclude list.)

---

# New level sets (added with the 100-puzzle pack)

Every set now has a stand-in track made with ElevenLabs Music (from these same prompts, Nov 2026).
To replace one with a Suno version, drop it in `audio/music/` under the same name and run
`node tools/process-music.mjs audio/music/<file>.mp3 set:<id> --slack 2`.

## 7. Set 4 · Boing Boing (`set4-bounce.mp3`): rubber balls, bouncing over walls
Instrumental bouncy, springy music for a children's physics puzzle game about bouncing
balls. Plucked pizzicato strings and marimba trading short hopping phrases, slide whistle
used sparingly for small upward swoops, rubbery upright bass with playful slides, light
brushed snare, woodblock and soft cowbell on the off-beats, glockenspiel sparkles. Bright
and giggly but not frantic. Major key, 108 BPM, light swing, lots of short staccato notes
and little jumps in the melody. Consistent energy, starts straight on the groove, no intro,
no outro, no fade out, steady throughout so it loops seamlessly. Uncluttered mix.

## 8. Set 5 · Tip and Toss (`set5-levers.mp3`): seesaws and catapults
Instrumental see-sawing rocking music for a kids' puzzle game about levers and seesaws.
Two-note rocking figure on marimba and bassoon going up and down like a seesaw, tuba or
upright bass on the off-beat, clarinet melody that climbs and tumbles, woodblock ticks,
brushed drums, a soft "boing" from a jaw harp now and then. Playful, a little cheeky,
like a playground on a sunny afternoon. Major key, 100 BPM, gentle 6/8 lilt. Consistent
energy, no intro, no outro, no fade out, steady so it loops seamlessly. Uncluttered mix.

## 9. Set 6 · Domino Alley (`set6-dominoes.mp3`): toppling dominoes, chain reactions
Instrumental crisp, clicky, patient music for a children's game about lining up dominoes
and watching them fall. Steady tick-tock of woodblock and claves, clean muted marimba
running in even eighth notes like a line of tiles, celesta and glockenspiel picking out a
simple melody, upright bass walking in steps, light brushes. A sense of quiet build and
satisfaction without getting louder. Major key, 104 BPM, straight even feel. Consistent
energy, no intro, no outro, no fade out, steady throughout so it loops seamlessly.

## 10. Set 7 · Balloon Sky (`set7-balloons.mp3`): balloons floating up, pins
Instrumental floaty, airy, light-hearted music for a kids' puzzle game about balloons
drifting up past pins. Soft flute and recorder melody that drifts upward, harp and
celesta arpeggios, gentle accordion pads, light ukulele, soft upright bass, very light
shaker, no heavy drums. Dreamy but cheerful, like a breezy fair day. Major key, 88 BPM,
gentle waltz-like sway. Consistent energy, no intro, no outro, no fade out, steady so it
loops seamlessly. Soft enough to hear a balloon pop over it.

## 11. Set 8 · Breezy Workshop (`set8-fans.mp3`): fans blowing things around
Instrumental breezy, whirring, cheerful music for a children's game about desk fans
blowing balls and balloons. Melodica and harmonica-free accordion melody, fluttering flute
trills like gusts of wind, spinning marimba and vibraphone arpeggios, rolling upright bass,
brushed drums with a light shuffle, soft whoosh-like cymbal swells kept very gentle.
Busy but light, like a windy spring morning in a workshop. Major key, 110 BPM, light swing.
Consistent energy, no intro, no outro, no fade out, steady throughout so it loops seamlessly.

## 12. Set 9 · Grand Machines (`set9-grand.mp3`): the big multi-step contraptions
Instrumental triumphant-but-cozy workshop music for the hardest puzzles in a kids' game,
where many parts work together. The full workshop band at once: marimba and pizzicato
groove, clarinet and muted trumpet trading the melody, glockenspiel, toy piano, walking
upright bass, brushed drums with a confident swing, woodblock clockwork ticking throughout.
Proud and clever, a little grand, never loud or epic. Major key, 116 BPM, swung. Consistent
energy, no intro, no outro, no fade out, steady throughout so it loops seamlessly.

## 13. Brain Busters (`set10-advanced.mp3`): the hardest, thinkiest puzzles
Instrumental curious, thoughtful puzzle music for older kids tackling tricky machines.
Plucky pizzicato strings and marimba in an interlocking pattern, a clever bassoon melody,
celesta sparkles, soft upright bass, brushed snare and a ticking woodblock like a mind at
work. Focused and playful, a little mysterious but never dark. Minor-to-major lift, 100 BPM.
Consistent energy, no intro, no outro, no fade out, steady throughout so it loops seamlessly.

## 14. Splash Lab (`set11-water.mp3`): water, ducks, taps and paddle wheels
Instrumental bubbly, splashy music for a children's game about floating, sinking and water
wheels. Steel drum and marimba melody, plinky "droplet" glockenspiel notes, soft ukulele
strums, round bubbly bass, light hand percussion and shaker like gentle rain. Sunny and
paddling-pool happy. Major key, 104 BPM, easy bounce. Consistent energy, no intro, no outro,
no fade out, steady throughout so it loops seamlessly. Leave room for splash sounds.

## 15. Music Room (`set12-music.mp3`): bells, drums and xylophones
Instrumental very soft, sparse background groove for a game where the player's machine
plays the notes (bells, drums, xylophone). Keep it quiet and low: warm upright bass,
gentle brushed drums, soft Rhodes chords, no melody instruments in the bell or xylophone
range. A calm pocket the game's own notes can play on top of. Key of C major, 96 BPM.
Consistent energy, no intro, no outro, no fade out, steady throughout so it loops seamlessly.

## 16. Spark Factory (`set13-electric.mp3`): batteries, bulbs, motors and magnets
Instrumental buzzy, sparky, cheerful music for a kids' game about electricity. Bouncy
analog-synth arpeggios (friendly, not harsh), clavinet riff, plucky bass, tight snappy
drums with handclaps, little zappy bleeps as accents. Like a happy toy factory with
lightning in bottles. Major key, 118 BPM. Consistent energy, no intro, no outro, no fade
out, steady throughout so it loops seamlessly.

## 17. Wild Garden (`set14-garden.mp3`): mushrooms, leaves, apple trees and sunflowers
Instrumental gentle outdoorsy music for a kids' game set in a sunny garden. Acoustic
guitar fingerpicking, recorder or wooden flute melody, birdsong-like piccolo trills kept
soft, light pizzicato, upright bass, brushed hand drums. Warm, leafy, afternoon-sun
feeling. Major key, 92 BPM, gentle lilt. Consistent energy, no intro, no outro, no fade
out, steady throughout so it loops seamlessly.

## 18. Windy Hill (`set15-wind.mp3`): paper planes, pinwheels, vents and sail carts
Instrumental breezy, soaring, light-hearted music for a kids' game about wind and flying
paper planes. Airy flute and whistle melody, bright acoustic guitar strums, soft accordion,
gentle glockenspiel sparkles, light swishing brushed drums, bouncy bass. Feels like a kite
day on a grassy hill. Major key, 108 BPM. Consistent energy, no intro, no outro, no fade
out, steady throughout so it loops seamlessly.

## 19. Hot Stuff (`set16-fire.mp3`): candles, burning paper, logs and firework rockets
Instrumental warm, playful, slightly mischievous music for a kids' game about fire and
fireworks (cosy, never scary). Plucky pizzicato strings, campfire acoustic guitar, muted
trumpet melody, woodblock and shaker percussion, warm upright bass, little sparkly celesta
flourishes like fizzing sparklers. Major key, 112 BPM, light swing. Consistent energy, no
intro, no outro, no fade out, steady throughout so it loops seamlessly.

## 20. Block Quarry (`set17-mine.mp3`): blocks, powder kegs, mine carts and crystals
Instrumental chunky, upbeat, chiptune-flavoured music for a kids' game about digging and
building with blocks in a sunny quarry. Warm square-wave lead (soft, not shrill), plucky
marimba bass, gentle bit-crushed drums, a pickaxe-like woodblock tick on the off-beat, little
crystal chime sparkles. Curious and cheerful, never spooky. Major key, 110 BPM. Consistent
energy, no intro, no outro, no fade out, steady throughout so it loops seamlessly.
