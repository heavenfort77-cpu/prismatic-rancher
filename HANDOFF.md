# HANDOFF — Rainbow Rancher: Guts & Glitter (Prismatic Rancher until 2026-12-10; the repo and the save keys keep that name)

Updated 2026-12-11, early morning (Brunei). Read this file first; nothing else is needed to start. The master GDD is `docs/GDD.md` in the repo (v1.41; the Project's copy is older): open only the items named here. Older handoffs: `docs/tracking/archive/` (the last one, `HANDOFF-2026-12-10b.md`, holds the long Open list and batch tables). The owner's rules (Project instructions) apply to every step; he is on a phone: short factual replies, no deadlines, no apologies.

## Where the job is
- **The owner is testing on itch.io** (a draft page he uploads himself; zip, cover, five screenshots and the trailer were sent in chat). Wait for what he finds.
- **The build in the last zip is 1b1c026 (checks at 9861f8e). Run 38: 6 of 6 Linux jobs pass (42 of 42 checks, 48 of 48 faults); its Mac job was queued when the zip was sent. Run 37's Mac passed on the same batch (only the Elder's jackpot differs).** Runs 34 and 35's Macs failed on freezes (35: yard1 384 ms, the whole machine stopped; hub2 118 ms, our code at 0 ms; cause not proven); run 36's was cancelled.
- **V1 (2026-12-10, GDD 14 items 372 and 373):** the V logo, the barn-door title, Continue, saving on the way to the title; the rider sits on the Elder; the old poacher teaches the ride; the pen fences and the wild crops past the bog are drawn again. Code `src/title.js`, `src/title_art.js` (written by `art/title/title_art.py` then `pack_title.py`); checks `check-title`, `check-cull`.
- **T1 (2026-12-10 night, GDD 14 items 374 and 375):** the game teaches everything (28 one-time lessons, net lines, How to play page), aim help, crosshair, press prompts and rarity on the tying bar. `tools/check-teach.cjs` (61 checks) covers it. `title` now waits for the button to widen instead of 400 ms. First-time-player test run once with quantumwhisker/playtesting-toolkit (GDD 376; `tools/playtest/README.md`); its confirmed faults are fixed.
- **U1 (2026-12-11, GDD 14 items 377 and 378):** the troll and orc have four tiers with their own looks, the pump and stirrer three levels. Tier sprites: `art/walk/walk_tiers.py` (troll2 to 4, orc2 to 4; its `out/` is not in git), then `art/pack_tiers.py`, sheets five and six. 
- **B1 (2026-12-11, GDD 14 item 379):** every number that has odds or earnings is balanced and in the game: betting, ride race, rare harvests, bounties, pens, helpers, counter. `tools/check-odds.cjs` measures bets and races; 12 checks follow the new numbers.
- Upright trailer (Shorts, TikTok): `tools/trailer/film_v.cjs`, `caps_v.py`, `mix_v.sh`.
- Saving: the game saves by itself at the barn, on every sale, purchase or pen change, when the tab hides or closes, and on leaving to the title. One ranch, in the browser it was played in.
- itch.io package: `sh tools/itch/pack.sh`, then `node tools/itch/test.cjs` (87 of 87), `shots.cjs`, `cover.cjs`; all into `out/itch`. Trailer: `tools/trailer/README.md`.
- **Waiting on the owner:** his phone test; his yes to the look of the V, the title and the cover; the Gemini plan the music was made on (free or paid; Google's terms give no music licence in so many words, GDD 371); music for title, credits and quiet beat; whether the freeze rule changes (a freeze counts only when our code was busy and the rest of the machine was not stopped).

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
- Live: artifact slug d808128b-4444-4ecb-b35a-e4aa8cab8670, version 1796859147-c376 = 6a.2 (boxes). **On main and not published:** 6b (race meets and betting), G1 to G3 (every box and line is a sprite), H1 (the clean HUD), W1, W2, M1, R1 to R3, V1.
- Approved by the owner: the Elder, troll, orc, Four Horsemen and Headless riders, racecourse, 28 crops, grim player and goblins (08:59). The walk, marks, yard pieces and clean HUD (10:47).
- Panel mode (owner 2026-12-09): the studio panel settles open questions and records them in GDD 14 (next item 380); looks still go to the owner as samples. Save format v28 (`tools/expect.cjs`).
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
- One full run at the end, on GitHub: `sh tools/ci-run.sh` (6 Linux jobs, under 2 min; `mac` also waits for the fps job, about 22 min). Count the FAIL lines; only one run at a time gets through, the next one queues.
- Full list: 42 checks and 48 planted faults (`tools/mutations-ci.json`); seven more faults for the walk and music in `tools/mutations-7.json` (all caught 2026-12-10) (`tools/ci-parts.txt`). The check-meet flake `its first runner home wins: posted` was the check reading one play step too early; fixed. Playthrough bots (a report, not a gate): `node -r ./tools/fast.cjs tools/check-jam.cjs dist/index.html genre:aptitude,...|all 120 out.json`, about 40 s a bot.

## Performance (passed in run 25; can fail again on machine freezes)
Limits: worst frame 100 ms, p95 25 ms, 60 fps, the bog within 10% of the hub. Older runs (4 to 19) were uncapped and are not comparable: `docs/GDD.md` item 369.
- Measured at the screen's rate (run 21, and four more Macs on `ci/ladder`, d3f541d): 60 fps, p95 19 ms, hub 60 and bog 60; 16 to 20 draw calls, under 10,000 triangles; heap flat. At that rate the bog gate only catches a drop under 54 fps.
- Long frames over 100 ms, all runs at that rate (to run 29): the game 69 in 99 min, the empty page 33 in 59 min (0.70 and 0.56 a minute: close, not proven equal). 1 or 2 bursts a run, anywhere. Same shape in both: the whole machine stops for 130 to 540 ms (a separate process stops too), then frames come late while our code takes 0 to 2 ms. Wherever our code was busy and the witness was running (three frames), the separate process had stopped. Run 21's two busy frames (heavy8) had no witness.
- First thought was the yard (3 of 4 Macs, first visit): put to the test, the yard's slot froze on 4 of 4 Macs, an empty page in that slot on 2 of 4. Not proven to be the yard.
- `tools/freeze-gate.cjs` judges, `tools/bot-perf.cjs --gpu` measures (`--soft --plant` proves it catches a planted freeze), `tools/perf-pair.cjs` is the short pair test. One run holds too few bursts for its rate rule: it can fail a good build.
- A real phone has not been tested.

## Open, art and HUD
- `CONFIG.camera.viewHeightPhone` went 17 to 20 with the sprites (the boxes were smaller).
- Desktop palette lighting (ADR 0005) is not built: baked tones everywhere.
- Rival racers' unicorn colours are fully random; the tote board's bars are painted, not live.
- No sound effects yet (music is in). Release not started.

## First message for the new session (owner pastes this in a new chat of this Project)
> attach heavenfort77-cpu/prismatic-rancher with push access. Read HANDOFF.md, then go on from "Waiting on the owner".
