# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-08 11:40 (batch 3c built, all local gates pass; phone perf line still open; next: batch 4). Read this file and `docs/GDD.md` at session start; open code only where a batch changes it. The owner's rules (Project instructions, rules 1–44 and lessons) apply to every step.

## Start here (new session)
1. Read this file, then `docs/GDD.md` sections named in the next brief (`## Next`). Do not read the whole codebase.
2. Repo: `heavenfort77-cpu/prismatic-rancher`, branch main (private). Clone with depth 1, then `npm ci`, then `npm run build` (writes `dist/index.html`, one file).
3. Gates (Chrome at `/usr/bin/google-chrome`, run one at a time on the small machine; each prints a RESULT line):
   - `node tools/check-static.cjs src/*.js` and `node tools/check-hot.cjs src/*.js`
   - `node tools/check-runtime.cjs dist/index.html out/runtime` (4 screen sizes)
   - `node tools/check-hunt.cjs dist/index.html`, `check-barn.cjs`, `check-feed.cjs`, `check-shop.cjs`, `check-bounty.cjs`, `check-breed.cjs` (same argument; an optional second argument runs only the named tests)
   - `node tools/check-minimap.cjs dist/index.html` and again with `phone`
   - `node tools/bot-perf.cjs dist/index.html` (about 6 min; software GPU: counts and memory only, fps not valid)
   - `node tools/mutate.cjs tools/mutations-<batch>.json [names]` (plants each fault, builds, runs the named check, expects FAIL)
   - Economy (when prices or yields change): `node tools/econ-run.cjs dist/index.html 40 16 3` (in-page econ bot, 3 runs, about 7 min)
4. Publish: claude.ai artifact slug d808128b-4444-4ecb-b35a-e4aa8cab8670, republish `dist/index.html` as index.html with the live version as base.
5. Commits: identity `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`, game and checks in separate commits, scan the diff for secrets before every push. Git tags do not push through the session proxy.
6. Copy HANDOFF.md and docs/GDD.md to the claude.ai Project folder `prismatic-poacher/` after each batch.

