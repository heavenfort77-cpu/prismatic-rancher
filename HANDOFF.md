# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-07 (end of design and art session). Read this file and `docs/GDD.md` at session start; open code only where a batch changes it. The owner's rules (Project instructions, rules 1–44 and lessons) apply to every step.

## State
- Design: complete for the prototype and owner-confirmed (GDD v1 plus the catch rules, crop list and upgrade counter, all 2026-12-07). No game code yet.
- Art: every sample approved 2026-12-07. Owner copy of all art: `Prismatic-Rancher-all-art-2026-12-07.zip` (sent in chat; also rebuildable from `art/`).
- Next: Batch 1 (foundation), only when the owner says go.
- Repo: heavenfort77-cpu/prismatic-rancher (private), branch main. Commit identity: `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`; messages end with the Co-Authored-By and Claude-Session lines. Scan for secrets before every push.
- Private repo: Actions minutes are limited, macOS runners burn them about 10× faster, and Actions need working billing. Check before any CI perf gate.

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
- Batch 1 (foundation), GDD section 12, when the owner says go: three.js scene with orthographic camera, CONFIG block (comment above each value), fixed-step loop with interpolated drawing, seamless chunk streaming for the meadow and bog rings, movement and controls (WASD and mouse; phone twin sticks, 44 px targets), autosave in try/catch, and from batch 1 the perf gates (static per-frame check plus a real-play bot test in the heaviest scene, default tier medium). Box-and-shape art except where a sprite proves something.
- Then batch 2 (hunt, the first playable loop), using the catch rules in GDD 5.

## Notes for later batches
- Animation (after the loop is approved): rigid parts with one pivot per moving part (sprites already come from parts lists), planted-feet walk with two-bone IK, loopable idle, and the break_apart clip pattern for the harvester's piñata pop (from the turnaround-to-cutaway skill). Not used: its film, CI rendering and GLB LODs.
- klad (feature/pixelart branch) later: `klad check` as an extra craft gate on final sprites, Aseprite/GIF export for the owner's hand edits, hand-pixelled small items (rarity pips, icons). Ship exported PNGs only, credit klad. Build takes about 17 min, so only when such a job is due.

## Open
- Side views (E and W columns) of the goblins and cocolito show slightly more back than a true profile; the approved unicorn uses the same camera setup. Fix only if the owner asks (direction offsets in `plush_unicorn.render_dir`).
- Not drawn yet: bounty board, trait book, upgrade counter prop, goblin and cocolito in the ranch scene, animation.
- Content not yet designed (deferred, GDD 13): other unicorn types (5 per ring), the 25+ trait list (spice variants depend on it), Elder designs, audio details, the bog's toxic fog.
- Not yet checked on a real phone: `art/felt-plush-chibi/plush_lighting_test.html`.
