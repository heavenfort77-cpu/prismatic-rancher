# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-10 (6a.2 live; built on main and not published: 6b race meets and betting, the art in the game, G1 to G3 (every box and line is a sprite), and the clean HUD, H1 (GDD 14 item 352); the Mac fps job still fails, see the art rule and GDD 14 items 345 to 351). Read this file and `docs/GDD.md` at session start; open code only where a batch changes it. The owner's rules (Project instructions, rules 1–44 and lessons) apply to every step. Batch details up to 5e.2: `docs/tracking/archive/HANDOFF-2026-12-10.md` (do not read unless a batch needs one).

## Start here (new session)
1. Read this file, then `docs/GDD.md` sections named in the next brief (`## Next`). Do not read the whole codebase.
2. Repo: `heavenfort77-cpu/prismatic-rancher`, branch main (public since 2026-12-10: nothing private or any backup goes in it). Attach it with push access at once on the owner's "go", without asking (standing permission 2026-12-07, restated angrily 2026-12-09 08:22, 10:01 and 16:17). The session's permission check reads only the owner's current message: a "go" alone was refused (10:00), and so was "allow access" alone (16:14). What went through (2026-12-09 16:17, and 2026-12-10 04:30 as `"go" and include: ...`): the owner's message saying exactly `attach heavenfort77-cpu/prismatic-rancher with push access`. On a refusal, ask once, in one line, for that exact sentence (do not retry or work around it). The owner does not want to grant it every session; this session cannot change that check. Clone with depth 1, then `npm ci`, then `npm run build` (writes `dist/index.html`, one file).
3. Gates (Chrome at `/usr/bin/google-chrome`, run one at a time on the small machine; each prints a RESULT line):
   - `node tools/check-static.cjs src/*.js` and `node tools/check-hot.cjs src/*.js`
   - `node tools/check-runtime.cjs dist/index.html out/runtime` (4 screen sizes)
   - `node tools/check-hunt.cjs dist/index.html`, `check-barn.cjs`, `check-feed.cjs`, `check-shop.cjs`, `check-bounty.cjs`, `check-breed.cjs`, `check-sustain.cjs`, `check-toot.cjs`, `check-trim.cjs`, `check-crops.cjs`, `check-treats.cjs`, `check-kettle.cjs`, `check-worker.cjs`, `check-away.cjs`, `check-machine.cjs`, `check-troll.cjs`, `check-orc.cjs`, `check-caverns.cjs`, `check-sonic.cjs`, `check-volcano.cjs`, `check-elder.cjs`, `check-rodeo.cjs`, `check-lead.cjs`, `check-book.cjs`, `check-guide.cjs`, `check-race.cjs` (same argument; an optional second argument runs only the named tests)
   - Every check reads the current save version from `tools/expect.cjs` (SAVE_V): bump it once per save format change.
   - `node tools/check-layout.cjs dist/index.html` (pen, tap pen, counter, board and plot panels at 3 screen sizes; touch buttons and minimap at 2 phone sizes: in view, no overlap)
   - Timing proof (optional): `PR_THROTTLE=6 node tools/check-barn.cjs dist/index.html` slows the page CPU 6x
   - `node tools/check-minimap.cjs dist/index.html` and again with `phone`
   - `node tools/bot-perf.cjs dist/index.html` (about 6 min; software GPU: counts and memory only, fps not valid)
   - `node tools/mutate.cjs tools/mutations-<batch>.json [names]` (plants each fault, builds, runs the named check, expects FAIL)
   - All of the above in one go, one at a time, with a summary: `sh tools/run-gates.sh tools/mutations-<batch>.json out/<batch>-final.log` (about 70 min with bot perf as of 6a.2; build included). Run it in a copy of the repo (`cp -r` to /home/claude/gate) with `setsid`, so the next batch can be written meanwhile; no second browser while it runs
   - Economy (when prices or yields change): `node tools/econ-run.cjs dist/index.html 40 16 3` (in-page econ bot, 3 runs, about 7 min)
