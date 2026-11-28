# The Incredible Machine series: history, design philosophy and reception

Scope note: these notes cover the series from TIM (1992/93) through Contraption Maker (2014). Several sources would not load: Rock Paper Shotgun, MobyGames (403), the Wayback Machine, Kevin Ryan's IndieDB/ModDB blog (403), the Contraption Maker Tumblr dev blog (403), the HG101 TIM2 page (under maintenance) and the full PC Gamer text. A few points below therefore rest on search-result summaries rather than full pages, and they are marked "(snippet only)". The GOG Mega Pack URL now redirects to GOG's general catalog, so the compilation may have been delisted. That is unverified.

## 1. Development history: origins, team, inspirations, constraints, timeline, platforms

### Takeaway
TIM began as an old Dynamix idea for a "machine construction set." Jeff Tunnell revived it at his small spin-off studio, Jeff Tunnell Productions, in 1992. Kevin Ryan, a Dynamix veteran who had built vehicle simulators, designed and coded it alone in about six to nine months on a budget of roughly $35-37.5k. It shipped on one floppy disk for Christmas 1992, and the series followed every year until 1995. Sierra revived it in 2000-01, and Disney later held the rights.

### Cited Findings
**Origins and team**
- Tunnell and Damon Slye discussed a machine-construction-set idea when they founded Dynamix in 1983, but never sold it to a publisher. Tunnell revived it after founding Jeff Tunnell Productions in early 1992. He had left Dynamix's leadership so he could make smaller, riskier, more innovative games — [Digital Antiquarian, "The Incredible Machine" (Jimmy Maher, 8 Jun 2018)](https://www.filfre.net/2018/06/the-incredible-machine/)
- Wikipedia says the game was once planned by Electronic Arts for the Commodore 64 in 1984, but Dynamix worked on *Arcticfox* instead — [Wikipedia: TIM (1993 video game)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game))
- Tunnell's opening pitch to Ryan was, in effect, "maybe a Rube Goldberg game." The concept came together after a conversation in December 1991, when Ryan saw he could combine real physics with cartoon physics — [Steemit, "Interesting People #25: Kevin Ryan on The Incredible Machine" (c. Feb 2018)](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Ryan had worked at Dynamix almost from its start. His years on vehicle simulators gave him both the expertise and reusable code, and he had a basic engine running within a few months — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Credits: Jeff Tunnell Productions (developer); Jeff Tunnell (producer); Kevin Ryan (designer and programmer); Dennis Clevenger (artist); Christopher Stevens (composer). Presage Software ported it to Mac and Windows — [Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game))
- Wikipedia credits Tunnell and Chris Cole with a U.S. patent on the game concepts, No. 5,577,185. Wikipedia gives the issue date as November 1994. That date is uncertain: patents numbered around 5.57 million were issued around 1996. Ryan also credits Tunnell or Chris Cole with the pop-up interface idea — [Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game)); [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)

