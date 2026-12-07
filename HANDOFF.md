# HANDOFF — Prismatic Rancher: Guts & Glitter

Updated 2026-12-07. Read this file and `docs/GDD.md` at session start; open code only where a batch changes it.

## State
- Design: plan confirmed by the owner on 2026-12-07 (GDD v1). No game code yet.
- Art: all samples approved by the owner on 2026-12-07 (see decisions). Sources: `art/felt-plush-chibi/`, `art/chibi-folk/`, `art/scenes/`, `art/candy-land/`; owner copy `Prismatic-Rancher-approved-art-2026-12-07.zip`.
- Repo: heavenfort77-cpu/prismatic-rancher (private). Note: private repos have limited Actions minutes, and macOS runners use them about 10× faster.

## Where things live
- `docs/GDD.md`: the design.
- claude.ai Project "prism unicorn", folder `prismatic-poacher/`: `GLOSSARY.md`, `docs/tone-brief.md`, `docs/adr/0001`–`0005` (old name in titles).
- `art/felt-plush-chibi/`: generator script, page builder, page test, atlases, ramps, study.

## Owner decisions (dated)
- 2026-12-07: approved ("approve"): unicorn at 10 degrees (replaces round 5 at 28; old kept in round5_approved_28deg/), rancher at 10 degrees (old in round2_28deg/), meadow and ranch scenes, big carnival harvester with tunnel-mouth intake and strip curtains, conveyor with riders between rails, Toot Tap tank and hoses, goblin janitor tiers T1 Sweeper, T2 Mopper, T3 Scrubber, T4 Disposer (menace rises per tier; candy stains only). Goblin 8 directions rendered after approval: 160 of 160 checks.
- 2026-12-07: sprite pitch 10 degrees (was 28): figures read upright.
- 2026-12-07: candy land of glossy real candy, ring names in both forms, rare wrong details; land approved as round 2 scenes on 2026-12-07.
- 2026-12-07: everything in GDD v1, incl. sections 12 (prototype = all settled systems, in batches) and 14 (assumptions); rings world layout; this repo; title change to Prismatic Rancher.

## Next
- 2026-12-07 owner confirmed the crop list (GDD section 7, incl. Popping Corn) and the cocolito concept.
- 2026-12-07 owner: upgrades are bought at a counter in the barn run by a cocolito (shopkeeper creature). Some candy crops are not bait (owner: "not all to be use as bait").
- Batch 1 (foundation), as listed in GDD section 12. Before it: back up nothing (empty repo); set up the perf gates (static check plus bot test) in the same batch.

## Notes for later batches
- 2026-12-07: from the turnaround-to-cutaway skill, reuse when animation starts (after loop approval): rigid parts with one pivot per moving part (our sprites already come from parts lists), planted-feet walk with two-bone IK (stride S = v x cycle, cycle time a guess until checked against a Muybridge plate), loopable idle, and the break_apart clip pattern for the harvester's pinata pop (parts fly out, reversed to reassemble). Not used: the teardown film, CI film rendering, GLB LODs and compression (the game ships pixel sprites, not GLBs).
- 2026-12-07: klad (feature/pixelart branch) is useful later, not now: `klad check` (stray, corner, banding, jagged) as an extra craft gate on final sprites, Aseprite/GIF export of approved sprites for the owner's hand edits, and hand-pixelled small items (rarity pips, icons). Not for the main sprites (no normal or material maps; bones refused on pixel layers). Licence: ship exported PNGs only, credit klad. Build is about 12 min plus 4.5 min for the pixel branch, so it runs only when one of those jobs is due.
- Private repo: Actions need working billing (the skill's aiart run failed on payments). Check before any CI perf gate.

## Open
- Waiting on the owner: candy crop names (12 sweets, one per rarity colour, plus spice families) or a draft from us; cocolito shopkeeper sample (SE) waiting for approval; 8 directions after it (`chibi_cocolito.py out --8dir`).
- Not drawn yet: bounty board, trait book, goblin in the ranch scene, animation (after loop approval).
- Deferred items: GDD section 13.
- Not yet checked on a real phone: `art/felt-plush-chibi/plush_lighting_test.html`.
