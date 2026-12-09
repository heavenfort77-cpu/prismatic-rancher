# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-09 (batch 5b.2 built and live: the Elder Mega-Unicorn, its blasts and craters, the reset on leaving, GDD 14 items 217 to 226; batch 5b complete; next: 5c, design note first; the play report's fixes first if it arrives). Read this file and `docs/GDD.md` at session start; open code only where a batch changes it. The owner's rules (Project instructions, rules 1–44 and lessons) apply to every step.

## Start here (new session)
1. Read this file, then `docs/GDD.md` sections named in the next brief (`## Next`). Do not read the whole codebase.
2. Repo: `heavenfort77-cpu/prismatic-rancher`, branch main (private). Attach it with push access at once on the owner's "go", without asking (standing permission 2026-12-07, restated angrily 2026-12-09 08:22 and 10:01). The session's permission check refuses the attach unless the owner's own message asks for it: a "go" alone was refused at 10:00. On a refusal, ask in one line for "allow access" (do not retry or work around it). Clone with depth 1, then `npm ci`, then `npm run build` (writes `dist/index.html`, one file).
3. Gates (Chrome at `/usr/bin/google-chrome`, run one at a time on the small machine; each prints a RESULT line):
   - `node tools/check-static.cjs src/*.js` and `node tools/check-hot.cjs src/*.js`
   - `node tools/check-runtime.cjs dist/index.html out/runtime` (4 screen sizes)
   - `node tools/check-hunt.cjs dist/index.html`, `check-barn.cjs`, `check-feed.cjs`, `check-shop.cjs`, `check-bounty.cjs`, `check-breed.cjs`, `check-sustain.cjs`, `check-toot.cjs`, `check-trim.cjs`, `check-crops.cjs`, `check-treats.cjs`, `check-kettle.cjs`, `check-worker.cjs`, `check-away.cjs`, `check-machine.cjs`, `check-troll.cjs`, `check-orc.cjs`, `check-caverns.cjs`, `check-sonic.cjs`, `check-volcano.cjs`, `check-elder.cjs` (same argument; an optional second argument runs only the named tests)
   - Every check reads the current save version from `tools/expect.cjs` (SAVE_V): bump it once per save format change.
   - `node tools/check-layout.cjs dist/index.html` (pen, tap pen, counter, board and plot panels at 3 screen sizes; touch buttons and minimap at 2 phone sizes: in view, no overlap)
   - Timing proof (optional): `PR_THROTTLE=6 node tools/check-barn.cjs dist/index.html` slows the page CPU 6x
   - `node tools/check-minimap.cjs dist/index.html` and again with `phone`
   - `node tools/bot-perf.cjs dist/index.html` (about 6 min; software GPU: counts and memory only, fps not valid)
   - `node tools/mutate.cjs tools/mutations-<batch>.json [names]` (plants each fault, builds, runs the named check, expects FAIL)
   - All of the above in one go, one at a time, with a summary: `sh tools/run-gates.sh tools/mutations-<batch>.json out/<batch>-final.log` (about 30 min with bot perf; build included)
   - Economy (when prices or yields change): `node tools/econ-run.cjs dist/index.html 40 16 3` (in-page econ bot, 3 runs, about 7 min)
4. Publish: claude.ai artifact slug d808128b-4444-4ecb-b35a-e4aa8cab8670, republish `dist/index.html` as index.html with the live version as base.
5. Commits: identity `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`, game and checks in separate commits, scan the diff for secrets before every push. Git tags do not push through the session proxy.
6. Copy HANDOFF.md and docs/GDD.md to the claude.ai Project folder `prismatic-poacher/` after each batch.

