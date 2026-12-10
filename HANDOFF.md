# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-10, second morning session (Brunei). Read this file first; nothing else is needed to start. The master GDD is `docs/GDD.md` in the repo (v1.37; the Project's copy is older): open only the items named here. Older handoffs: `docs/tracking/archive/` (the last one, `HANDOFF-2026-12-10b.md`, holds the long Open list and batch tables). The owner's rules (Project instructions) apply to every step; he is on a phone: short factual replies, no deadlines, no apologies.

## Where the job is
- **W1, walking animation: sample sent, waiting for the owner's answer.** Unicorn only, 8 directions x 4 drawn steps. Source `art/walk/walk_unicorn.py` (32 of 32 frames pass the sprite gates). Nothing is in the game yet.
- **W2, trait marks: sample sent, waiting for the owner's answer.** Worn on the unicorn: Fizz bubbles, Heat a burning rump, Spike horns down the back, Swirl lollipop patches, Puff a cotton-candy ruff, Hush a nightcap, Glow stars on horn and tail. Source `art/walk/marks_unicorn.py`. Nothing is in the game yet.
- Samples are rebuilt with `art/walk/sample.py MEADOW.png OUTDIR` (a true-pixel meadow screenshot: 832 x 624 window).
- **Music (owner 2026-12-10): instrumental.** He makes the tracks from `docs/music-prompts.md` and sends the files. Effects and jingles stay in code.

## Build plan once approved
- Walk: step 0 contact, 1 pass, 2 contact, 3 pass. The body is the standing sprite to the pixel; the whole card dips 1 px on steps 0 and 2 and the head nods 1 px more. The stride is 20 art px a cycle; cap the rate near 12 steps a second when fleeing or racing.
- Marks: an overlay a trait, only the pixels it changes (felt pixels keep the key colours). Suggested: up to three more quads in the unicorn card (same draw call), each showing the cell of one set trait bit; shift 1 px down on steps 0 and 2, and 2 px for head marks (Hush, Glow).
- Open on the marks: three on one unicorn reach 47 colours (182 of 280 combinations are over the 32 rule; one mark alone adds 7 to 14): share the outline and highlight tones. The big unicorn's walk and marks are not drawn. Panel icons to be redrawn as the same seven.
- A third 1024 sheet is needed.

## Start here
1. Repo `heavenfort77-cpu/prismatic-rancher`, PUBLIC since 2026-12-10, branch main (no backups, secrets or emails in it). Push access goes through only if the owner's current message contains exactly: `attach heavenfort77-cpu/prismatic-rancher with push access`. If refused, ask once in one line for that sentence. Then clone depth 1, `npm ci`, `npm run build` (writes `dist/index.html`).
2. Commits: identity `heavenfort77-cpu <344901505+heavenfort77-cpu@users.noreply.github.com>`; game and checks apart; scan the diff for secrets; push with `git -c push.negotiate=true push origin main`.
3. Art scripts need only Python 3 with numpy and Pillow; run each with `python3 -I` from its own folder.

## State
- Live: artifact slug d808128b-4444-4ecb-b35a-e4aa8cab8670, version 1796859147-c376 = 6a.2 (boxes). **On main and not published:** 6b (race meets and betting), G1 to G3 (every box and line is a sprite), H1 (the clean HUD).
- Not published because the Mac fps job fails. See Performance.
- Approved by the owner: the Elder, troll, orc, Four Horsemen and Headless riders, racecourse, 28 crops, grim player and goblins (08:59). Sent, no answer yet: the yard pieces (barn, stations, harvester, tools) and the clean HUD.
- Panel mode (owner 2026-12-09): the studio panel settles open questions and records them in GDD 14 (next item 353); looks still go to the owner as samples. Save format v27 (`tools/expect.cjs`).
- Publishing, once allowed: list_files on the artifact, then `dist/index.html` as index.html with the live version as base.
- Tone rule (GDD 14 item 345): unicorns bright, everyone who works there grim; `art/style.py` measures it.

## How the art works
- `src/sprites.js`: one ShaderMaterial, two 1024 sheets (`src/atlas.js`, written by `art/pack_sprites.py`, never edited by hand). A card takes the matrix its box had; the shader reads the heading from it and shows one of eight columns (E, SE, S, SW, W, NW, N, NE). 24 art pixels to a metre. Kinds: FELT (felt repainted in the instance colour), TINT, ROWS (colour red = row of eight), HORN, PLAIN, CELLS (colour red = cell), RING, FLAT, PATCH.
- `src/ground.js`: the land, yard, plots, track and rails, painted per art pixel in one shader.
- Sprites come from small 3D parts lists: unicorn `art/felt-plush-chibi/plush_unicorn.py` (module `pu`: `pu.PARTS` of `E(centre, radii, mat)` and `C(a, b, r1, r2, mat)`, figure faces +x, y up; `pu.render_dir(yaw)`), grim cast and riders `art/grim/grim_cast.py` (loads `art/chibi-folk/*.py`), Elder `art/elder/elder.py`, yard `art/yard/yard.py`, crops `art/crops/crops.py`. At most 8 materials and 32 colours a sprite.
- Frames: unicorn, rancher, goblins 64 px (feet on row 55); troll and orc 80 (row 68); big unicorn 112 (row 98); Elder 176 x 180 cut from 192; riders 64 x 64 cut from 96.
- Look at it in the game: `node tools/shots.cjs dist/index.html out/shots [w h dpr touch]`.

