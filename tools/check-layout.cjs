// Panel layout check (Batch 4a; 3b.2 to 3c measured this by hand each batch): at phone
// landscape 844x390, phone portrait 390x844 and laptop 1366x768, each panel (breed pen with
// a held foal's bar, tap pen with its Collect row, counter, bounty board, a plot with the longest
// crop name, 4c.1) sits inside the
// screen and overlaps none of the action button, sticks, tool buttons, minimap or pause. On
// the touch sizes the fixed buttons (action, clamp, throw, drop, Toot Tap, pause) and the
// minimap are all in view and overlap none of each other (4b added the Toot Tap button; 4c.2 the
// Peppermint Leaf button, shown with a pip missing and a leaf held, and the treat row: the tap pen
// now shows it under its Collect row, the intake its Popping Corn row, the counter a fourth item;
// 4d adds the kettle panel; 4e the goblin shed panel with its snack bar; 4g.1 the workshop panel; 4g.2 the troll den panel; 4g.3 the orc hut panel; 5d the trait book panel, and the book's
// new-entry mark at its widest beside the pips, clear of the minimap and pause; 5e.1 the old poacher's card; 6a.1 the counter's fifth row, the race gate panel and the race board; 6b the tote board).
// Usage: node tools/check-layout.cjs dist/index.html
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
// R3: small phones too, both ways up.
const SIZES = [[844, 390, true], [390, 844, true], [1366, 768, false], [740, 360, true], [640, 360, true], [360, 640, true], [320, 568, true], [568, 320, true]];
const PANELS = [
  ['breed pen', { x: 9.5, z: 1.9, ranch: { slots: [3, 5], genes: [0x7f, 0] } }],
  ['tap pen', { x: 9.5, z: 1.9, ranch: { slots: [3, 5], modes: [1] }, sustain: { store: [7] } }],
  // 6a.1: with the bog open the counter has five rows (the racecourse on sale).
  ['counter', { x: 3.5, z: 6.6, shop: { waders: 1 } }],
  // 6a.1: the racecourse gate with a racer that carries traits.
  ['race gate', { x: -40, z: 42, shop: { waders: 1, course: 1 }, ranch: { slots: [3, 5], genes: [0x7, 0] } }, 'penPanel', 1],
  // R1: the race office's menu with the clerk's longest line (both kinds owed).
  ['race office', { x: -40, z: 42, shop: { waders: 1, course: 1 }, ranch: { slots: [3, 5] }, office: { fuel: 260, shrap: 260 } }],
  ['board', { x: -7.5, z: 6.6 }],
  // 4c.1: plot 1 with the longest crop name, ripe (bar full).
  ['plot', { x: -9.5, z: 1.0, crops: { store: [6, 0, 0, 0, 0, 12], found: [1, 0, 0, 0, 0, 1], plot: [5], plotT: [300] } }],
  // 4c.2: the intake with its Popping Corn row.
  ['intake', { x: 4.6, z: 12, ranch: { intake: [3, 5] } }],
  // 5c.2: the intake with a tamed Elder waiting at its spot (the Elder row) and its corn row.
  ['intake with Elder', { x: 4.6, z: 12, ranch: { intake: [3, 5] }, shop: { waders: 1, earmuffs: 1, suit: 1, harness: 1 }, elder: { phase: 7, x: 10, z: 15.2 } }],
  // 4d: the kettle with the longest sweet and spice names.
  ['kettle', { x: 7.5, z: 6.6, crops: { store: [6, 0, 0, 0, 0, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3], found: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] }, kettle: { sweet: 5, spice: 18 } }],
  // 4e: the goblin shed, hired at T2 with a snack working (the bar row shows).
  ['goblin shed', { x: 12.5, z: 7.4, worker: { tier: 2, snack: 60 }, ranch: { res: [0, 300, 0] } }],
  // 4g.1: the workshop, bog open, one part bought.
  ['workshop', { x: 17.5, z: 7.4, shop: { waders: 1 }, machine: { owned: [1, 0], on: [1, 0] }, ranch: { res: [200, 0, 0] } }],
  // Both parts bought, four rows (levels, 2026-12-11).
  ['workshop levels', { x: 17.5, z: 7.4, shop: { waders: 1 }, machine: { owned: [1, 1], level: [2, 3], on: [1, 0] }, ranch: { res: [200, 0, 0] } }],
  // 4g.2: the troll den, bog open, hired, three rows.
  ['troll den', { x: 22.5, z: 7.6, shop: { waders: 1 }, troll: { hired: 1, tier: 2, on: [1, 0] }, ranch: { res: [0, 500, 0] } }],
  // 4g.3: the orc hut, bog open, hired, four rows.
  ['orc hut', { x: 27.5, z: 7.6, shop: { waders: 1 }, orc: { hired: 1, tier: 2, on: [1, 0, 1] }, ranch: { res: [0, 0, 400] } }],
  // 6b: the tote board while bets are open.
  ['tote board', { x: -40, z: 42, shop: { waders: 1, course: 1 }, ranch: { res: [50, 0, 50] }, meet: { phase: 1, t: 0.05 } }, 'penPanel', 2],
  // 5d: the trait book, some entries kept and popped, medals lit (its own panel).
  ['trait book', { x: -11.5, z: 7.0, book: { kept: 0xfffff, popped: 0x1f, medals: 8 } }, 'bookPanel'],
];
const OTHERS = ['btnAct', 'stickL', 'stickR', 'minimap', 'btnClamp', 'btnThrow', 'btnDrop', 'btnCork', 'btnLeaf', 'btnSwap', 'btnPause'];
const results = [];
function check(name, ok, detail) {
  results.push(!!ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [w, h, touch] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
    await page.goto('file://' + file + '?test&tier=medium&nounicorns');
    await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
    // The full-screen menus with every button shown: all of each in view, buttons 44 px high.
    for (const id of ['title', 'pause', 'credits']) {
      const out = await page.evaluate((id) => {
        const m = document.getElementById(id);
        const all = [m, ...m.children];
        const was = all.map((e) => e.className);
        all.forEach((e) => e.classList.remove('is-hidden'));
        const bad = [...m.children].filter((e) => { const r = e.getBoundingClientRect(); return r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth || (e.tagName === 'BUTTON' && r.height < 44); }).map((e) => e.id);
        all.forEach((e, k) => { e.className = was[k]; });
        return bad;
      }, id);
      check(`${id} menu at ${w}x${h}: all in view`, out.length === 0, out.join(', '));
    }
    for (const [name, save, panelId, pick] of PANELS) {
      await page.evaluate((s) => {
        localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v: 10 }, s)));
        window.__game.continueRun();
      }, save);
      await page.waitForFunction(() => window.__game.ranch().open >= 0, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(300);
      // R1: a desk of the race office, from its menu.
      if (pick) {
        await page.keyboard.press('Digit' + pick);
        await page.waitForTimeout(300);
      }
      const r = await page.evaluate(([others, panelId]) => {
        const box = (id) => {
          const e = document.getElementById(id);
          if (!e || e.getClientRects().length === 0 || e.closest('.is-hidden')) return null;
          const b = e.getBoundingClientRect();
          return { l: b.left, t: b.top, r: b.right, b: b.bottom };
        };
        const p = box(panelId);
        const hit = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
        return { p, hits: others.filter((id) => hit(p, box(id))), inView: !!p && p.t >= 0 && p.l >= 0 && p.b <= innerHeight && p.r <= innerWidth };
      }, [OTHERS, panelId || 'penPanel']);
      check(`${name} panel at ${w}x${h}: in view, no overlap`, r.inView && r.hits.length === 0, r.p ? `bottom ${Math.round(r.p.b)}${r.hits.length ? ' hits ' + r.hits.join(',') : ''}` : 'not shown');
    }
    // 5e.1: the old poacher's prompt card on a new run (the longest line), in view and clear of
    // the action button, sticks, tool buttons and pause (it sits in the Company card's place).
    await page.evaluate(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.newRun(); });
    await page.waitForTimeout(400);
    const gc = await page.evaluate((others) => {
      document.getElementById('guideLine').textContent = "That's the whole job! The rest you'll learn.\nI'll be about when there's news.";
      const e = document.getElementById('guide');
      if (e.classList.contains('is-hidden')) return ['not shown'];
      const q = e.getBoundingClientRect();
      const out = [];
      if (q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight) out.push('off screen');
      for (const id of others) {
        const o = document.getElementById(id);
        if (!o || !o.getClientRects().length || o.closest('.is-hidden')) continue;
        const c = o.getBoundingClientRect();
        if (q.left < c.right && c.left < q.right && q.top < c.bottom && c.top < q.bottom) out.push('over ' + id);
      }
      return out.concat(['bottom ' + Math.round(q.bottom)]);
    }, OTHERS);
    check(`guide card at ${w}x${h}: in view, clear of the buttons and the minimap`, gc.length === 1, gc.join(', '));
    // 6a.1: the race board during the countdown and at the result (its tallest), in view and clear.
    await page.evaluate((s) => {
      localStorage.setItem('prismatic-rancher.save', JSON.stringify(s));
      window.__game.continueRun();
    }, { v: 26, x: -40, z: 42, shop: { waders: 1, course: 1 }, ranch: { slots: [3] } });
    await page.waitForFunction(() => window.__game.ranch().open >= 0, null, { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => window.__game.setMeet(4, 1e6));
    await page.waitForTimeout(150);
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(300);
    await page.keyboard.press('Digit2');
    await page.waitForFunction(() => window.__game.race().phase === 1, null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(200);
    const rb = await page.evaluate((others) => {
      for (const id of ['raceRun', 'racePay']) document.getElementById(id).classList.remove('is-hidden');
      document.getElementById('raceFuel').textContent = '99';
      document.getElementById('raceShrap').textContent = '99';
      const e = document.getElementById('raceBoard');
      if (!e.getClientRects().length) return ['not shown'];
      const q = e.getBoundingClientRect();
      const out = [];
      if (q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight) out.push('off screen');
      for (const id of others.concat(['guide'])) {
        const o = document.getElementById(id);
        if (!o || !o.getClientRects().length || o.closest('.is-hidden')) continue;
        const c = o.getBoundingClientRect();
        if (q.left < c.right && c.left < q.right && q.top < c.bottom && c.top < q.bottom) out.push('over ' + id);
      }
      return out.concat(['top ' + Math.round(q.top) + ' bottom ' + Math.round(q.bottom)]);
    }, OTHERS);
    check(`race board at ${w}x${h}: in view, clear of the buttons and the minimap`, rb.length === 1, rb.join(', '));
    if (touch) {
      // The leaf button shows only with a pip missing and a leaf held (4c.2), away from the barn
      // (pips refill there; 4d's kettle panel, the last one measured, stands inside its reach).
      await page.evaluate(() => {
        localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 10, x: 0, z: -30 }));
        window.__game.continueRun();
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => { window.__game.setCrop(25, 1); window.__game.setPips(1); });
      await page.waitForTimeout(300);
      const b = await page.evaluate(() => {
        const ids = ['btnAct', 'btnClamp', 'btnSwap', 'btnLeaf', 'btnPause', 'minimap'];
        const out = [];
        const r = ids.map((id) => { const e = document.getElementById(id); const q = e && e.getClientRects().length ? e.getBoundingClientRect() : null; if (!q) out.push(id + ' not shown'); return q; });
        for (let i = 0; i < ids.length; i++) {
          const a = r[i];
          if (!a) continue;
          if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) out.push(ids[i] + ' off screen');
          for (let j = i + 1; j < ids.length; j++) {
            const c = r[j];
            if (c && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) out.push(ids[i] + ' over ' + ids[j]);
          }
        }
        return out;
      });
      check(`touch buttons and minimap at ${w}x${h}: all in view, none overlapping`, b.length === 0, b.join(', '));
      // 5d: the new-entry mark at its widest (three traits and the Elder) beside the pips.
      const tl = await page.evaluate(() => {
        const e = document.getElementById('bookTell');
        e.classList.remove('is-hidden');
        e.textContent = '\u25cb\u25b2\u25c6\u265b';
        const q = e.getBoundingClientRect();
        const out = [];
        if (q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight) out.push('off screen');
        for (const id of ['minimap', 'btnPause']) {
          const c = document.getElementById(id).getBoundingClientRect();
          if (q.left < c.right && c.left < q.right && q.top < c.bottom && c.top < q.bottom) out.push('over ' + id);
        }
        e.classList.add('is-hidden');
        return out.concat(['right ' + Math.round(q.right)]);
      });
      check(`book mark at ${w}x${h}: in view, clear of the minimap and pause`, tl.length === 1, tl.join(', '));
    }
    await page.close();
  }
  await browser.close();
  const fails = results.filter((ok) => !ok).length;
  console.log(`RESULT layout ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