## State
- Design: complete for the prototype and owner-confirmed (GDD v1 plus the catch rules, crop list and upgrade counter, all 2026-12-07).
- Code: Batch 5b.2 pushed to main 2026-12-09 (game be0ab5d, checks 4a6a422, docs in the commit after; backup point 60b4b3d before it). Batch 5b.1 pushed to main 2026-12-09 (game bb6c347, checks c0017e5 and the check fix after it, docs in the commit after; backup point c2a0086 before it). Batch 5a.2 pushed to main 2026-12-09 (game 9e98c60, checks bc23599 and 591e515, docs in the commit after; backup point 9f572f1 before it). Batch 5a.1 pushed to main 2026-12-09 (game ebc4eab, checks 20a0a86, docs in the commit after; backup point 7b17bf6 before it). Batch 4g.3 pushed to main 2026-12-09 (game 1320cca, checks e976206, docs in the commit after; backup point 22c6aa8 before it). Batch 4g.2 pushed to main 2026-12-09 (game d199638, checks 9d54d11, docs in the commit after; backup point a4e7325 before it). Batch 4g.1 pushed to main 2026-12-09 (game a98d672, checks 6fb04d1, docs in the commit after; backup point 18857e8 before it). Batch 4f pushed to main 2026-12-09 (game e9c74ec, checks 2dfa2e4, docs in the commit after; backup point 2291b77 before it). Batch 4e pushed to main 2026-12-09 (game af7f7b0, checks 9627df1, docs in the commits after; backup point 8634fe9 before it). Batch 4d pushed to main 2026-12-09 (game c1c6c50, checks f7206f9, docs in the commits after; backup point 2288278 before it). Batch 4c.3 pushed to main 2026-12-09 (game e2e7bbb, checks 89d8855, docs in the commit after; backup point 62c02e0 before it). Batch 4c.2 pushed to main 2026-12-08 (game 3914327, checks 64bbf0f, docs in the commits after; backup point 80d971e before it). Batch 4c.1 pushed to main 2026-12-08 (game 448d915, checks 5912857, docs in the commit after; backup point f5bec3d before it). 4b.1 at 36834ba (backup a4b93a6). 4b at 3c0b9e3 (backup 749fbc4). 4a at 3d99592 (backup c08143d). 3c at 03f8f14 (backup 50f2d78). 3b.3 at fc9bc09, 3b.2 at 4c50dd6, 3b.1 at 0104473, 3a.1 at fcf42c2 (backup point 77da902 before it).
- Playable build: claude.ai artifact "Prismatic Rancher: Guts & Glitter" (slug d808128b-4444-4ecb-b35a-e4aa8cab8670), version 1796802892-2d4a = Batch 5b.2 at be0ab5d.
- Art: every sample approved 2026-12-07. Owner copy of all art: `Prismatic-Rancher-all-art-2026-12-07.zip` (sent in chat; also rebuildable from `art/`).
- Real phone, 2026-12-07 13:35 (owner's Android, landscape, bog, medium tier, perf meter): PASS 60fps p95 16.7 worst 17 calls 12 tris 90988 prog 2+0. No GPU ms shown (timer extension not offered on that phone). Taken as Batch 1's frame-rate gate (owner sent the meter line; rule 17 assumption, overrule if the Mac run is wanted).
- Next: batch 5c, Elder harness and rodeo, Elder harvest and the Elder ending (design note first; brief under `## Next`). Owner "continue" 2026-12-09 09:57 read as batch 5 before the racecourse (stated, GDD 12 order). The play report's fixes go first when it arrives. Still open: the owner's cold play of 2b to 4c.1 (rule 19; 5 yes/no questions given 2026-12-08; not in the 4b.1 session's message). The phone `?perf=1` yard line is dropped (owner 2026-12-08 12:20); do not ask for it.
- Repo: heavenfort77-cpu/prismatic-rancher (private), branch main. Commit identity: `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`; messages end with the Co-Authored-By and Claude-Session lines. Scan for secrets before every push.
- Private repo: Actions minutes are limited, macOS runners burn them about 10× faster, and Actions need working billing. Check before any CI perf gate.

## Batch 5b.2 (the Elder, blasts, craters, reset), 2026-12-09
Owner 2026-12-09 14:30 "Next is 5b.2, the Elder: one per visit, 1.0 s warned blasts, and craters you can't walk into, all cleared when you leave the ring", read as go on the 5b design note (GDD 14 items 195 to 210; built numbers items 217 to 226). The repo attach went through on that message. Built: new `src/elder.js` (one Elder per volcano visit: appears 40 to 50 m along the ring, band 484 to 636; wanders, or in sight (35 m) walks at 1.4 m/s to 14 m and never nearer; blast clock 3 s after first sight, then 6 to 9 s, running only in sight; 1.0 s tell with a red 3 m ring, the Elder still, squatting and shaking; hit = the launch knockdown inside 3 m, not a downed player, suit and earmuffs no help; wild unicorns in the ring thrown on the rocket flight (`blastThrow` in unicorns.js); crater stamped unless its edge comes within 4 m of a post or patch; leave, faint or reload clears everything; edge ping within 60 m off screen; `checkElder` monitor). New leaf `src/craters.js` (crater pool of 12, oldest reused, the Elder's 2.4 m circle; `collideCraters` in world.js `collide`: radial push, two passes, escape search when stuck). materials.js: `elder` and `pit` geometries. HUD: `.ping--elder`. Perf events 'elder', 'blast'. Switch `CONFIG.elder.enabled`. No save format change (SAVE_V 21). Test hooks: `elder`, `placeElder`, `elderClock`, `blastAt`, `breakElder`. Perf bot mode 'volcano' (20 m circles round the Elder).
Found and fixed in this batch (by the new check, before the full run):
- Game (new code): cause: a player hit standing on the blast centre was pushed out of the new crater in a fixed direction (north-east) while the launch threw them the other way, so they slid along the rim (check 'thrown away from the centre': 2.96 m). Removed by: a body on the centre is pushed the way it is moving (`pushOut` in craters.js). Proof: elder 46 of 46.
- Check measure (new check): 'frozen while away' read the Elder before and after `runAway` in two page calls with play steps between them. Removed by: one page call. Proof: 46 of 46.
- Check race (bot perf, rule 18): the first bot perf run failed 'volc3: streaming fell behind' (loaded 21 of 25, queued 4). Cause: the gate read the chunk queue once, at an arbitrary moment; streaming builds one chunk per step, so a read in the few steps after a chunk edge sees a queue. Probe (/tmp, local): in a volcano visit 17 of 614 reads were behind and the longest backlog was 0.050 s of game time. Removed by: `caughtUp` waits up to 0.5 s of game time for the queue (cave, volcano and heavy gates). Proof: mutation streaming-stalls (no chunk builds) caught ('volc1: streaming fell behind', loaded 8 of 25); bot perf PASS in the final run.
Check changes on purpose: run-gates.sh runs check-elder; bot perf adds 3 volcano visits and the catch-up wait.
Economy: no price or yield changed; the econ bot stays out of the volcano.

Gates, final 5b.2 build (bundle md5 0b2f004ec8d184234b99c251a0b1f1d0, one full run, out/5b2-final.log, local, `run-gates.sh`): 30 of 30 gates PASS.
| Gate | Result |
|---|---|
| Static / hot | PASS, 44 files, 0 fails, 0 warns / PASS, 373 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker / away / machine / troll / orc / caverns / sonic / volcano | PASS 45 / 48 / 34 / 30 / 26 / 53 / 31 / 33 / 46 / 47 / 60 / 38 / 47 / 27 / 25 / 44 / 44 / 37 / 32 / 38, each N of N |
| Elder (new, `check-elder.cjs`): none outside the volcano; one on entry 40 to 50 m away at 8 spots and when running in, not in the wild pool; walks 1.4 m/s in sight, stops at 14 m, wanders out of sight inside the ring, body 2.4 m holds the player; first tell 3.03 s after sight, locked on the player, ring shown, Elder still; hit after the full tell with suit and earmuffs on, crater at the centre with the player outside it, thrown away; gaps 6 to 9 s; dodged by walking out, a downed player not hit again; a wild unicorn in the ring flies, lands dazed, flees, one outside stays; player and a fleeing unicorn held by a crater; pool of 12, oldest reused; none within 4 m of post 5 or a patch; leaving clears all and nothing drawn, back in a new Elder; faint ends the visit; reload clears, nothing saved; frozen away; a net passes and lands, a clamp stays set, the Toot Tap does nothing, bait does not draw it nearer than 14 m; ping off screen within 60 m only, not on the minimap, none outside the volcano; monitor | PASS 46 of 46 |
| Layout / minimap / context map | PASS 35 of 35 / 18 of 18 at laptop and phone / 15 of 15 |
| Mutation checks (`tools/mutations-5b2.json`) | 28 of 28 caught, first full run (27 Elder faults plus streaming-stalls on bot perf) |
| Bot perf | PASS: hub calls 48 tris 109,112 (unchanged); yard 47; cave calls 33 tris 108,484; volcano (new, 3 visits, 3 blasts and 3 craters each, 0 hits: the bot runs out of every ring) calls 32 to 35 tris 104,780 to 105,644; heavy (bog) calls 30 tris 104,480; programs 2, 0 new in play; geometries 60 at the hub, 64 once the volcano is drawn (+2: Elder and crater disc), flat across visits; heap +0.08 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |

## Batch 5b.1 (Cake Volcano ring, heat and the suit), 2026-12-09
Owner "go" 2026-12-09 12:57 on the 5b design note (GDD 14 items 189 to 210; built as stated, numbers in items 211 to 216). Built: config `VOLCANO_ON` (needs the caverns), `world.volcanoRadius` 640, `volcano` block (heat 10 s, drain x2, warn 0.7, half after a knockdown), post 5 at (-390, -390), volcano weights (gold only here), big 0.25, flee 7.0, target 6, Glow wild weight 0.3, suit 120 Horn-Shrapnel, crop bounds 495 to 625. caverns.js `EDGE` 640; world.js ring 3 volcano, 4 edge, cake ground with caramel streaks; every all-world bounding sphere now volcanoRadius + margin. New `src/heat.js` (`stepHeat` after `stepGas`: fills only unsuited in the volcano, holds while down, full is `applyGas(0, ...)` thrown inward and the meter to 0.5; `drawHeat` writes the bar only on a step or flash change through a CSS variable; `checkHeat` monitor: no heat knockdown without 0.4 s of flashing). HUD `#heatBar` under the pip row (hidden while empty). shop.js gear stages (`gearStage`: Waders, Earmuffs, Suit, Owned; notice SUIT 5; suit without earmuffs reads as none). genes.js `rollWildGene(place)` (0 meadow and caverns, 1 bog, 2 volcano). crops.js third patch pass (Honeycomb, Saffron). Save v21 (suit; v20 migrates). Test hooks: `heat`, `breakHeat`.
Check changes on purpose: SAVE_V 21; check-shop OPEN_SHOP 12; check-bounty OPEN_BOARD 13; check-crops 58 patches with the volcano ring; check-minimap 5 posts (4 on the rim); check-caverns: running out past 480 reaches the volcano, 5 posts (10 slots, 11 hunger units), 58 patches; check-sonic: after the earmuffs the row offers the Suit.
Check fix (new check, rule 18): 'heat is not saved' read the heat after a wall-clock wait in the volcano, where heat climbs again (37 of 38 in the full run). Removed by: the heat is read in the same call as the reload. Proof: volcano 38 of 38; mutation heat-saved-over caught (0.137 kept).
Economy: no existing price or yield changed; suit price, heat time and volcano yields untuned (the econ bot stays out).

Gates, final 5b.1 build (bundle md5 d7ae98952a7b3d13c22951d532ffecd2): 29 of 29 PASS on this bundle, run in four chunks to survive machine restarts (`/tmp/part.sh`, logs out/5b1-a.log, -b.log, -b2.log (caverns and volcano after their check fixes), -c.log, -d.log; md5 at both ends of each).
| Gate | Result |
|---|---|
| Static / hot | PASS, 42 files, 0 fails, 0 warns / PASS, 353 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker / away / machine / troll / orc / caverns / sonic | PASS 45 / 48 / 34 / 30 / 26 / 53 / 31 / 33 / 46 / 47 / 60 / 38 / 47 / 27 / 25 / 44 / 44 / 37 / 32, each N of N |
| Volcano (new, `check-volcano.cjs`): ring index and the 640 edge, no chambers; heat 0.1/s, bar shown, flashing from 70%, knockdown after 2.8 s of flashing, meter to 0.5, holds while down, thrown inward, drains 0.2/s out of the ring, bar hides when empty, none with the suit, a faint on the last pip; gear row Earmuffs before Suit, Suit 120 greyed at 119, bought (Owned, saved, notice); big 0.25 and flee 7.0, gold only in the volcano, Glow 330 vs bog 192 of 12,000, none in the meadow; 6 natural spawns; a tied volcano unicorn jets gas; post 5 (panel code 11, drop, hunger unit 10, v20 save with 4 posts); 58 patches, first 54 unchanged, volcano ones placed and picked; v21 round trip, suit without earmuffs, v20 migration, heat not saved; monitor | PASS 38 of 38 |
| Layout / minimap / context map | PASS 35 of 35 / 18 of 18 at laptop and phone / 15 of 15 |
| Mutation checks (`tools/mutations-5b1.json`) | 24 of 24 caught, first run |
| Bot perf | PASS: hub calls 48 tris 109,112 (+192: post 5 in the merged post mesh); yard 46 to 47; cave calls 33 tris 108,484 (5a.2: 32, 107,772; cause of the +1 call not proven, a live sonic ring at the snapshot fits); heavy (bog) calls 30 tris 104,480; programs 2, 0 new in play; geometries flat; heap -0.14 MB visit 2 to 10. Long frames: 2 of 117 ms, no event logged before either (one in the hub visit): cause not proven. Software GPU: fps not gated. No volcano visit yet (lighter than the caverns: no props or chambers; it comes with the Elder in 5b.2) |

## Batch 5a.2 (sonic pulses, earmuffs), 2026-12-09
Owner "go" 2026-12-09 11:26. Design stated with the build (GDD 14 items 177 to 188; item 180 changes item 155: a bolting unicorn's pulse leaves its rear, back at the chaser). Built: new `src/sonic.js` (pool of 8: tell, fly, off; `askSonic(i, why, x, z)`, `stepSonic` after `stepUnicorns`, `drawSonic`, `checkSonic`). unicorns.js: a cavern unicorn's bolt sets `u.sonicAsk` at 50% (`boltChance`, test hook `boltChance(v)`), `u.sonic` drives a 0.08 m shake during the tell, `fairness.badSonic`. gas.js: a tied cavern unicorn's jet clock asks for a TIE pulse aimed where the player stands, in place of `startJet`. world.js: `bounceWalls(p, r)` mirrors a pulse off the face of a crystal wall it meets (one chunk slot; walls sit wholly inside their chunk). Pulses move in steps of at most 0.4 m, 14 m/s, 40 m path; a hit within 0.8 m is the launch knockdown without earmuffs, nothing with them. Ring mesh hidden while no pulse is live. shop.js: the gear row (WADERS) reads Waders, then Earmuffs (60 Horn-Shrapnel), then Owned; notice index EARMUFFS 4; earmuffs without waders read as none. Econ bot buys the waders only. Save v20 (earmuffs; v19 migrates without). Switch `CONFIG.sonic.enabled`. Events 'sonic' added. Test hooks: `sonic`, `firePulse`, `boltChance`.
Found and fixed in this batch:
- Game (hardening, found by mutation pulse-no-range): cause: the flight loop's step was `min(left, substep, range - ran)`, so with the range end ever skipped the step became 0 and the loop never ended (the page hung). Removed by: the step is never below 1 mm. Proof: mutation pulse-no-range caught; check-sonic 32 of 32.
- Check measure (new check, rule 18): 'a pulse runs 14 m/s' read the distance after a wall-clock wait (5.37 m at about 0.38 s game time). Removed by: distance over game time from the same page read. Proof: pulse-slow caught at 7.00 m/s.
- Check strength: bolt-no-ask and no-tell crashed the check (exit 2) instead of failing it; no-shake was not caught (the shake value sat at 0.5 through the tell). Removed by: guards that fail the test, and the shake must count down between two reads. Proof: 18 of 18.
Check changes on purpose: SAVE_V 20; check-shop: after the waders the gear row offers the Earmuffs; check-caverns: the save version follows SAVE_V (it pinned 19).
Economy: no existing price or yield changed; earmuffs and the bolt chance are untuned.

Gates, final 5a.2 build (bundle md5 4e3ef34a5cf90fc4b9c6c5eb68ecc07b): 28 of 28 gates PASS, all on this bundle. The session machine restarted twice, so the run is in four parts, all logged with the md5: out/5a2-final.log (build to kettle), out/5a2-rest1.log (worker to sonic; caverns 36 of 37 there, the pinned save version, fixed in the check and rerun), out/5a2-rest2.log (caverns, layout, minimap, context map), out/5a2-mut2.log, out/5a2-botperf.log.
| Gate | Result |
|---|---|
| Static / hot | PASS, 41 files, 0 fails, 0 warns / PASS, 350 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker / away / machine / troll / orc / caverns | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 / 38 of 38 / 47 of 47 / 27 of 27 / 25 of 25 / 44 of 44 / 44 of 44 / 37 of 37 |
| Sonic (new, `check-sonic.cjs`): gear row Waders 20, then Earmuffs 60 (greyed at 59, key 1 buys nothing), bought (60 spent, Owned, saved, notice), no second buy; 14 m/s in game time; knockdown without earmuffs (pip, thrown along the pulse), muffled with; ends after 40 m; pool of 8; bounces off a wall back onto the player in the clearing; from outside never gets in; a cavern bolt tells (shake counting down, ring on it), then fires from its rear toward the chaser; chance 0 fires nothing; a bog bolt never fires; a tied cavern unicorn tells in place of its jet, hits a still player, is dodged by stepping aside, muffled by earmuffs (tie goes on); a tied bog unicorn still jets; v20 round trip, earmuffs without waders, v19 migration, new run; monitor | PASS 32 of 32 |
| Layout | PASS 35 of 35 |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-5a2.json`) | 18 of 18 caught (first run 14 of 18, see the fixes above) |
| Bot perf | PASS: hub calls 48 tris 108,920; yard 46 to 47, 108,056 to 108,104; cave calls 32 tris 107,772 (13 chambers); heavy (bog) calls 30 tris 104,288; programs 2, 0 new in play; geometries 60, 62 once chambers are drawn, flat; heap -0.13 MB visit 2 to 10. Long frames: 1, 117 ms in a cave visit with no event logged before it: cause not proven (the bot hunts in the caverns, so pulses fire there; 'sonic' is a logged event and none was in the 200 ms before). Software GPU: fps not gated |

## Batch 5a.1 (Rock-Candy Caverns ring, chambers, cavern post and crops), 2026-12-09
Owner "go" 2026-12-09 10:00, then "allow access" 10:01 (the attach had been refused). Split stated (GDD 12, 14 item 165): 5a.1 ring, chambers and cutaway, wall collision, cavern unicorn stats, cavern crops, post 4; 5a.2 sonic pulses with ricochet and the earmuffs (moved there from 5a.1 so the gear never ships doing nothing), save v20. Built: new `src/caverns.js` (pure: `EDGE`, `chamberAt(cx, cz, out)` from the seed with its own hash, `chamberWalls`, `nearChamber`). world.js: ring index 2 caverns, 3 edge; caverns ground colour; wall and roof instanced meshes over the chunk pool (8 walls and 1 roof per slot), built with each chunk (`buildChamber`), hidden when no loaded chunk holds a chamber; walls collide as boxes in `collide` (`collideWalls`); `updateRoofs` at the end of every play step (after every player move) hides the roof over the player's clearing, written only on a change ('roof' event); `checkWorld` monitor (no player or unicorn inside a wall; drawn roofs hidden exactly over the player's clearing). Every all-world bounding sphere now 480 + margin. unicorns.js: cavern weights, `bigChanceIn`, `fleeIn`, cavern target 6, edge from `EDGE`, spawns pushed out of walls and props. crops.js: cavern patches in a second pass (first 50 spots unchanged, fingerprint -990.952). config: `CAVERNS_ON` constant (the posts list reads it), `world.cavernRadius`, `caverns` block, post 4 at (0, 400). Panel codes after the posts move up one (counter 11, board 12). No save format change (SAVE_V 19; v19 saves load post 4 empty and fed). Test hooks: `chambers`, `chamberAt`, `ringStats`, `breakRoof`. Perf bot mode 'cave' (circles at 400).
Fixed in this batch: the first run measured +2 calls and +4,192 tris at the hub (chamber meshes drawn with zero-scale instances while no chamber was loaded). Cause: both meshes always visible. Removed by: visible only while a loaded chunk holds a chamber. Proof: hub calls 48 tris 108,920 in the final run (4g.3: 48, 108,728; the +192 is post 4 in the merged post mesh).
Check changes on purpose: check-shop OPEN_SHOP 11, check-bounty OPEN_BOARD 12, check-crops 54 patches with the cavern ring, check-minimap 4 posts (3 on the rim); run-gates.sh runs check-caverns; bot-perf adds 3 cave visits.
Economy: no price or yield changed; the econ bot does not enter the caverns.

Gates, final 5a.1 build (bundle md5 43ca961d9ee02f40cf24564ec18abcb5; out/5a1-final.log, local, `run-gates.sh`; the session machine restarted during that run's bot perf, so bot perf was rerun alone on the same bundle, out/5a1-botperf2.log): 27 of 27 gates PASS.
| Gate | Result |
|---|---|
| Static / hot | PASS, 40 files, 0 fails, 0 warns / PASS, 343 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker / away / machine / troll / orc | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 / 38 of 38 / 47 of 47 / 27 of 27 / 25 of 25 / 44 of 44 / 44 of 44 |
| Caverns (new, `check-caverns.cjs`): ring index and the 480 edge; chambers near (0, 380) (clearing, 6 to 8 walls, one gap, in the ring, clear of post 4, roofs shown), 9 in the window; census of every chunk to the edge (274 chambers, 0 bad, 0.50 of the chunks a chamber fits in); same after leaving and returning; none in the bog; roof hidden in the clearing, shown outside, walked in and out through the gap; wall holds the player from inside and outside and a fleeing unicorn; cavern big 0.2, flee 6.6, colours (no gold, more black, bone-white, silver); 6 natural spawns in the caverns, none in a wall; post 4 (panel, drop, save, hunger unit 9, v19 save with 3 posts); minimap (4 posts, no wall marks); 54 patches, first 50 unchanged, 4 cavern ones in the ring, clear of post 4 and chambers, picked; save in the caverns loads in place, v19; monitor fires on a planted hidden roof and a unicorn in a wall | PASS 37 of 37 |
| Layout | PASS 35 of 35 |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-5a1.json`) | 17 of 17 caught (first run 14 of 17: chamber-near-post and chamber-every-chunk missed because only the 25 loaded chunks were checked, so the census test was added; cavern-patches-none crashed the check instead of failing it, so a guard was added) |
| Bot perf | PASS: hub calls 48 tris 108,920; yard calls 46 tris 108,056; cave (new, 3 visits) calls 32 tris 107,772, 13 chambers, ring 2; heavy (bog) calls 30 tris 104,288 (+192: post 4 in the merged post mesh); programs 2, 0 new in play; geometries 60 at the hub, 62 once chambers are drawn (wall and roof), flat across cave and bog visits; heap -0.10 MB visit 2 to 10; 0 long frames. The caverns are the heaviest scene by counts; the 10-visit soak stays in the bog (more props streamed); both are gated. Software GPU: fps not gated |

## Batch 4g.3 (orc worker), 2026-12-09
Owner "continue" 2026-12-09 09:08; design note stated with the build, not waited on (GDD 14 items 139 to 151). Built: new `src/orc.js`; hut box at x 27.5 z 6, home 27.5, 7.4 (`HUT` panel code in ranch.js after `DEN`; `PLOT0` moved one on). Locked until the waders are owned. Row 1 Hire (200 Horn-Shrapnel, then Owned), rows 2 to 4 Posts / Patches / Strays on-off (keys 2 to 4; row 4 is `penRow3`); Company notice on the hire. One box, 1.6 m, 7.0 m/s, 1 s per job, holds 1. Jobs: chase the nearest escapee (with room), feed a rattling then hungry post (bin first, grass leaves the bin at the post), pick the nearest ripe patch of a found crop. Escapees: `markEscapee` in unicorns.js (new field `esc`, cleared by `resetFields`), set by feed.js `escape`; `grabUnicorn` frees the pool slot as a tie does; a chase ends when the escapee is gone (despawned or tangled) or after 40 s. Patches: `pickPatch` (shared with the player's pick, split out of `stepCrops`) and `nearestFoundPatch` in crops.js. A unicorn that no longer fits waits in its hands and blocks other jobs. Minimap green dot (MK_ORC 10) out of the yard; `outOfYard` shared with the troll's dot. Frozen away. Save v19 (hired, switches, held colour, big, gene; v18 migrates with no orc). Switch `CONFIG.orc.enabled`.
No game bug found in this batch: check-orc 44 of 44 on its first run, then in the full run.
Economy: the econ bot does not hire the orc (price untuned). No existing price or yield changed.

Gates, final 4g.3 build (one full run on the final bundle, out/4g3-run1.log, local, `run-gates.sh`): 26 of 26 gates PASS.
| Gate | Result |
|---|---|
| Static / hot | PASS, 39 files, 0 fails, 0 warns / PASS, 334 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker / away / machine / troll | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 / 38 of 38 / 47 of 47 / 27 of 27 / 25 of 25 / 44 of 44 |
| Orc (new, `check-orc.cjs`): hut panel, Locked before waders; Hire 200 greyed at 199, hire (200 spent, in scene, notice), Owned, three switches, saved, no second hire, notice closes; pen escape chased, grabbed with colour and gene, put back in the pen, saved; natural wild unicorn left; escapee despawned as the player runs off: chase given up, home, hands empty; post escape with no room: no chase; hungry post fed from the bin (grass 6 to 5, food full), saved; rattling before hungry, post before patch, empty bin no feeding; nearest ripe found patch picked, 7.000 m/s, minimap dot, 2 cherries, regrowing, saved, home and no dot, unfound crop left; unfit unicorn waits and blocks patches, placed when a slot frees; frozen away; v19 round trip and unload on load, bad values, v18 migration, new run; monitor | PASS 44 of 44 |
| Layout | PASS 35 of 35 (orc hut panel added, four rows) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4g3.json`) | 19 of 19 caught, first full run |
| Bot perf | PASS: hub calls 48 tris 108,728 (the hut is outside the hub view); yard calls 46 to 47 tris 107,864 to 107,912 (+1: the hut box); heavy (bog) calls 30 tris 104,096; programs 2, 0 new in play; geometries 60 (+1); heap -0.01 MB visit 2 to 10. Long frames: 1, 167 ms right after three chunk loads ("before": chunk, chunk, chunk); bot perf rerun alone on the same bundle (out/4g3-botperf2.log): 0 long frames, heap -0.03 MB. Cause not proven; the bot never hires, so the orc's step returns at once. Software GPU: fps not gated |
Bundle md5 94a273b3739163df2c833ec5897bf51a.

## Batch 4g.2 (troll worker), 2026-12-09
Owner "go" 2026-12-09 08:04; design note stated in chat (GDD 14 items 127 to 138), built at once after the repo attach (owner 08:22). Built: new `src/troll.js`; den box at x 22.5 z 6, home spot 22.5, 7.4 (`DEN` panel code in ranch.js after `MACHINE`; `PLOT0` moved one on). Locked until the waders are owned. Row 1 Hire (300 Sparkle-Steaks, then Owned), row 2 Posts on/off, row 3 Plots on/off (keys 1 to 3); Company notice on the hire. One box, 1.9 m, 3.0 m/s, 2 s per load, harvest or unload, cart 2. Jobs: rattling post, hungry post, ripe plot (`plotPick(k, 2)`), any post holding unicorns; a fetch only with room (`freeRoom()` new in ranch.js: free owned pen slots plus intake), loads only what fits, unloads at home with `placeInPen` (pens, then intake); a load that no longer fits waits in its cart (no hunger) and blocks other jobs. Minimap: brown dot (MK_TROLL 9) while out of the yard, signature on 2 m steps. Frozen away (away.js does not step it). Save v18 (hired, switches, cart colours, big, genes; v17 migrates with no troll). Switch `CONFIG.troll.enabled`.
Found and fixed in this batch (by the new check's monitor, before the full run):
- Game bug (new code): cause: `stepTroll` ran after `stepFeed`, so a post the troll emptied kept its hunger until the next step (monitor: 'empty unit 6 not reset to fed'). Removed by: `stepTroll` now runs right after `panelPick`, before the hunger step, as the player's own fetch does (GDD 14 item 134). Proof: check-troll 44 of 44; mutation after-hunger-step caught.
New tool (rule 9: the gate list was typed by hand every batch): `tools/run-gates.sh` runs every gate one at a time and prints the RESULT lines.
Economy: the econ bot does not hire the troll (price untuned). No existing price or yield changed.

Gates, final 4g.2 build (one full run on the final bundle, out/4g2-run1.log, local, `run-gates.sh`): 25 of 25 gates PASS.
| Gate | Result |
|---|---|
| Static / hot | PASS, 38 files, 0 fails, 0 warns / PASS, 309 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker / away / machine | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 / 38 of 38 / 47 of 47 / 27 of 27 / 25 of 25 |
| Troll (new, `check-troll.cjs`): den panel, Locked before waders; Hire 300 greyed at 299, hire (300 spent, in scene, notice), Owned, switches, saved, no second hire, notice closes; ripe plot harvested and resown, home, saved, plots off; fetch from post 0, 3.000 m/s, minimap dot out, both loaded with colours, big, genes, saved, unloaded into pen 1, no dot home, saved; order rattling > hungry > plot > fed post; no room no fetch, room for one, pen then intake; unfit load waits and blocks the plot job, placed when a slot frees; empty trip after an escape; frozen away; v18 round trip and unload on load, bad values, v17 migration, new run; monitor | PASS 44 of 44 |
| Layout | PASS 32 of 32 (troll den panel added) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4g2.json`) | 18 of 18 caught, first full run |
| Bot perf | PASS: hub calls 48 tris 108,728 (+1 call: the den box); yard calls 45 to 46 tris 107,852 to 107,900; heavy (bog) calls 30 tris 104,096; programs 2, 0 new in play; geometries 59 (+1); heap growth 0.05 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated. The bot never hires (a hired troll adds one box: not probed this batch) |
Bundle md5 2e850b7e4fddfe4b6fbe7a11eaf38bcd.

## Batch 4g.1 (machine worker), 2026-12-09
Owner "go and let me know if too large" 2026-12-09 07:03: 4g was too large for one batch, split (stated, GDD 12): 4g.1 machine, 4g.2 troll, 4g.3 orc. Design note stated in chat, not waited on (GDD 14 items 119 to 126). Built: new `src/machine.js`; workshop box at x 17.5 z 6 (`MACHINE` panel code in ranch.js after `WORKER`; `PLOT0` moved one on). Locked until the waders are owned (taken as "bog open", item 119). Row 1 tap pump (120 Fuel), row 2 kettle stirrer (150 Fuel): buy (on when bought), then an on/off switch; Company notices. Pump: `pumpFullTanks(fee)` in sustain.js empties every full tap tank (10), 1 Fuel kept to run. Stirrer: every 30 s of play `stirMix()` in kettle.js (shares `applyMix` with the hand mix) makes one average batch of the chosen recipe for 1 Fuel, only into an empty or same-recipe bag; waits while the kettle panel is open, the bag is full, the crops or Fuel run out. Frozen while away (not stepped by away.js). Save v17 (owned, on, stir clock; v16 migrates with no machine). Switch `CONFIG.machine.enabled`.
Found and fixed in this batch (first full run, out/4g1-run1.log: shop 29 of 30, worker 45 of 46):
- Game bug (from 4e): cause: the goblin's waypoints were a Float32Array, so its home spot z 7.4 was stored as 7.400000095 and never equalled `CONFIG.worker.homeZ`; an idle goblin started a walk home every 0.25 s chore search (seen as state 1, job 5 at home). Removed by: Float64 waypoints. Proof: new check 'idle at the shed it stays idle' (walk counter unchanged over 1 s); mutation float32-waypoints caught; testFeed 10 of 10 runs clean after the fix (1 of 10 failed before).
- Check race (check-worker, pre-existing): cause: two `setHunger` page calls with frames between; the goblin's chore search ran between them and started the top-up first (1 of 8 runs). Removed by: both hungers come in the save. Proof: 10 of 10 runs.
- Check measure (check-shop, pre-existing, rule 18): cause: the wade test compared distances walked in 'about 1 s' whose game time overshoots by a frame or more (0.811 measured vs 0.7 to 0.8 expected). Removed by: speed per game second (distance over game time). Proof: 0.753 with the band unchanged.
Rule 15 slip: two check-worker runs overlapped the end of the first full run's bot perf; that run is not used, the final run below ran alone.
Economy: the econ bot does not buy the machine (prices untuned). No existing price or yield changed.

Gates, final 4g.1 build (one full run on the final bundle, out/4g1-final.log, local):
| Gate | Result |
|---|---|
| Static / hot | PASS, 37 files, 0 fails, 0 warns / PASS, 290 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker / away | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 / 38 of 38 / 47 of 47 / 27 of 27 |
| Machine (new, `check-machine.cjs`): panel, Locked before waders; prices, buy pump (120 spent, on, notice), stirrer unaffordable, switch off, saved; pump empties a tank reaching 10 (9 banked, 1 kept), off leaves it, not-full left; stirrer batch at 30 s (2 average, 1 sweet, 1 Fuel), stops at a full bag, never tips another recipe, waits at the kettle panel, no Fuel no batch; frozen away (one pump-out on return); v17 round trip, bad values, v16 migration, new run; monitor | PASS 25 of 25 |
| Layout | PASS 29 of 29 (workshop panel added) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4g1.json`) | 16 of 16 caught (15 machine, plus float32-waypoints on check-worker) |
| Bot perf | PASS: hub calls 47 tris 108,716 (+1 call: the workshop box); yard calls 44 tris 107,840; heavy (bog) calls 30 tris 104,096; programs 2, 0 new in play; geometries 58 (+1); heap -0.01 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
Bundle md5 5f536e28d1de9ac9e4a569d3b13e2a49.

## Batch 4f (away progress), 2026-12-09
Owner "go on" 2026-12-09 06:07; design note stated in chat, not waited on (GDD 14 items 112 to 118, ADR 0002). Built: new `src/away.js`. On a load the time since the save's `savedAt`, and back in a page that was hidden the time since it hid (`backFromAway` in main.js on visibilitychange), runs the barn on: `runAway(secs)` caps at 8 h (the one place the cap is applied; `awaySeconds` gives 0 for a backward clock or no timestamp) and steps `stepBreed`, `stepSustain` and the new `growCrops` (plot growth and patch regrowth, split out of `stepCrops`) in 1 s steps. Hunger is not stepped, so fed pens work the whole time and hungry pens make nothing; escapes, bounties, the goblin, the harvester and the hunt are frozen. The game saves at once after an away run (`saveGame()` in startRun, whose save parameter hides `save()`), so time is never counted twice. Welcome-back card in the notice slot (Company line plus the non-zero counts: foals, fuel dripped, horns grown, crops ripe), 5 s, only after 60 s+ away with a gain. New counters `breed.made`, `crops.ripened`. Switch `CONFIG.away.enabled`. No save format change (SAVE_V stays 16). Event 'away' added.
Cost: `runAway(28800)` on a full 6-pen ranch takes 19.5 to 25.7 ms (92.5 ms at 6x CPU throttle; /tmp probe, local), once per load or return.
Full cap measured: 8 h away on a full 6-pen ranch (2 breed, 2 tap, 2 trim, 2 grass plots sown) gave 2 foals (held), 20 Rainbow Fuel in the tanks, 4 grown horns, 2 ripe plots: bounded by the stores, about one barn visit's worth (GDD 14 item 117). `econ-run` not run (the econ bot plays without breaks; no price or yield changed).
Fixed in this batch (found by the first full run, out/4f-run1.log): mutations 11 of 13. away-uncapped missed because the cap was applied twice (awaySeconds and runAway): now only in runAway. load-not-saved missed because a gain also sets dirty flags that save on the first tick: a test now checks that an away run with nothing gained still saves a fresh timestamp.

Gates, final 4f build (one full run on the final bundle, out/4f-final.log, local):
| Gate | Result |
|---|---|
| Static / hot | PASS, 36 files, 0 fails, 0 warns / PASS, 286 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle / worker | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 / 38 of 38 / 46 of 46 |
| Away (new, `check-away.cjs`): 10 min tap pen 5 drips, card text, saved at once, card closes after 5 s; 20 h capped at 8 h, tank 10; 2 foals into free slots, melon foal in 150 s and charge used, one held foal per full pen; one horn each; 2 grass plots ripe, patch regrown, card text; hungry pen frozen, fed pen keeps food and works, goblin frozen, bounty frozen; backward clock, no timestamp, 30 s (drip, no card), nothing to gain (no card, still saved); hidden 15 min then back (900 s, 7 drips), saved, reload adds nothing; monitor | PASS 27 of 27 |
| Layout | PASS 26 of 26 |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4f.json`) | 13 of 13 caught |
| Bot perf | PASS: hub calls 46 tris 108,704; yard calls 44 tris 107,876; heavy (bog) calls 30 tris 104,096 (unchanged: no new mesh); programs 2, 0 new in play; geometries 57; heap -0.04 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
Bundle md5 82f0abbada38574dfc2cc790596bf2b8.

## Batch 4e (goblin janitor), 2026-12-09
Owner "update and go" 2026-12-09 05:09 on the worker plan (chat 00:55): roster set (GDD 7, 8, 12, 14 item 100): goblin janitor (pens), machine (tap pump, kettle stirrer; Fuel), troll (plots, posts; Steaks), orc (hungry posts, wild patches, escapees; Shrapnel); machine, troll and orc are batch 4g after 4f. Debris sweeping given to no worker (GDD 7: never the harvester) until the owner says. Design note stated in chat, not waited on (GDD 14 items 101 to 111).
Built: goblin shed east of the kettle (x 12.5 z 6, box); its panel (`WORKER` in ranch.js between the kettle and the plots; `PLOT0` moved one on): row 1 Hire / Tier up / Max with the Sparkle-Steaks price (150, 150, 250, 400; key 1), row 2 Gobstopper Gourd count and Snack (key 2), the bar row shows the snack time left. Company notices on hire and tier-up (new lines, tone brief voice). The goblin (one box, in the scene only once hired; taller and darker per tier) walks 2.6 to 4.5 m/s, works 1.6 to 0.7 s per job, by a lane at z 8 between far spots. Chores, picked every 0.25 s while idle: feed a rattling then hungry pen (walks to the bin, takes the portion at the pen only if still wanted and grass is left), a pumpkin to a rattling pen when the bin is empty, trim horns held 60 s (plain pay, new `workerTrim` in sustain.js sharing `trimSlot` with the trim tap), top up a pen at half food, a fed pen's mode treat at 0 charges (feed.js `treatFor`, `canGive`, `giveTreat` now take any pen through `unitOf`). Snack: x1.5 walk and work for 90 s. Code: new `src/worker.js`; panel in `ranchhud.js`. Switches `CONFIG.worker.enabled`, `CONFIG.worker.treats`. Save v16 (tier, snack; v15 migrates with no goblin). Events 'hire', 'chore' added.
Check changes on purpose: SAVE_V 16; check-layout adds the goblin shed panel (hired T2, snack bar showing).
Economy: the econ bot does not hire, so `econ-run` was not run; goblin prices and tier speeds are placeholders. No existing price or yield changed.

Gates, final 4e build (one run, out/4e-final.log, local; check-worker and the full mutation list rerun after one test was added, game bundle unchanged by md5, out/4e-rerun.log):
| Gate | Result |
|---|---|
| Static / hot | PASS, 35 files, 0 fails, 0 warns / PASS, 284 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats / kettle | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 / 38 of 38 |
| Worker (new, `check-worker.cjs`): shed panel rows, Hire greyed when short, no goblin before hire; hire spends 150, goblin at its shed, notice, head T1, saved; tiers 150, 250, 400, Max, notice closes after 4 s; hungry pen fed via the bin, one portion used and saved, back to the shed; rattling before half food, then the top-up; empty bin no chore; bin emptied on the way no feed; unhired no chores; pumpkin to a rattling pen with an empty bin; no trim before 60 s, then plain pay; soda at 0 charges, none with charges; hungry post not its job; T1 2.6 and T4 4.5 m/s; snack x1.5, gourd used, saved, ends after 90 s; v16 round trip, bad values, v15 migration, new run; monitor | PASS 46 of 46 (rerun; first full run 45 of 45 before the bin-empties-on-the-way test was added) |
| Layout | PASS 26 of 26 (goblin shed panel added) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4e.json`) | 19 of 19 caught (rerun; first full run 18 of 19: feed-without-grass missed because the goblin never starts a feed with an empty bin; test added for a bin emptied on the way) |
| Bot perf | PASS: hub calls 46 tris 108,704 (+1 call: the shed box); yard calls 43 to 44 tris 107,828 to 107,876; heavy (bog) calls 30 tris 104,096; programs 2, 0 new in play; geometries 57 (+1); heap -0.05 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated. The bot never hires |
| Hired goblin (probe, yard at 12, 9, medium tier, tier 0 vs 2) | +1 call (43 to 44), +12 tris, +1 geometry (57 to 58), programs 2 to 2 |
Bundle md5 e838fd1fc9e47e0bd28e77a1d5679aae.

## Batch 4d (candy kettle), 2026-12-09
Owner "go" 2026-12-09 00:21; design note stated in chat at the start and built without waiting (GDD 14 items 90 to 99). Built: the kettle (box beside the counter, x 7.5 z 5.8, one draw call); its panel (between the board and the plots in the panel order: `KETTLE` in ranch.js, `PLOT0` moved one on): sweet (key 1, found sweets), spice (key 2, none or found spices), bag row and Mix or Swap (key 3) with the 1.2 s sweep (zone strong, else average); one sweet and the spice make 2 portions; the bag holds 4 of one recipe (same recipe: weaker grade; another: tipped). No free bait at the barn (new run 4 plain). A dropped portion carries its recipe; new wild spawns weight its colour x4/x2 and get its trait at 50%/25% (under 3 traits); the strongest portion counts (`readBoost` in bait.js, `baitGene` in unicorns.js). HUD bait icon in the bag's colour. Code: new `src/kettle.js` (lookup tables per crop id, no per-frame search); bag recipe in `hunt.js`; panel in `ranchhud.js` (the trim sweep drawer also draws the kettle sweep). Switch `CONFIG.kettle.enabled`. Save v15. Event 'mix' added.
Found by the new check (cause fixed in this batch): v14 saves were not migrated (save.js still accepted 2 to 13, so a v14 save would have started a fresh game). Removed by: the range is 2 to 14. Proof: check-kettle 'v14 save migrates' FAIL before, PASS after; mutation v14-not-migrated caught.
Check changes on purpose: SAVE_V 15; check-hunt 'barn ... restocks bait' now expects no restock; check-layout adds the kettle panel and measures the leaf button away from the barn (the kettle panel, last in its list, stands where pips refill; before, the button was hidden there: 21 of 23).
Economy: the econ bot does not bait, so `econ-run` was not run; grades and boosts are placeholders.

Gates, final 4d build (one run, out/4d-final.log, local):
| Gate | Result |
|---|---|
| Static / hot | PASS, 34 files, 0 fails, 0 warns / PASS, 265 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 |
| Kettle (new, `check-kettle.cjs`): panel rows, first found sweet, key 1 cycles found sweets and wraps, key 2 spices and none, spice not held greys Mix, no sweet; hit makes strong red Fizz bait (2, plain tipped), sweet and spice used, bag row, HUD icon red, saved; miss adds to 4 at the weaker grade; full bag greys and stops; Swap tips to 2 plain-spice average; miss then hit keeps average; no barn restock; no boost without a drop, drop carries the recipe, strong colour x4 and Fizz 50%, other traits unchanged, average x2 and 25%, plain lures only; v15 round trip, bad values, v14 migration, new run; monitor | PASS 38 of 38 (rerun; first full run 37 of 37 before two tests were strengthened) |
| Layout | PASS 23 of 23 (kettle panel added) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4d.json`) | 14 of 14 caught (rerun; first full run 12 of 14: grade-not-weakest missed, the test only did hit then miss, so a miss-then-hit test was added; full-bag-mixes missed, the spice ran out at the same moment the bag filled, so the test now keeps a spice in hand) |
| Bot perf | PASS: hub calls 45 tris 108,692 (+1 call: the kettle box); yard calls 42 to 43 tris 107,816 to 107,864; heavy (bog) calls 30 tris 104,096; programs 2, 0 new in play; geometries 56 (+1); heap -0.04 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
Bundle md5 f3b5139d324b80416ff96ed72523f31e (rerun on the same bundle: out/4d-rerun.log).

## Batch 4c.3 (econ bot keeps pens; grass tuning), 2026-12-09
Owner "gi" 2026-12-08 23:17, read as "go" (stated). Econ bot (`src/testbot.js`, GDD 14 item 87): keeps pens 1 to 3 (trim, tap, breed), harvests the rest; at each yard visit feeds kept pens grass (new `feedUnit`, `wantsFeed` in `feed.js`; the panel feed path now calls `feedUnit`), harvests and resows every plot with grass, collects the tap tank, walks to the trim pen and trims with the trim tap (half in the zone), buys a plot only after a kept pen went unfed for want of grass. `econ-run.cjs` prints a keep line per run (escapes, feeds, shortfalls, grass, plot harvests, sustain income).
Tuning (GDD 14 items 71, 88, 89): grass 120 s for 3 piled to 136 by 40 bot minutes (about 4x eaten); now 240 s for 2: 1.4x to 1.6x what 3 kept pens eat, never short, low 4 to 5. Measured, not tuned: 5th pen at 21 to 26 min, no 6th by 40 (keeping pens cuts steaks); Fuel and Shrapnel pile up without sinks; no escapes (trips under a minute on average). Untuned (the bot never uses them): treat strengths, other crops, plot price.
Econ runs (`node tools/econ-run.cjs dist/index.html 40 16 3`, before the yard-mode fix below, econ path unchanged by it): grass 120/3: one run, grass 136 at the end, 0 escapes, never short. Grass 240/2: 3 runs: game 2416 to 2418 s, trips 41 to 50, harvests 33 to 40, waders after trip 6 to 8 (3 to 5 trips after the first bog-edge trip), belt 565 to 984 s, 5th pen 1277 to 1590 s, 6th pen none; keep lines: escapes 0, feeds 40 to 47, short 0, grass at the end 23 to 30 (low 4 to 5), plot harvests 32 to 34, trims 19 to 21, births 4 to 6; violations 0.
Fix in this batch (cause found): the first full gate run failed bot perf (yard1 to yard3: harvest loop did not run, pops 0). Cause: `sendFirst()` in testbot.js is shared by the perf bot's yard mode and the econ bot; this batch made it skip the kept pens, so yard mode (which pens its unicorns in pens 1 and 2) sent nothing. Removed by: `sendFirst(from)`, yard mode from slot 0, econ from the first unkept slot. Proof: bot perf PASS (pops 3, collected 20 to 30 per yard visit), then the full rerun below.
Check changes on purpose: check-crops grass 240 s for 2 (ripening, bar half at 120 s, harvest banks 2); check-treats clover 20 + 220 x 0.5 = 130 s.

Gates, final 4c.3 build (one full run after the fix, out/4c3-final2.log, local):
| Gate | Result |
|---|---|
| Static / hot | PASS, 33 files, 0 fails, 0 warns / PASS, 255 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops / treats | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 / 60 of 60 |
| Layout | PASS 20 of 20 |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4c3.json`: grass back to 120 s, grass yield 3, feedUnit keeps hunger) | 3 of 3 caught |
| Bot perf | PASS: hub calls 44 tris 108,680; yard calls 41 to 42 tris 107,804 to 107,852 (pops 3, collected 22 to 24 per visit); heavy (bog) calls 30 tris 104,096; programs 2, 0 new in play; geometries 55; heap -0.04 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
Bundle md5 586a676410fa5e0086682f763ced805e.

## Batch 4c.2 (crops that are not bait, plots at the counter), 2026-12-08
Owner "go" 2026-12-08 22:00 on the design note (GDD 14 items 76 to 86, stated in chat at 21:54). Built: a treat row on the pen, post and intake panels (key 4 or its button; colour and count held, charge badge, Give or Load/Loaded, greyed when it cannot be given): a fed pen offers its mode's treat, a hungry or rattling pen or post a Nougat Pumpkin (hunger back to its start: escape up to 80 s later; not feed). Love-Heart Melon: next foal at 2x clock (cap 3). Soda Bean: +1 Fuel on the next 5 drips (cap 10). Rock-Candy Carrot: next 3 horns at 2x (cap 6). Popping Corn: loaded at the intake, next pop x1.5 yields and debris, rounded up. Sprinkle Clover: plot panel third row (key 3) halves the time left, once per growth. Peppermint Leaf: key H (Q is the clamp) or a phone leaf button (shown only with a pip missing and a leaf held): one pip back. Gobstopper Gourd: no effect until 4e. Plots: fourth counter item (key 4), 120 Steaks +40 per plot past 4, up to 8, row west to x -37.5 (yard box to x -41); soil mesh rebuilt only on a purchase or load (still 1 draw call). Short screens (max height 430): store and treat rows side by side (measured: stacked, the tap pen panel ended at 406 of 390). Code: new leaf module `src/treats.js` (charges, corn); giving in `feed.js` (`treatFor`, `canGive`, `giveTreat`); effects in `breed.js`, `sustain.js`, `harvester.js`, `hunt.js` (leaf); plots and clover in `crops.js`; plot item in `shop.js`; panel in `ranchhud.js`. Switch `CONFIG.treats.enabled`. Save v14 (v13: 4 plots, no charges). Event names 'treat', 'leaf' added.
Check changes on purpose: SAVE_V 14; check-crops plot panel now shows the Fertilise row; check-layout adds the intake panel, the Toot Tap and leaf buttons (proven: leaf moved onto the cork button fails 18 of 20, both phone sizes).
Economy: no existing price or yield changed and the econ bot buys only waders, pens and the belt, so `econ-run` was not run; plot price and treat strengths are placeholders for 4c.3.

Gates, final 4c.2 build (one run, bundle md5 dbee5a3bd319cbcc79678983ca2fcb14, out/4c2-final.log, local; check-treats and the full mutation list rerun after two tests were strengthened, game bundle unchanged by md5, out/4c2-rerun.log):
| Gate | Result |
|---|---|
| Static / hot | PASS, 33 files, 0 fails, 0 warns / PASS, 252 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim / crops | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 / 47 of 47 |
| Treats (new, `check-treats.cjs`): melon 2x foal and charge used, plain pen waits, row (colour, count, Give, badge), key 4, save, cap 3, none held, tap Give; soda row, 5 charges, drip 1+1, used charge saves, 9, cap 10; carrot row, 2x horn, plain pen waits, no effect in a tap pen, cap 6; pumpkin at a rattling pen (hunger 0, still hungry, no escape 20 s on), fed pen offers its mode treat, post rows, post pumpkin; corn Load/Loaded, saved, pop x1.5 yields and debris; clover row, half the time left, once per growth, ripe greyed, resow clears, empty greyed; leaf H, button, pips full and none held hidden; counter Plot 120, 160, affordability, 8th 240 then Max, plot 8 x -37.5, yard, plot 5 panel and sow, unbought plot 6 no panel; v14 round trip, bad values, owned clamp, v13 migration, new run; monitor | PASS 60 of 60 (rerun; first run 58 of 58 before the two added tests) |
| Layout | PASS 20 of 20 (intake panel, Toot Tap and leaf buttons added) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4c2.json`) | 25 of 25 caught (rerun; first full run 23 of 25: carrot-speeds-tap missed, no tap pen with carrot charges, test added; treat-no-save missed because the mutation ran the melon test, where a foal saves anyway; pointed at the soda test, which checks a used charge saves) |
| Bot perf | PASS: hub calls 44 tris 108,680; yard calls 41 tris 107,804; heavy (bog) calls 30 tris 104,096; programs 2, 0 new in play; geometries 55; heap -0.05 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated. One check-treats run overlapped the start of this run (rule 15 slip; counts and memory are not load-sensitive, long frames 0) |