## State
- Design: complete for the prototype and owner-confirmed (GDD v1 plus the catch rules, crop list and upgrade counter, all 2026-12-07).
- Code: Batch 3c pushed to main 2026-12-08 (game 26a3e37 + meta 03f8f14, checks d346640; backup point 50f2d78 before it). 3b.3 at fc9bc09, 3b.2 at 4c50dd6, 3b.1 at 0104473, 3a.1 at fcf42c2 (backup point 77da902 before it).
- Playable build: claude.ai artifact "Prismatic Rancher: Guts & Glitter" (slug d808128b-4444-4ecb-b35a-e4aa8cab8670), version 1796700874-d1b4 = Batch 3c at 03f8f14.
- Art: every sample approved 2026-12-07. Owner copy of all art: `Prismatic-Rancher-all-art-2026-12-07.zip` (sent in chat; also rebuildable from `art/`).
- Real phone, 2026-12-07 13:35 (owner's Android, landscape, bog, medium tier, perf meter): PASS 60fps p95 16.7 worst 17 calls 12 tris 90988 prog 2+0. No GPU ms shown (timer extension not offered on that phone). Taken as Batch 1's frame-rate gate (owner sent the meter line; rule 17 assumption, overrule if the Mac run is wanted).
- Next: batch 4 (brief under `## Next`), then batch 5 (GDD 12). Still open: the owner's `?perf=1` phone meter line from the yard (owner went on without it five times; it now gates 3a to 3c), and the owner's cold play of 2b to 3c (rule 19).
- Repo: heavenfort77-cpu/prismatic-rancher (private), branch main. Commit identity: `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`; messages end with the Co-Authored-By and Claude-Session lines. Scan for secrets before every push.
- Private repo: Actions minutes are limited, macOS runners burn them about 10× faster, and Actions need working billing. Check before any CI perf gate.

## Batch 3c (breeding), 2026-12-08
Built: breed pens of two fed unicorns make a foal every 300 s of play (hunger and pause stop the clock, no reset; one alone resets to 0). Foal: one parent's colour (pink and rarer fade one step at the fade odds) and size; each parent trait passes at 50%, then fades at the fade odds (8% x generation, cap 60%; generation = lower parent + 1, so a wild parent resets the line); at most 3 traits. Foal into the first free pen slot, else held by its pen (small box in the pen, yellow full bar) until a slot opens. Wild unicorns roll 0/1/2 traits (55/33/12), Glow bog-only. Trait effects: Heat x1.1 speed in the 1.4 cap, Hush x0.85 tie drain, Swirl x0.6 trail gap, Fizz x0.8 jet gaps and +1 Fuel, Puff +2 Steaks, Spike +1 Shrapnel, Glow yields x1.25 up. Genes carried through cart, posts, pens, intake, conveyor, escapes and saves. Bounty board skips bred unicorns everywhere. Pen panel: trait marks, generation badge, bred dot, breed bar, fade odds (intake: trait marks). Modules `src/genes.js` (leaf, no game imports) and `src/breed.js`; switch `CONFIG.breed.enabled`; save v9 (v8 migrates: all wild, no traits). Stated assumptions: GDD 14, items 36 to 45 (design note changes: Swirl is a denser trail; bred dot on the panel only, no world mark).
Cause found and removed while building (never shipped): `ranch.js` importing `breed.js` made `feed.js` evaluate before `posts.js`, so `UNITS` was NaN and every hunger array empty, with no error / removed by: genes in a leaf module, held foals passed into `drawRanch(held)` by main, and `makeFeed` now throws if its arrays are not built / proof: breed check 53 of 53, feed 34 of 34.
Economy (`econ-run.cjs 40 16 3`, out/econ-3c.log): waders after trips 4, 6, 3 (first bog-edge trip 3); belt at 5, 7, 10 min; 5th pen 32, 16, 17 min; 6th pen none in 40 min, 36, 40 min (3b.3: 33, 33, 35); catches 44, 63, 73 (3b.3: 59 each); 0 violations. Pens come later than 3b.3; cause not proven (Heat makes about 1 wild unicorn in 10 faster; run-to-run spread is large). Prices left as tuned in 3b.3. The bot harvests everything, so it never breeds.

Gates, final 3c build (game 03f8f14, bundle unchanged from 26a3e37):
| Gate | Result |
|---|---|
| Static / hot | PASS, 30 files, 0 fails, 0 warns / PASS, 211 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 (re-run after the meta commit: PASS 4 of 4) |
| Hunt / barn / feed / shop / bounty | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 / 26 of 26 (save v9 expected, changed on purpose) |
| Breed (new, `check-breed.cjs`): clock, one alone, hunger pause, fed again, pause, held foal and save, held pen idle, held foal delivered, colour and size odds, bred gen 1, pink fade 8%, cap 60%, rainbow never fades, generations, trait pass 46/69/20%, cap 3, wild genes 55/33/12 and Glow bog-only, Heat/Hush/Swirl/Fizz rates, yields plain/Fizz-Puff-Spike/Glow/sent from a pen, panel marks, fade 8/24/60%, grey bar when hungry, intake and post panels, gene through escape, post drop and fetch, barn unload, bounty skips bred in cart, intake and pens, v9 round trip, bad genes, v8 migration, new run | PASS 53 of 53 |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Context map | PASS 15 of 15 |
| Mutation checks (`tools/mutations-3c.json`) | 21 of 21 caught (first run 17 of 20: wild Glow ring, cart foal on the board, unsaved pen genes not reached; checks fixed, intake case added, full re-run caught all) |
| Bot perf | PASS: hub calls 42 tris 108,052; yard calls 40 tris 107,224; heavy (bog) calls 29 tris 103,516 (calls unchanged from 3b.3; +216 tris: 6 held-foal instances in the pen mesh); programs 2, 0 new in play; geometries 53; heap -0.02 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
| Layout (pen panel, measured): 844x390, 390x844, 1366x768 | panel bottom 358 px, in view, no overlap with buttons, sticks or minimap (`out/shot-breed-*.png`, local) |

## Batch 3b.3 (bounty board, price tuning), 2026-12-08
Built: bounty board west of the feed bin (box, x -7.5 z 5.8): 3 rows, each a different colour, pays Fuel 4+2/step or Shrapnel 2+1/step (big x2, never steaks); hand in from the cart, then the intake, then pens (tap or keys 1 to 3); 480 s per bounty, blinking the last 60 s, empty rows refill after 90 s; Company notice 3 s. Pen-count rule now includes hand-ins. Feed panel lookup no longer indexes past its arrays at the counter (found while wiring the board). Module `src/bounty.js`, switch `CONFIG.bounty.enabled`; save v8 (v7 migrates: a fresh board). Stated assumptions: GDD 14, items 31 to 35.
Tuning: in-page econ bot (`autoBot('econ')`: roams meadow, meadow, bog edge in turn, sneaks, nets, ties at about 7 taps/s, picks up missed nets, hits the pop tap half the time, harvests everything, hands in bounties, buys at once; yard walking between board, gates and counter not played). Prices set to waders 20 Shrapnel, pen 240 Steaks +60, belt 90 Fuel; yields unchanged. 3 runs, final prices: waders after trip 3, 3, 5 (first bog-edge trip is trip 3); belt at 8, 10, 10 min; 5th pen 12, 15, 18 min; 6th pen 33, 33, 35 min (trips 31 to 34, 59 catches each); 7 to 13 bounties per run; 0 violations. Bot game minutes, not player minutes: a person is slower (aiming, dodging). Unspent Fuel and Shrapnel pile up (about 250 and 160 by the 6th pen) until batch 4 adds sinks.

Gates, final 3b.3 build (game fc9bc09):
| Gate | Result |
|---|---|
| Static / hot | PASS, 28 files, 0 fails, 0 warns / PASS, 195 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed / shop | PASS 45 of 45 / 48 of 48 / 34 of 34 / 30 of 30 (save v8 and the new prices expected, changed on purpose) |
| Bounty (new, `check-bounty.cjs`): panel, fresh board, pay formula, None here, pen hand-in and save, notice 3 s, intake first and big pay, cart hand-in, no match, ending blink, close and refill, pause, v8 round trip, bad and duplicate saved rows, v7 migration, new run | PASS 26 of 26 |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Mutation checks (`tools/mutations-3b3.json`) | 15 of 15 caught (13 in the full run; board-not-saved crashed the check instead of failing it, fixed; duplicate-colours could not be reached by any check (the fallback runs only after 8 unlucky draws), replaced by saved-duplicate-kept; the fallback stays guarded by the invariant monitor) |
| Bot perf | PASS: hub calls 42 tris 107,836; yard calls 40 tris 107,008; heavy (bog) calls 29 tris 103,516 (+1 board mesh in the yard); programs 2, 0 new in play; geometries 53; heap -0.05 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
| Layout screenshot, phone landscape (`out/shot-board-phone.png`, local): board panel 3 rows with pay swatches, clear of the HUD, minimap and buttons | checked once |

## Batch 3b.2 (counter, waders, mud, pens, belt), 2026-12-08
Built: upgrade counter beside the barn door (counter and cocolito as boxes), panel with three items (price swatch in the resource colour; tap or keys 1 to 3): waders 8 Horn-Shrapnel, a pen 12 Sparkle-Steaks +4 per pen past 4 (up to 6; the row extends east and takes deliveries), belt +1 for 20 Rainbow Fuel (2 on the belt: the rider plus one waiting at the belt start, which rides when the rider pops). Each purchase shows its Company notice card for 4 s (pens: the locked line; waders and belt: new lines, GDD 14 item 29). Toffee mud: 10 pools in Syrup Bog, a quarter of normal speed, three quarters with waders. Spending ledger: resources plus spending never go down (invariant), spending saved with the ranch. Key 3 does nothing at pens, the intake and posts. Modules `src/shop.js`, `src/mud.js`; switches `CONFIG.shop.enabled`, `CONFIG.mud.enabled`; save v7 (v6 migrates: no waders, belt 1, nothing spent). Stated assumptions: GDD 14, items 25 to 30.

Gates, final 3b.2 build (game 4c50dd6):
| Gate | Result |
|---|---|
| Static / hot | PASS, 27 files, 0 fails, 0 warns / PASS, 177 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn / feed | PASS 45 of 45 / 48 of 48 / 34 of 34 (barn and feed checks now expect save v7, changed on purpose) |
| Counter and mud (new, `node tools/check-shop.cjs dist/index.html`): panel, prices, key 3 at a pen, waders bought, notice card and its 4 s, owned, saved with the ledger, pens 5 and 6 with the rising price, refused when short, Max, a bought pen takes deliveries, short of all three, belt bought and saved, a second unicorn waits, rider and queue saved, the waiting one rides after the pop, belt 1 refuses, 10 pools in the bog clear of posts, mud 0.25 and waders 0.75 of speed, v7 round trip, v6 migration, new run | PASS 30 of 30, twice |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Mutation checks (`tools/mutations-3b2.json`) | 14 of 14 caught (12 in the full run; 2 missed there, checks extended, then both caught) |
| Bot perf | PASS: hub calls 41 tris 107,824; yard calls 39 tris 106,996; heavy (bog) calls 29 tris 103,516 (+1 counter mesh, +1 mud mesh); programs 2, 0 new in play; geometries 52; heap -0.03 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
| Layout screenshot, phone landscape (`out/shot-counter-phone.png`, local): counter panel with 3 rows under the HUD, notice card at the top centre, clear of the minimap and buttons | checked once |

## Batch 3b.1 (feeding, hunger, escapes), 2026-12-08
Built: free feed bin beside the barn door (green box, height = portions left; 4, +1 per 30 s); the action takes a portion there (carry up to 2, HUD count beside the bait) and gives one at a pen gate or post panel when that pen or post is at half its food or less (otherwise the press fires a net; the action button turns green when a press would feed). Pens and posts holding unicorns: fed 240 s, hungry 60 s (yellow marker), rattling 20 s (red shaking marker, pen fence shakes), then one escapes as a wary wild unicorn (at the gate or post; 56 m from the player toward it when farther; waits if the unicorn pool is full). Feeding or fetching fixes it. The intake never gets hungry. Hungry posts out of view: flashing tan edge ping; minimap dots blink. Play time only (pause and closed game stop the clocks). Module `src/feed.js`, switch `CONFIG.feed.enabled`; save v6 (v5 migrates: everything fed, full bin). Stated assumptions: GDD 14, items 20 to 24; 3b split into 3b.1 to 3b.3 (GDD 12).

Gates, final 3b.1 build (game 0104473):
| Gate | Result |
|---|---|
| Static / hot | PASS, 25 files, 0 fails, 0 warns / PASS, 166 HOT functions |
| Runtime, 4 sizes | PASS 4 of 4 |
| Hunt / barn | PASS 45 of 45 / PASS 48 of 48 (barn check now expects save v6, changed on purpose) |
| Feed logic (new, `node tools/check-feed.cjs dist/index.html`): bin and carry cap, refill, hungry, empty pens never hungry, rattle after 60 s, no escape during the 20 s rattle, escape from the gate wary, empty pen back to fed, escape saves, pen of two loses one, feeding fixes and saves, well-fed pen not fed, top-up at half, net still fires away from bins and pens, intake never hungry, post ping and dot flash, far post escapee 56 m out, fetch and feed fix a post, clock stops in pause, v6 round trip, v5 migration, new run | PASS 34 of 34, twice |
| Minimap | PASS 18 of 18 at laptop and phone landscape |
| Mutation checks (`node tools/mutate.cjs tools/mutations-3b1.json`) | 14 of 14 caught (13 in the full run, the pause one replaced and run alone on the same game code) |
| Bot perf | PASS: hub/yard calls 37, heavy 28 (+1: the feed bin and marker mesh), tris yard 106,772 heavy 103,316; programs 2, 0 new in play; geometries 50 (+1); heap flat. Long frames: 3b.1 one of 2 runs (183 ms, no event before); the 3a.1 build as a control on the same machine also one of 2 (150 ms after chunk loads): not proven to be 3b.1. Software GPU: fps not gated |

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
- Real-GPU Mac runner fps gate: not run (phone meter used instead, above). Needs the repo, a macOS runner and working Actions billing (private repo: Mac minutes cost about 10x).
- Step 0 (owner): open the build with `?perf=1` on the Android, stand in the yard with pens, intake and harvester in view, send the meter line. Real-fps gate for 3a to 3c (rule 23); open, the owner has gone on without it.
- Batch 4 brief (from GDD 12): sustain and crops: Toot Tap (pens and field), horn trim (tap and trim pen modes open), candy crops, plots, wild patches, kettle (hand and worker), workers, away progress (ADR 0002; breeding joins it). Read: this file, GDD 7 (crop list), 8, 12, 14, ADR 0002, 0004. Box-and-shape art only. Likely split into 4a/4b/4c (one scope each); state the split before building. Gates as in 3c; mutation per change; `econ-run.cjs` when yields or prices change (Fuel and Shrapnel sinks arrive here). Save v10.

## Notes for later batches
- Animation (after the loop is approved): rigid parts with one pivot per moving part (sprites already come from parts lists), planted-feet walk with two-bone IK, loopable idle, and the break_apart clip pattern for the harvester's piñata pop (from the turnaround-to-cutaway skill). Not used: its film, CI rendering and GLB LODs.
- klad (feature/pixelart branch) later: `klad check` as an extra craft gate on final sprites, Aseprite/GIF export for the owner's hand edits, hand-pixelled small items (rarity pips, icons). Ship exported PNGs only, credit klad. Build takes about 17 min, so only when such a job is due.

## Open
- Readability: unicorns are boxes in the same candy colours as round gumdrops; the art pass after loop approval fixes it.
- Readability: from above, clamps read as small red bars and thrown bits as tan squares (box placeholders); the art pass fixes it.
- Fresh-player test: owner plays 2b to 3c cold (rule 19). Not yet run on a real phone: 2a to 3c and the minimap (phone perf meter `?perf=1` would show its cost on a real GPU).
- Readability: from above, the harvester reads as a pink box under a blue disc (dome), the mouth as a thin dark line, debris as small coloured squares; the art pass fixes it.
- Phone portrait: the tie bar (2b) sits at the top centre and may touch the HUD rows; not checked by a screenshot this batch.
- Laptop view shows the player about 27 px wide (`CONFIG.camera.viewHeight` 26); owner tweak if wanted.
- Side views (E and W columns) of the goblins and cocolito show slightly more back than a true profile; the approved unicorn uses the same camera setup. Fix only if the owner asks (direction offsets in `plush_unicorn.render_dir`).
- Economy after 3c: 6th pen later than in 3b.3 (36 to 40+ bot minutes); watch at batch 4 tuning.
- Not drawn yet: bounty board (box), trait marks as real icons, foal-ready mark, trait book, upgrade counter prop, goblin and cocolito in the ranch scene, animation.
- Content not yet designed (deferred, GDD 13): other unicorn types (5 per ring), the 25+ trait list (spice variants depend on it), Elder designs, audio details, the bog's toxic fog.
- Not yet checked on a real phone: `art/felt-plush-chibi/plush_lighting_test.html`.
