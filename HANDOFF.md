# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-10 15:40 (Brunei). Read this file first; nothing else is needed to start. The master GDD is `docs/GDD.md` in the repo (v1.41; the Project's copy is older): open only the items named here. Older handoffs: `docs/tracking/archive/` (the last one, `HANDOFF-2026-12-10b.md`, holds the long Open list and batch tables). The owner's rules (Project instructions) apply to every step; he is on a phone: short factual replies, no deadlines, no apologies.

## Where the job is
- **R1, the race office (GDD 14 items 356 to 360), on branch `race-office`, not on main:** built and checked; the building's look and the clerk's lines wait for the owner's yes, then merge to main. Save format v28.
- **R2, bots and controls (GDD 14 items 361 to 364), on the same branch:** 24 playthrough bots and a 510-check controls test; four faults found and fixed (missed nets never given back, stuck walk keys, New game erasing a ranch in one press, unicorns inside cavern walls).
- **R3, the three sticking points and more probing (GDD 14 items 365 to 369), on the same branch:** tie, gear prices and meadow gas changed and measured; small-phone panels, money at the office and per-frame uploads fixed. Waiting on the owner: merge to main, and how the Mac speed test measures (item 369).
- **In the game on main (commit 7668fc0), not published:** W1 the walk (GDD 14 item 353), W2 the worn trait marks and icons (354), M1 the owner's ten music tracks (355). Owner approved at 10:47 ("use it. and approval"); taken as a yes to W1, W2, the yard pieces and the clean HUD.
- **Publishing is blocked by speed only.** Run 10: 6 of 6 Linux jobs pass; the Mac job has 2 FAIL lines (see Performance). That is the next job: cause first, no look changed without asking.
- Waiting from the owner: music for the title, the credits and the quiet beat (prompts 1, 12, 13 in `docs/music-prompts.md`); the music generator's name and that its plan allows commercial use (CREDITS.md row).

## How the walk, marks and music work
- `src/gait.js`: `gaitStep` gives 0 standing or 1 to 4 from ground covered; `dress(matrix, step, gene)` puts the step and the trait bits in the matrix's spare row (elements 3 and 7), read by the sprite shader. Single meshes (rancher, goblin, troll, orc) set `matrixWorld.elements[3]` after the update.
- Sheets three and four: `src/atlas_walk.js`, written by `art/pack_walk.py` (sheets one and two are never touched by it). Redraw first: `art/walk/walk_unicorn.py`, `walk_unicorn.py big`, `walk_cast.py`, `marks_unicorn.py`, `marks_unicorn.py big` (about 12 minutes in all; their `out/` is not in git).
- A card has no spare vertex attribute (the limit is 16): new per-sprite data goes in the shader's tables (`STEP`, `MARK` in `src/sprites.js`).
- Music: `src/music.js` (two players), `src/score.js` (which track). Files in `dist/music`, 22 MB; publish them beside `index.html` as `music/<name>.mp3`.

## Start here
1. Repo `heavenfort77-cpu/prismatic-rancher`, PUBLIC since 2026-12-10, branch main (no backups, secrets or emails in it). Push access goes through only if the owner's current message contains exactly: `attach heavenfort77-cpu/prismatic-rancher with push access`. If refused, ask once in one line for that sentence. Then clone depth 1, `npm ci`, `npm run build` (writes `dist/index.html`).
2. Commits: identity `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`; game and checks apart; scan the diff for secrets; push with `git -c push.negotiate=true push origin main`.
3. Art scripts need only Python 3 with numpy and Pillow; run each with `python3 -I` from its own folder.

## State
- Live: artifact slug d808128b-4444-4ecb-b35a-e4aa8cab8670, version 1796859147-c376 = 6a.2 (boxes). **On main and not published:** 6b (race meets and betting), G1 to G3 (every box and line is a sprite), H1 (the clean HUD), W1, W2, M1.
- Not published because the Mac fps job fails. See Performance.
- Approved by the owner: the Elder, troll, orc, Four Horsemen and Headless riders, racecourse, 28 crops, grim player and goblins (08:59). The walk, marks, yard pieces and clean HUD (10:47).
- Panel mode (owner 2026-12-09): the studio panel settles open questions and records them in GDD 14 (next item 370); looks still go to the owner as samples. Save format v28 on `race-office`, v27 on main (`tools/expect.cjs`).
- Publishing, once allowed: list_files on the artifact, then `dist/index.html` as index.html with the live version as base.
- Tone rule (GDD 14 item 345): unicorns bright, everyone who works there grim; `art/style.py` measures it.