## Batch 4c.1 (crops, plots, wild patches, grass feed), 2026-12-08
4c split (stated, GDD 12): 4c.1 crops, plots, patches, grass feed; 4c.2 non-bait crop effects and buying plots; 4c.3 econ bot keeps pens and feeds grass, one econ run and tuning. Built (stated assumptions GDD 14 items 67 to 75): all 28 crops held as counts (`src/crops.js`, a leaf module); a crop is found on its first wild pick, grass from the start; 50 wild patches (2 per meadow or bog crop, grass 4) placed once on a golden-angle spiral in their ring, 6 units clear of pools and posts; the action picks a ripe patch within 1.6 m (after the pop tap and feed, before the net; pink leaf action button), banking 2 (grass 3), regrowing in 240 s. 4 plots west of the barn (x -9.5 to -21.5, z -1.5; front point 2.5 south): key or tap 1 picks the next found crop, 2 harvests (banks, sows again), plants or replants; grass 120 s for 3, others 300 s for 2; bar full yellow when ripe. The feed bin holds the grass count, no free refill; a new run starts with 6 grass and plots 1 and 2 sown with grass. Pen panel capped at 240 px (long crop names wrap; measured: plot panel hit the minimap at phone portrait before). Yard box extended west over the plots. Save v13 (v12: bin portions become grass). Switch `CONFIG.crops.enabled`.
Pre-existing (rule 9): the save version was pinned in 10 places across 8 checks and edited every format change; now one value, `tools/expect.cjs` SAVE_V.
Check changes on purpose: check-feed bin tests (6 grass to start, no refill, v5 and v6 saves); check-layout adds the plot panel (proven: 16 of 17 before the width cap).
Economy: the econ bot never feeds pens, so grass does not change its runs; `econ-run` waits for 4c.3.

