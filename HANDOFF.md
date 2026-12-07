# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-08 01:45 (batch 3b.1 built, all local gates pass; phone perf line still open; next: 3b.2). Read this file and `docs/GDD.md` at session start; open code only where a batch changes it. The owner's rules (Project instructions, rules 1–44 and lessons) apply to every step.

## State
- Design: complete for the prototype and owner-confirmed (GDD v1 plus the catch rules, crop list and upgrade counter, all 2026-12-07).
- Code: Batch 3b.1 pushed to main 2026-12-08 (game 0104473, checks 81ceab0). Batch 3a.1 at fcf42c2 (backup point 77da902 before it).
- Playable build: claude.ai artifact "Prismatic Rancher: Guts & Glitter" (slug d808128b-4444-4ecb-b35a-e4aa8cab8670), version 1796662655-aec9 = Batch 3b.1 at 0104473.
- Art: every sample approved 2026-12-07. Owner copy of all art: `Prismatic-Rancher-all-art-2026-12-07.zip` (sent in chat; also rebuildable from `art/`).
- Real phone, 2026-12-07 13:35 (owner's Android, landscape, bog, medium tier, perf meter): PASS 60fps p95 16.7 worst 17 calls 12 tris 90988 prog 2+0. No GPU ms shown (timer extension not offered on that phone). Taken as Batch 1's frame-rate gate (owner sent the meter line; rule 17 assumption, overrule if the Mac run is wanted).
- Next: 3b.2 (brief under `## Next`). Still open: the owner's `?perf=1` phone meter line from the yard (owner said "go on" and "go" without it, 2026-12-07 22:23 and 2026-12-08 00:14; it now gates 3a.1 and 3b.1 too), and the owner's cold play of 2b to 3b.1 (rule 19).
- Repo: heavenfort77-cpu/prismatic-rancher (private), branch main. Commit identity: `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`; messages end with the Co-Authored-By and Claude-Session lines. Scan for secrets before every push.
- Private repo: Actions minutes are limited, macOS runners burn them about 10× faster, and Actions need working billing. Check before any CI perf gate.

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

## Batch 3a.1 (3a rework from the owner grill), 2026-12-07
Built: debris is the pay (each piece carries one resource, coloured blue Fuel / pink Steaks / grey Shrapnel, banks on pickup; pieces past the 30 pool bank at once; one save when the floor is clean, not per piece); 4 pens at the start (max 6, the row extends east); the intake: catches that fit no pen wait beside the conveyor start (2 slots) and pop only when sent from the intake panel; pickup posts hold 2 caught unicorns each (post panel: Fetch or Drop per slot, keys 1 and 2); minimap posts (tan squares, rim when out of range) with a dot per held unicorn; pens-full icon (red fence badge) on the cart counter replaces the text; props 14 m and spawns 24 m from the barn centre, props on the yard skipped, spawns inside it pushed out; save v5 (v1 to v4 migrate: v4 pens become 4, v4 debris carries no pay). Action gating was already right in 3a (pop tap only while the bar sweeps and in reach); now proven by a check. Perf meter now names send, mouth, pop, fetch and drop-off events.
- Stated assumptions (GDD 14, items 16 to 19; overrule any): intake holds 2; post panel Fetch/Drop; debris split rule and colours; icon look; up to 6 pens.
- Cause found by the long-frame log: cause: a save per collected debris piece (`bankResource` set the save flag; long frames 133, 133, 233 ms in 3 runs vs 0 in 2 control runs of the 3a build on the same machine) / removed by: bank without a save, one save when the floor is clean / proof: bot perf after the fix, 0 long frames.

Gates, final 3a.1 build (game fcf42c2; the page-meta commit 3e7007d changes one meta tag):
| Gate | Result |
|---|---|
| Static / hot | PASS, 24 files, 0 fails, 0 warns / PASS, 150 HOT functions |
| Runtime, 4 sizes (on 3e7007d, the published build) | PASS 4 of 4 |
| Hunt logic | PASS 45 of 45 |
| Barn logic (now also: 4 pens, intake wait and send, pens-full icon wordless on the cart counter, pay rides on debris and banks on pickup, overflow past the pool banks at once, clean-floor save, action fires a net in reach while riding, post drop/fetch/cart full/save/reload, v5 round trip, v4 and v3 migration, prop and spawn clearance, new run clears intake and posts) | PASS 48 of 48, three runs |
| Minimap (now also: 3 posts to scale or on the rim, held-count dots, redraw on a drop-off while standing still) | PASS 18 of 18 at laptop and phone landscape |
| Mutation checks (`node tools/mutate.cjs tools/mutations-3a1.json`) | 20 of 20 caught: pays nothing on pickup, overflow lost, banked at the pop, tap eats the action while riding, 2 starting pens, no intake overflow, intake pops unsent, icon has words, post refuses drop, post not saved, fetch ignores cart room, props at 30 m, props on the yard, spawn not pushed out, v4 save dropped, debris pay not saved, no post dots, no redraw on post change, no posts on the map, no save when the floor is clean |
| Bot perf: hub, yard x3, heavy x10 | PASS: hub calls 38 tris 107,480; yard calls 36 tris 106,652; heavy calls 27 tris 103,196 (same calls as 3a; +888 tris = 2 intake instances); programs 2, 0 new in play; geometries 49; heap -0.02 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
| Layout screenshot, phone landscape (`out/shot-post-phone.png`, local): post panel at left under the HUD, pens-full icon beside the cart slots, minimap and buttons clear | checked once |

## Batch 3a (pens, delivery, harvester, resources), 2026-12-07
Built: 2 pens east of the barn (room for 4), delivery into pens, pen panel (mode switch: Breed on, Tap and Trim locked; Harvest per slot), raised conveyor, pop tap, piñata burst into the three resources, debris pool with magnet pickup and conveyor slowdown, resource HUD, "Pens full" note. New modules `src/yard.js` (layout, collision), `src/ranch.js` (pens, resources), `src/harvester.js` (conveyor, pop, debris), `src/ranchhud.js`; save v4 (v1 to v3 migrate); new switch `CONFIG.harvester.enabled`.
- Controls: stand at a pen gate and the panel opens on the left; tap or click Harvest, or keys 1 and 2. The pop tap is the action input (Space/E/F, click, action button) within 12.5 m of the harvester; the action button turns yellow there.
- Assumptions stated to the owner 2026-12-07 (overrule any): 2 pens at the start; a catch that doesn't fit stays in the cart (HUD "Pens full"); one unicorn on the conveyor at a time; the pop-tap bar sweeps once in 1.2 s, sweet zone 0.6 to 0.8 (0.24 s), hit x1.5; the first harvest ever waits for a tap, later ones pop plain after one sweep; yields per rarity step s: Fuel 2+s, Steaks 4+2s, Shrapnel 1+ceil(s/2), big x2; debris 6+s pieces (+4 big), pool 30, magnet 2.5 m, conveyor x(1 - 0.06 per piece), floor 0.3, debris gives nothing; posts still only refill (sending from posts waits for workers); props kept 30 m and spawns 32 m clear of the barn (were 14 and 24). Pop reach went from the 9 m first stated to 12.5 m so the tap works from both pen gates. Settled by the owner grill 2026-12-07 22:00 (Owner decisions); the changes are batch 3a.1.
- A saved rider starts again at the conveyor start; saved debris lands again at random spots in the spill area.

Gates, final 3a build:
| Gate | Result |
|---|---|
| Static | PASS, 23 files, 0 fails, 0 warns (ratchet: 0 before, 0 after) |
| Hot code | PASS, 126 HOT functions |
| Runtime, 4 sizes (now also: pen panel opens at the gate, fits the screen, buttons >= 44 px on touch, no overlap with other buttons, Harvest sends) | PASS 4 of 4 |
| Hunt logic (`node tools/check-hunt.cjs dist/index.html`) | PASS 45 of 45 (barn delivery now goes into pens) |
| Barn logic (new, `node tools/check-barn.cjs dist/index.html`): delivery into pens, pens full, panel and key send, busy refused, net out of reach, first harvest waits, pop-tap button, zone bonus yield, HUD counts, debris count and slowdown, plain auto pop, collect all debris, clean vs slowed ride time, plain yield outside the zone, v4 save round trip, v3 migration, locked modes, panel tap sends, pen and harvester collision, new run clears, ranch invariants, monitor fires | PASS 29 of 29, twice in a row |
| Mutation checks (planted faults): full pens drop the catch, first harvest doesn't wait, debris doesn't slow, bonus outside the zone, no magnet, saved rider lost, locked mode accepted | each caught (7 of 7) |
| Bot perf: hub, new yard phase x3 (in-page bot walks the yard, keeps pens filled, sends, taps in the zone, collects debris), heavy x10 | PASS: hub calls 38 tris 106,592; yard calls 36 tris 105,764, 3 pops per visit, geometries 49 flat; heavy calls 27 tris 103,196; programs 2, 0 new in play; heap -0.02 MB visit 2 to 10; 0 long frames. Software GPU: fps not gated |
Game fixes found by the checks: conveyor speed was set before a pop's debris landed (now set wherever the debris count changes); a saved rider was not counted as penned on load. Layout fixes from screenshots: the pen panel moved from the screen centre (it covered the player on phone landscape) to the left under the HUD; the phone pop bar moved below the HUD.

## Minimap (owner request), 2026-12-07
Built: round minimap under the pause button (120 px touch, 160 px mouse), north up like the camera, player at the centre, 60 m radius. Shows the ranch to scale (barn, owned pens, harvester), placed clamps (red arch; a dot when holding), landed nets (white ring), tangled unicorns (green dot), the player (blue arrow). Out of range things sit on the rim in their direction; the ranch becomes a yellow house on the rim. Redraws at most 10 times a second, only on a change. Module `src/minimap.js`; switch `CONFIG.minimap.enabled`.
- Assumptions (overrule any): no tap or zoom on the map; posts and wild unicorns are not shown; range 60 m.
| Gate | Result |
|---|---|
| Static / hot | PASS, 24 files, 0 fails, 0 warns / PASS, 137 HOT functions |
| Minimap check (new, `node tools/check-minimap.cjs dist/index.html [phone]`): size and range, player centre, ranch to scale, ranch on the rim west and south-east, clamp in place and on the rim, held clamp with its unicorn, landed net at 14 m and gone after pickup, no redraws when idle, at most 10 per second when running | PASS 14 of 14 at laptop and at phone landscape |
| Mutation checks: flipped north-south, clamps not drawn, redraw every frame, nets not drawn, no rim | each caught (5 of 5) |
| Runtime, 4 sizes (now also: minimap on screen, clear of every button and the pen panel) | PASS 4 of 4 |
| Hunt / barn logic | PASS 45 of 45 / PASS 29 of 29 |
| Bot perf | PASS: calls and triangles unchanged (heavy 27 / 103,196), geometries 49, 0 new programs, heap -0.05 MB, 0 long frames. Software fps 26 to 39; the 3a build measured as a control on the same machine right after gave 29 to 34, so the spread is the machine, not proven to be the map. Not gated |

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
- Step 0 (owner): open the build with `?perf=1` on the Android, stand in the yard with pens, intake and harvester in view (ideally with debris down), send the meter line. Real-fps gate for 3a and 3a.1 (rule 23); 3b waits on it unless the owner says otherwise.
- Batch 3a.1: built 2026-12-07, see its section.
- Batch 3b.1: built 2026-12-08, see its section.
- Batch 3b.2 brief: upgrade counter in the barn (cocolito box placeholder, Company notice voice from the tone brief; items with prices in the three resources): waders first (gear: Horn-Shrapnel line, GDD 8), more pens (Sparkle-Steaks, GDD 14 item 7; extend the row east up to 6), conveyor capacity (Fuel line: 2 riders at once). Toffee mud pools in the bog slow the player to a crawl without waders. Read: this file, GDD 4, 7, 8, 12, the tone brief. Box-and-shape art only. Not to reopen: Owner decisions; ADR 0004. Gates as in 3b.1, plus a counter check (buy, refuse when short, saved, spend makes the "resources never go down" invariant change to a ledger), mud check (slow, waders fix), conveyor capacity; mutation per change; save v7.
- Batch 3b.3 brief: bounty board (resources for wild catches with set colours or traits), yields and counter prices tuned by bot runs. Read GDD 5, 8.

## Notes for later batches
- Animation (after the loop is approved): rigid parts with one pivot per moving part (sprites already come from parts lists), planted-feet walk with two-bone IK, loopable idle, and the break_apart clip pattern for the harvester's piñata pop (from the turnaround-to-cutaway skill). Not used: its film, CI rendering and GLB LODs.
- klad (feature/pixelart branch) later: `klad check` as an extra craft gate on final sprites, Aseprite/GIF export for the owner's hand edits, hand-pixelled small items (rarity pips, icons). Ship exported PNGs only, credit klad. Build takes about 17 min, so only when such a job is due.

## Open
- Readability: unicorns are boxes in the same candy colours as round gumdrops; the art pass after loop approval fixes it.
- Readability: from above, clamps read as small red bars and thrown bits as tan squares (box placeholders); the art pass fixes it.
- Fresh-player test: owner plays 2b and 3a cold (rule 19). Not yet run on a real phone: 2a, 2b, 3a, 3a.1 and the minimap (phone perf meter `?perf=1` would show its cost on a real GPU).
- Readability: from above, the harvester reads as a pink box under a blue disc (dome), the mouth as a thin dark line, debris as small coloured squares; the art pass fixes it.
- Phone portrait: the tie bar (2b) sits at the top centre and may touch the HUD rows; not checked by a screenshot this batch.
- Laptop view shows the player about 27 px wide (`CONFIG.camera.viewHeight` 26); owner tweak if wanted.
- Side views (E and W columns) of the goblins and cocolito show slightly more back than a true profile; the approved unicorn uses the same camera setup. Fix only if the owner asks (direction offsets in `plush_unicorn.render_dir`).
- Not drawn yet: bounty board, trait book, upgrade counter prop, goblin and cocolito in the ranch scene, animation.
- Content not yet designed (deferred, GDD 13): other unicorn types (5 per ring), the 25+ trait list (spice variants depend on it), Elder designs, audio details, the bog's toxic fog.
- Not yet checked on a real phone: `art/felt-plush-chibi/plush_lighting_test.html`.