**Stated inspirations**
- **Rube Goldberg:** Ryan checked out a pile of Rube Goldberg books and cartoons from the University of Oregon library. His reaction was "this is not gonna work!" He felt each gag was too specific to its own cartoon, so he went for something general: a physics simulation from which gags could emerge — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine). Ryan repeated the library story in a reader comment on the Digital Antiquarian on 25 Feb 2019 — [Digital Antiquarian comments](https://www.filfre.net/2018/06/the-incredible-machine/)
- **Lemmings:** Ryan said "Lemmings did influence the design as far as gameplay progression went." Maher adds that Lemmings had proven an accessible game with an unusual look could sell, which helped persuade Sierra — [Digital Antiquarian, article and Ryan's comment](https://www.filfre.net/2018/06/the-incredible-machine/)
- **Pinball Construction Set and EA's 1980s "creativity games"** shaped the construction-set idea. This is Maher's framing — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- **Mouse Trap (board game):** Maher uses it as a contrast: Mouse Trap builds one fixed machine, while TIM allows near-infinite virtual mousetraps. I found no direct Ryan or Tunnell quote naming Mouse Trap as an inspiration, so treat it as a critic's analogy, not a stated influence — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- **Billiard Ball Computer:** Ryan's blog reportedly says that in summer 1992, midway through building the parts, he read about Fredkin and Toffoli's Billiard Ball Computer (snippet only; blog returned 403) — [Kevin Ryan blog, IndieDB](https://www.indiedb.com/members/kevryan/blogs)
- **Prior art:** *Creative Contraptions* (1985, Looking Glass Software / Bantam) was "strikingly similar" but more limited. This was identified by Jim Leonard, per Maher's footnote — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)

**Process and technical constraints**
- Ryan wrote a design document from January to March 1992, began coding on 17 March, and finished around mid-September so the game could reach retail by Christmas — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- He built the physics and collision system first, then added "one part every few days," designing parts and puzzles together by experiment. In his words, the design "kinda happened as we made it" — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Floating point was too slow on the target PCs, so everything used integer math, including integer sine and cosine tables. Ryan was proudest of a collision routine that used bit tricks to halve the angle checks — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- The game fit on a single floppy in under 1 MB, and it was a deliberately low-cost project by Sierra standards — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- The physics uses no random number generator, so it is deterministic — [Wikipedia: TIM series](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **Budget (sources conflict):** $36,000 over nine months ([Wikipedia: TIM series](https://en.wikipedia.org/wiki/The_Incredible_Machine)); $35,000 in other sources ([Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game)), citing a Matt Barton interview with Tunnell, [YouTube](https://www.youtube.com/watch?v=vXb30FDJqB0#t=156s)); "37,500 dollars!" according to Ryan himself ([Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)).

**Release timeline and platforms**
- **The Incredible Machine:** the Digital Antiquarian gives a release date of 1 December 1992. Ryan's blog reportedly says it shipped in mid-November 1992 (snippet only). Wikipedia's infobox says 1993 for DOS and Mac, with 3DO, FM Towns and PC-98 following in 1994. The series article's line that work "did not begin until early 1993" contradicts Ryan's own timeline and looks wrong. — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/); [Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game)); [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **TIM content:** 65 puzzles plus 22 skippable tutorials, with progress saved by passwords such as "fish." HG101's Freeform Machine had no win conditions — [Hardcore Gaming 101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm). Maher counts 87 machines and about 45 parts — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- **The Even More Incredible Machine (1993; DOS, Windows 3.x, Mac):** the original repackaged with extra puzzles. Counts conflict: 160 levels in total ([Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game))), 73 additional puzzles ([Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)), or "150 new" ([HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)). It also added new parts.
- **Sid & Al's Incredible Toons (1993, DOS), Windows version *The Incredible Toon Machine* (1994):** cartoon slapstick in the style of Tom & Jerry, five difficulty tiers, autosave and a 50-puzzle head-to-head mode in the Windows version. A Sega CD port was cancelled. A 1996 Japanese PlayStation and Saturn version was re-skinned with Capcom's *Ghosts 'n Goblins* cast — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm); [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **The Incredible Machine 2 (1994; DOS, Windows, Mac):** player profiles replaced passwords, five difficulty tiers could be played in any order, and it added programmable parts, a hint system, win conditions and locking in freeform, two-player hotseat play, and better art and music — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm); [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **The Incredible Machine 3.0 (1995; Windows, Mac):** essentially TIM2 with a better interface, CD music and voiced hints. HG101 says it has "no real differences" — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm); [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **Return of the Incredible Machine: Contraptions (2000; Windows, Mac)** and **Even More Contraptions (2001; Windows, Mac, Palm):** 32-bit with 800x600 graphics, pre-rendered 3D-look parts sorted into categories, and most puzzles reused from TIM2. Even More Contraptions added the "WonSwap" puzzle-sharing service. A different design team made these, and Ryan is credited only for contraption design and parts programming — [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine); [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm); [Dynamix wiki: Kevin Ryan](https://dynamix.fandom.com/wiki/Kevin_Ryan)
- **Later history:** a 2006/07 mobile game (Vivendi Games Mobile); an Xbox Live Arcade version that was cancelled; Tunnell's PushButton Labs bought the IP in October 2009, and Playdom/Disney acquired PushButton; Disney released an iPad version at E3 in June 2011 (64 levels, three-star scoring like *Cut the Rope*), which was later retired; GOG sold the Mega Pack from 2009 — [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine)

### Inferences
- The key design move came from the Rube Goldberg research: Ryan rejected scripted gags and simulated generic physics, so that gags would emerge from play. This is the root of the series' multiple solutions.
- Making parts and puzzles together, one part every few days, meant each part's personality was discovered through play rather than specified in advance. That is a useful process model for a new game.
- A one-person engine on a tiny budget shows the core loop needs little content: a few dozen expressive parts were enough.

### Gaps
- I could not read Ryan's original blog posts or the Matt Barton interview with Tunnell, so the mid-November 1992 date and the Billiard Ball details are unconfirmed.
- I found no primary source in which a TIM creator names Mouse Trap as an inspiration.
- I found no named team list for TIM2 or TIM3 beyond Ryan and Tunnell, and no list of the "different designers" on the 2000-01 games.

## 2. Design philosophy (as stated by the creators)

### Takeaway
Ryan's stated philosophy rests on three ideas. Simulate general physics rather than script jokes. Mix "real physics" with "cartoony" whimsy so players make their own jokes. Keep a freeform mode because just letting people build was "really fun." Goal puzzles teach the parts; freeform turns them into a toy. The developers rarely spoke directly about multiple solutions. That framing comes mostly from critics.

### Cited Findings
- Ryan wanted to capture the whimsy of Rube Goldberg's cartoons by combining "real physics" with "cartoony" behaviour. He compared *Toons* to "kinda like telling the jokes," while TIM let players make their own — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Freeform mode grew out of Ryan's feeling that "this is really fun" and his wish to "just let people do stuff." He credits the fact that players could "build anything with it" for the series' long life — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Ryan on how the game came together: "everything just seemed to come together"; the underlying system was what he was "really happy with" — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Maher: each puzzle "really is a dynamic physics simulation rather than a problem with a hard-coded solution," so many puzzles have multiple solutions, "some of which may never have been thought of by the designers." He calls freeform a "software toy," notes the game's edutainment qualities, and says it encourages breaking problems into sub-problems — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- Difficulty is shaped Lemmings-style, from tutorials to very hard puzzles. Later puzzles change the environment itself, such as gravity and air pressure — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/); [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)
- The games have no time limits and no retry limits — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)
- TIM2 moved toward player control: you could tackle difficulty tiers in any order, use penalty-free hints, and set your own win conditions in freeform so puzzles could be shared — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)
- For Contraption Maker, Ryan adapted the Chipmunk physics engine and converted it to integer math. Floating-point precision "changes the further you get from the origin," so copied machines would behave differently in different places. Determinism mattered to him — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)

