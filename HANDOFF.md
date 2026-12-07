# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-07 (Batch 2b built, all gates pass; batch 3 decisions and the racecourse design recorded; batch 3a starts in a new session). Read this file and `docs/GDD.md` at session start; open code only where a batch changes it. The owner's rules (Project instructions, rules 1–44 and lessons) apply to every step.

## State
- Design: complete for the prototype and owner-confirmed (GDD v1 plus the catch rules, crop list and upgrade counter, all 2026-12-07).
- Code: Batch 2b pushed to main 2026-12-07 (game b73c1e0, checks ba9d15f); all five local gates pass. Batch 1 at af2bc0b, 2a at da9a340. Owner gave standing push access to this repo (2026-12-07).
- Playable build: claude.ai artifact "Prismatic Rancher: Guts & Glitter" (slug d808128b-4444-4ecb-b35a-e4aa8cab8670, version 1796637272-b48c = Batch 2b at b73c1e0, all gates pass).
- Art: every sample approved 2026-12-07. Owner copy of all art: `Prismatic-Rancher-all-art-2026-12-07.zip` (sent in chat; also rebuildable from `art/`).
- Real phone, 2026-12-07 13:35 (owner's Android, landscape, bog, medium tier, perf meter): PASS 60fps p95 16.7 worst 17 calls 12 tris 90988 prog 2+0. No GPU ms shown (timer extension not offered on that phone). Taken as Batch 1's frame-rate gate (owner sent the meter line; rule 17 assumption, overrule if the Mac run is wanted).
- Next: batch 3a in a new session (owner, 2026-12-07); brief below under `## Next`. Owner's cold play of 2b is still open (rule 19).
- Repo: heavenfort77-cpu/prismatic-rancher (private), branch main. Commit identity: `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`; messages end with the Co-Authored-By and Claude-Session lines. Scan for secrets before every push.
- Private repo: Actions minutes are limited, macOS runners burn them about 10× faster, and Actions need working billing. Check before any CI perf gate.

## Batch 2b (catch tools and gas), 2026-12-07
Built: clamps, bait (CONFIG starting stack), gas jets with tells and three effects, knockdown pips and faint, pickup posts, reverse-gas setting. New modules `clamps.js`, `bait.js`, `gas.js`, `posts.js`; unicorn states SEEK and EAT; save v3 (pips, bait; v1 and v2 migrate); settings key apart from the save.
- Controls: Q clamp, R throw bait, G drop bait; phone: three 52 px buttons beside the action button (no overlaps, checked at 2 phone sizes). Tie bar moves to top centre on touch screens.
- Assumptions stated to the owner 2026-12-07 (overrule any): clamp holds any size; dodge from rarity step 6 and when wary unless a dropped portion lies within 2 m; 3 clamps, 4 bait, refilled or recalled at the barn (bait restock is a placeholder for the kettle); jet only while the player is in tie reach, target locked, 0.6 s tell, 1.5 m radius (walking covers 2.5 m in the tell); launch drops the newest catch only (it bolts wary); posts refill nets and pips only, 3 fixed posts, unlocked from the start (switch `CONFIG.posts.enabled`); placed clamps return to hand on load.
- Tells are not colour alone: ring = true hit area, centre shape floats above the target (launch triangle, smear round, reverse square).

Gates, final 2b build:
| Gate | Result |
|---|---|
| Static | PASS, 19 files, 0 fails (ratchet: 0 before, 0 after) |
| Hot code | PASS, 98 HOT functions |
| Runtime, 4 sizes (now also: Q/G or the clamp and drop buttons work; every phone button >= 44 px; no button overlaps) | PASS 4 of 4 |
| Hunt logic (`node tools/check-hunt.cjs dist/index.html`): 2a's 19 plus clamp hold/tie/pick-up, rare and wary dodge, baited clamp holds, herding into a clamp, drop bait eat/ignore-if-wary/head-down/runs out, throw splits and 3 s eat, smear, reverse, dodge, launch drops the newest catch, faint, reverse setting, post refill, barn restock and recall, new run clears tools, v3 save | PASS 45 of 45, twice in a row |
| Mutation checks (the checks catch planted bugs): wary eats bait, no dodge, 0.2 s tell, eating still sees, clamp pick-up double-counted | each caught (5 of 5) |
| Bot perf (in-page bot also sets clamps, throws and drops bait every 2.5 s), 10 visits | PASS: calls 27 (hub 34), tris 103,196, programs 2, 0 new in play, geometries 46 flat, heap +0.14 MB visit 2 to 10 (limit 0.5), 0 long frames. Software GPU: fps not gated |
Check fixes this batch (game unchanged): violations are collected before each new run (they were cleared per run, so earlier tests' breaks were lost); the planted fault is set away from the barn and posts (refills repaired it); the post test aims inside the refill radius; the tools runtime check starts away from the barn (the barn restocks at once).
Game fix found by screenshots: the tell's centre shape was hidden under the player box (now floats at 2.6 m); posts were near invisible from above (pad shows the refill radius); phone tie bar covered the player (moved to the top).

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
- Batch 2 is done (2a, 2b). Owner said continue (2026-12-07): batch 3 goes ahead, 3a first, in a new session.
- Batch 3a brief (for the new session). Goal: pens, delivery into pens, the harvester with pop tap and debris, resources. Read: this file, GDD sections 7, 8 and 12 (batch 3 decisions), ADR 0004 (Project), the ranch scene layout (`art/scenes/out/ranch_3x.png`: barn, pen beside it, harvester with a raised conveyor, kettle, plots, all outdoors in the seamless world). Box-and-shape art only. Not to reopen: everything under Owner decisions; ADR 0004 (steaks only from a harvest). Open choices the 3a builder states as assumptions in one line each: starting pen count, how a pen unicorn is sent to the harvester, pop-tap window, yields per rarity step, debris count and slowdown, what happens to a catch when pens are full. Gates as in 2b, plus new hunt-style checks for pens and harvester; bot perf with the barn yard in view.

## Notes for later batches
- Animation (after the loop is approved): rigid parts with one pivot per moving part (sprites already come from parts lists), planted-feet walk with two-bone IK, loopable idle, and the break_apart clip pattern for the harvester's piñata pop (from the turnaround-to-cutaway skill). Not used: its film, CI rendering and GLB LODs.
- klad (feature/pixelart branch) later: `klad check` as an extra craft gate on final sprites, Aseprite/GIF export for the owner's hand edits, hand-pixelled small items (rarity pips, icons). Ship exported PNGs only, credit klad. Build takes about 17 min, so only when such a job is due.

## Open
- Readability: unicorns are boxes in the same candy colours as round gumdrops; the art pass after loop approval fixes it.
- Readability: from above, clamps read as small red bars and thrown bits as tan squares (box placeholders); the art pass fixes it.
- Fresh-player test: owner plays 2b cold (rule 19). Not yet run on a real phone: 2a and 2b.
- Pickup posts in 2b only refill nets and pips. GDD 3 and the GLOSSARY also say a post collects captured unicorns and sends them to the barn; that was not built and my 2b assumption contradicted it. Owner to choose: add the send in 3a (it delivers into pens) or later with workers (GDD 7: workers fetch from posts).
- Laptop view shows the player about 27 px wide (`CONFIG.camera.viewHeight` 26); owner tweak if wanted.
- Side views (E and W columns) of the goblins and cocolito show slightly more back than a true profile; the approved unicorn uses the same camera setup. Fix only if the owner asks (direction offsets in `plush_unicorn.render_dir`).
- Not drawn yet: bounty board, trait book, upgrade counter prop, goblin and cocolito in the ranch scene, animation.
- Content not yet designed (deferred, GDD 13): other unicorn types (5 per ring), the 25+ trait list (spice variants depend on it), Elder designs, audio details, the bog's toxic fog.
- Not yet checked on a real phone: `art/felt-plush-chibi/plush_lighting_test.html`.