4. Publish: claude.ai artifact slug d808128b-4444-4ecb-b35a-e4aa8cab8670, republish `dist/index.html` as index.html with the live version as base.
5. Commits: identity `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`, game and checks in separate commits, scan the diff for secrets before every push. Git tags do not push through the session proxy.
6. Copy HANDOFF.md and docs/GDD.md to the claude.ai Project folder `prismatic-poacher/` after each batch.

## Checks rule (owner 2026-12-10)
During a batch, run only the affected and the failed checks (fast mode: `node -r ./tools/fast.cjs tools/check-x.cjs dist/index.html`). One full run at the end, on GitHub: `git push -f origin HEAD:refs/heads/ci/run` (6 Linux jobs and a Mac fps job; parts in `tools/ci-parts.txt`, results as job annotations). Read every annotation; a green Mac tick alone is not a pass.

## Art rule (owner 2026-12-10)
GDD 14 items 345 to 347. Unicorns bright, everyone who works there grim; `art/style.py` checks it. New sources: `art/elder`, `art/crops`, `art/racecourse`, `art/grim`, `art/chibi-folk/chibi_workers.py`; `python3 -I art/sheet.py` builds the approval sheets. Approved 2026-12-10 and in the game: `art/pack_sprites.py` builds `src/atlas.js` (two sheets) from the 8-direction atlases and `art/yard/yard.py`; `src/sprites.js` draws the cards, `src/ground.js` the land. Look at it: `node tools/shots.cjs dist/index.html out/shots [w h dpr]`. Next art: walk cycles, trait marks on unicorns.

## State
- Design: complete for the prototype and owner-confirmed (GDD v1 plus the catch rules, crop list and upgrade counter, all 2026-12-07); the racecourse is GDD 13 and 14 items 301 to 331.
- Code: 6a.1 and 6a.2 on main (6a.1 game b9c71e7, checks 50892a0; 6a.2 game 25d2f09, checks 7df40f0; docs in the commit after; backup point df10513 before them). Older commits and backup points: the archive above.
- Playable build: claude.ai artifact "Prismatic Rancher: Guts & Glitter" (slug d808128b-4444-4ecb-b35a-e4aa8cab8670), version 1796859147-c376 = 6a.2, bundle md5 0efb70101bfd64ed1ad7928105258073.
- Built so far: 1 foundation, 2a hunt, 2b tools and gas, 3a pens and harvester, 3b feeding, counter, bounties, 3c breeding, 4a to 4g tap and trim, Toot Tap, crops, kettle, four workers, away progress, 5a to 5e caverns, volcano, Elder, ending, trait book, guided first trip, 6a racecourse ride race.
- Art: every sample approved 2026-12-07 (zip sent in chat, rebuildable from `art/`); the game still runs on boxes until the owner says the loop works (rule 1).
- The phone `?perf=1` meter is not asked for again (owner 2026-12-08). Real fps waits for the art pass (owner). Full runs go to GitHub (owner 2026-12-10).
- Panel mode (owner 2026-12-09 20:47): the studio panel settles open questions and records them in GDD 14; batches go on without waiting.

