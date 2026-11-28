# Successors to The Incredible Machine, Designing for Young Kids, and IP Guardrails

Scope: modern relatives of The Incredible Machine (TIM), design lessons for a browser-based physics contraption puzzle game for kids aged about 5 to 10 (two kids on Chromebooks, so touch comes first), accessibility, sources of joy, and IP boundaries including "The Incredible Machine" and "KerPlunk" trademarks. This is not legal advice. It summarizes general principles from public sources. Search results came through aggregators, so check any trademark status on USPTO TSDR before relying on it.

## Modern successors and relatives: what each improved

### Takeaway
The genre's main improvements since TIM are: instant browser onboarding that works the first time, sharing of solutions (Fantastic Contraption), open-ended "any working solution counts" puzzles with optional optimization goals (Zachtronics, Crayon Physics), three-star scoring (Cut the Rope, later adopted by the 2011 TIM iPad release), and constant prototyping and playtesting so every element behaves intuitively. I found no sourced details on undo, ghost previews, slow motion or replays in these specific games. Those are listed under Gaps.

### Cited Findings
- **TIM baseline.** Players build Rube Goldberg devices from a provided set of parts to complete simple tasks. Objects interact (for example, a magnifying glass focuses light that ignites a wick). Mice run toward nearby cheese. The engine simulates gravity and air pressure and uses no random number generator, so results are deterministic. TIM 2 added two-player hotseat play and a freeform mode for building puzzles with custom win conditions — [Wikipedia: The Incredible Machine](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **2011 TIM iPad (Disney).** 64 levels plus 45 sold as in-app purchases. It used a three-star system "similar to Cut the Rope." Released June 8, 2011, and later pulled from the App Store by Disney's decision — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **Contraption Maker** (Spotkin Games, founded by TIM producer Jeff Tunnell, with original TIM developers Kevin Ryan and Brian Hahn) is called a "spiritual successor." Steam Early Access August 28, 2013; version 1.0 July 2014; expansion packs as recently as December 2023 — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine). Development later moved from Spotkin to Kevin Ryan alone, who adds content when he has time — [itch.io dev comment](https://itch.io/post/9295124); [Giant Bomb](https://giantbomb.com/wiki/Games/Contraption_Maker). A postmortem of the TIM-inspired Witchy Workshop says games like Contraption Maker "tend to be fairly conservative in design," perhaps out of nostalgia, and stresses accessibility for players new to PC games — [Witchy Workshop postmortem](https://deerbell.itch.io/witchy-workshop/devlog/60252/witchy-workshop-postmortem-tips-to-keep-your-gms-project-from-scaring-you)
- **Fantastic Contraption** (Colin Northway, GDC Austin):
  - Shareable level and solution URLs drove growth with no marketing spend ("pride-based marketing").
  - Browser players can leave at no cost, so tutorials must be "simple, robust, and fun" and "just work first time."
  - Non-gamers are much more anxious about experimenting than gamers. One unexpected button press can feel frightening, so the UI must feel safe to explore.
  - Development was "extremely iterative," with early playtesting by friends and family.
  - Monetization: about 0.5% of visitors paid $10 for the editor and sharing. Only about 5% of buyers saved a level, so most players consume rather than create.
  - Source: [Game Developer: How Fantastic Contraption Became a Fantastic Hit](https://gamedeveloper.com/game-platforms/gdc-austin-how-i-fantastic-contraption-i-became-a-fantastic-hit)
- **Crayon Physics Deluxe** (Petri Purho, GDC 2009 postmortem):
  - It began as a one-week prototype. The original idea was closer to Lemmings, but prototyping showed that moving a ball around was more fun.
  - The design goal was "finding a creative solution rather than the right one."
  - Teaching players how the world's rules work took the longest.
  - Sources: [Destructoid: GDC 09 postmortem](https://www.destructoid.com/gdc-09-crayon-physics-deluxe-postmortem/); [AV Club interview](https://www.avclub.com/avc-at-gdc-09-an-interview-with-crayon-physicist-petri-1798216113)
- **World of Goo.** It grew out of Tower of Goo, Kyle Gabler's tenth Experimental Gameplay Project prototype. Gabler handled design, art, music, story and emotion, and Ron Carmel handled code and production — [Game Developer interview](https://www.gamedeveloper.com/pc/interview-i-world-of-goo-i-creators-talk-development-nintendo-brains); [Flashback 2008](https://www.gamedeveloper.com/design/making-world-of-goo-an-all-time-indie-darling). A "suggested emotional journey" framing appears in [Road to the IGF: World of Goo](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-i-world-of-goo-i-s-suggested-emotional-journey-to-wii) (I did not read the full text).
- **Cut the Rope** (ZeptoLab):
  - Colleagues' playtesting showed they expected a suction cup to float, so the team changed the design: "It's always better to make element behavior intuitive to the player."
  - Buoyancy was tuned because an unpredictable bounce (too high or too low) broke players' ability to plan.
  - Of two prototypes for how a rocket behaves in water, the team kept the one that created new decisions (entry angle and timing).
  - Ask "Is this interesting?" of every element. Always test new elements against existing ones.
  - Source: [ZeptoLab on Habr](https://habr.com/en/companies/ZeptoLab/articles/140909)
  - A GDC 2012 session covered Cut the Rope and Trainyard level design. A Japanese write-up's headline reports the hardest level was the one just before the last — [GDC Vault](https://gdcvault.com/play/1015343/Level-Design-Case-Studies-Trainyard); [GameBusiness.jp](https://www.gamebusiness.jp/article/2012/03/12/5643.html)
- **Where's My Water?** (Disney). Designer interviews say Cut the Rope inspired it, and the team saw water as fresh territory with little prior physics work — [O'Reilly, Swipe This: Sam Rosenthal interview](https://www.oreilly.com/library/view/swipe-this-the/9781119940531/21_9781119940531-pp09.ef.html); [Engadget](https://www.engadget.com/2011/11/07/wheres-my-water-creator-goes-from-qa-to-hit-game-designer-at-di/)
- **Poly Bridge.** One user review says Poly Bridge 2 is "a lot more touch/mobile friendly" than the original's mobile version. The Poly Bridge 2 iOS port shipped October 28, 2020 — [grand-screen reviews](https://grand-screen.com/games/poly-bridge-2/reviews/); [Wikipedia: Poly Bridge 2](https://en.wikipedia.org/wiki/Poly_Bridge_2)
- **Zachtronics** (SpaceChem, Infinifactory, Opus Magnum):
  - A puzzle is solved once the output is correct, however the player gets there.
  - Puzzles are not designed around a known best answer.
  - Solutions are scored on several metrics (cost, area, cycles). Optimal-on-all-metrics solutions rarely exist, so optimizing becomes personal style.
  - Sources: [Wikipedia: Zachtronics](https://en.wikipedia.org/wiki/Zachtronics); [PC Gamer on Opus Magnum](https://www.pcgamer.com/perfectly-solving-opus-magnums-puzzles-is-impossible-but-thats-ok); [Road to the IGF: Opus Magnum](https://gamedeveloper.com/business/road-to-the-igf-zachtronics-i-opus-magnum-i-)
- **Toca Boca / Toca Builders** (kids' builders):
  - "We don't make games: we make toys." The products are open-ended like LEGO, where following a plan is optional.
  - Paper prototypes are playtested with kids throughout development, and the team acts on what the tests reveal.
  - No ads or in-app purchases.
  - Sources: [PocketGamer.biz: Emil Ovemar](https://www.pocketgamer.biz/childs-play-free-to-play-is-a-no-no-when-it-comes-to-apps-for-kids-says-toca-bocas-emil-ovemar/); [GamesBeat](https://gamesbeat.com/how-toca-boca-got-100m-mobile-downloads-by-putting-kids-first/)
  - Toca Builders assigns each construction power to a character, so kids choose a role instead of hunting through tools. The team avoided "Photoshop-esque menus or abstract icons." There are "no explicit challenges… or high scores." The shipped version was the third prototype — [Joan Ganz Cooney Center: Being a Toca Builder](https://joanganzcooneycenter.org/?p=10255)

### Inferences
- The proven loop is: a goal stated in one picture, a limited parts bin, then build, run, watch, tweak. Determinism (as in TIM) matters for kids because the same setup must give the same result, or retrying feels unfair.
- Pair Zachtronics' "any working solution counts" with Cut the Rope's stars. One star for any solution, and extra stars for optional goals (fewer parts, collecting a bonus item). Young kids then always succeed, and older kids get a reason to replay.
- A free-build sandbox (TIM 2 freeform, Toca Boca's toy philosophy) suits ages 5 to 7 at least as well as goal puzzles. Plan for two modes: puzzles and a playground.
- The Fantastic Contraption data (about 5% of buyers created levels) suggests a level editor should be a small, cheap feature, not the core.
- Sharing on a static site can work through a URL-encoded solution (no server). See the COPPA section.

### Gaps
- I found no sourced descriptions of undo, ghost previews, slow motion or replay features in Contraption Maker, Poly Bridge, Brain It On, Scrap Mechanic or Kerbal. My general knowledge (unverified here) is that Poly Bridge has replay and slow motion and Brain It On uses drawn shapes with multiple-star goals. Verify before citing.
- I did not research Human Resource Machine, Tomorrow Corporation, Brain It On, Scrap Mechanic, Kerbal, or LEGO apps specifically.
- I found no Contraption Maker postmortem and no Where's My Water? GDC talk.
- I did not research contraption games released 2015 to 2026 beyond the Poly Bridge sequels.

## Designing for young children (ages 5 to 10)

### Takeaway
Use touch targets of at least 2cm × 2cm (four times the adult guideline). Never require precise placement or fast reactions for under-8s. Let a tap and a drag do the same action. Lead with pictures, use characters as tools, playtest with real kids, and avoid collecting any personal data so COPPA concerns stay minimal.

### Cited Findings
- **NN/g, ages 3 to 12, tested in the US and China** — [NN/g: Physical Development and Children's UX](https://www.nngroup.com/articles/children-ux-physical-development/):
  - Touch targets should be at least 2cm × 2cm for young children, four times the 1cm × 1cm adult guideline.
  - A 5mm close button was too small for 7-year-olds, who needed an Apple Pencil to hit it.
  - Touch designs for under-9s should use tapping, swiping and dragging. Let kids tap or drag to complete the same action.
  - Avoid requiring exact placement. Kids struggled when a slight miss made a dragged object disappear.
  - On desktop, under-9s should use clicks or simple keyboard input, because dragging, scrolling and clicking small things with a mouse or trackpad is hard. Some younger kids prefer a trackpad to a mouse, and by about age 8 they switch to a mouse for dragging.
  - Motor skills by age:

    | Age | Fine motor | Coordination |
    |---|---|---|
    | Under 5 | very limited | very limited |
    | 6 to 8 | limited | limited |
    | 9 to 12 | well developed | partially developed |

  - Under 5: no two-handed or quick-reaction demands. Under 8: only limited coordination demands. A 5-year-old could not coordinate two on-screen controls, but a 7-year-old could.
  - Click-only games with clear image-based instructions worked for 7 to 9 year olds.
- **NN/g cognition.** Ages about 2 to 7 are in Piaget's preoperational stage, and 7 to 11 in the concrete operational stage — [NN/g: Kids' Cognition](https://www.nngroup.com/articles/kids-cognition/). The NN/g [Young Users topic](https://www.nngroup.com/topic/young-users/?asset=articles) indexes the related articles.
- **Toca Builders.** Avoid abstract icons and adult tool menus. Characters can serve as tools — [Joan Ganz Cooney Center](https://joanganzcooneycenter.org/?p=10255)
- **Fantastic Contraption.** Inexperienced players are anxious about experimenting, so the game must feel safe to explore — [Game Developer](https://gamedeveloper.com/game-platforms/gdc-austin-how-i-fantastic-contraption-i-became-a-fantastic-hit)
- **COPPA scope.** COPPA applies to operators of commercial websites or online services directed to children under 13 that collect personal information. The FTC's 2025 amendments include an exception for support of internal operations — [FTC COPPA FAQ](https://ftc.gov/tips-advice/business-center/guidance/complying-coppa-frequently-asked-questions); [Federal Register, April 22, 2025 amended rule](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule). Persistent identifiers can count as personal information under the rule's definition (per the FTC FAQ; I did not verify the exact wording).

### Inferences
- **Precision aids** (derived from the NN/g findings, not from a tested source):
  - Snap parts to a grid and magnetically to connection points within a generous radius (for example 1 to 1.5cm).
  - Never delete or lose a part on a near miss. Return it to the tray or leave it where it was dropped.
  - Offer rotation in fixed steps (for example 45° or 90° buttons) rather than freehand rotation.
- **Reading level.** Show goals as pictures or animation ("get ball into bucket"), with optional read-aloud audio. Keep text to a few words for 5 to 7 year olds.
- **Failure without frustration.** Run, watch, then reset to the build state in one tap. Keep the player's build intact after a failed run. Hints can show a ghost of one correct part position.
- **Sessions.** Make levels that take minutes. Autosave progress to localStorage so nothing is lost when the lid closes. I found no source for specific session lengths (see Gaps).
- **COPPA posture for a static GitHub Pages site.** No accounts, analytics, ads, third-party scripts, fonts or embeds that set cookies or collect IP-linked identifiers. Keep progress in localStorage only on the device. Under these assumptions there is little or no "collection" by the operator. Note that GitHub itself logs visitor IP addresses as the host (unverified; check GitHub's privacy statement). Also check that Google Fonts or CDN calls do not send identifiers; self-hosting assets avoids the question.

### Gaps
- I could not load the Anthony et al. (IJHCS 2019) MTAGIC paper on children's touch and gesture accuracy (HTTP 500): [preprint](https://init.cise.ufl.edu/wp-content/uploads/sites/378/2019/03/anthony-et-al-IJHCS2019-MTAGIC-final-preprint.pdf). It likely has empirical miss and offset data.
- I found no authoritative source on ideal session length for ages 5 to 10, or on hint-system design for kids.
- I found no FTC statement specifically on localStorage-only static sites. Ask the FTC COPPA hotline or a lawyer if this matters.

## Touch-first contraption UX on Chromebooks (touchscreen + trackpad + tablet mode)

### Takeaway
Build every interaction on the Pointer Events API so touch, trackpad, mouse and stylus share one code path. Give every action a tap and button equivalent, plus keyboard keys. Handle switches between laptop and tablet mode at runtime. Big targets, snapping and step-rotate buttons replace the fine pinch-rotate and precise-drag gestures that small fingers cannot do reliably.

### Cited Findings
- **Pointer Events** treat mouse, pen and touch as one "pointer" model, shipped in Chrome since version 55 — [Chrome Developers: Pointing the way forward](https://developer.chrome.com/blog/pointer-events); [W3C Pointer Events](https://www.w3.org/TR/pointerevents/latest/); [MDN multi-touch](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction)
- **ChromeOS game input guidance** — [chromeos.dev: Input support](https://chromeos.dev/en/games/optimizing-game-inputs); [ChromeOS desktop PWAs](https://chromeos.dev/en/web/desktop-progressive-web-apps):
  - Nearly all ChromeOS devices support touch, and many support a stylus.
  - Touch is acceptable, but no action should require a mouse, and keyboard keys should trigger each action.
  - Users can switch between laptop and tablet mode, or change resolution, at any time, and apps should handle that gracefully.
- **NN/g on input.** At least 2cm targets. Support tap and drag as alternatives. Trackpad dragging is hard for under-8s — [NN/g](https://www.nngroup.com/articles/children-ux-physical-development/)
- **How successors handled touch.**
  - The 2011 TIM iPad port adopted Cut the Rope-style stars — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine)
  - Poly Bridge's first mobile version was seen as less touch-friendly than Poly Bridge 2 (a single user review) — [grand-screen](https://grand-screen.com/games/poly-bridge-2/reviews/)
  - I found no sourced detail on Fantastic Contraption's or Cut the Rope's touch mechanics. The Game Developer articles on touch controls I found ([Descenders](https://www.gamedeveloper.com/game-platforms/deep-dive-creating-the-touch-controls-for-descenders-on-mobile), [Human Fall Flat](https://gamedeveloper.com/design/designing-touch-controls-for-human-fall-flat), ["Our solution to tricky touch controls"](https://gamedeveloper.com/design/our-solution-to-tricky-touch-controls)) are action games, and I did not read them.

### Inferences (recommended patterns; untested design proposals, not sourced findings)
- **One input model.** Use `pointerdown`, `pointermove` and `pointerup` with `setPointerCapture`. Set `touch-action: none` on the canvas so the browser does not scroll or zoom. Ignore extra pointers, or reserve two-finger input for pan and zoom.
- **Placing parts.**
  - Drag from a big parts tray (tiles of 2cm or more, a picture of the part, a count badge).
  - Alternatively, tap a part and then tap a spot to place it (NN/g's tap-or-drag rule; also easier on a trackpad).
  - Lift the part above the finger while dragging so the fingertip does not hide it.
  - Show a ghost preview with green or red plus a check or cross icon (not color alone) at the snapped position.
- **Rotate and flip.** On tap-select, show a floating action ring of large buttons: rotate left, rotate right, flip, delete or return to tray. Rotate in 45° steps. Avoid two-finger twist as the only way to rotate.
- **Connecting** (belts, ropes, gears). Tap part A, then tap part B. Valid connectors pulse with large invisible hit areas, and auto-snap within a generous radius.
- **Moving or removing placed parts.** Drag back to the tray, or use the ring's delete button. Undo and redo are large, always-visible buttons. Lock level-fixed parts and draw them differently.
- **Tablet mode.** Use responsive layout that works in both orientations, with the parts tray on the side in landscape and at the bottom in portrait. Do not depend on hover. Avoid long-press-only actions, since kids often cannot hold still and long-press is not discoverable.
- **Keyboard.** Arrow keys to nudge or select, R to rotate, F to flip, Space to run or stop, Z for undo. This supports keyboard-only accessibility and ChromeOS guidance.
- **Two kids on one device.** Keep hotseat and turn-taking simple. TIM 2 had hotseat play — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine)

### Gaps
- I found no source on ChromeOS tablet-mode-specific web UX, or on detecting convertible mode (beyond `matchMedia('(pointer: coarse)')` and `(any-hover)` media queries, which is general web knowledge I did not verify here).
- I found no measured data on finger-occlusion offsets or snap radii for children (the MTAGIC paper may have it).

## Accessibility: colorblind-safe palettes, reduced motion, audio cues, keyboard

### Takeaway
Never use color alone. Pair it with icons, shapes or patterns. Honor `prefers-reduced-motion` and also offer an in-game toggle. Back up visual cues with audio (and audio with visuals). Make every action available from the keyboard.

### Cited Findings
- **Game Accessibility Guidelines.** "Palette tweaking is limited… always try to reduce colour reliance through additional signifiers first." Provide alternative palettes for protanopia, deuteranopia and tritanopia — [gameaccessibilityguidelines.com](https://gameaccessibilityguidelines.com/?p=91)
- **Games for Change checklist.** Do not convey information by color alone (use icons, patterns, shapes). Allow screen shake and motion blur to be turned off — [Games for Change PDF](https://gamesforchange.org/studentchallenge/wp-content/uploads/2022/01/Tips_Resources_for-Considering-the-Needs-of-Disabled-Gamers-in-Design.pdf)
- **Reduced motion.** Read `window.matchMedia('(prefers-reduced-motion: reduce)')` as the default and let players override it. The same source suggests blue and orange as a contrast pair that stays distinguishable across the three color-vision-deficiency types — [abratabia (secondary, commercial)](https://www.abratabia.com/game-accessibility/visual-accessibility.php)
- **Xbox Accessibility Guideline 103.** Provide additional channels for visual and audio cues — [Microsoft Learn XAG 103](https://learn.microsoft.com/en-gb/gaming/accessibility/xbox-accessibility-guidelines/103)
- **ChromeOS guidance.** Keyboard keys should trigger each action — [chromeos.dev](https://chromeos.dev/en/games/optimizing-game-inputs)

### Inferences
- Encode part state (active, valid drop, goal met) with shape or icon plus sound. Give each part type a distinct silhouette.
- Reduced-motion mode: no camera shake, gentler confetti, no flashing. Physics still runs normally.

### Gaps
- I did not verify Okabe-Ito palette values from a primary source (Okabe and Ito, "Color Universal Design"). Use a CVD simulator to check.

## What generates joy in this genre

### Takeaway
The sourced drivers of joy are pride in one's own creative solution (shared with others), the freedom of "a creative solution rather than the right one," playful physical feel found through prototyping, predictable and intuitive behavior that makes planning satisfying, and surprise through open-ended play. For kids, toy-like play without a fail state also matters.

### Cited Findings
- **Pride and ownership.** Sharing solutions is "pride-based": players reward themselves by showing what they made — [Fantastic Contraption, Game Developer](https://gamedeveloper.com/game-platforms/gdc-austin-how-i-fantastic-contraption-i-became-a-fantastic-hit)
- **Creative freedom.** Crayon Physics is about "finding a creative solution rather than the right one" — [Destructoid](https://www.destructoid.com/gdc-09-crayon-physics-deluxe-postmortem/). Zachtronics ships open puzzles where players find solutions the designers never anticipated — [Road to the IGF: Opus Magnum](https://gamedeveloper.com/business/road-to-the-igf-zachtronics-i-opus-magnum-i-)
- **Feel found through prototyping.** "Moving a ball around was more fun" than the original Lemmings-like idea — [Destructoid](https://www.destructoid.com/gdc-09-crayon-physics-deluxe-postmortem/)
- **Predictability.** Unpredictable bounces frustrate players. Elements must behave the way players intuitively expect — [ZeptoLab, Habr](https://habr.com/en/companies/ZeptoLab/articles/140909)
- **Emotional arc.** World of Goo describes a "suggested emotional journey" — [Game Developer](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-i-world-of-goo-i-s-suggested-emotional-journey-to-wii) (headline only; not read in full)
- **Surprise in toys.** Toca Builders uses randomized pre-built worlds for surprise and drops scores so fun comes first — [Joan Ganz Cooney Center](https://joanganzcooneycenter.org/?p=10255)

### Inferences
- Anticipation: the "Go!" moment is the payoff. Make it a big, satisfying button, then let the chain reaction play out with clear sound and visual beats as each part triggers.
- Spectacle: a goal-reached celebration (honoring reduced motion). Slow-motion or replay of a successful run gives kids something to show a sibling. These features are unsourced for specific games.
- Ownership: let kids name, save and replay their machines. A sandbox mode lets them show off.

### Gaps
- I found no specific GDC talk on "anticipation and spectacle" in Rube Goldberg games. Candidates to check: Kyle Gabler's GDC talks, Petri Purho's GDC 2009 talk video, and the GDC 2012 Cut the Rope and Trainyard talk (free on YouTube).

## IP boundaries for a game in this genre

### Takeaway
Copyright does not protect game ideas, rules or mechanics ("place parts to make a Rube Goldberg chain"), or genre stock elements (scènes à faire). It does protect specific expression: art, characters, music, text, and the detailed combination of visual choices (Tetris v. Xio). Trademarks protect names and trade dress. "The Incredible Machine" rights reportedly went PushButton Labs → Playdom → Disney, and at least one older US registration appears lapsed. Avoid the name anyway. "KerPlunk" is a live Mattel registration for games and toys, so "KerplunkWorks" carries a meaningful risk of conflict.

### Cited Findings
- **Tetris Holding v. Xio Interactive** (D.N.J. 2012, 863 F. Supp. 2d 394):
  - Unprotectable: the idea of falling blocks, rotating pieces to complete lines, and losing when blocks reach the top.
  - Protectable expression: the 20×10 board, the look of the pieces, the ghost or shadow piece, the next-piece display, garbage lines at start, pieces changing color on landing, and the board filling at game over.
  - Merger was rejected because these details "are not part of the ideas, rules, or functions."
  - The court used Abstraction-Filtration-Comparison and a lay observer test: "If one has to squint to find distinctions only at a granular level, then the works are likely to be substantially similar."
  - Trade dress (piece colors and style) was found infringing on likelihood of confusion.
  - Sources: [Wikipedia](https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.); [opinion (Justia)](https://cases.justia.com/federal/district-courts/new-jersey/njdce/3:2009cv06115/235418/61/0.pdf); [Loeb & Loeb summary](https://www.loeb.com/zh-hans/insights/publications/2012/06/tetris-holding-llc-v-xio-interactive-inc)
- **Spry Fox v. Lolapps/6waves** (W.D. Wash. 2012):
  - The court denied a motion to dismiss (a preliminary ruling, not a final judgment).
  - Filtered out as unprotectable: scènes à faire (coins for score), functional elements (the 6×6 grid), and the general matching-game idea.
  - Still potentially infringing: the hierarchy of objects and the obstructing creature. Re-skinning (snowy versus meadow setting) did not avoid the claim. "Focus on what is similar, not what is different."
  - The defendants had seen Triple Town under an NDA.
  - Settled October 2012, with Spry Fox taking ownership of both games' IP.
  - Source: [Wikipedia](https://en.wikipedia.org/wiki/Spry_Fox,_LLC_v._Lolapps,_Inc.)
- **Data East v. Epyx** (9th Cir. 1988, 862 F.2d 204). The Ninth Circuit reversed a district court injunction. Similarities between Karate Champ and World/International Karate came from unprotectable ideas and scènes à faire inherent to a karate game, and must be filtered out before comparing — [Wikipedia](https://en.wikipedia.org/wiki/Data_East_USA,_Inc._v._Epyx,_Inc.); [Patent Arcade](https://www.patentarcade.com/?p=1186). Data East later lost Capcom v. Data East (1994) on similar reasoning — [Wikipedia](https://en.wikipedia.org/wiki/Capcom_U.S.A._Inc._v._Data_East_Corp.). Wikipedia's International Karate page describes the January 1987 district court finding of infringement, which was later reversed, so it is not a real conflict.
- **"The Incredible Machine" ownership.** Acquired by PushButton Labs in October 2009. PushButton was acquired by Playdom (Disney Interactive), and the rights are "held by The Walt Disney Company" — [Wikipedia](https://en.wikipedia.org/wiki/The_Incredible_Machine)
- **Trademark records (aggregators; verify on USPTO TSDR):**
  - Word mark INCREDIBLE MACHINE, Reg. No. 1854245 (1994), for computer game programs, correspondent Vivendi Games. Status: "continued use not filed within grace period, un-revivable" as of December 11, 2015, meaning it lapsed. The same Trademarkia URL lists PushButton Labs LLC as owner of serial 74280683 — [Trademarkia](https://trademark.trademarkia.com/incredible-machine-74280683.html)
  - Other records exist that I did not open: [serial 73654930](https://www.trademarkelite.com/trademark/trademark-detail/73654930/THE-INCREDIBLE-MACHINE) and [serial 78033051](https://trademarks.justia.com/780/33/the-incredible-machine-78033051.html) (the latter possibly an unrelated abandoned application by an individual for music and clothing, per search summary).
  - A GOG footer for Contraption Maker (Top Meadow) says "The Incredible Machine" is "a registered trademark of its respective owner" — [GOG](https://www.gog.com/game/contraption_maker)
  - I found no live Disney registration.
- **KerPlunk:**
  - KERPLUNK, Serial 90479004 / Reg. No. 6636465, owner Mattel, Inc., filed January 21, 2021, registered February 8, 2022, Class 28 (games and toys), status live — [Justia](https://trademark.justia.com/904/79/kerplunk-90479004.html); [Markinton](https://markinton.com/trademark/kerplunk-90479004)
  - An older registration, No. 0853580 (1968), shows "registered and renewed," status date June 14, 2018, with a later ownership change — [Justia](https://trademarks.justia.com/722/91/kerplunk-72291006.html)
  - Mattel filed a pending Class 41 (entertainment services) application, Serial 97897219, on April 19, 2023 — [Markinton](https://markinton.com/trademark/kerplunk-97897219)
  - A pet-costume application (90552152) is dead — [Markinton](https://markinton.com/trademark/kerplunk-90552152)
  - The game was invented by Eddy Goldfarb with Rene Soriano and first sold by Ideal in 1967 — [Wikipedia: KerPlunk](https://en.wikipedia.org/wiki/KerPlunk)

### Inferences (general principles, not legal advice)
- **"KerplunkWorks."** The likelihood-of-confusion analysis looks at similarity of marks and relatedness of goods. "KerplunkWorks" contains the whole distinctive term KERPLUNK, with "Works" a weak, descriptive add-on. The goods would be a game, close to Mattel's Class 28 games registration and its pending Class 41 entertainment application. A marble or physics game would also echo KerPlunk's actual gameplay of marbles dropping. My assessment is that a conflict is plausible to likely, especially if the game is ever distributed beyond a private family site or features marbles and sticks. A private, non-commercial page for two kids is far less likely to draw attention, but the risk is not zero. Mattel actively maintains the mark (new filings 2021 to 2023). Recommendation: choose a coined name that does not contain "Kerplunk" or "Incredible Machine."
- **What a TIM-inspired game must avoid:**
  - Using "The Incredible Machine," "TIM," "Incredible" plus machine-style titles, or "Contraption Maker" as the name or in marketing. Even if a registration lapsed, Disney may hold common-law rights, and confusion claims are possible.
  - Recreating TIM's specific characters and their look, such as the Mort the Mouse / Pokey the Cat style cast. The names come from general knowledge and are unverified; the Wikipedia page only says "cats, mice."
  - Copying TIM's art, sprites, sounds, music, or the specific bevelled toolbox and parts-bin layout and visual style (the trade dress and "look and feel" risk shown by Tetris v. Xio).
  - Recreating specific TIM or Contraption Maker puzzle layouts, level names or puzzle text.
- **What is generally safe:**
  - The general mechanic of placing parts and running a physics simulation.
  - Generic Rube Goldberg parts as concepts (ball, ramp, seesaw, rope, pulley, fan, balloon, bucket, domino), drawn in your own style. These are scènes à faire for the genre (Data East).
  - Three-star scoring and a run/reset loop, which are common across the genre.
  - Cat-chases-mouse as a generic trope only if drawn, named and behaving distinctly. Safer to use original creatures.
- **The Tetris "squint test" applies to the whole package.** Many small borrowed visual choices add up. Make an original art direction, palette, UI layout and character cast. Do not try to look like any specific game, and never use copied assets.

### Gaps
- I did not confirm current USPTO TSDR status for any INCREDIBLE MACHINE or KERPLUNK record. All records came from aggregators (Justia, Trademarkia, Markinton).
- I did not confirm whether Disney's interest in TIM covers copyright only, trademarks, or both, or whether any rights moved since about 2011.
- I did not verify the TIM character names or the exact Tetris opinion quotes against primary sources. Wikipedia summaries were used.
