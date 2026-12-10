# First-time-player test
A fresh AI plays from the title with only the screen, the text on it and `brief.md`. The player's side is
https://github.com/quantumwhisker/playtesting-toolkit (MIT, read for safety 2026-12-10 at commit of that day; not copied here);
`bridge.cjs` connects it to `dist/index.html` in a headless browser. Keyboard and mouse only: no touch.
1. Clone the toolkit outside the repo, build the game, then, with `PLAYTEST_SESSION=<file>` set:
   `sh <toolkit>/bin/playtest start --config tools/playtest/playtest.json --tester --stage start --budget 10 --max-commands 130 --device keyboard --runs <folder outside the repo>`
2. Give a fresh agent the toolkit's `prompts/tester.md`, filled in, plus: taps are `--key Space*8`, the wheel is `--key WheelDown`,
   the screen is 1280 x 720 and a film shows it at 560 x 315. It may run only `playtest player ...` and read the pictures.
   (The toolkit's own launcher needs a signed-in `claude` program, which the workspace has not.)
3. Check every complaint against its pictures and the code before believing it. One run cost about 148,000 tokens.