## W1 notes (walk): suggestions, nothing tested yet
- Parts: move each leg's parts about its hip by frame, plant the standing foot, dip the body 1 px; redraw every frame, never stretch. Four frames (contact, pass, contact, pass) with the pass frame as the standing sprite would need 2 new frames a direction. Who walks: unicorn (wild, led, racing), big unicorn, rancher, four goblins, troll, orc, the race riders' mounts. The Elder is too big to draw four times: try a slow bob only.
- Room: sheet one is nearly full; sheet two is used to row 300 of 1024. A third sheet (or a 1024 x 2048 pair) is likely; keep each texture at 1024.
- Getting the step to the shader: the bottom row of the instance matrix is unused, so `elements[3]` set after `compose` could carry the step (0 to 3) without a new attribute; zero it in the shader before use. Meshes that are not instanced (player, goblin, troll, orc) need the same on `matrixWorld`, or a uniform. Step from distance walked, not time, so feet do not slide; standing still is the standing frame.
- Rules that bind: no allocation in `// HOT` functions, functions at most 60 lines, values in CONFIG with a comment above each, every check's number from the design.
- Skill to load: `anthropic-skills:movement-2d-3d` (walk timing), then `anthropic-skills:game-pixel-art`.

## W2 notes (trait marks)
- Seven traits, bits 0 to 6 of the gene (`src/genes.js`): Fizz (gas), Heat (speed), Spike (horn), Swirl (coat), Puff (size), Hush (calm), Glow (rare). A unicorn carries up to 3. Today's panel glyphs: `CONFIG.text.traitGlyphs`.
- Where the gene is: `u.gene` (unicorns.js), `ranch.slotGene`, `posts` heldGene, race.js `GENE[i]`, harvester queue. A mark must read on all 12 colours, in 8 directions, at 64 px, and by shape (not colour alone).
- The gene's 7 bits can travel to the shader the same way as the step (another unused matrix element).
- Panel glyphs, the trait book and the marks should end up as the same seven icons.

## Checks
- During a batch run only the affected and failed checks, fast: `node -r ./tools/fast.cjs tools/check-x.cjs dist/index.html`; always `node tools/check-static.cjs src/*.js` and `node tools/check-hot.cjs src/*.js`. Normal speed only: layout, minimap (and `phone`), runtime.
- One full run at the end, on GitHub: `sh tools/ci-run.sh` (6 Linux jobs, under 2 min; `mac` also waits for the fps job, 11 min). Count the FAIL lines; only one run at a time gets through, the next one queues.
- Full list: 34 checks and 27 planted faults (`tools/ci-parts.txt`). Last full results: run 8 (G3 art) 6 of 6 Linux jobs; run 9 (H1) 5 of 6: check-meet's odds test failed by chance (3,000 random races read 1.00 where it must be under 1). The test now runs 10,000 races (passed here once); not yet rerun on GitHub. Also seen once on 2026-12-10, not again in 4 reruns, cause not proven: check-meet `its first runner home wins: posted` (guess: the meet's result and the race are read one step apart).

## Performance (open; blocks publishing)
Limits: worst frame 100 ms, p95 25 ms, 60 fps, the bog within 10% of the hub.
| Mac run | Worst frame | p95 late in the run | Bog / hub fps |
|---|---|---|---|
| 4 (boxes) | 432 ms | 20 ms | 200 / 227 |
| 7 (G3 art) | 46 ms | 25 to 26 ms | 123 / 247 |
| 8 (same art) | **195 ms** | 20 ms | 158 / 208 |
- Triangles 108,000 to 5,600; 30 draw calls. Our code per frame, measured here: 0.3 to 0.5 ms, no growth over 30 visits.
- Run 8's two long frames were inside our frame function (195 ms with 167 ms ours; 109 with 95), so they are not proven to be the machine; garbage collection or a graphics driver stall inside a draw call are guesses. The slowdown over time in run 7 did not repeat in run 8. The blank control page also spiked (1,336 ms at the start of run 8), so the machine is noisy too.
- Run 9 (H1, the same art), Mac job, 4 FAIL lines: bog 125 fps against hub 251; heavy9 p95 25.1 ms; lead p95 25.4 ms; race3 worst frame 257 ms.
- Next step, when the owner asks: time step, draw and render apart inside each long frame.

## Open, art and HUD
- `CONFIG.camera.viewHeightPhone` went 17 to 20 with the sprites (the boxes were smaller).
- Desktop palette lighting (ADR 0005) is not built: baked tones everywhere.
- Rival racers' unicorn colours are fully random; the tote board's bars are painted, not live.
- No sound yet (music prompts: `docs/music-prompts.md`). Economy not tuned. Release not started.

## First message for the new session (owner pastes this in a new chat of this Project)
> attach heavenfort77-cpu/prismatic-rancher with push access. Read HANDOFF.md, then build the walk and the trait marks into the game: [approved / changes wanted].
