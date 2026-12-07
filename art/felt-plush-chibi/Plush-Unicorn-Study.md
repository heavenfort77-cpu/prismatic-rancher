# Felt Plush Chibi (Prismatic Poacher unicorns): study — APPROVED 2026-12-07 (round 5)

- Reference: none measured. Owner's cotton-doll plush study is not in this project; image-search felt-plush photos (Little Dear Shop pattern, Etsy hand-sewn set) were shown as technique reference only, not measured. Restudy with an uploaded reference is still owed.
- Library: Style-Library.md not available here. Entry number `<next number>`; nearest neighbour "not checked".
- Method: cocolito method 2 (small 3D parts model rendered at sprite size, numpy + Pillow), 4x supersample then 4x4 blocks (opaque at 9 of 16), toon bands from one light, contact seams, 1 px outline in each material's deep tone, orphan clean-up, details last.

## Values (proposed)
- Frame 64 x 64, figure 54 px tall incl. horn, ground row 55, 3/4 front-left view (yaw 35, pitch 28) for a straight-down camera with 3/4-drawn art.
- Ramps (hi, base, shadow, deep): body #FFF7F4 #F6E6EC #D9C2D6 #9E86A8; snout/ears #FFF3E6 #F7E0CF #DDBCAF #9E86A8; mane pink #FFD3E6 #F6A9CC #D47FAE #8E5A86; mint #DDF8EC #A8E6CF #78BFA6 #4E7F78; lilac #E9DDFF #C3B1F0 #9886CC #5E5290; horn felt #FFF2B8 #F5D77A #D3A957 #8C6A3C; hoof #E6DDF6 #C9B9E6 #A592C8 #6E5F92. Eye #3A2E44, lid #6E5F92, glint #FFFFFF. Cap 32 colours per character.
- Plush cues: round silhouettes, no sharp points (stuffed felt horn), 1 px contact seams between panels, dashed belly stitch (resewn: the "quietly wrong" detail), wide half-lidded eye (plush exemption from the 2x3 eye rule), soft lavender outline.
- Bands on N.L: hi > 0.70, base > 0.12, shadow > -0.32, else deep.
- Per frame the build also outputs a normal map and a material map, for desktop palette-ramp lighting.

## Samples, round 1 (2026-12-07, not approved)
### Figure (original)
| figure | parts | shows |
|---|---|---|
| plush unicorn | 21 | body, head, snout, 4 legs, 4 hooves, 2 ears, horn, 4 mane tufts, 3 tail tufts |
### Files
- plush_unicorn.py: generator (CONFIG at top); run `python3 -I plush_unicorn.py out`.
- out/plush_unicorn_1x.png, out/plush_unicorn_3x.png: baked-band sprite (phone look).
- out/plush_unicorn_normal_1x.png, out/plush_unicorn_material_1x.png: maps for desktop lighting.
- out/plush_unicorn_lighting_compare_4x.png: baked vs palette-ramp (lamp left, lamp right) vs smooth light.
- out/plush_unicorn_passes_3x.png: silhouette, flats, shading, seams, outline, details.
- plush_unicorn_before_eyes.py: backup before the eye fix.
### Checks run (code tool only)
6 of 6 pass: height 54 (40-58), colours 28 (<= 32), orphans 1.5% (<= 18%), one connected piece, no pixel on frame edge, feet gap 3 (>= 1). Limits come from the chibi-3d-to-pixel gate, not from a measured plush reference.
### Open
- Mane tufts mostly hidden behind the head and neck at this view: needs bigger or higher tufts.
- One view only; the other 7 directions, the Mesh2Motion rig and animation not done.
- No measured reference, so "matches the plush study" cannot be claimed.
- Checked only in the code tool, not in three.js or on a phone.