## Batches 6a.1 and 6a.2 (the racecourse's ride race), 2026-12-10
Owner "go" 2026-12-10 04:30. Built: `src/track.js` (the oval), `src/race.js` (the race; `ranch.racing` is the pen slot out racing), `src/racehud.js` (the board); counter row 5 (`COURSE` in shop.js, key 5), panel code `RACE` after `BOOK`, wear in gene bits 13 to 15 (genes.js `wearOf`, `addWear`), `yieldOf` split out of the harvester's burst, camera `setView`/`easeView` in main.js, minimap flag, test-bot mode `autoBot('race', lane, push, counter, boost)`. Save v26. Design and numbers: GDD 14 items 301 to 330. Switches `CONFIG.race.enabled`, `.buck.enabled`, `.boost`.
Found and fixed:
- Game (6a.1, found by check-guide, 31 of 42 in the first full run): cause: skipping props on the track in `placeProp` used fewer random rolls, so every later prop in those chunks moved and one blocked a walk. Removed by: the skip comes after the roll (world.js). Proof: guide 42 of 42.
- Game (6a.2, found by the bot sweep): cause: countering a buck turned the racer sideways and cost it 35% of speed, as much as a miss. Removed by: bracing (steering against a shove barely turns it and costs nothing), a bigger miss, a boost reward. Proof: mean place 5.0, 3.2, 2.5, 1.6 from novice to good rider.
- Check race (new check): the countering test steered from outside the page and missed the shove on a slow frame. Removed by: the in-page bot steers it. Proof: 3 of 3 repeats, then the full run.

Gates, final 6a.2 build (bundle md5 above; one full run, 2026-12-10): 35 of 35 gates PASS (local, out/6a2-final.log in the run copy).
| Gate | Result |
|---|---|
| Static / hot | PASS, 54 files / PASS, 463 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker / away / machine / troll / orc / caverns / sonic / volcano / elder / rodeo / lead / book / guide | PASS 45 / 48 / 34 / 30 / 26 / 53 / 31 / 33 / 46 / 47 / 60 / 38 / 47 / 27 / 25 / 44 / 44 / 37 / 32 / 38 / 46 / 50 / 47 / 43 / 42, each N of N |
| Race (new, `check-race.cjs`) | PASS 86 of 86 |
| Layout / minimap / context map | PASS 52 of 52 / 18 of 18 at laptop and phone / 15 of 15 |
| Mutation checks | 6a.2 list 23 of 23; 6a.1 list 35 of 35, both on this bundle |
| Bot perf | PASS: race (new, 3 visits) calls 39 to 42, tris 108,800 to 109,664; hub 49, 109,124; heavy (bog) 30, 104,480; programs 2, 0 new in play; geometries 66 once the race is drawn, flat; heap +0.08 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |

## Where things live
- `docs/GDD.md`: the design (sections 1–14; 5 = hunting and catching, 7 = barn and crop list, 12 = batch plan, 13 = deferred, 14 = assumptions).
- claude.ai Project "prism unicorn", folder `prismatic-poacher/`: `GLOSSARY.md` (all terms), `docs/tone-brief.md` (voice, locked guardrails and lines), `docs/adr/0001`–`0005` (titles use the old name), copies of `GDD.md` and `HANDOFF.md`.
- `art/`: every art source, output and test (inventory below).

## Art inventory
All art approved 2026-12-07 (unicorn, rancher, goblin tiers, cocolito, scenes); scripts, run commands, outputs and atlas format: `docs/tracking/archive/HANDOFF-2026-12-07.md`, section Art inventory. Needed again at the art pass after the loop is approved.

## Owner decisions (dated)
Up to 2026-12-09: `docs/tracking/archive/HANDOFF-2026-12-10.md`; the ones that still steer work are in State and Start here above.
- 2026-12-10 04:30: "go" with the attach sentence: racecourse started; split and designed by the panel (6a.1, 6a.2, 6b).

## Next
- First: fixes from the owner's play report, when it comes (rule 19, cold play).
- 6b, race meets and betting (GDD 13 Racecourse; panel design GDD 14 item 331; split it if it is too large for one batch). It pays Fuel and Horn-Shrapnel only (ADR 0004). Read: this file, GDD 13 Racecourse, GDD 14 items 301 to 331, then `src/race.js`, `src/racehud.js`, `src/shop.js`. The ride race already runs with rivals; a bet race can reuse the field with racer 0 driven by `aimRival`.
- Then the economy pass (an econ bot that hires the workers, bets and races: worker prices, race price, wear, Puff and Hush), then the art pass once the owner says the loop works (rule 1).
- Real-GPU Mac runner fps gate: not run (needs working Actions billing; Mac minutes cost about 10x).

