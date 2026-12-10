// The playthrough bots' head (tools/check-jam.cjs loads it into the page; never part of the game).
// It plays through the game's own controls only (stick, action, tool, panel key and mode button),
// walking to everything, seeing what a player sees (unicorns within 45 m, the HUD, the panels), with
// the reaction time, aim, tapping speed and timing of its aptitude and the wants of its genre. It
// notes when each milestone is reached, where its time goes, and every spot it gets stuck at.
window.__jamBrain = function (who, K) {
  const g = window.__game;
  const A = K.aptitude[who.apt];
  const P = K.genre[who.genre];
  const log = { who, marks: {}, jams: [], time: {}, counts: {}, stalls: [], t: 0, end: null };
  const count = (n, k) => { log.counts[n] = (log.counts[n] || 0) + (k === undefined ? 1 : k); };
  const key = (n) => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + n, bubbles: true }));
  const btn = (id) => { const e = document.getElementById(id); if (e && e.getClientRects().length) e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 3 })); };
  const rnd = Math.random;
  let S; let H; let R; let V; let SH;
  let mode = 'YARD';
  let goal = 'start';
  let last = { x: 0, z: 9, t: 0 };
  let dodgeT = 0; let dodgeSide = 1; let dodgeN = 0; let want = null;
  let fireAt = 0; let mashAt = 0; let reactAt = 0; let pickAt = 0; let seenJet = -1; let dodgeJet = false;
  let angle = rnd() * 6.28; let ring = 0; let tripT = 0; let chase = { i: -1, t: 0 };
  let bad = {}; let shots = []; let tapPop = -1; let tapOk = false; let racing = false; let afkT = 60; let lastT = 0;
  let prog = { key: '', t: 0, goal: '' }; let faintsAt = []; let lastFaints = 0; let stuckFor = 0; let stuckAt = null;
  let buyTry = {}; let farmAt = 0; let chaseGive = 0; let arriveYard = 0; let wander = 0; let trimOk = false; let trimN = -1; let buckN = -1; let buckOk = false; let boardAt = 0; let betDone = -1; let betStep = 0; let elderTry = 0; let yardStart = 0; let modeTry = 0;

  // ---- getting about: straight at it, round the yard's walls by a walking map, side-steps off props
  const X0 = -48; const Z0 = -14; const NX = 100; const NZ = 40;
  let walls = null; let wallsFor = -1; let field = null; let fieldFor = '';
  function buildWalls() {
    walls = new Uint8Array(NX * NZ);
    const box = (cx, cz, w, d) => {
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const x = X0 + i + 0.5; const z = Z0 + j + 0.5;
        if (Math.abs(x - cx) < w / 2 + 0.75 && Math.abs(z - cz) < d / 2 + 0.75) walls[j * NX + i] = 1;
      }
    };
    box(0, 0, K.barn.width, K.barn.depth);
    for (let p = 0; p < R.pens; p++) box(K.penX(p), K.pens.z, K.pens.width, K.pens.depth);
    box(K.harv.x, K.harv.z, K.harv.width, K.harv.depth);
    wallsFor = R.pens;
    fieldFor = '';
  }
  const inMap = (x, z) => x > X0 + 1 && x < X0 + NX - 1 && z > Z0 + 1 && z < Z0 + NZ - 1;
  const cellOf = (x, z) => Math.floor(Math.min(NZ - 1, Math.max(0, z - Z0))) * NX + Math.floor(Math.min(NX - 1, Math.max(0, x - X0)));
  function buildField(tx, tz) {
    const k = Math.round(tx) + ',' + Math.round(tz) + ',' + R.pens;
    if (k === fieldFor) return;
    fieldFor = k;
    field = new Float32Array(NX * NZ).fill(1e9);
    const q = [cellOf(tx, tz)];
    field[q[0]] = 0;
    for (let h = 0; h < q.length; h++) {
      const c = q[h]; const i = c % NX; const j = (c - i) / NX;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di; const b = j + dj;
        if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
        const n = b * NX + a;
        if (walls[n]) continue;
        const d = field[c] + (di && dj ? 1.41 : 1);
        if (d < field[n] - 1e-3) { field[n] = d; q.push(n); }
      }
    }
  }
  // Round what is close by (crystal walls, props, posts, the office): a walking map of the 36 m about
  // the player, made while they are held up or a crystal chamber is near.
  const LN = 61; const LC = 0.6;
  let planT = -1; let plan = null; let planMade = -1;
  function makePlan(tx, tz) {
    planMade = S.t;
    const x0 = S.x - (LN / 2) * LC; const z0 = S.z - (LN / 2) * LC;
    const blocked = new Uint8Array(LN * LN);
    const pr = g.propHits().concat(g.postSpots().map((q) => ({ x: q.x, z: q.z, r: 0.6 }))).filter((h) => Math.abs(h.x - S.x) < 20 && Math.abs(h.z - S.z) < 20);
    const ws = [];
    for (const c of g.chambers()) if (Math.hypot(c.x - S.x, c.z - S.z) < 30) ws.push(...c.walls);
    for (let j = 0; j < LN; j++) for (let i = 0; i < LN; i++) {
      const x = x0 + (i + 0.5) * LC; const z = z0 + (j + 0.5) * LC;
      let b = pr.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.5);
      for (let k = 0; !b && k < ws.length; k++) {
        const w = ws[k]; const dx = x - w[0]; const dz = z - w[1];
        const u = Math.abs(dx * w[2] + dz * w[3]) - w[4]; const v = Math.abs(dx * w[3] - dz * w[2]) - w[5];
        b = Math.hypot(Math.max(0, u), Math.max(0, v)) < 0.5;
      }
      if (SH.course && Math.abs(x + 40) < 3.6 && Math.abs(z - 39.4) < 1.75) b = true;
      if (Math.abs(x) < K.barn.width / 2 + 0.5 && Math.abs(z) < K.barn.depth / 2 + 0.5) b = true;
      blocked[j * LN + i] = b ? 1 : 0;
    }
    const mid = Math.floor(LN / 2) * LN + Math.floor(LN / 2);
    const from = new Int32Array(LN * LN).fill(-1);
    from[mid] = mid;
    const q = [mid];
    let best = mid; let bd = 1e9;
    for (let h = 0; h < q.length; h++) {
      const c = q[h]; const i = c % LN; const j = (c - i) / LN;
      const d = Math.hypot(x0 + (i + 0.5) * LC - tx, z0 + (j + 0.5) * LC - tz);
      if (d < bd) { bd = d; best = c; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + a; const nj = j + b;
        if (ni < 0 || nj < 0 || ni >= LN || nj >= LN) continue;
        const n = nj * LN + ni;
        if (from[n] >= 0 || (blocked[n] && (!blocked[c] || Math.abs(ni - (LN >> 1)) + Math.abs(nj - (LN >> 1)) > 2))) continue;
        from[n] = c;
        q.push(n);
      }
    }
    plan = [];
    for (let c = best; c !== mid; c = from[c]) plan.push({ x: x0 + ((c % LN) + 0.5) * LC, z: z0 + (Math.floor(c / LN) + 0.5) * LC });
    plan.reverse();
    if (q.length < 400) jam('walled in: cannot walk out', `${q.length} cells of ${LC} m reachable; ${around()}`);
  }
  // The next step of the plan, as a direction; null when there is none.
  function planStep(tx, tz) {
    if (S.ring === 2 && g.chambers().some((c) => Math.hypot(c.x - S.x, c.z - S.z) < c.r + 5)) planT = Math.max(planT, S.t + 1);
    if (S.t > planT) return null;
    if (S.t - planMade > 0.8) makePlan(tx, tz);
    while (plan.length && Math.hypot(plan[0].x - S.x, plan[0].z - S.z) < 0.45) plan.shift();
    if (!plan.length) return null;
    const n = plan[0];
    return { x: n.x - S.x, z: n.z - S.z };
  }
  function bot(x, z, run, ax, az) { g.bot(x, z, run, ax || 0, az || 0); want = Math.hypot(x, z) > 0.2 ? { x, z } : null; }
  function stop() { bot(0, 0, false); }
  // Walks to a place; the distance left.
  function to(x, z, run, ax, az) {
    const D = Math.hypot(x - S.x, z - S.z);
    let dx = x - S.x; let dz = z - S.z;
    if (wallsFor !== R.pens) buildWalls();
    if (inMap(S.x, S.z) && D > 1.2) {
      buildField(inMap(x, z) ? x : Math.max(X0 + 1, Math.min(X0 + NX - 2, x)), inMap(x, z) ? z : Math.max(Z0 + 1, Math.min(Z0 + NZ - 2, z)));
      const c = cellOf(S.x, S.z); const i = c % NX; const j = (c - i) / NX;
      let best = field[c] >= 1e9 ? 1e9 : field[c] - 1e-3; let bi = -1; let bj = -1;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        const a = i + di; const b = j + dj;
        if (a < 0 || b < 0 || a >= NX || b >= NZ || walls[b * NX + a]) continue;
        if (walls[(j + Math.round(dj / 2)) * NX + i + Math.round(di / 2)] && field[c] < 1e9) continue;
        const f = field[b * NX + a];
        if (f < best) { best = f; bi = a; bj = b; }
      }
      if (bi >= 0 && best > 1.5) { dx = X0 + bi + 0.5 - S.x; dz = Z0 + bj + 0.5 - S.z; }
    }
    const way = D > 1.5 ? planStep(x, z) : null;
    if (way) { dx = way.x; dz = way.z; }
    const d = Math.hypot(dx, dz) || 1;
    let mx = dx / d; let mz = dz / d;
    if (dodgeT > S.t) { const a = mx; mx = -mz * dodgeSide; mz = a * dodgeSide; }
    bot(D < 0.4 ? 0 : mx, D < 0.4 ? 0 : mz, run && D > 1.5, ax, az);
    return D;
  }
  function jam(kind, detail) {
    const e = log.jams.find((j) => j.kind === kind && j.goal === goal && Math.hypot(j.x - S.x, j.z - S.z) < 6);
    if (e) { e.n++; return; }
    if (log.jams.length < 80) log.jams.push({ kind, goal, t: Math.round(S.t), x: Math.round(S.x), z: Math.round(S.z), detail: detail || '', n: 1 });
  }
  // What stands about the player.
  function around() {
    const out = [];
    for (const h of g.propHits()) { const d = Math.hypot(h.x - S.x, h.z - S.z); if (d < 2.5) out.push('prop ' + d.toFixed(1)); }
    for (const c of g.chambers()) { const d = Math.hypot(c.x - S.x, c.z - S.z); if (d < 11) out.push('crystal chamber ' + d.toFixed(1)); }
    for (const u of g.unicorns()) if (u.state && Math.hypot(u.x - S.x, u.z - S.z) < 2.5) out.push('unicorn');
    for (const m of g.mudPools()) if (Math.hypot(m.x - S.x, m.z - S.z) < m.r) out.push('mud');
    for (const q of g.postSpots()) if (Math.hypot(q.x - S.x, q.z - S.z) < 2) out.push('post');
    if (SH.course && Math.hypot(S.x + 40, S.z - 39.4) < 5) out.push('race office');
    const E = g.elder();
    if (E.on && Math.hypot(E.x - S.x, E.z - S.z) < 8) out.push('the Elder ' + Math.hypot(E.x - S.x, E.z - S.z).toFixed(1) + ' phase ' + E.phase);
    for (const q of E.craters || []) { const d = Math.hypot(q.x - S.x, q.z - S.z); if (d < q.r + 3) out.push('crater ' + d.toFixed(1) + ' of ' + q.r + ' at ' + Math.round((Math.atan2(q.z - S.z, q.x - S.x) * 180) / Math.PI)); }
    return out.slice(0, 9).join(', ') || 'nothing seen near';
  }
  // Pushing and not moving: side-step; not free after 8 s is a jam.
  function watchMove() {
    if (S.t - last.t < 1) return;
    const moved = Math.hypot(S.x - last.x, S.z - last.z);
    const stuck = want && moved < 0.5 && H.down <= 0 && !racing && H.tieTarget < 0;
    // A plan knows the walls, not the Elder on its lead: past ten seconds, side-step.
    if (stuck && stuckFor >= 2 && stuckFor < 10) planT = S.t + 8;
    if (stuck && S.t > planT) {
      dodgeT = S.t + Math.min(2.4, 0.5 + 0.3 * dodgeN);
      dodgeSide = -dodgeSide;
      dodgeN++;
    } else if (moved > 1) dodgeN = Math.max(0, dodgeN - 1);
    // Pushing for six of the last eight seconds without getting anywhere is a jam.
    stuckFor = stuck ? stuckFor + 1 : Math.max(0, stuckFor - (moved > 1.5 ? 3 : 0.5));
    if (stuckFor >= 8) {
      jam('cannot get through', around());
      stuckFor = 0;
      // A plan that leads into a wall would hold for ever: walk aside for a moment.
      dodgeT = S.t + 1 + rnd() * 2;
      dodgeSide = -dodgeSide;
      planT = S.t + 12;
      angle += 2;
      if (chase.i >= 0) bad[chase.i] = S.t + 30;
    }
    last = { x: S.x, z: S.z, t: S.t };
  }

  // ---- pressing panels
  function pick(n) {
    if (S.t < pickAt) return false;
    pickAt = S.t + 0.35 + A.react;
    key(n);
    return true;
  }
  const atP = (x, z, r) => Math.hypot(S.x - x, S.z - z) < (r || 0.9);
  // Goes to a panel spot; true once its panel is up.
  function panel(x, z) {
    if (R.open >= 0 && atP(x, z, 1.3)) { stop(); return true; }
    if (to(x, z, A.run) < 0.5 && R.open < 0) stop();
    return R.open >= 0 && atP(x, z, 1.3);
  }

  // ---- hunting
  function ringWant() {
    const top = SH.suit ? 3 : SH.earmuffs ? 2 : SH.waders ? 1 : 0;
    if (P.explore && log.t < 2400) return Math.min(3, 1 + Math.floor(log.t / 600));
    if (P.home && rnd() < 0.8) return 0;
    if (P.deep) return top;
    return Math.max(0, top - (rnd() < 0.4 ? 1 : 0));
  }
  const RINGS = [90, 215, 380, 540];
  function startTrip() {
    if (H.nets <= 0 && atP(0, 0, 11)) {
      jam('sets out from the barn with no nets', `${g.netsLanded()} lie missed in the field`);
      // Looks where it remembers missing; with no idea, wanders out to search, as a player would.
      if (!shots.length) { const a = rnd() * 6.28; shots.push({ x: Math.cos(a) * 60, z: Math.sin(a) * 60, t: S.t }); }
    }
    mode = 'OUT';
    ring = ringWant();
    tripT = S.t;
    angle = rnd() * 6.28;
    chase = { i: -1, t: 0 };
    bad = {};
    count('trips');
  }
  function target(us) {
    let best = null; let bd = K.see * K.see;
    for (const u of us) {
      if (u.state === 0 || u.state === 9 || bad[u.i] > S.t) continue;
      if (u.bloat === 1 && (H.corks <= 0 && A.cork)) continue;
      let d = (u.x - S.x) ** 2 + (u.z - S.z) ** 2;
      if (u.state === 6) d *= 0.1;
      if (P.rare) d /= 1 + u.color;
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }
  // By the ring it is in: seconds, ties won and lost; and where the Horn-Shrapnel comes from.
  log.rings = [];
  log.shrap = {};
  function ringLog(k) { while (log.rings.length <= k) log.rings.push({ secs: 0, tied: 0, broke: 0, knocked: 0 }); return log.rings[k]; }
  let was = null;
  function watchShrap() {
    const b = g.bounty(); const h = g.harv(); const u = g.sustain();
    const now = { s: R.res[2], spent: SH.spent[2], filled: b.filled, collected: h.collected, trims: u.trims, r: g.office().paid };
    if (was) {
      const d = now.s - was.s + now.spent - was.spent;
      if (d > 0) { const k = now.filled > was.filled ? 'bounty' : now.trims > was.trims ? 'trim' : now.r > was.r ? 'race' : 'harvest'; log.shrap[k] = (log.shrap[k] || 0) + d; }
    }
    was = now;
    ringLog(S.ring).secs += Math.max(0, S.t - lastT);
  }
  let tied = null;
  // A tie that ended without a catch: the unicorn broke free (or the player was knocked down).
  function watchTie() {
    if (H.tieTarget >= 0) { const u = g.unicorns().find((q) => q.i === H.tieTarget); if (u) tied = { cart: H.cart, knocks: H.knocks, color: u.color, big: u.big, ring: S.ring }; return; }
    if (!tied) return;
    const br = ringLog(tied.ring);
    if (H.cart > tied.cart) { count('tied'); br.tied++; }
    else if (H.knocks > tied.knocks) { count('knocked down in a tie'); br.knocked++; }
    else { br.broke++; count('broke free'); count('broke free: ' + (tied.big ? 'big ' : '') + (tied.color < 4 ? 'common' : tied.color < 8 ? 'uncommon' : 'rare')); }
    tied = null;
  }
  function tie(u) {
    // A gas tell: let go and step away, when quick enough.
    const j = g.jet();
    if (j.on && j.tell > 0) {
      if (seenJet !== j.fired) { seenJet = j.fired; dodgeJet = rnd() < A.dodge; reactAt = S.t + A.react; }
      if (dodgeJet && S.t > reactAt) { const d = Math.hypot(S.x - j.x, S.z - j.z) || 1; bot((S.x - j.x) / d, (S.z - j.z) / d, true); return; }
    }
    if (Math.hypot(u.x - S.x, u.z - S.z) > 1.7) to(u.x, u.z, false); else stop();
    let n = 0;
    while (mashAt < S.t && n < 3) { mashAt = Math.max(mashAt, S.t - 0.2) + 1 / A.mash; n++; }
    if (n) g.action(n);
  }
  function shoot(u, d) {
    if (S.t < fireAt || d > A.fireFrom || H.nets <= 0) return;
    fireAt = S.t + 0.4 + A.react;
    g.action(1);
    count('nets fired');
    const a = H.facing;
    shots.push({ x: S.x - Math.sin(a) * 14, z: S.z - Math.cos(a) * 14, t: S.t });
    if (shots.length > 8) shots.shift();
  }
  // The missed nets it can see: the white rings on the minimap (up to 60 m away).
  function nearNet() {
    if (g.netsLanded() === 0) return null;
    const m = g.minimap();
    let best = null; let bd = 1e9;
    for (const q of m.marks) {
      if (q.kind !== 5) continue;
      const x = S.x + (q.x - m.size / 2) / m.k; const z = S.z + (q.y - m.size / 2) / m.k;
      const d = Math.hypot(x - S.x, z - S.z);
      if (d < bd) { bd = d; best = { x, z, d }; }
    }
    return best;
  }
  function hunt() {
    log.time.hunt = (log.time.hunt || 0) + (S.t - lastT);
    const us = g.unicorns();
    if (H.tieTarget >= 0) {
      const u = us.find((q) => q.i === H.tieTarget);
      if (u) { goal = 'tie'; tie(u); return; }
    }
    if (H.cart >= H.capacity || S.t - tripT > A.trip || (H.nets <= 0 && !nearNet() && !shots.length)) { mode = 'HOME'; if (H.cart < H.capacity && S.t - tripT > A.trip) { count('trips that ran long'); } return; }
    const r = Math.hypot(S.x, S.z);
    const ready = ring === 0 || r > [0, 165, 322, 482][ring];
    const tangled = us.find((q) => q.state === 6 && Math.hypot(q.x - S.x, q.z - S.z) < 16);
    const u = tangled || (ready && H.nets > 0 ? target(us) : null);
    if (u) {
      goal = 'catch';
      if (chase.i !== u.i) chase = { i: u.i, t: S.t };
      if (S.t - chase.t > A.chase && u.state !== 6) { bad[u.i] = S.t + 40; chase.i = -1; count('gave up a chase'); return; }
      const d = Math.hypot(u.x - S.x, u.z - S.z);
      let ax = u.x - S.x; let az = u.z - S.z;
      const e = Math.sin(S.t * 3.1 + u.i) * A.aim;
      const c = Math.cos(e); const s = Math.sin(e);
      const run = u.state === 6 || u.state === 4 || u.state === 5 || !A.sneak || d > 24;
      to(u.x, u.z, run, ax * c - az * s, ax * s + az * c);
      if (u.state === 6) return;
      if (u.bloat === 1 && A.cork) { if (d < 2.6 && S.t > fireAt) { fireAt = S.t + 0.6; g.press('cork', 1); } return; }
      shoot(u, d);
      return;
    }
    // Missed nets lying about: those on the minimap, else where it remembers missing.
    if (H.nets <= 2) {
      const q = nearNet();
      if (q || (H.nets <= 0 && shots.length && g.netsLanded() > 0)) {
        goal = 'fetch nets';
        log.time['fetch nets'] = (log.time['fetch nets'] || 0) + (S.t - lastT);
        if (q) to(q.x, q.z, true);
        else if (to(shots[0].x, shots[0].z, true) < 4) shots.shift();
        return;
      }
    }
    if (H.nets <= 0) { mode = 'HOME'; return; }
    goal = 'look for unicorns in ring ' + ring;
    angle += (S.t - lastT) * 6 / RINGS[ring];
    const w = A.lost ? Math.sin(S.t * 0.2) * 20 : 0;
    const tx = Math.cos(angle) * (RINGS[ring] + w); const tz = Math.sin(angle) * (RINGS[ring] + w);
    to(tx, tz, true);
  }

  // ---- the yard
  const keepPens = () => (P.keep && R.harvests >= 3 && (A.feeds || log.t > 2400) ? Math.min(P.keep, R.pens - 1) : 0);
  function holds(p) { return (R.slots[p * 2] >= 0 ? 1 : 0) + (R.slots[p * 2 + 1] >= 0 ? 1 : 0); }
  function wants() {
    const gear = SH.harness ? null : { k: 1, at: K.shop, kind: 2, price: K.gear[SH.waders + SH.earmuffs + SH.suit], n: 'gear ' + (SH.waders + SH.earmuffs + SH.suit + 1) };
    const C = g.crops(); const W = g.worker(); const M = g.machine(); const T = g.troll(); const O = g.orc();
    const all = {
      gear,
      belt: SH.belt < 2 ? { k: 3, at: K.shop, kind: 0, price: 90, n: 'belt' } : null,
      pen: R.pens < 6 ? { k: 2, at: K.shop, kind: 1, price: 200 + 50 * (R.pens - 4), n: 'pen' } : null,
      plot: C.owned < 8 ? { k: 4, at: K.shop, kind: 1, price: 80 + 30 * (C.owned - 4), n: 'plot' } : null,
      course: SH.waders && !SH.course ? { k: 5, at: K.shop, kind: 1, price: 300, n: 'racecourse' } : null,
      goblin: W.tier < (P.hire || 1) ? { k: 1, at: { x: K.worker.x, z: 7.2 }, kind: 1, price: K.goblin[W.tier], n: 'goblin ' + (W.tier + 1) } : null,
      pump: SH.waders && M.level[0] < (P.tiers ? 3 : 1) ? { k: M.owned[0] ? 3 : 1, at: { x: K.machine.x, z: 7.2 }, kind: 0, price: K.tiers.machine.prices[0][M.level[0]], n: 'pump ' + (M.level[0] + 1) } : null,
      troll: SH.waders && T.tier < (P.tiers ? 4 : 1) ? { k: 1, at: { x: K.troll.x, z: 7.4 }, kind: 1, price: K.tiers.troll.prices[T.tier], n: 'troll ' + (T.tier + 1) } : null,
      orc: SH.waders && O.tier < (P.tiers ? 4 : 1) && (!P.tiers || SH.harness) ? { k: 1, at: { x: K.orc.x, z: 7.4 }, kind: 2, price: K.tiers.orc.prices[O.tier], n: 'orc ' + (O.tier + 1) } : null,
    };
    const saved = {};
    for (const n of P.buy) {
      const it = all[n];
      if (!it) continue;
      if (R.res[it.kind] >= it.price && !saved[it.kind]) return it;
      // A careful player saves for the first thing on the list; a careless one buys what it can.
      if (A.plan) saved[it.kind] = 1;
    }
    return null;
  }
  function yard() {
    log.time.yard = (log.time.yard || 0) + (S.t - lastT);
    if (H.down > 0) return;
    V = g.harv();
    // The pop tap.
    if (V.phase === 2) {
      goal = 'pop tap';
      if (!V.inReach) { to(14, 8, true); return; }
      if (tapPop !== V.pops) { tapPop = V.pops; tapOk = rnd() < A.tap; }
      if (A.reads || log.t > 20) {
        if (tapOk ? V.mark > 0.64 && V.mark < 0.78 : V.mark > 0.15 && V.mark < 0.5) g.action(1);
      }
      stop();
      return;
    }
    if (V.debris > 0) {
      goal = 'collect';
      const D = g.debris();
      let b = null; let bd = 1e9;
      for (const q of D) { const d = Math.hypot((q.x !== undefined ? q.x : q[0]) - S.x, (q.z !== undefined ? q.z : q[1]) - S.z); if (d < bd) { bd = d; b = q; } }
      if (b) { to(b.x !== undefined ? b.x : b[0], b.z !== undefined ? b.z : b[1], true); return; }
    }
    // The tamed Elder.
    if (g.elder().rodeo.atSpot) {
      goal = 'send the Elder';
      if (panel(4.6, 12)) pick(3);
      return;
    }
    if (A.bounty && S.t > boardAt) {
      const B = g.bounty();
      const have = R.slots.filter((c) => c >= 0);
      const k = B.color.findIndex((c, n) => c >= 0 && B.wait[n] === 0 && have.includes(c));
      if (k >= 0) { goal = 'bounty'; if (panel(-7.5, 6.8) && pick(k + 1)) boardAt = S.t + 3; return; }
    }
    const F = g.feed();
    if (A.feeds) {
      for (let p = 0; p < R.pens; p++) {
        if (!holds(p) || F.food[p] > 110) continue;
        const C = g.crops();
        if (F.carry === 0) {
          if (C.store[0] <= 0) { if (S.t > farmAt) count('no grass to feed with'); break; }
          goal = 'take feed';
          if (to(-3.5, 7.0, true) < 1 && g.feed().actFeed && S.t > pickAt) { pickAt = S.t + 0.4; g.action(1); }
          return;
        }
        goal = 'feed a pen';
        if (to(K.penX(p), K.penZ, true) < 0.8 && g.feed().actFeed && S.t > pickAt) { pickAt = S.t + 0.4; g.action(1); }
        return;
      }
    }
    if (P.farm && S.t > farmAt) {
      const C = g.crops();
      for (let k = 0; k < C.owned; k++) {
        const c = C.plot[k];
        const ripe = c < 0 || C.plotT[k] >= (c === 0 ? 240 : 300);
        if (!ripe) continue;
        goal = 'tend plots';
        if (panel(C.plotXs[k], 1.0) && pick(2)) count('plots tended');
        return;
      }
      farmAt = S.t + 20;
    }
    // Kept pens: set their work, collect, trim.
    const kp = keepPens();
    for (let p = 0; p < kp; p++) {
      const m = [0, 1, 2][p % 3];
      if (R.modes[p] !== m && holds(p)) {
        goal = 'set a pen to ' + ['breed', 'tap', 'trim'][m];
        if (panel(K.penX(p), K.penZ) && S.t > pickAt) { pickAt = S.t + 0.6; btn(['btnModeBreed', 'btnModeTap', 'btnModeTrim'][m]); if (++modeTry > 40) { jam('a pen mode button does nothing'); modeTry = 0; } }
        return;
      }
      const U = g.sustain();
      if (R.modes[p] === 1 && U.store[p] >= 5) { goal = 'collect a tank'; if (panel(K.penX(p), K.penZ)) pick(3); return; }
      if (R.modes[p] === 2 && (U.horn[p * 2] >= 1 || U.horn[p * 2 + 1] >= 1)) {
        goal = 'trim horns';
        if (panel(K.penX(p), K.penZ)) {
          if (trimN !== U.trims) { trimN = U.trims; trimOk = rnd() < A.tap; }
          if (trimOk ? U.mark > 0.64 && U.mark < 0.78 : U.mark > 0.1 && U.mark < 0.5) pick(3);
        }
        return;
      }
    }
    const it = wants();
    if (it && !(buyTry[it.n] > S.t)) {
      goal = 'buy ' + it.n;
      if (panel(it.at.x, it.at.z !== undefined ? it.at.z : 6.9)) {
        if (pick(it.k)) { buyTry['#' + it.n] = (buyTry['#' + it.n] || 0) + 1; if (buyTry['#' + it.n] > 6) { jam('a counter press does nothing', it.n); buyTry[it.n] = S.t + 120; buyTry['#' + it.n] = 0; } }
      }
      return;
    }
    // Send what is not kept (and the intake) to the harvester.
    const fit = SH.course && (P.race || (P.tryRace && log.marks['first race'] === undefined)) ? 1 : 0;
    if (V.queued < SH.belt && (V.phase === 0 || SH.belt > 1) && V.phase !== 2) {
      for (let p = kp; p < R.pens; p++) {
        const from = p === kp && fit ? 2 : 0;
        const k = R.slots[p * 2 + from] >= 0 && from < 2 ? 0 : R.slots[p * 2 + 1] >= 0 && from < 2 ? 1 : -1;
        if (k < 0) continue;
        if (!A.reads && rnd() < 0.0005) { count('forgot the harvest'); startTrip(); return; }
        goal = 'send to the harvester';
        if (panel(K.penX(p), K.penZ)) pick(k + 1);
        return;
      }
      for (let k = 0; k < 2; k++) if (R.slots[12 + k] >= 0) { goal = 'send from the intake'; if (panel(4.6, 12)) pick(k + 1); return; }
    }
    if (V.phase !== 0 || V.queued > 0) { goal = 'wait for the harvester'; log.time['wait harvester'] = (log.time['wait harvester'] || 0) + (S.t - lastT); to(14, 8, false); return; }
    if (H.cart > 0) {
      // Home with a cart that will not unload: the pens are full.
      goal = 'pens full';
      count('pens full');
      if (kp && holds(0)) { if (panel(K.penX(0), K.penZ)) pick(1); return; }
    }
    if (elderGo()) return;
    startTrip();
  }
  function home() {
    log.time.travel = (log.time.travel || 0) + (S.t - lastT);
    goal = 'go home';
    if (to(0, 9, true) < 2.5) { mode = 'YARD'; yardStart = S.t; arriveYard = S.t; }
    if (A.helps && H.pips < 3 && g.hunt().leaves >= 0) g.press('leaf', 1);
  }

  // ---- races
  function raceGo() {
    if (!SH.course) return false;
    const r = g.race();
    if (r.mine && r.phase > 0) {
      if (!racing) { racing = true; count('races'); g.autoBot('race', A.lane, A.push, A.counter, A.boost); }
      goal = 'race';
      return true;
    }
    if (racing) { racing = false; g.autoBot('off'); if (r.place <= 1) count('races won'); count('race places', r.place); }
    if (!P.race && !(P.tryRace && log.marks['first race'] === undefined)) return false;
    const m = g.meet();
    const o = g.office();
    const near = atP(-40, 42, 2);
    const fit = R.slots.slice(0, 12).some((c, i) => c >= 0 && R.genes[i] < 3 * 8192);
    const on = (m.phase === 1 && m.t < 45) || m.phase === 2 || (m.phase === 3 && near) || (m.phase === 4 && !m.rode && fit);
    if (!on && !((o.fuel > 0 || o.shrap > 0) && near)) return false;
    if (mode === 'OUT' && H.tieTarget >= 0) return false;
    goal = 'race meet';
    log.time['race meet'] = (log.time['race meet'] || 0) + (S.t - lastT);
    if (!panel(-40, 42)) return true;
    if ((o.fuel > 0 || o.shrap > 0) && o.view === 0) { pick(3); return true; }
    if (P.bet && m.phase === 2 && m.bet < 0 && R.res[0] >= 5) {
      if (o.view === 1) { pick(4); return true; }
      if (o.view === 0) { pick(2); return true; }
      if (betStep++ % 2 === 0 && rnd() < 0.7) pick(1); else if (pick(3)) count('bets');
      return true;
    }
    if (!m.rode && fit && (m.phase === 2 || m.phase === 4)) {
      if (o.view === 2) pick(4); else if (o.view === 0) pick(1); else pick(2);
      return true;
    }
    stop();
    return true;
  }

  // ---- the Elder
  function elderGo() {
    if (!SH.harness || P.noElder) return false;
    if (elderTry > S.t) return false;
    const E = g.elder();
    if (E.rodeo.atSpot || E.phase === 6 || E.phase === 7 || V && V.elder) return false;
    mode = 'ELDER';
    count('Elder trips');
    angle = rnd() * 6.28;
    tripT = S.t;
    return true;
  }
  function elderStep() {
    log.time.elder = (log.time.elder || 0) + (S.t - lastT);
    const E = g.elder();
    const Q = E.rodeo;
    if (E.phase === 6 || E.phase === 7 || Q.atSpot) { mode = 'HOME'; return; }
    if (S.t - tripT > 900) { jam('the Elder takes over 15 minutes', `clips ${Q.clips} throws ${Q.throws} tames ${Q.tames}`); mode = 'HOME'; elderTry = S.t + 120; return; }
    if (Q.riding) {
      goal = 'rodeo';
      const b = Q.buck;
      if (b.phase === 1 && buckN !== b.told && b.told < 0.15) { buckN = b.told; buckOk = rnd() < A.buck; }
      const push = b.phase === 2 || (b.phase === 1 && b.told > A.react);
      if (push && buckOk) bot(-b.side * b.ax, -b.side * b.az, false); else stop();
      return;
    }
    if (E.on && E.phase === 4) { goal = 'lead the Elder home'; to(8, 12, false); return; }
    if (E.on && E.phase === 5) { goal = 'take up the lead'; if (Q.canClip) { stop(); if (S.t > pickAt) { pickAt = S.t + 0.5; g.action(1); } } else to(E.x, E.z, true); return; }
    const r0 = Math.hypot(S.x, S.z);
    if (S.ring < 3 || (r0 < 525 && !(E.on && Math.hypot(E.x - S.x, E.z - S.z) < 30 && r0 > 500))) { if (H.cart > 0 && H.pips < 2) { mode = 'HOME'; return; } goal = 'walk to the volcano'; angle = Math.hypot(S.x, S.z) > 300 ? Math.atan2(S.z, S.x) : angle; to(Math.cos(angle) * 545, Math.sin(angle) * 545, true); return; }
    if (!E.on) { goal = 'look for the Elder'; stop(); return; }
    const d = Math.hypot(E.x - S.x, E.z - S.z) || 1;
    if (E.phase === 2) {
      goal = 'clip the harness';
      if (Q.canClip) { stop(); if (S.t > pickAt) { pickAt = S.t + 0.4; g.action(1); } } else to(E.x, E.z, true);
      return;
    }
    if (E.phase === 1) {
      const bd = Math.hypot(S.x - E.bx, S.z - E.bz) || 1;
      if (E.told > A.react && bd < (E.big ? 6 : 4) && rnd() < 0.2 + A.dodge) {
        goal = 'dodge a blast';
        // Out of the ring, round toward the Elder after a big one.
        let ax = (S.x - E.bx) / bd; let az = (S.z - E.bz) / bd;
        if (bd < 0.5) { ax = (E.z - S.z) / d; az = -(E.x - S.x) / d; }
        bot(ax, az, true);
        return;
      }
    }
    goal = 'wait for the big blast';
    if (d > 13) to(E.x, E.z, true); else if (d < 8) bot((S.x - E.x) / d + S.x / r0, (S.z - E.z) / d + S.z / r0, false); else if (r0 < 515) bot(S.x / r0, S.z / r0, false); else if (r0 > 620) bot(-S.x / r0, -S.z / r0, false); else bot((E.z - S.z) / d * 0.6, -(E.x - S.x) / d * 0.6, false);
  }

  // ---- what has been reached, and what has not moved for a long while
  function mark(n, ok) { if (ok && log.marks[n] === undefined) log.marks[n] = Math.round(log.t); }
  function watch() {
    const sh = SH; const B = g.book(); const E = g.elder(); const M = g.meet();
    mark('first net hit', H.tieTarget >= 0 || H.cart > 0);
    mark('first catch', H.cart > 0);
    mark('first delivery', H.delivered > 0);
    mark('first harvest', R.harvests > 0);
    mark('first pay', R.res[0] + R.res[1] + R.res[2] > 0);
    mark('waders', sh.waders); mark('earmuffs', sh.earmuffs); mark('suit', sh.suit); mark('harness', sh.harness);
    mark('racecourse', sh.course); mark('first race', g.race().races > 0); mark('first bet', M.bets > 0);
    // Money in and out, and when each helper's tier was bought (tuning, 2026-12-11).
    for (let k = 1; k <= 4; k++) { mark('goblin T' + k, g.worker().tier >= k); mark('troll T' + k, g.troll().tier >= k); mark('orc T' + k, g.orc().tier >= k); mark('pump L' + k, g.machine().level[0] >= k); }
    mark('6 pens', R.pens >= 6); mark('goblin hired', g.worker().tier > 0); mark('first foal', g.breed().births > 0);
    mark('first bounty', g.bounty().filled > 0); mark('rode the Elder', E.rodeo.clips > 0); mark('tamed the Elder', E.rodeo.tames > 0);
    mark('Elder at the spot', E.rodeo.delivered > 0); mark('ending', g.harv().elderPops > 0); mark('book half', B.count >= 10); mark('book full', B.count >= 20);
    mark('bog', S.ring >= 1); mark('caverns', S.ring >= 2); mark('volcano', S.ring >= 3);
    if (H.faints > lastFaints) {
      faintsAt = faintsAt.filter((t) => S.t - t < 600);
      faintsAt.push(S.t);
      count('faints');
      count('faints in ring ' + (log.wasRing || 0));
      if (faintsAt.length >= 3) jam('faints three times in ten minutes', 'ring ' + log.wasRing);
      mode = 'YARD';
    }
    lastFaints = H.faints;
    log.wasRing = S.ring;
    // Progress: anything that moves the player on.
    const k = [H.delivered, R.harvests, sh.buys, R.pens, g.breed().births, g.race().races, M.bets, E.rodeo.clips, E.rodeo.tames, E.rodeo.delivered, B.count, g.crops().harvests, g.worker().tier].join();
    if (k !== prog.key) {
      const gap = log.t - prog.t;
      if (gap > 300 && mode !== 'AFK' && prog.key) log.stalls.push({ from: Math.round(prog.t), secs: Math.round(gap), goal: prog.goal, ring: S.ring });
      prog = { key: k, t: log.t, goal };
    } else if (log.t - prog.t > 600 && !prog.told && !P.afk) { prog.told = true; jam('nothing gained for 10 minutes', `${mode}, cart ${H.cart}, nets ${H.nets}, res ${R.res.join('/')}`); }
    if (mode !== 'AFK') prog.goal = goal;
    log.state = { t: Math.round(log.t), mode, goal, x: Math.round(S.x), z: Math.round(S.z), ring: S.ring, res: R.res, pens: R.pens, harvests: R.harvests, delivered: H.delivered, knocks: H.knocks, faints: H.faints, book: B.count, escapes: g.feed().escapes, births: g.breed().births, shop: sh };
  }

  // A fault the game's own monitor saw: what stood where.
  let seenV = 0;
  function watchFaults() {
    const v = g.violations();
    if (v.length <= seenV) return;
    for (const m of v.slice(seenV, seenV + 2)) jam('FAULT ' + m, 'states ' + g.unicorns().filter((u) => g.chambers().some((c) => Math.abs(Math.hypot(c.x - u.x, c.z - u.z) - c.r - 0.6) < 1)).map((u) => `${u.state}${u.big ? 'big' : ''}`).join(',') + ' down ' + H.down.toFixed(1));
    seenV = v.length;
  }

  let n = 0;
  let nextWatch = 0;
  function think() {
    const sc = g.scene();
    if (sc === 'ending') { const e = g.ending(); if (e.closeShown) { btn('btnEndClose'); document.getElementById('btnEndClose').click(); } return; }
    if (sc !== 'play') { if (sc === 'pause' || sc === 'title') count('left play: ' + sc); return; }
    S = g.state(); H = g.hunt(); R = g.ranch(); SH = g.shop();
    log.t = S.t;
    if (!log.earn) { log.earn = [0, 0, 0]; log.spend = [0, 0, 0]; log.was = R.res.slice(); log.hist = []; }
    for (let k = 0; k < 3; k++) { const d = R.res[k] - log.was[k]; if (d > 0) log.earn[k] += d; else log.spend[k] -= d; log.was[k] = R.res[k]; }
    if (S.t > log.hist.length * 600 + 600) log.hist.push([R.res.slice(), log.earn.slice(), R.harvests, g.troll().fetched, g.worker().chores || 0]);
    if (P.afk) {
      // Plays three minutes, puts the phone down for five with the game still open.
      const c = S.t % 480;
      if (c > 180) { mode = mode === 'AFK' ? mode : 'AFK'; stop(); goal = 'away'; if (S.t > nextWatch) { nextWatch = S.t + 2; watch(); } lastT = S.t; return; }
      if (mode === 'AFK') mode = Math.hypot(S.x, S.z) < 20 ? 'YARD' : H.cart > 0 ? 'HOME' : 'OUT';
    }
    watchMove();
    watchShrap();
    watchTie();
    watchFaults();
    if (H.down > 0) { lastT = S.t; return; }
    if (!raceGo() && !racing) {
      if (mode === 'OUT') hunt();
      else if (mode === 'HOME') home();
      else if (mode === 'ELDER') elderStep();
      else yard();
    }
    if (S.t > nextWatch) { nextWatch = S.t + 2; watch(); }
    lastT = S.t;
  }
  const loop = () => { try { think(); } catch (e) { log.error = e.message + ' ' + (e.stack || '').split('\n')[1]; log.errors = (log.errors || 0) + 1; } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  return log;
};