## Samples, round 2 (2026-12-07, not approved)
### Changes
- Mane: 5 bigger, higher tufts (lilac forelock, pink, mint, lilac, pink), now visible from all 8 directions.
- 8 directions rendered from the one model (E, SE, S, SW, W, NW, N, NE); left and right are separate renders, not mirrors.
- Eye visibility test widened (2.5 px depth tolerance) so side views show the eye; the eye pixels were counted per direction (none on N, the back view).
- Per direction the build now also writes a material + fixed map (outline, seams and details keep their baked colour under any light).
### Files
- out/plush_unicorn_8dir_3x.png: 8 directions, baked row and palette-ramp row.
- out/atlas_baked.png, out/atlas_normal.png, out/atlas_matfix.png: 512 x 64 atlases for three.js.
- build_page.py, plush_lighting_test.html: single-file three.js r170 test page (8 sprites, moving lamp, baked / palette-ramp / smooth buttons).
- test_page.py: headless check of the page. round1/: the previous round's images and script backup; plush_unicorn_before_batch2.py: script before this round.
### Checks run (code tool and headless swiftshader Chrome only)
- Sprite gate: 6 checks x 8 directions, all pass (height, colours <= 32, orphans <= 18%, one piece, frame edge, feet gap).
- Page: 12 of 12 pass at phone 390x844 and desktop 1366x768: no console errors, whole-number sprite scale, baked and palette-ramp modes (two lamp positions) use only palette colours, smooth mode leaves the palette (control).
### Open
- No measured reference yet; the restudy needs an uploaded plush reference.
- Not seen on a real phone or a real GPU (swiftshader gives correctness only).
- No rig or animation (Mesh2Motion needs a mesh export of this model); waits for loop approval under rule 1.
- The NE and NW views show the horn tip beside the ear; check at play size.

## Reference (round 3)
- Owner-uploaded phone screenshots of web photos (JPEG, about 1080 px wide; figures 450-900 px tall). Licence not stated; technique reference only, no design copied.
  - Etsy "Hand Sewn Felt Stuffed Unicorn Set" (mother and baby): stuffed felt, side view.
  - Little Dear Shop "Unicorns plush felt animals Sewing Pattern": flat layered felt ornaments.
- Measured (code tool, k-means 7 on the masked figure; ref/measure_ref.py, ref/ref_measure.json):
  - Etsy felt: lit #CFABCC (28%), base #B481AF (26%), shadow #8A568B (17%), deep/contact #673747 (10%); yarn gold #AD8820, magenta #B33176. Dark share 0.6%, bright 0.7%, mean saturation 0.40.
  - Shadow rule (base to shadow): hue about 6 degrees toward blue, value about -16%, saturation about +9%.
  - Little Dear: the background swirl drawing entered the mask, so its colours are not usable; used only for technique (layered panels, contrasting stitched edges, embroidered decoration).
- Read by eye (Etsy mother, side view): legs about 40% of standing height (belly to hoof), long neck, horse head about 0.2 of height, same-felt hooves, edge stitched with same-colour thread, black bead eye, yarn mane and tail, white felt horn with a gold spiral thread.

## Samples, round 3 (2026-12-07, not approved)
### Changes from round 2
- Redrawn from the reference: slim felt horse (round-cone neck and head, long legs about 40% of height, same-felt hooves) instead of the chibi bean.
- Lilac felt ramp from the measurement; rainbow yarn mane (5 strand pairs) and tail; white horn with a gold spiral stitch; black bead eye with glint; same-colour edge stitch dashes along the outline.
- Original tone detail: an embroidered dotted butcher cut-line on the hindquarter (pretty thread, grim meaning).
- Model scale 0.88 so the front views fit the 64 px frame. Ramps are written to out/ramps.json and read by the page build.
### Files
- out/round3_vs_reference_4x.png: references (photos scaled to 64 px tall, display only) beside round 2 and round 3 at the same scale.
- out/plush_unicorn_8dir_3x.png, atlases, plush_lighting_test.html (rebuilt). round2/: previous round.
### Checks run (code tool and headless swiftshader Chrome only)
- Sprite gate 6 checks x 8 directions: all pass after the 0.88 scale (before it, SE, S and SW were 60 px tall and touched the frame top).
- Page: 12 of 12 pass (phone 390x844, desktop 1366x768), palette checks now against the round 3 palette.
### Open
- Looks like a felt horse more than a cuddly plush: the slimmer reference proportions trade away the chubby read.
- Edge stitch dashes can read as sparkle noise at 1x; owner to judge at play size.
- Mane is short beside the reference's long yarn; the S and N views are a thin column.

