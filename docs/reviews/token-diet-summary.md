# Token diet summary, 2026-12-07

Owner's token-diet prompt, run after Batch 2a was pushed. These are reductions in what each session reads, estimated from file bytes (bytes / 4 = tokens, an upper bound). They are not measured savings in billed tokens; the first real batches on the new map are the test.

## What ran and what did not
| Step | Done? | Why |
|---|---|---|
| 0 Contract | Folded into this file: the checks below are the done-when list | One small repo; a separate contract file would cost more than it saves |
| 1 Baseline from round transcripts | Skipped | This repo has had no multi-agent rounds; there are no transcripts to measure |
| 2 Trim by moving | Done | HANDOFF Batch 1 detail and the art inventory moved to `docs/tracking/archive/HANDOFF-2026-12-07.md`, one-line pointers left |
| 3 Context map | Done | `docs/tracking/CONTEXT-MAP.md`: reads and writes per role, reviewers per kind of round |
| 4 Workflow template | Skipped | No multi-agent workflow script exists to template; revisit when workers are used |

## Before and after (estimates)
| File read at session start | Before | After |
|---|---|---|
| `HANDOFF.md` | 14,470 B (about 3.6k tokens) | 9,321 B (about 2.3k tokens) |
| `docs/GDD.md` | 14,840 B whole | by section only, per the context map |
| Archive | not read | 5,825 B, read only by the technical artist (art section) or on request |

## Checks (all pass, 2026-12-07)
- `node tools/check-archive.cjs <original HANDOFF> HANDOFF.md docs/tracking/archive/HANDOFF-2026-12-07.md`: 78 of 78 lines kept; mutation test (a planted dropped line) caught. Run it per trim: original = the file before the trim commit, trimmed = the file in the trim commit (`git show 698749b:HANDOFF.md` and `git show 655f5fd:HANDOFF.md`); later handoff edits are normal updates, not trims.
- `node tools/check-context-map.cjs`: 13 of 13 paths exist, also from a tree without the untracked out/ folder.

## Not touched
`docs/GDD.md` (owner-confirmed design; read by section instead of trimmed), the claude.ai Project docs (GLOSSARY, tone brief, ADRs), any `art/` file.