Gates, final 4c.1 build (one run, bundle md5 d532fa64b02db9d82f6fdebfbc89c248, out/4c1-final.log, local):
| Gate | Result |
|---|---|
| Static / hot | PASS, 32 files, 0 fails, 0 warns / PASS, 243 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot / trim | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 / 46 of 46 |
| Crops (new, `check-crops.cjs`): 28 names; new run grass, found, sown plots; plot spots; 50 ripe patches in range, each in its ring, counts per crop, clear of pools and posts; grass 120 s vs cherry, ripe banks nothing, cherry 300 s, pause; panel head and rows, count and name, Growing greyed and bar, key 2 no-op, key 1 cycles found crops only and wraps, Replant and save, empty plot Plant and grey bar, tap Plant, key 3 no-op; ripe Harvest and yellow bar, grass banks 3 and resows, saves, cherry 2 then grass; pick button, pick banks and finds (no net), regrow 240 s, saves, picked fires a net, ripe again, out of reach, wild grass 3 into the bin; bin takes grass, empty bin, no refill; v13 round trip and save, bad values, v12 bin migration and clamp, new run; monitor | PASS 47 of 47 |
| Layout | PASS 17 of 17 (plot panel added) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4c1.json`) | 23 of 23 caught, first full run |
| Bot perf | PASS: hub calls 44 tris 108,640; yard calls 42 tris 107,812 (+2 calls: soil and sprouts); heavy (bog) calls 30 tris 104,056 (+1: sprouts); programs 2, 0 new in play; geometries 55 (+2); heap -0.01 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |

## Batch 4b.1 (horn trim action), 2026-12-08
Built (owner grill 2026-12-08; GDD 12; stated assumptions GDD 14 items 60 to 66): each fed unicorn in a trim pen grows one horn in 180 s and holds it; its clock stops until trimmed (the 4a bin and its cap are gone). At an owned trim pen holding a grown horn, the third row shows the grown count (Horn-Shrapnel colour) and Trim; the marker sweeps across that button (1.2 s, zone 0.6 to 0.8, as the pop tap) and repeats until tapped (no tap, no trim; auto trims are the 4e worker's). Key 3 or a tap on Trim trims the first grown horn: in the zone x1.5 rounded half up, else plain (GDD 14 item 48), banked into Horn-Shrapnel, saved; the sweep restarts for the next horn. No horn yet: Growing, greyed. Bar: full and yellow when every unicorn holds a horn. Gag (placeholder): the box hops 0.6 m for 0.35 s, a gold chip flies 0.7 s from a pool of 4. Grown horns: larger gold cones over the unicorn's own horn; horns and chips share one instanced mesh, hidden when none. A sent or escaped unicorn takes its horn unpaid; switching away from trim banks grown horns plain. Save v12 (horns per slot); v11 banks a trim bin as Shrapnel (max 6). The action button is not used (it carries feed at pens). Code: `src/sustain.js` (horns, sweep, gag, `makeSustain`, `drawSustain`), `ranch.js` (`slotMatrix`, `liftSlot`), `ranchhud.js` (third row, sweep marker), CSS `.pen__btn.is-sweep`.
Pre-existing fix (cause found while wiring the trim event): `markEvent` names buy, bounty, foal, drip, horn, cork, canister were missing from perf.js `EVENTS`, so long-frame logs named them '?' (since 3b.2 to 4b). Removed by: list completed; `check-static` now fails any `markEvent` name not in `EVENTS` (proof: 8 fails before the list fix, 0 after, this session).
Check changes on purpose: `check-sustain` trim and bin tests moved to `check-trim` (bin removed); save v12 expected in barn, bounty, feed, shop, toot.
Economy: no price or harvest yield changed; the econ bot never keeps pens, so `econ-run` was not run.

Gates, final 4b.1 build (bundle md5 74644411675de363ab667ae9efb7c1d3; full run out/4b1-final.log, local; check-trim and mutations rerun on the same bundle after two check fixes, out/4b1-rerun.log and out/4b1-trim-final.log):
| Gate | Result |
|---|---|
| Static / hot | PASS, 31 files, 0 fails, 0 warns / PASS, 235 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain / toot | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 31 of 31 / 33 of 33 |
| Horn trim (new, `check-trim.cjs`): horn per 180 s, holds it, held beside a growing pen-mate, one alone, not the tap time, hunger pause; Growing row, bar 90 of 180 s and label, key 3 with no horn; count and Trim, sweep shown, full yellow bar, hungry pen still trims; sweep rate in game time, repeats without a trim, stops paused, none away from the gate; hit x1.5 (1 to 2), one horn per tap, sweep restarts, trim saves, miss plain, sweep stops at no horn, regrowth; hit rounding 3 to 5, 4 to 6, plain 3 and 4; mesh shown, hop and chip, both end, mesh hidden; Trim button route, send takes the horn unpaid; switch banks plain, saves, clocks restart; v12 round trip, dropped horns, saved, bad horns; v11 bin banked, clocks, saves v12, bin clamp 6, v10; new run; monitor | PASS 46 of 46 (final). First full run 45 of 45 before the pen-mate case was added; rerun 45 of 46: the sweep-rate test read marker and game time in two calls (runner lag between them), fixed to one read |
| Layout | PASS 14 of 14 |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4b1.json`) | 23 of 23 caught (full run 22 of 23: horn-keeps-regrowing missed, only visible with a pen-mate still growing; case added; full rerun 23 of 23; sweep-auto-trims rerun after the sweep-rate fix: caught) |
| Bot perf | PASS: hub calls 42 tris 108,052; yard calls 40 tris 107,224; heavy (bog) calls 29 tris 103,516 (unchanged: the bot keeps no pens, so the horn mesh stays hidden); programs 2, 0 new in play; geometries 53; heap -0.02 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
| Horn mesh shown (probe, 6 trim pens, 11 horns and a chip vs none, same spot, medium tier) | +1 call (36 to 37), +192 tris, +1 geometry (53 to 54), programs 2 to 2 |