### Inferences
- "Let players tell the joke" is the series' most transferable principle. Humour comes from the outcomes of systems (a cat chasing a mouse sets off a chain reaction), not from authored punchlines.
- Determinism, meaning the same machine always behaves the same way, supports both fairness and sharing. Ryan treated it as a requirement worth extra engineering.
- The puzzle-then-toy structure works as a teaching pipeline. Puzzles introduce parts under constraints, and freeform lets kids remix what they learned.

### Gaps
- I found no developer postmortem, for example on Game Developer or Gamasutra, explaining why multiple solutions were valued or how puzzles were checked for unintended solutions.
- I found no stated design intent about targeting children or education. That positioning seems to have come from reviewers, retail and awards.

## 3. Reception: reviews, scores, awards, sales, kids/educational positioning

### Takeaway
TIM was an immediate hit at budget cost. It was Dynamix's best seller apart from *Aces of the Pacific* and far more profitable. Critics praised its innovation and freeform mode. The series sold more than a million copies by 2000. The 2000 revival won an AIAS "PC Family" award and was praised as edutainment.

### Cited Findings
- *Computer Gaming World* (April 1993) called it one of the most innovative products in some time, and named Free Form Mode its best feature — [CGW Apr 1993 via CGW Museum](http://www.cgwmuseum.org/galleries/index.php?year=1993&pub=2&id=105) (as summarized by Wikipedia)
- *Dragon* #193 (May 1993) gave it 4 of 5 stars. *EGM* (June 1994) scored the 3DO port 7.25/10, criticizing slow controls without a mouse — [Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game))
- CGW ranked it the 62nd-best game of all time in 1996. It was nominated at the 1993 Game Developers Conference — [Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game))
- Neil Harris wrote in CGW (1994) that showing it to an engineer friend set off "a chain reaction that brought productive work to a halt at a major naval yard." — [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine), citing [CGW 1994](http://www.cgwmuseum.org/galleries/index.php?year=1994&pub=2&id=115)
- Reviews of Even More Incredible Machine:
  - Compute! called it "divine madness" and "delightfully addicting" ([Compute! #163](https://archive.org/details/1994-04-compute-magazine/page/n111/mode/2up)).
  - CGW's Ed Dille said it beat the original in play value but not presentation ([CGW Nov 1993](http://www.cgwmuseum.org/galleries/index.php?year=1993&pub=2&id=112)).
  - *CD-ROM Today* said it captures "the feel of childhood imagination" without the original's sense of discovery ([CD-ROM Today Jan 1995](https://archive.org/details/CDROMToday11Jan1995/page/n103/mode/2up)).
  - *PC Zone* called it addictive and flexible ([PC Zone 10](https://archive.org/details/PC_Zone_10_January_1994/page/n43/mode/2up)).
  - All four are as summarized on [Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game)).
- *PC Gamer US* gave TIM2 90% (Jan 1995). GameRankings had TIM 3.0 at 70%, Contraptions at 78.33%, Even More Contraptions at 76% and the iOS version at 65%. Metacritic has iOS at 71. IGN gave Contraptions 8.4 and called it "a vintage blend of educational and entertainment software at their finest." — [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **Awards:** Contraptions won the "PC Family" award at the 4th Annual Interactive Achievement Awards (AIAS) — [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine), citing [interactive.org](https://www.interactive.org/games/video_game_details.asp?idAward=2001&idGame=619). IGN named the 2011 iPad version Best iPhone/iPad Game of E3 — [Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game))
- **Sales:** TIM sold more than 800,000 units ([Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game)), citing a PC Gameworld interview). The series sold more than 1 million by 2000 ([Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine)). TIM was a major, immediate hit. *Aces of the Pacific*, released days earlier, outsold it, but TIM was far more profitable. Its success led Dynamix to fold Jeff Tunnell Productions back into the company — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)
- **Legacy framing:** Maher calls TIM a template for casual gaming and "the urtext of the entire genre of so-called 'physics simulators.'" — [Digital Antiquarian](https://www.filfre.net/2018/06/the-incredible-machine/)

### Inferences
- The kids and family market came from reception rather than original design: the edutainment label, the "PC Family" award, and the "childhood imagination" quote. The game won adults first, including the naval-yard engineers and CGW, which suggests a kids' game in this genre should also reward adult ingenuity.

### Gaps
- I found no per-title sales for TIM2, TIM3 or Toons, and no data on schools or classroom use.
- I could not verify the scores or quotes directly against the scanned magazines. They come from Wikipedia's summaries of archive.org scans.

## 4. What players remember fondly; what made it joyful

### Takeaway
Players' memories centre on childhood nostalgia, hours of tinkering, the "magical" feeling of watching a chain reaction finally work, building silly freeform machines, and the slapstick animal and cartoon outcomes. User-generated sources were hard to reach, so this section is thinner than the others.

### Cited Findings
- An itch.io commenter says the series is tied to their childhood and that they played Contraptions for hours (snippet only) — [itch.io post](https://itch.io/post/11987268)
- A YouTube comment quoted on Backloggd calls it an important part of 90s kids' childhoods (snippet only) — [Backloggd: The Incredible Machine](https://www.backloggd.com/games/the-incredible-machine/)
- A MobyGames user review says the game still captures a "magical" feeling (snippet only) — [MobyGames user review](https://www.mobygames.com/game/2473/the-incredible-machine/user-review/2563313/)
- A CheapAssGamer user asks which version to buy to "relive" their childhood (snippet only) — [CAG thread](https://www.cheapassgamer.com/threads/the-incredible-machine.7710)
- One blogger likes the fiddliness: puzzles "can be quite fiddly requiring very precise placement but I quite like this aspect of it" (snippet only) — [Pix's Origin Adventures](https://www.pixsoriginadventures.co.uk/the-incredible-machine-part-1/)
- HG101 praises having no time or retry limits and the silly animations and sound effects of Toons. It calls TIM2 "a complete and total improvement" — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)
- The archive.org DOS copy of the 1992 game shows about 118,000 views, which suggests ongoing interest — [archive.org](https://archive.org/details/the_incredible_machine_1992)
- Contraption Maker's Steam rating, 92% positive from 925 reviews, shows the format still appeals today — [Steam: Contraption Maker](https://store.steampowered.com/app/241240/Contraption_Maker/)

### Inferences
- The joy seems to come from four things together:
  - Anticipation and release: you press Start and watch.
  - Authorship: the machine is yours, and "build anything" was Ryan's own explanation for its longevity.
  - Comic cause and effect: animals, explosions and things falling over.
  - No pressure: no timer and unlimited retries.
- The CD-ROM Today reviewer's distinction between the "feel of childhood imagination" and the "sense of discovery" suggests that discovering what a new part does is a large part of the delight. Recycled content (Even More, TIM3, Contraptions) dulled that feeling.

### Gaps
- I did not reach any Reddit threads (none surfaced in search) or GOG or Steam user-review text for the classic games, because the GOG page redirects. Direct player quotes are therefore limited to search snippets.
- No YouTube comments were collected directly.

## 5. Common complaints and frustrations

### Takeaway
The recurring complaints are puzzles that hinge on pixel-perfect placement, unpredictable rope and pulley physics, a few broken puzzles or ones the game would not recognise as solved, long waits with no fast-forward (Toons), awkward console ports without a mouse, and sequels that recycled earlier puzzles.

### Cited Findings
- HG101 notes that success can hinge on pixel-perfect placement, and that this persisted into TIM2. MobyGames reviews cite "Chase Away the Mice," and TV Tropes cites Puzzle 11 "Lasermania" as needing near-pixel accuracy (snippet only) — [HG101 TIM/Even More](https://www.hardcoregaming101.net/the-incredible-machine-the-even-more-incredible-machine/); [HG101 TIM2](https://www.hardcoregaming101.net/the-incredible-machine-2/); [TV Tropes YMMV](https://tvtropes.org/pmwiki/pmwiki.php/YMMV/TheIncredibleMachine)
- One review says rope and pulley behaviour is hard to predict and needs trial and error, which hurts because ropes appear in many puzzles. The search summary did not name the source (snippet only) — [search via HG101/DOS Game Club](https://www.dosgameclub.com/forums/reply/905/) (attribution uncertain)
- TV Tropes reports two problems: the "Billiards" tutorial does not recognise a solution the tutorial itself describes, and one *Even More Contraptions* puzzle is broken. Some puzzles can also be solved trivially (snippet only) — [TV Tropes YMMV](https://tvtropes.org/pmwiki/pmwiki.php/YMMV/TheIncredibleMachine)
- In Toons you cannot fast-forward puzzles, which "can be kind of annoying." HG101 also mocks the character names ("Dumb names, yes") — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)
- The 3DO port's low resolution forced screen scrolling ("a pain"), cursor control on a gamepad was hard, and CD loading was slow. EGM made the same complaint about the lack of a mouse — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm); [Wikipedia: TIM (1993)](https://en.wikipedia.org/wiki/The_Incredible_Machine_(1993_video_game))
- HG101 calls the 2000 revival "a bit of a disappointment" because most puzzles came from TIM2. It says TIM 3.0 has "no real differences" from TIM2, and that Even More Contraptions added no new parts or graphics — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)
- TIM2's hints stop appearing around the end of the Medium tier, just as puzzles get hard — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)
- The original's Freeform mode had no win conditions until TIM2 — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)
- In later imitators, critics disliked strict sequential unlocking that leaves stuck players nowhere to go (Crazy Machines), and medal scores that cannot be improved without a reset (Crazy Machines 2) — [HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)

### Inferences
- For kids, pixel precision and opaque rope physics are the biggest risks. Possible fixes include snapping or tolerance zones, visible previews of rope paths, and generous trigger areas.
- Several designs offer lessons. Make hints available at every difficulty. Let players unlock levels in any order or with a lenient threshold. Add fast-forward. Check that the game accepts every solution the designer intends.

### Gaps
- I did not find a full article or forum thread that analyses physics quirks in detail. The evidence is scattered across snippets.

## 6. Contraption Maker: how it framed itself and how it was received

### Takeaway
Contraption Maker (Spotkin, announced May 2013, Early Access August 2013, version 1.0 in July 2014) was explicitly billed as the "spiritual successor" by the original team: Tunnell, Ryan and Brian Hahn. It updated TIM with HD graphics, zoom, layers, multiple contraptions per level, Steam Workshop sharing, co-op and scripting. It was well received, with 92% positive Steam reviews and PC Gamer calling it a "recognisable heir to the throne."

### Cited Findings
- It was announced as the spiritual successor by Tunnell, working with original team members Kevin Ryan and Brian Hahn plus a "highly skilled team at Spotkin" (posted 10 May 2013) — [Make It Big In Games](https://makeitbigingames.com/2013/05/announcing-contraption-maker-spiritual-successor-to-the-incredible-machine/); [Destructoid](https://www.destructoid.com/theres-a-spiritual-successor-to-the-incredible-machine/)
- In the dev-blog post "Old Team, Exciting New Product," Tunnell said modern CPUs, GPUs and HD monitors made the work feel like a dream. Planned features included multiple contraptions, layers, YouTube sharing, zoom and HD graphics (snippet only; the post returned 403) — [Contraption Maker dev blog](https://contraptionmaker.tumblr.com/post/50031615380/old-team-exciting-new-product)
- Timeline: Steam Early Access on 28 Aug 2013, six alpha releases, a beta in May 2014, version 1.0 in July 2014, and three expansions, the latest in December 2023 — [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine). The early access build cost $10 and was mostly sandbox, with the puzzle campaign coming later — [PC Gamer](https://www.pcgamer.com/tinker-with-the-spiritual-successor-to-incredible-machine-now-on-steam-early-access)
- The current Steam page frames it as the spiritual successor made by TIM's original designer and programmer. It lists 200+ official puzzles, 1,000+ Workshop puzzles, online co-op for up to 8 in the "Maker Lab," a built-in JavaScript editor, and a sandbox for large machines. It is tagged Family Friendly and Casual. The release date is 7 July 2014. The developer is now listed as Kevin Ryan and the publisher as Top Meadow — [Steam](https://store.steampowered.com/app/241240/Contraption_Maker/)
- Reception: 92% positive of 925 Steam reviews ("Very Positive"). PC Gamer wrote: "from the makers of that genre-defining classic, and it's already a recognisable heir to the throne." Gaming Trend: "a from-the-ground-up modernization, with enough familiar elements to instantly excite old fans." Markiplier: "It's an amazing game and I love it to pieces." — [Steam](https://store.steampowered.com/app/241240/Contraption_Maker/)
- Engineering: Ryan adapted Chipmunk physics to integer math to keep it deterministic, and he valued the freedom to keep updating after launch: "we don't ship a floppy, you know? Just ship when you're done." — [Steemit interview](https://steemit.com/gaming/@badastroza/interesting-people-25-kevin-ryan-on-the-incredible-machine)
- Rights: Tunnell's PushButton Labs bought the TIM IP in 2009, and it later passed to Disney through Playdom. That presumably explains why the new game could not use the TIM name — [Wikipedia: series](https://en.wikipedia.org/wiki/The_Incredible_Machine) (the causal link is my inference)

### Inferences
- Contraption Maker's pitch was "same soul, modern affordances": zoom and HD to fix the old resolution limits, Workshop and co-op to deliver the sharing TIM2 hinted at, and scripting for older makers. Its reception suggests the core loop has aged well.

### Gaps
- I found no critic scores or Metacritic aggregate for Contraption Maker, and no Kickstarter campaign. It appears to have been funded through Steam Early Access, not Kickstarter, but this is unverified.
- I could not read the RPS articles from May and August 2013 or the full PC Gamer announcement text.

---

### Brand elements and characters to AVOID copying (listed for exclusion only)
- Series and product names: "The Incredible Machine," "TIM," "Even More," "Contraptions," "Incredible Toons," "Incredible Toon Machine," "Contraption Maker," "Maker Lab," "WonSwap."
- Characters:
  - **Mel Schlemming**, the walking man who keeps going until he hits a wall ([HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)).
  - **Sid E. Mouse** and **Al E. Cat**, the cat-eats-mouse duo in the Toons games ([HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm)).
  - **Professor Tim**, the hint-giver and title character of *Professor Tim's Incredible Machines* ([HG101](http://www.hardcoregaming101.net/incrediblemachine/incrediblemachine.htm); [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine)).
  - Capcom's *Ghosts 'n Goblins* characters, used in the Japanese Toons game.
- Distinctive bits: progress passwords made of whimsical words, the specific Toons cat-chases-mouse slapstick, and TIM's specific puzzle names, such as "Lasermania" and "Chase Away the Mice."
- Note: generic Rube Goldberg concepts, such as balls, ramps, pulleys, belts, fans and balloons, are common genre vocabulary. Even so, the patent claim that Wikipedia cites (No. 5,577,185, Tunnell and Cole) should be checked. It is probably expired, since US patents last 20 years from filing, but that is unverified.