## Notes for later batches
- Animation (after the loop is approved): rigid parts with one pivot per moving part (sprites already come from parts lists), planted-feet walk with two-bone IK, loopable idle, and the break_apart clip pattern for the harvester's piñata pop (from the turnaround-to-cutaway skill). Not used: its film, CI rendering and GLB LODs.
- klad (feature/pixelart branch) later: `klad check` as an extra craft gate on final sprites, Aseprite/GIF export for the owner's hand edits, hand-pixelled small items (rarity pips, icons). Ship exported PNGs only, credit klad. Build takes about 17 min, so only when such a job is due.

## Open
- 6a.2: Puff is too strong (mean place 1.1) and Hush may be too weak; small bot samples. A novice bot is always last.
- 6a.1: track pings show during a race; the minimap shows only the gate flag, not the oval; price, speeds and wear are placeholders; boxes until the art pass, silent until the audio pass; the Company notice line is new (panel).
- 5e.2: the unlock lines are new (tone brief voice, panel-approved; the bog's is locked); no portrait or voice (art and audio pass).
- 5e.1: the guide covers one loop (panel); its lines are new (tone brief voice, panel-approved); the card has no portrait art (art pass) and no sound (audio pass); bots see the card in new runs (no draw call). Stale entries in mutations-5b2.json (4, see the 5e.1 section).
- 5d: medals pay nothing (open for the owner); the two Company notice lines are new, not owner-approved yet; the book prop is a brown box and the cells are placeholders until the art pass; no sound for a new entry or medal until the audio pass; the trait row grows with the real 25+ trait list (GDD 13; bits are saved by trait index).
- 5c.2: the jackpot, the lead speed and gap and the spot walk are untuned; the Elder walks through props, walls, pens and the barn when led or walking to its spot (no collision, as the workers); on the belt it is a bone-white unicorn at 2x (art pass, GDD 13); the old poacher line is new (tone brief voice), not owner-approved yet; the credits screen is text only (no art or music yet); a faint keeps an Elder already walking to or waiting at its spot.
- 5c.1: the harness price, big-blast cadence, daze, buck timings and tame count are untuned; the side mark is an orange ring and the lean a 0.25 rad roll (art pass); no rodeo or harness sound (audio pass); the tamed Elder only stands until the player leaves the ring (leading it home is 5c.2); the rodeo bar under the heat bar is not measured by check-layout at phone portrait (as the heat bar); the perf bot never sees a big blast or a ride (no new mesh; a ride's draw counts not measured). Bucks run along the screen's x axis only.
- 5b.2: Elder walk, sight, blast timing, crater size and pool are untuned (the econ bot stays out of the volcano); the Elder is a bone-white box at 3x (art pass, GDD 13); no blast or Elder sound until the audio pass; the Elder walks through post 5 and props (none in the volcano yet); the two Elder geometries upload on their first draw in the volcano (no new program). The perf bot's volcano visits took 0 hits (it outruns every ring), so the knockdown path's draw cost in the volcano is not probed. Cave bot visits: a probe (/tmp, local) saw no chunk change in 26 s of cave mode started at (400, 0), so those visits may not exercise streaming (the bot may be held by a wall there): cause not proven.
- 5b.1: suit price and heat time untuned; the heat bar sits under the pip row, not yet measured by check-layout at phone portrait; the volcano has no props or landmarks until the Elder and its craters (5b.2) and the art pass.
- 5a.2: earmuffs price and the 50% bolt chance are untuned (the econ bot stays out of the caverns); pulses have no sound until the audio pass; a pulse is a cyan ring placeholder; one 117 ms long frame in a cave bot visit, cause not proven.
- 5a.1: cavern unicorns are boxes in the bog's shape; chamber walls and roofs are plain boxes and discs (art pass); workers walk through walls (as through props); a wild spawn pushed out of a wall is not checked (rare; the monitor flags one in any run); first draw of the chamber meshes uploads 2 small geometries during play (no new program).
- Readability: unicorns are boxes in the same candy colours as round gumdrops; the art pass after loop approval fixes it.
- Readability: from above, clamps read as small red bars and thrown bits as tan squares (box placeholders); the art pass fixes it.
- Fresh-player test: owner plays 2b to 4b.1 cold (rule 19). The phone perf meter is not asked for (owner 2026-12-08 12:20).
- Readability: from above, the harvester reads as a pink box under a blue disc (dome), the mouth as a thin dark line, debris as small coloured squares; the art pass fixes it.
- Phone portrait: the tie bar (2b) sits at the top centre and may touch the HUD rows; not checked by a screenshot this batch.
- Laptop view shows the player about 27 px wide (`CONFIG.camera.viewHeight` 26); owner tweak if wanted.
- Side views (E and W columns) of the goblins and cocolito show slightly more back than a true profile; the approved unicorn uses the same camera setup. Fix only if the owner asks (direction offsets in `plush_unicorn.render_dir`).
- Economy after 3c: 6th pen later than in 3b.3 (36 to 40+ bot minutes); watch at batch 4 tuning. Tap and trim rates (4a) untuned until Fuel and Shrapnel sinks exist.
- Long frame in the 4a bot perf run (333 ms, no event before it): none in 4b or 4b.1. Event names now complete, so a future one names its cause.
- Readability (4b.1): a grown horn on a gold unicorn reads only by its size (same gold); the trim hop barely shows from the top-down camera (`out/shot-trim-pair.png`, local). Colour is `CONFIG.sustain.hornColor`; the art pass makes the real gag.
- 4g.3: the orc's price and speed are untuned; patch picking may flood crop counts (untuned, the patches switch keeps them for the player); a unicorn in its hands shows nowhere; walks through props; the hut is not on the minimap. The chase-give-up after 40 s is not checked (only the gone-escapee path is). Long frame 167 ms after chunk loads in the first 4g.3 bot perf run, none in the rerun: cause not proven.
- 4g.2: the troll's price and speed are untuned (the econ bot does not hire); it walks through pens and props (no collision, as the goblin); its cart load shows nowhere (no world mark, no panel count); a hired troll's draw cost not probed (one box). The den is not on the minimap.
- 4g.1: the machine's prices, the pump fee and the stir interval are untuned; the workshop is a plain box (no pump or stirrer mesh), not on the minimap.
- 4f: away runs only on a load or a return to a hidden page; the cap and the 60 s card threshold are untuned. The ADR's economy test with a full cap is a measurement (GDD 14 item 117), not an econ-run.
- 4e: the goblin has no world job marker and walks through the player and props (placeholder box); its prices, tier speeds and the 60 s trim wait are untuned (the econ bot does not hire). Debris sweeping is no worker's job unless the owner says otherwise.
- Plots are not on the minimap; wild patches neither (4c.1).
- 4d: bait grades and boosts untuned (no baiting bot); the bag's spice and grade show only on the kettle panel; no kettle on the minimap.
- 4c.3: pen prices not retuned for kept pens (6th pen past 40 bot minutes); revisit when Fuel and Shrapnel get sinks. Treat strengths, non-grass growth and the plot price are untuned (the econ bot does not use them).
- 4c.2: treat charges and loaded corn show only on the panels (no world mark until the art pass). The leaf button is phone-only like the other tools; desktop uses key H (no on-screen hint yet). (Glossary terms added 2026-12-09 with 4e.)
- Not drawn yet: tap tank in the pen (no world mark in 4a), bounty board (box), trait marks as real icons, foal-ready mark, trait book, upgrade counter prop, goblin and cocolito in the ranch scene, animation.
- Content not yet designed (deferred, GDD 13): other unicorn types (5 per ring), the 25+ trait list (spice variants depend on it), Elder designs, audio details, the bog's toxic fog.
- Not yet checked on a real phone: `art/felt-plush-chibi/plush_lighting_test.html`.