## Batch 4b (Toot Tap in the field), 2026-12-08
Built: 12% of natural wild spawns are bloated (wider box, waddle at 0.75 speed). A net or clamp on a bloated, uncorked unicorn sets off the balloon rocket: it flies 22 m/s for 1.2 s straight away from the player (arcing up), stands dazed 2 s, then flees wary, still bloated; the net is spent, the clamp left sprung. The Toot Tap (key T, phone button left of the clamp, 3 corks per trip, refilled with the nets at the barn and posts) corks the nearest bloated unicorn within 2.2 m of its body; elsewhere it does nothing and uses no cork. A cork holds 14 s (brass cube on the back); the last 3 s the box shakes (the tell), then it pops: the rocket, also out of a clamp's hold. A corked unicorn tied before the pop gives a fuel canister (3 Fuel, big 6) riding in the cart (blue can with the count on the cart row), banked at the barn, lost in a faint. Corks pips beside the clamps. Fairness monitor: no cork pop without its tell. Module code in `src/unicorns.js` and `src/hunt.js`; switch `CONFIG.toot.enabled`; save v11 (v10 migrates: 3 corks, no canisters). Stated assumptions: GDD 14, items 53 to 59. Owner 2026-12-08 17:26 "do it": 4b built without waiting for the play report (changes the grill's order; the report's fixes go first in the next batch).
Economy: the econ bot nets bloated unicorns like any other (rockets waste its nets) and never uses the Toot Tap; the econ run waits for 4c (owner grill).
Check fix (pre-existing, rule 18, cause found): the 4a barn failure came back in the 4a full rerun (43 of 48, debris 21, collected 0). Cause: `landed()` waited at most 3 s of wall time for the pieces to land, and `cleanDebris()` stopped as soon as no piece was on the floor, so on a slow page the pieces were still flying and nothing was collected (`debrisSpots()` lists floor pieces only). Removed by: both wait on game time (5 s cap) and cleanDebris waits out flying pieces. Proof: barn 48 of 48 in the 4b full run. The earlier walkTo change (4a) stays. New: `PR_THROTTLE` option; at 6x CPU the barn test 'tap outside the sweet zone' still fails (its tap lands after the sweep: wall-clock polling); open, not seen in a normal run.
4a full rerun on 749fbc4 (task from the grill, out/4a-rerun.log in a worktree, local): all PASS except barn 43 of 48 (the cause above); mutations 21 of 21; bot perf PASS, 0 long frames. Not a clean 4a pass; its barn fix is proven in the 4b run.

