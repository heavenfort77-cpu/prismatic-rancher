// The 630 x 500 store cover: the game's own title screen without its buttons.
// Usage: node tools/itch/cover.cjs
const R = require('path').resolve(__dirname, '../..') + '/';
const { chromium } = require(R + 'node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 630, height: 500 } });
  await p.goto('file://' + R + 'dist/index.html?test');
  await p.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 60000 });
  await p.addStyleTag({ content: ':root { --ts: 2px !important; --fs: 2px !important; } .title__list { display: none !important; } .menu--title { place-content: start center !important; padding-top: 26px !important; } .doors__fig { bottom: 6px !important; } .doors__fig--l { left: 26px !important; } .doors__fig--r { right: 14px !important; }' });
  await p.waitForTimeout(500);
  await p.screenshot({ path: R + 'out/itch/cover.png' });
  await b.close();
})();