## Samples, round 4 (2026-12-07, not approved)
### Owner decision
- 2026-12-07: owner prefers chibi. Round 4 uses the round 2 chibi body (big head, stubby legs) with the round 3 felt details.
### Changes from round 3
- Chibi parts from round 2 at model scale 1.0; all body parts, snout and hooves in the measured lilac felt (same-felt hooves as in the reference).
- Rainbow yarn tufts for mane (purple, magenta, yellow, mint, blue) and tail; white horn with gold spiral stitch; same-colour edge stitch dashes.
- Eye: wide half-lidded plush eye with glint (owner's doll rule), not the reference's bead eye. Stitched mouth on the snout.
- Embroidered dotted butcher cut-line on the hindquarter (replaces the round 2 belly stitch).
### Files
- out/round4_compare_4x.png: Etsy reference, round 2, round 3 and round 4 at the same scale.
- out/plush_unicorn_8dir_3x.png, atlases, plush_lighting_test.html (rebuilt). round3/: previous round.
### Checks run (code tool and headless swiftshader Chrome only)
- Sprite gate 6 checks x 8 directions: all pass. Page: 12 of 12 pass.
### Open
- Snout is the same felt as the face, so the muzzle separates by shading only.
- Edge stitch dashes may read as sparkle at 1x; judge at play size on the phone.
- Not seen on a real phone or a real GPU.

## Samples, round 5 (2026-12-07, approved 2026-12-07)
### Changes from round 4 (owner flagged both round 4 open items)
- Muzzle: new cream felt material (#FFF3E6, #F7E0CF, #DDBCAF, deep #5E3463), so the muzzle separates from the face by colour, not shading only. 8 materials now.
- Edge stitch: no longer pale dots (they read as sparkle). Now 2 px dashes (1 px on vertical edges) one tone darker than the felt under them, read as a stitched indent. In the material map the stitch is G = 128: the desktop shader lights it, then darkens it by one tone, so it follows the lamp instead of keeping a fixed colour.
- Page build reads the material count from ramps.json (no longer fixed at 7).
### Files
- out/round5_vs_round4_4x.png: round 4 and round 5 side by side at 4x, plus round 5 at 1x. round4/: previous round.
### Checks run (code tool and headless swiftshader Chrome only)
- Sprite gate 6 checks x 8 directions: all pass. Page: 12 of 12 pass with the 8-material palette.
### Open
- Not seen on a real phone or a real GPU.

## Draft library entry (approved 2026-12-07; owner adds it to Style-Library.md when he decides)

## <next number>. Felt Plush Chibi (stuffed felt toy, rainbow yarn, 3D-parts render), approved 2026-12-07
- Type: single
- Where: Prismatic Poacher: Guts & Glitter, 64 px unicorn sprites (8 directions), top-down three.js game with a straight-down orthographic camera and 3/4-drawn sprites.
- Source: owner-uploaded screenshots of web photos: Etsy "Hand Sewn Felt Stuffed Unicorn Set" (stuffed felt, measured) and Little Dear Shop "Unicorns plush felt animals Sewing Pattern" (technique only). Licence not stated. Technique reference only; all art is original.
- Look: a chibi stuffed-felt toy: big round head, stubby legs, same-felt hooves, cream felt muzzle, rainbow yarn tufts for mane and tail, white felt horn with a gold spiral stitch, wide half-lidded plush eye, short darker stitch dashes along the edges, and embroidered details in pretty thread with grim meaning (dotted butcher cut-line). Nearest neighbour: owner's cotton-doll plush study (not checked here); this one is felt, not cotton, and is rendered from a 3D parts model.
- Palette (hi, base, shadow, deep): felt #CFABCC #B481AF #8A568B #5E3463 (measured from the Etsy photo, deep derived by the shadow rule); horn #FFFFFF #ECE4EE #C2B4CA; muzzle #FFF3E6 #F7E0CF #DDBCAF; yarn purple #B796E8 #8C63CF #653FA6; magenta #F48CCF #DE4FAE #AE2F84; yellow #FFE58A #F2C641 #C99A2A; mint #A8EBB8 #5FCB86 #3C9A66; blue #9CCBFF #5C9BEB #3E6FBF; all ramps share deep #5E3463 (also the outline). Eye #2A1F2E, glint #FFFFFF, horn thread #E2B850, cut-line thread #E46FA6. Shadow rule: hue about 6 degrees toward blue, value about -16%, saturation about +9%. 17 to 28 colours per sprite, cap 32. No alpha blending, no anti-aliasing.
- Grid, canvas, scale: frame 64 x 64, ground row 55, 8 directions in one 512 x 64 atlas (E, SE, S, SW, W, NW, N, NE), whole-number display scale, nearest-neighbour.
- Proportions: height 43 to 58 px by direction (side 47, front 58 with horn), head about 0.38 of standing height, legs about 0.25, eye 3 x 2 with lid row and 1 px glint (plush exemption from the 2x3 rule).
- Outline and light: 1 px outline outside the shapes in the shared deep tone; contact seams between parts in shadow or deep; one baked light from upper-left-front; bands on N.L hi > 0.70, base > 0.12, shadow > -0.32, else deep. Desktop: palette-ramp lighting (normal map + material map per frame, lit value snapped to the material's ramp; stitches lit then one tone darker; outline, seams and details fixed). Phone: baked bands.
- Animation: none yet (planned: Mesh2Motion CC0 horse rig, retimed, after the game loop is approved).
- Sizes:

| frame | figure height | head share | colours | outline | texture | status | samples |
|---|---|---|---|---|---|---|---|
| 16 | about 13 (target) | about 0.45 (target) | <= 12 | 1 px | no stitches | proposed | none |
| 32 | about 27 (target) | about 0.40 (target) | <= 20 | 1 px | stitches every 4 px | proposed | none |
| 48 | about 40 (target) | about 0.38 (target) | <= 28 | 1 px | as 64 | proposed | none |
| 64 | 43-58 | about 0.38 | 17-28 | 1 px | dash stitches, spiral horn, cut-line | approved 2026-12-07 | out/atlas_baked.png, out/plush_unicorn_8dir_3x.png |
| 96 | about 81 (target) | about 0.38 (target) | <= 32 | 1-2 px | larger stitches, embroidery | proposed | none |

- Technique: plush_unicorn.py (numpy + Pillow, no seed needed): parts list (ellipsoids, round cones) ray-marched at 4x, 4x4 blocks (opaque at 9 of 16), toon bands, seams, outline, orphan clean-up, stitch pass, details. Run `python3 -I plush_unicorn.py out`. build_page.py builds the three.js test page from the atlases; test_page.py checks it headless.
- Samples, approved 2026-12-07: out/atlas_baked.png (8 directions, baked), out/atlas_normal.png and out/atlas_matfix.png (desktop lighting maps), out/ramps.json, out/plush_unicorn_1x.png and out/plush_unicorn_3x.png (SE), out/plush_unicorn_8dir_3x.png (baked and palette-ramp rows), out/plush_unicorn_passes_3x.png (silhouette, flats, shading, seams, outline, stitches, details), out/plush_unicorn_lighting_compare_4x.png, out/round5_vs_round4_4x.png, plush_lighting_test.html.
- Open: no animation; other sizes not drawn; only one unicorn type (the roster needs distinct characters, not recolours); not yet seen on a real phone or GPU.
- Build notes: 2026-12-07: chosen for Prismatic Poacher after 5 rounds; the slim reference proportions (round 3) lost the cuddly read, the owner preferred chibi.
