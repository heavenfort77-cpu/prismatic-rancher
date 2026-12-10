// Whose a long frame (over 100 ms) is. Owner 2026-12-10: the speed test runs beside an empty page.
// The limit stays 100 ms. A long frame is the game's, and fails, when our code or the page's main
// thread was busy for 50 ms of it, whatever the empty page did. The rest are the machine's only while
// the game has no more of them a minute than the empty page measured turn about in the same run.
// game: [{ name, ms, busy }], empty: count; seconds measured of each. Returns the FAIL lines.
const OURS_MS = 50;
function judge(game, gameS, empty, emptyS) {
  const out = [];
  for (const l of game) if (!(l.busy < OURS_MS)) out.push(`${l.name}: worst ${l.ms} > 100, the game busy ${l.busy} ms of it`);
  const rest = game.filter((l) => l.busy < OURS_MS).length;
  const rate = 60 * rest / gameS;
  const control = emptyS ? 60 * empty / emptyS : 0;
  if (rate > control) out.push(`long frames ${rate.toFixed(2)} a minute, the empty page ${control.toFixed(2)}`);
  return out;
}
// The gate proves itself before each run: these must fail, fail, pass, fail and pass.
function selfTest() {
  const idle = { name: 'x', ms: 200, busy: 1 };
  const got = [judge([{ ...idle, busy: 150 }], 600, 9, 300), judge([idle], 600, 0, 300), judge([idle, idle], 600, 1, 300),
    judge([{ ...idle, busy: NaN }], 600, 9, 300), judge([], 600, 0, 300)].map((x) => x.length > 0).join();
  if (got !== 'true,true,false,true,false') throw new Error('freeze gate self test: ' + got);
}
module.exports = { judge, selfTest, OURS_MS };
