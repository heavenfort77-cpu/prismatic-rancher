# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-07 (Batch 2a hunt loop built; memory gate decision pending). Read this file and `docs/GDD.md` at session start; open code only where a batch changes it. The owner's rules (Project instructions, rules 1–44 and lessons) apply to every step.

## State
- Design: complete for the prototype and owner-confirmed (GDD v1 plus the catch rules, crop list and upgrade counter, all 2026-12-07).
- Code: Batch 1 (foundation) built 2026-12-07 and pushed to main as af2bc0b; all four local gates pass on that build (see Batch 1 below). Owner gave standing push access to this repo (2026-12-07).
- Playable build: claude.ai artifact "Prismatic Rancher: Guts & Glitter" (slug d808128b-4444-4ecb-b35a-e4aa8cab8670, version 1796624533-0a18 = Batch 2a).
- Art: every sample approved 2026-12-07. Owner copy of all art: `Prismatic-Rancher-all-art-2026-12-07.zip` (sent in chat; also rebuildable from `art/`).
- Real phone, 2026-12-07 13:35 (owner's Android, landscape, bog, medium tier, perf meter): PASS 60fps p95 16.7 worst 17 calls 12 tris 90988 prog 2+0. No GPU ms shown (timer extension not offered on that phone). Taken as Batch 1's frame-rate gate (owner sent the meter line; rule 17 assumption, overrule if the Mac run is wanted).
- Next: owner decides the memory gate window (below), plays 2a cold as the fresh-player test; then Batch 2b (clamps, bait, gas jets and effects, knockdown pips, faint, pickup posts).
- Repo: heavenfort77-cpu/prismatic-rancher (private), branch main. Commit identity: `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`; messages end with the Co-Authored-By and Claude-Session lines. Scan for secrets before every push.
- Private repo: Actions minutes are limited, macOS runners burn them about 10× faster, and Actions need working billing. Check before any CI perf gate.

## Batch 2a (hunt loop), 2026-12-07
Batch 2 split (stated to owner): 2a = first playable loop, 2b = clamps, bait (a CONFIG starting stack until the kettle in batch 4), gas jets and effects, knockdowns, pips, faint, pickup posts. Bloated unicorns and the Toot Tap wait for batch 4.
- New modules: `unicorns.js` (pool 12; wander/idle, notice by noise ring 2 m walk / 9 m run or sight cone 9 m 55 deg; "!" tell 0.5 s; flee capped 1.4x by rarity; big bog type 20%: one net slows, two tangle; tangle window 6 s minus 0.16 s per rarity step, ring shrinks as it runs out; break free = flee + wary 25 s), `trails.js` (360 instanced marks in body colour, one instance uploaded per drop), `nets.js` (6 per trip, 20 m/s, 14 m; catch = spent, miss lands and is picked up), `hunt.js` (one action: fire, or mash when a tangled unicorn is within 2 m; cart capacity 2 trailing the player; barn unloads and refills; invariants), `hud.js` (net pips, cart slots, barn tally, struggle meter + window bar, edge pings with colour, step number and gem shape for off-rainbow).
- Action input: Space/E/F, left click, phone 76 px action button (turns green when tying). Save v2 (nets, cart, delivered); v1 saves migrate.
- Spawns: meadow 5 / bog 6 around the player, 34-46 m away, off rainbow by ring weights (pink rare in meadow; pink and bone-white in bog).

Gates, final 2a build:
| Gate | Result |
|---|---|
| Static | PASS, 14 files, 0 fails |
| Hot code | PASS, 56 HOT functions |
| Runtime, 4 sizes (now also: action fires a net; phone button >= 44 px) | PASS 4 of 4 |
| Hunt logic (`node tools/check-hunt.cjs dist/index.html`): net/tie/cart/deliver/autosave, break free + wary, big type 1 then 2 nets, missed net pick-up, tell then bolt, quiet player unnoticed, v1 and v2 saves, ping pip, spawns, invariants every step, monitor fires on a planted fault | PASS 19 of 19, twice in a row |
| Bot perf, hunting along the bog edge, 10 visits | Counts PASS: calls 18, tris 101,944, programs 2, 0 new in play, chunks 25/25, geometries 38 flat, 0 invariant breaks, 0 long frames. Memory gate FAIL: heap +0.74 MB visit 2 to 10 (limit 0.5) |
Check fixes this batch (checks were wrong, game unchanged): restart state read in the same call as newRun; ping check looks for the spawned unicorn's ping among all shown; steering phases at 1x (the outside bot overshot at 8x); second big-type net waits out the 0.35 s gun cooldown (presses during cooldown are dropped by design).

Memory gate finding (cause named, owner decision pending):
- 24-visit soak (`--heapdiff --visits=24`): performance.memory 4.77 -> 5.43 MB by visit 13, then flat 5.43-5.57 MB through visit 24.
- Heap snapshots after full GC, visit 2 vs 24: retained +0.097 MB total; JS objects +164 B, arrays +52 B, closures 0, strings -6 KB; V8 compiled code +63 KB; Blink native +43 KB (CSS variable data from HUD writes, long-task timing log).
- So no leak in game code; the gate's window (from visit 2) sits inside browser warm-up. Options put to the owner: judge growth after warm-up (visit 12 to 24) plus a retained-JS-object check from snapshots, or keep the current window.

## Batch 1 (foundation), 2026-12-07
Layout: `src/` ES modules (config, materials, world, player, input, save, perf, ui, main), `index.html` shell, `tools/build.mjs` bundles everything (three.js r170 included, MIT notice kept) into one offline `dist/index.html` (519 KB). `CREDITS.md` and an in-game Credits panel. MAP of modules and test hooks at the top of `src/main.js`.
- Scene: orthographic camera straight down (up = -Z), 2 fixed lights, `scene.matrixWorldAutoUpdate = false` (per-frame matrix nodes: player and camera only).
- CONFIG: `src/config.js`, one comment line above every value; all strings in `CONFIG.text` via `t()` (missing key throws, static check fails).
- Loop: fixed 60 Hz logic steps, interpolated drawing, dt clamped 0.05 s, at most 4 steps per frame, frame body in try/catch with an error screen.
- World: 5 x 5 pool of 24 m chunks; ground colours and instanced props rewritten in place, 1 chunk per logic step, nearest first; rings by distance from the barn (meadow < 160, bog < 320, edge beyond, player clamped). Props: lollipop trees and gumdrops (meadow), jelly-bean stalks and toffee mud pools (bog); circle collision from preallocated arrays; barn box collision.
- Controls: WASD/arrows, Shift runs, mouse aims (facing); phone floating twin sticks (left move, push past 85% runs; right aim), 44 px targets, pause button and Esc/P. Released on blur, hide and pause.
- Autosave: entering the barn zone, tab or app hidden, pagehide; versioned key, all storage in try/catch. Play continues the save, New game clears it.
- Tiers: medium default, low steps down after 3 s over 20 ms; pixel ratio 1.25 / 1.0; `?tier=` locks it. Context lost pauses; restored re-warms.
- Perf: Perf meter button on the title or `?perf=1`: one PASS/FAIL line (fps, p95, worst, calls, triangles, programs + new in play, GPU ms where EXT_disjoint_timer_query_webgl2 exists, tier). Long-frame log (>100 ms) with events from the 200 ms before. Meter fps gate 57 on vsync devices (a 60 Hz screen reads 59.x); the runner gate stays 60.
- Warm-up under the loading card: compile, plus one wide-camera render so every pooled chunk buffer uploads there. Cause found by the bot: chunk buffers uploaded on first visible frame in play (geometries 19 -> 31) / removed by: wide warm-up render / proof: geometries 32 at hub and every heavy visit (bot run 2).

Gates (run from the project folder; Chrome at /usr/bin/google-chrome):
| Gate | Command | Result 2026-12-07, final build |
|---|---|---|
| Static (syntax, undefined calls, 60-line functions, nesting 4, rule 20 comments, materials only in materials.js, text keys) | `node tools/check-static.cjs src/*.js` | PASS, 9 files, 0 fails, 0 warns |
| Hot code (26 `// HOT` functions: no allocation, closures, strings, traversals, DOM writes) | `node tools/check-hot.cjs src/*.js` | PASS, 2 marked HOT-OK with reasons |
| Runtime, 4 sizes (phone portrait/landscape with touch stick, laptop, ultrawide), move, mouse aim, barn autosave, 2 restarts, context lost and restored, no errors, no network, no h-scroll | `node tools/check-runtime.cjs dist/index.html out/runtime` | PASS 4 of 4 |
| Bot perf, laptop size, medium tier: hub, then meadow/bog boundary run x3 visits, settle 6 s + 20 s game time | `node tools/bot-perf.cjs dist/index.html` (`--gpu` on a Mac runner) | PASS on counts: calls 12, tris 90,988, programs 2, 0 new in play, chunks 25/25 queued 0, geometries 32 flat, heap +0.18 MB over 3 visits after GC (limit 0.5), 0 long frames. Software GPU: fps not valid, not gated |
Both checks were mutation-tested: 8 planted faults, 8 caught.

## Where things live
- `docs/GDD.md`: the design (sections 1–14; 5 = hunting and catching, 7 = barn and crop list, 12 = batch plan, 13 = deferred, 14 = assumptions).
- claude.ai Project "prism unicorn", folder `prismatic-poacher/`: `GLOSSARY.md` (all terms), `docs/tone-brief.md` (voice, locked guardrails and lines), `docs/adr/0001`–`0005` (titles use the old name), copies of `GDD.md` and `HANDOFF.md`.
- `art/`: every art source, output and test (inventory below).

## Art inventory (all approved 2026-12-07)
All scripts need only Python 3, numpy and Pillow. Run with `python3 -I`. Each prints pass/fail lines as N of N.

| Asset | Script | Run | Output | Checks |
|---|---|---|---|---|
| Felt plush unicorn, 10° pitch, 8 dirs | `art/felt-plush-chibi/plush_unicorn.py` | `python3 -I plush_unicorn.py out` | `out/atlas_{baked,normal,matfix}.png`, `ramps.json`, 8-dir and lighting sheets | 6 gates × 8 dirs |
| Rancher (player), 8 dirs | `art/chibi-folk/chibi_human.py` | `python3 -I chibi_human.py out` | `chibi-folk/out/atlas_*.png` | 6 × 8 |
| Goblin janitor T1–T4, 8 dirs | `art/chibi-folk/chibi_goblin.py` | `python3 -I chibi_goblin.py goblin_out` (SE sheet); `--8dir` for atlases | `goblin_out/goblin_t{1-4}_atlas_*.png`, `goblin_tiers_8dir_3x.png` | 160 of 160 |
| Cocolito shopkeeper, 8 dirs | `art/chibi-folk/chibi_cocolito.py` | `python3 -I chibi_cocolito.py cocolito_out` (SE); `--8dir` | `cocolito_out/cocolito_atlas_*.png`, `cocolito_8dir_3x.png` | 48 of 48 |
| Meadow and ranch scenes (candy land, barn, pen, Toot Tap tank, kettle, plots, crops, conveyor, harvester) | `art/scenes/scenes_round2.py` | `python3 -I scenes_round2.py out` | `scenes/out/meadow_3x.png`, `ranch_3x.png`, rarity strip | 6 of 6 |
| Candy land round 1 and references | `art/candy-land/` | — | `round1/`, `References.md` | — |
| Pitch and "off look" tests | `art/view_angle_test.py`, `art/upright_test.py`, `art/diag_offlook.py` | — | PNGs beside them | — |
| Palette-ramp lighting page | `art/felt-plush-chibi/build_page.py`, `test_page.py` | needs three@0.170.0 and Playwright (not in repo) | `plush_lighting_test.html` | not yet run on a real phone |

Atlas format: 64 px frames, 8 directions in order E, SE, S, SW, W, NW, N, NE; feet on row 55. Normal map in RGB. Material map: R = material index × 36, G = 255 fixed (outline, seam, details), G = 128 stitch.
Earlier rounds kept beside each asset: `round5_approved_28deg/`, `round2_28deg/`, `scenes/round2a/`, `scenes/round2b/`, `cocolito_out/round1/`, `chibi_goblin_before_r2.py`.

## Owner decisions (dated)
- 2026-12-07: catching settled (GDD 5): noise-and-sight awareness; net tangle window (rare escapes sooner, big types take 2 nets; limited nets, misses recoverable); clamps on trails or by herding (rares dodge unbaited ones); bait dropped or thrown (one item); tap-mash tie with a struggle meter, mash only (no hold option, owner chose this after the phone concern was raised); gas jet possible during the tie (0.4 s tell); break free = wary; bloated unicorns need the Toot Tap before a net.
- 2026-12-07: crop list confirmed (GDD 7), including non-bait crops and Popping Corn.
- 2026-12-07: upgrades bought at a barn counter run by a cocolito (Company notice voice); cocolito design approved, 8 dirs.
- 2026-12-07: approved: unicorn and rancher at 10° pitch, meadow and ranch scenes, carnival harvester with tunnel-mouth intake and strip curtains, conveyor with riders between rails, Toot Tap tank and hoses, goblin janitor tiers T1 Sweeper, T2 Mopper, T3 Scrubber, T4 Disposer (menace rises per tier; candy stains only).
- 2026-12-07: sprite pitch 10° (was 28°): ground straight down, figures upright.
- 2026-12-07: candy land of glossy real candy, ring names in both forms, rare quietly wrong details.
- 2026-12-07: everything in GDD v1, incl. section 12 (prototype = all settled systems, in batches) and 14 (assumptions); rings world layout; this repo; title Prismatic Rancher.

## Next
- Real-GPU Mac runner fps gate: not run (phone meter used instead, above). Needs the repo, a macOS runner and working Actions billing (private repo: Mac minutes cost about 10x).
- Then batch 2 (hunt, the first playable loop), using the catch rules in GDD 5. Its first round: a fresh-player check and a longer memory soak.

## Notes for later batches
- Animation (after the loop is approved): rigid parts with one pivot per moving part (sprites already come from parts lists), planted-feet walk with two-bone IK, loopable idle, and the break_apart clip pattern for the harvester's piñata pop (from the turnaround-to-cutaway skill). Not used: its film, CI rendering and GLB LODs.
- klad (feature/pixelart branch) later: `klad check` as an extra craft gate on final sprites, Aseprite/GIF export for the owner's hand edits, hand-pixelled small items (rarity pips, icons). Ship exported PNGs only, credit klad. Build takes about 17 min, so only when such a job is due.

## Open
- Memory gate window: owner decision pending (Batch 2a section).
- Readability: unicorns are boxes in the same candy colours as round gumdrops; the art pass after loop approval fixes it.
- Fresh-player test: owner plays 2a cold (rule 19).
- Laptop view shows the player about 27 px wide (`CONFIG.camera.viewHeight` 26); owner tweak if wanted.
- Side views (E and W columns) of the goblins and cocolito show slightly more back than a true profile; the approved unicorn uses the same camera setup. Fix only if the owner asks (direction offsets in `plush_unicorn.render_dir`).
- Not drawn yet: bounty board, trait book, upgrade counter prop, goblin and cocolito in the ranch scene, animation.
- Content not yet designed (deferred, GDD 13): other unicorn types (5 per ring), the 25+ trait list (spice variants depend on it), Elder designs, audio details, the bog's toxic fog.
- Not yet checked on a real phone: `art/felt-plush-chibi/plush_lighting_test.html`.