Gates, final 4b build (one run, out/4b-final.log, local; toot and mutations rerun after the faint test was strengthened, game bundle unchanged by md5):
| Gate | Result |
|---|---|
| Static / hot | PASS, 31 files, 0 fails, 0 warns / PASS, 224 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed / sustain | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 / 34 of 34 (save v11 expected, changed on purpose) |
| Toot Tap (new, `check-toot.cjs`): net rocket and spent net, flight away about 26 m, dazed then wary flee, clamp rocket and sprung clamp, waddle 0.75, out of reach, flat, cork in reach, no second cork, cork pips, corked net tangles, canister 3 and HUD, big canister 6, no pop early, shake tell, pop and rocket, pop out of a clamp, empty button dims, barn banks canisters and refills corks, count hides, post refill, faint loses canisters (none banked), 12% spawn share, v11 save, restore, bad values, v10 migration, monitor fires | PASS 33 of 33 |
| Layout | PASS 14 of 14 (touch buttons added; proven: 12 of 14 with the Toot Tap button moved onto the clamp button) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4b.json`) | 22 of 22 caught (full run 21 of 22: faint-keeps-canisters missed because the barn banked them on waking; test now checks nothing is banked; full re-run 22 of 22) |
| Bot perf | PASS: hub calls 42 tris 108,052; yard calls 40 tris 107,224; heavy (bog) calls 29 tris 103,516 (unchanged: bloat, cork and rocket reuse the unicorn and tell instances); programs 2, 0 new in play; geometries 53; heap -0.00 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |

## Batch 4a (tap and trim pens), 2026-12-08
Built: the Tap and Trim pen modes are open. Each fed unicorn in a tap pen drips Rainbow Fuel into the pen's tank every 120 s of play (tank 10); each fed unicorn in a trim pen grows a horn every 180 s, dropping Horn-Shrapnel in the pen's bin (bin 6). Per drip or horn: 1, 2 from blue to pink, 3 for black and rarer; Fizz +1 Fuel, Spike +1 Shrapnel, big x2. A full store, hunger or the pause menu stops the clocks (no reset); one unicorn alone produces; tap and trim pens never breed. The pen panel's third row shows the store (resource colour, amount) and Collect (tap or key 3), banked straight into the resources. A mode switch banks the store and restarts the clocks. The pen bar shows the slot nearest its next drip or horn (yellow when full, grey when stopped). Short screens (max height 430 px): the pen panel starts at 102 px so the Collect row stays in view (measured: bottom 404 of 390 before, 356 after). Module `src/sustain.js`, switch `CONFIG.sustain.enabled` (off: also set `pens.modesOpen` back to breed only); save v10 (v9 migrates: empty stores, clocks at 0). Stated assumptions: GDD 14, items 46 to 52; batch 4 split 4a to 4f (GDD 12).
Economy: no prices or harvest yields changed and the econ bot harvests everything (never keeps a pen), so `econ-run` was not run; tap and trim rates are placeholders until Fuel and Shrapnel get sinks.
Check fix (pre-existing, rule 18): `check-barn.cjs` walkTo ended a walk after 20 polls without progress, counted in wall-clock polls. In the final 4a run it collected no debris (5 harvest-path fails, debris 21, collected 0); alone, alone under CPU load, and after the fix it passed 48 of 48. Cause: not proven (a stalled page fits: the session was interrupted around then). Removed by: walkTo now ends only after 0.6 s of game time without progress (120 s wall cap). Proof: barn 48 of 48 on the final build (out/4a-barn-final.log, local).

Gates, final 4a build (one run, out/4a-final.log, local; barn rerun after its check fix):
| Gate | Result |
|---|---|
| Static / hot | PASS, 31 files, 0 fails, 0 warns / PASS, 218 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop / bounty / breed | PASS 45 of 45 / 48 of 48 (rerun, see above; in the full run 43 of 48) / 34 of 34 / 30 of 30 / 26 of 26 / 53 of 53 (save v10 and open Tap and Trim expected, changed on purpose) |
| Tap and trim (new, `check-sustain.cjs`): tap rate into the tank, one alone taps, tap pens never breed, trim rate and Spike, trim time, rarity/big/Fizz amounts, bin cap, tank cap cuts a drip, hunger pause and resume, pause menu, panel row and bar, key 3 collect and save, Empty, hungry grey bar, full bin yellow, tap Collect, mode switch banks and restarts, switch saves, trim grows, back to breed, key 3 at intake and post, send resets a clock, v10 round trip, bad data, v9 migration, new run, monitor fires | PASS 34 of 34 |
| Layout (new, `check-layout.cjs`) | PASS 12 of 12 (proven: 11 of 12 with the short-screen rule removed) |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-4a.json`) | 21 of 21 caught (first run 19 of 21: cap overflow and key 3 at the intake not reached; tests strengthened, both caught, full re-run 21 of 21) |
| Bot perf | PASS: hub calls 42 tris 108,052; yard calls 40 tris 107,224; heavy (bog) calls 29 tris 103,516 (unchanged from 3c: no new mesh); programs 2, 0 new in play; geometries 53; heap -0.02 MB visit 2 to 10. Long frames: 1, 333 ms with no event logged before it (the run before had 1 at 133 ms after chunk loads; 3c had 0). Not proven to be 4a. Software GPU: fps not gated |

