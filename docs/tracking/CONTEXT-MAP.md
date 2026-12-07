# Context map: who reads what

Token diet step 3, 2026-12-07. Read only what your row lists; big files by section (search for the heading, then read that range). Every helper writes its full result to a file and returns at most 200 words: verdict, file written, blockers.

## Per role
| Role | Reads | Writes |
|---|---|---|
| Lead (producer, this session) | `HANDOFF.md` (whole), `docs/GDD.md` (only the section being changed), run logs in out/ (made by runs, not in git) | `HANDOFF.md`, `docs/tracking/archive/`, commits |
| Builder (one per file set) | `HANDOFF.md` sections `## Next` and the current batch; `docs/GDD.md` section for the batch; the MAP block at the top of `src/main.js`; `src/config.js` section it tunes; only the `src/` files it changes | those `src/` files, `index.html` |
| QA (checks and bots) | the gate table in `HANDOFF.md`; `tools/` scripts it runs; never game source unless a check fails | out/<run>.log, new files in `tools/` |
| Technical artist | `docs/tracking/archive/HANDOFF-2026-12-07.md` section Art inventory; the script of the asset in `art/` | `art/<asset>/` |
| Design critic | `docs/GDD.md` sections under review; GLOSSARY in the claude.ai Project | review file in out/ |

Lead only, not read by helpers: the whole of `HANDOFF.md`, everything in `docs/tracking/archive/`, other helpers' logs.

## Reviewers per kind of round (2 to 3, not all)
| Round | Reviewers |
|---|---|
| Gameplay or catch rules | designer, fairness bot (`tools/check-hunt.cjs`, barn and harvester: `tools/check-barn.cjs`, minimap: `tools/check-minimap.cjs`), fresh player (owner, cold) |
| Performance | QA bot (`tools/bot-perf.cjs`), tech lead reading the heap or profile output |
| Visuals | technical artist, owner (approves art) |
| UI and controls | runtime check (`tools/check-runtime.cjs`), fresh player |

Check: `node tools/check-context-map.cjs` (every path in backticks exists, placeholders in angle brackets excepted).
