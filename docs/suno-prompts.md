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