## Batch 3c (breeding), 2026-12-08
Done: breed pens and foals, traits and fade odds, wild genes, trait effects, held foals, save v9. Full details and gate table: `docs/tracking/archive/HANDOFF-2026-12-08.md`.

## Batch 3b.3 (bounty board, price tuning), 2026-12-08
Done: bounty board, econ bot, counter prices tuned, save v8. Full details and gate table: archive above.

## Batch 3b.2 (counter, waders, mud, pens, belt), 2026-12-08
Done: upgrade counter, waders and toffee mud, more pens, belt +1, spending ledger, save v7. Full details and gate table: `docs/tracking/archive/HANDOFF-2026-12-08.md`.

## Batch 3b.1 (feeding, hunger, escapes), 2026-12-08
Done: feed bin, hungry and rattling pens and posts, escapes, post edge pings, save v6. Full details and gate table: archive above.

## Batch 3a.1 (3a rework), 2026-12-07
Done: debris is the pay, intake overflow, 4 starting pens (max 6), posts hold 2 unicorns, posts on the minimap, pens-full icon, clearance 14/24, save v5; cause fixed: a save per debris pickup. Full details and gate table: `docs/tracking/archive/HANDOFF-2026-12-07.md`.

## Batch 3a (pens, delivery, harvester, resources), 2026-12-07
Done: pens, delivery into pens, pen panel, conveyor, pop tap, piñata debris, resources. Controls: stand at a pen gate (panel on the left; tap Harvest or keys 1 and 2); the pop tap is the action input within 12.5 m of the harvester while the bar sweeps. Full details and gate table: archive above.

## Minimap (owner request), 2026-12-07
Done: round minimap under the pause button, 60 m, ranch, clamps, nets, tangled unicorns, posts. Details: archive above.

## Batch 2b (catch tools and gas), 2026-12-07
Done: clamps, bait, gas jets with tells, knockdown pips and faint, pickup posts, reverse-gas setting. Full details and gate table: `docs/tracking/archive/HANDOFF-2026-12-07.md`.

## Batch 2a (hunt loop), 2026-12-07
Done: net gun, awareness and tell, tangle and tie, cart, barn delivery, pings, in-page bot, memory gate decision. Full details and gate table: `docs/tracking/archive/HANDOFF-2026-12-07.md`.

## Batch 1 (foundation), 2026-12-07
Done: scene, CONFIG, fixed-step loop, chunk streaming, controls, autosave, perf meter and gates; real phone PASS 60 fps. Full details and gate table: `docs/tracking/archive/HANDOFF-2026-12-07.md`.