## How the art works
- `src/sprites.js`: one ShaderMaterial, two 1024 sheets (`src/atlas.js`, written by `art/pack_sprites.py`, never edited by hand). A card takes the matrix its box had; the shader reads the heading from it and shows one of eight columns (E, SE, S, SW, W, NW, N, NE). 24 art pixels to a metre. Kinds: FELT (felt repainted in the instance colour), TINT, ROWS (colour red = row of eight), HORN, PLAIN, CELLS (colour red = cell), RING, FLAT, PATCH.
- `src/ground.js`: the land, yard, plots, track and rails, painted per art pixel in one shader.
- Sprites come from small 3D parts lists: unicorn `art/felt-plush-chibi/plush_unicorn.py` (module `pu`: `pu.PARTS` of `E(centre, radii, mat)` and `C(a, b, r1, r2, mat)`, figure faces +x, y up; `pu.render_dir(yaw)`), grim cast and riders `art/grim/grim_cast.py` (loads `art/chibi-folk/*.py`), Elder `art/elder/elder.py`, yard `art/yard/yard.py`, crops `art/crops/crops.py`. At most 8 materials and 32 colours a sprite.
- Frames: unicorn, rancher, goblins 64 px (feet on row 55); troll and orc 80 (row 68); big unicorn 112 (row 98); Elder 176 x 180 cut from 192; riders 64 x 64 cut from 96.
- Look at it in the game: `node tools/shots.cjs dist/index.html out/shots [w h dpr touch]`.

## Checks
- During a batch run only the affected and failed checks, fast: `node -r ./tools/fast.cjs tools/check-x.cjs dist/index.html`; always `node tools/check-static.cjs src/*.js` and `node tools/check-hot.cjs src/*.js`. Normal speed only: layout, minimap (and `phone`), runtime.
- One full run at the end, on GitHub: `sh tools/ci-run.sh` (6 Linux jobs, under 2 min; `mac` also waits for the fps job, 11 min). Count the FAIL lines; only one run at a time gets through, the next one queues.
- Full list: 39 checks (office, controls and fuzz new on `race-office`) and 40 planted faults; seven more faults for the walk and music in `tools/mutations-7.json` (the four walk ones caught here; the three music ones not run: real-speed, slow) (`tools/ci-parts.txt`). Last full results: run 19 (e3be8ba, `race-office`) 6 of 6 Linux jobs. The check-meet flake `its first runner home wins: posted` was the check reading one play step too early; fixed. Playthrough bots (a report, not a gate): `node -r ./tools/fast.cjs tools/check-jam.cjs dist/index.html genre:aptitude,...|all 120 out.json`, about 40 s a bot.

## Performance (open; blocks publishing)
Limits: worst frame 100 ms, p95 25 ms, 60 fps, the bog within 10% of the hub.
| Mac run | Worst frame | p95 late in the run | Bog / hub fps |
|---|---|---|---|
| 4 (boxes) | 432 ms | 20 ms | 200 / 227 |
| 7 (G3 art) | 46 ms | 25 to 26 ms | 123 / 247 |
| 8 (same art) | **195 ms** | 20 ms | 158 / 208 |
| 9 (H1) | 257 ms | 25.4 ms | 125 / 251 |
| 10 (walk, marks, music) | 112 ms (first volcano visit) | under 25 ms | 152 / 233 |
| 11 (race office) | 197 ms (yard) | 24.8 ms | 129 / 246 |
| 12 (R2) | 585 ms (yard) | not read | no FAIL line |
| 13 (R2, checks only) | 549 ms (a race), 230 ms (yard) | not read | 165 / 261 |

- Triangles 108,000 to 5,600; 30 draw calls. Our code per frame, measured here: 0.3 to 0.5 ms, no growth over 30 visits.
- Run 8's two long frames were inside our frame function (195 ms with 167 ms ours; 109 with 95), so they are not proven to be the machine; garbage collection or a graphics driver stall inside a draw call are guesses. The slowdown over time in run 7 did not repeat in run 8. The blank control page also spiked (1,336 ms at the start of run 8), so the machine is noisy too.
- Run 10's FAIL lines: the bog 152 fps against the hub's 233 (the rule: within 10%); volc1 worst frame 112 ms.
- **2026-12-10 (item 369): the bog-under-hub failure is the order it is measured in (the machine slows partway); the long frames are probably the machine, not proven.** Ladder: `tools/perf-ladder.cjs`, branch `ci/ladder`. Each long frame is now logged by part (logic, drawing). The gate itself is the owner's to change: measure the hub and the bog back to back, at the screen's own rate, against an empty page in the same run.

## Open, art and HUD
- `CONFIG.camera.viewHeightPhone` went 17 to 20 with the sprites (the boxes were smaller).
- Desktop palette lighting (ADR 0005) is not built: baked tones everywhere.
- Rival racers' unicorn colours are fully random; the tote board's bars are painted, not live.
- No sound effects yet (music is in). Economy not tuned. Release not started.

## First message for the new session (owner pastes this in a new chat of this Project)
> attach heavenfort77-cpu/prismatic-rancher with push access. Read HANDOFF.md, then fix the two speed failures so it can be published.