## Where things live
- `docs/GDD.md`: the design (sections 1–14; 5 = hunting and catching, 7 = barn and crop list, 12 = batch plan, 13 = deferred, 14 = assumptions).
- claude.ai Project "prism unicorn", folder `prismatic-poacher/`: `GLOSSARY.md` (all terms), `docs/tone-brief.md` (voice, locked guardrails and lines), `docs/adr/0001`–`0005` (titles use the old name), copies of `GDD.md` and `HANDOFF.md`.
- `art/`: every art source, output and test (inventory below).

## Art inventory
All art approved 2026-12-07 (unicorn, rancher, goblin tiers, cocolito, scenes); scripts, run commands, outputs and atlas format: `docs/tracking/archive/HANDOFF-2026-12-07.md`, section Art inventory. Needed again at the art pass after the loop is approved.

## Owner decisions (dated)
- 2026-12-09 14:30: "Next is 5b.2, the Elder: one per visit, 1.0 s warned blasts, and craters you can't walk into, all cleared when you leave the ring": read as go; 5b.2 built. Batch 5b complete.
- 2026-12-09 12:57: "go" on the 5b design note (items 189 to 210, split 5b.1 and 5b.2): 5b.1 built.
- 2026-12-09 12:51: the owner quoted "I'll start with a design note": 5b design note written, waited for go.
- 2026-12-09 11:26: "go": 5a.2 built (sonic pulses, earmuffs; design stated with the build, item 180 turns a bolting pulse to the rear). Batch 5a complete.
- 2026-12-09 10:00 and 10:01: "go" with this handoff, then "allow access" after the attach was refused: 5a.1 built (split stated, earmuffs moved to 5a.2).
- 2026-12-09 09:57: "continue. handover once too large": batch 5 before the racecourse (GDD 12 order, stated); batch 5 split 5a to 5e and the 5a design note stated (GDD 12, 14 items 152 to 164); handed over before 5a code because this session was large.
- 2026-12-09 09:08: "continue" after 4g.2: 4g.3 orc built with its design note stated, not waited on (GDD 14 items 139 to 151). Batch 4 complete.
- 2026-12-09 08:22: "allow access": attach the repo with push access every session without asking (standing since 2026-12-07); 4g.2 built on the 08:04 "go" with its design note stated in chat.
- 2026-12-09 07:03: "go and let me know if too large": 4g split into 4g.1 machine, 4g.2 troll, 4g.3 orc (stated); 4g.1 built.
- 2026-12-09 06:07: "go on" after 4e: 4f built with its design note stated, not waited on (GDD 14 items 112 to 118).
- 2026-12-09 05:09: "update and go" on the worker plan (chat 00:55): roster goblin (pens), machine (Fuel; tap pump, kettle stirrer), troll (Steaks; plots, posts), orc (Shrapnel; hungry posts, wild patches, escapees); machine priced in Fuel and orc in Shrapnel accepted (gives the piling resources a sink); 4e built with its design note stated, not waited on; machine, troll and orc as batch 4g after 4f (stated).
- 2026-12-09 00:21: "go" after 4c.3: 4d built with its design note stated, not waited on (GDD 14 items 90 to 99).
- 2026-12-08 23:17: "gi" after 4c.2, read as "go": 4c.3 (stated).
- 2026-12-08 22:00: "go" on the 4c.2 design note (GDD 14 items 76 to 86 as stated at 21:54); repo access granted for this session after the first attach was refused.
- 2026-12-08 21:15: "go" after 4b.1: build 4c (play report not in; 4c split 4c.1 to 4c.3 stated).
- 2026-12-08 19:54: "Build batch 4b.1 ... If my play report has come in, do its fixes first ... Don't ask me for the phone perf meter." No report in that message: 4b.1 built first (stated).
- 2026-12-08 17:26: "do it": build 4b now, not after the play report (stated in chat).
- 2026-12-08 13:37 to 16:10, grill of the test plan: owner plays 2b to 4a cold now (10 min, 5 yes/no questions); real fps deferred: counts, memory and calls gated each batch, the Mac runner and one phone run at the art pass (breaks rule 23 until then, owner's call); econ bot learns to keep pens at 4c; gates stay on this session machine, not CI (owner's call over the CI lesson); 4b design now, 4b code after the play report, its fixes first. Horn trim becomes a real action (batch 4b.1, after 4b): each unicorn holds one grown horn and stops regrowing until trimmed; the trim tap works like the pop tap (hit x1.5, miss plain); the box hops and a pooled horn chip flies now, the real gag at the art pass; the auto process is the worker's trim job (4e), paying the plain amount. The 4a bin and its cap of 6 go away in 4b.1.
- 2026-12-08 12:21: "attach ... and go": build 4a (split 4a to 4f stated in chat, GDD 12).
- 2026-12-08 12:20: phone `?perf=1` yard meter line dropped ("no graphics, what to tell"); do not ask for it again.
- 2026-12-08 10:51: "attach ... and clone it" after "continue": build 3c now; phone gate stays open (stated).
- 2026-12-08 08:27: "done then move" with no meter line: build 3b.3 now, phone gate stays open.
- 2026-12-08 07:43: "continue then handovers": build 3b.2, then this handover (phone gate still open).
- 2026-12-08 00:14: "go" with no meter line; read as: start 3b, phone gate stays open; 3b split into 3b.1 to 3b.3 (stated).
- 2026-12-07 22:23: "go on" with no meter line pasted; read as: build 3a.1 now, phone gate stays open (stated to the owner).
- 2026-12-07 22:00, grill of the 3a assumptions (panel: designer, tech lead, QA, player, critic): debris is the pay (pieces bank on pickup; past the pool they bank at once); action button = pop tap only while the bar sweeps; posts hold 2 caught unicorns each, hunger applies with pen timers, warning flashes the HUD edge ping and the post's minimap dot, feed or fetch fixes it; pop tap kept (1.2 s, 0.6–0.8, ×1.5, first harvest waits); yields placeholder, tuned with counter prices in 3b; minimap shows posts with a held-count dot; "Pens full" text becomes an icon on the cart counter (GDD 1: wordless); 4 pens at start, bought pens extend the row; a catch that doesn't fit waits at the intake and pops only when sent; conveyor 1 at a time, a harvester upgrade (Fuel) raises it; clearance back to props 14 m, spawns 24 m from the barn centre; 3a's real-fps gate = owner's phone `?perf=1` in the yard before new code; split 3a.1 (rework) before 3b. Stated assumptions: props on the yard are skipped and spawns inside it pushed out; an intake unicorn never gets hungry or escapes.
- 2026-12-07: minimap that shows the ranch and where clamps and nets are (owner request after 3a).
- 2026-12-07: batch 3 (GDD 12): 7 placeholder traits, one per spice family; breed is the only pen mode in batch 3 (tap and trim in batch 4); a free feed bin at the barn; deep mud and waders now. Split 3a / 3b / 3c as in GDD 12.
- 2026-12-07: racecourse designed in a grill session, built after batch 4 (GDD 13, Racecourse): ride own unicorns (steady, less) or bet on rival ranchers' unicorns (volatile, house edge about 0.9x, Fuel or Shrapnel only); free steering, bucks with 0.4 s tells countered by steering, fart boost; Heat, Hush, Fizz, Puff decide races; wear retires racers (they can still breed, tap or trim); meets every 10 min of play; bought with steaks after the bog. New terms in the Project GLOSSARY.
- 2026-12-07: catching settled (GDD 5): noise-and-sight awareness; net tangle window (rare escapes sooner, big types take 2 nets; limited nets, misses recoverable); clamps on trails or by herding (rares dodge unbaited ones); bait dropped or thrown (one item); tap-mash tie with a struggle meter, mash only (no hold option, owner chose this after the phone concern was raised); gas jet possible during the tie (0.4 s tell); break free = wary; bloated unicorns need the Toot Tap before a net.
- 2026-12-07: crop list confirmed (GDD 7), including non-bait crops and Popping Corn.
- 2026-12-07: upgrades bought at a barn counter run by a cocolito (Company notice voice); cocolito design approved, 8 dirs.
- 2026-12-07: approved: unicorn and rancher at 10° pitch, meadow and ranch scenes, carnival harvester with tunnel-mouth intake and strip curtains, conveyor with riders between rails, Toot Tap tank and hoses, goblin janitor tiers T1 Sweeper, T2 Mopper, T3 Scrubber, T4 Disposer (menace rises per tier; candy stains only).
- 2026-12-07: sprite pitch 10° (was 28°): ground straight down, figures upright.
- 2026-12-07: candy land of glossy real candy, ring names in both forms, rare quietly wrong details.
- 2026-12-07: everything in GDD v1, incl. section 12 (prototype = all settled systems, in batches) and 14 (assumptions); rings world layout; this repo; title Prismatic Rancher.

## Next
- Real-GPU Mac runner fps gate: not run (phone meter used for batch 1). Needs a macOS runner and working Actions billing (private repo: Mac minutes cost about 10x).
- First: fixes from the owner's play report, when it comes.
- Batch 5c brief (GDD 12 batch 5, GDD 14 items 2 and 209; its own design note first, wait for go unless the owner says build): the Elder's big blast after which the harness clips on (item 2), the rodeo (lean against each bucked shove, each shown at least 0.4 s ahead; thrown off is a knockdown; the racecourse's buck and tell are built once from it, GDD 13), the Elder harvest (the jackpot) and the Elder ending (credits roll, play continues, GDD 9). Open for the owner before the note: the Elder's colour and design (GDD 13), whether the suit softens a blast (item 210: it does not now). Read first: this file, GDD 14 items 195 to 226, GDD 5 and 9; then `src/elder.js`, `src/craters.js`, `src/hunt.js` (tie, knockdown), `src/harvester.js`, `src/unicorns.js` (`blastThrow`, tie drain).
- After 5c: 5d trait book, 5e guided first trip (GDD 12), then the racecourse (GDD 13).
- Economy pass (any time, small): no bot hires workers or baits, so every worker price, the troll and orc speeds, the machine fees, bait grades and treat strengths are untuned; an econ bot that hires the four workers would tune the Fuel and Shrapnel sinks (GDD 14 item 89).

## Notes for later batches
- Animation (after the loop is approved): rigid parts with one pivot per moving part (sprites already come from parts lists), planted-feet walk with two-bone IK, loopable idle, and the break_apart clip pattern for the harvester's piñata pop (from the turnaround-to-cutaway skill). Not used: its film, CI rendering and GLB LODs.
- klad (feature/pixelart branch) later: `klad check` as an extra craft gate on final sprites, Aseprite/GIF export for the owner's hand edits, hand-pixelled small items (rarity pips, icons). Ship exported PNGs only, credit klad. Build takes about 17 min, so only when such a job is due.

## Open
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
