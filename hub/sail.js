// Отлёт: рисует sail-plan.js на настоящем городе игрока. Ход, пропуск, звук и «меньше движения» общие со вступлением: их крутит crash.js.
// Отлёт к этому мигу уже записан целиком, сцена только показывает колонию из сохранения: закрыть игру можно в любом кадре.
// Sail.play({ view, colony, was, now, home, calm, mute, onMute, short, done }). colony: запись из space.worlds, null: только посадка (вернулись после перезагрузки).
// was, now: сколько шишек было и стало. short: пересмотр, без посадки. Sail.guest(colony): город колонии для view.visit и view.photo.
const Sail = (() => {
  const C = SailPlan, A = CrashArt, I = A.ink, { ease, at, lerp, clamp, back: pop, rnd } = C, TAU = Math.PI * 2, X0 = TOWN.WRECK.x, WY = TOWN.WRECK.y, IDS = ['kisel', 'valenok', 'glaz'], HERO = World.HEROES.map(h => World.toKey(h.m));
  const ALL = SHIP.PARTS.map(p => p.id), SHY = ALL.filter(p => p !== 'button'); let K, g, o, folk = [], friend = false, pic = null, dents = [0, 0], marks = 0, after = 1; /* marks, after: шишек на лбу у героя до отлёта и после */
  const who = i => folk.length ? folk[(i % folk.length + folk.length) % folk.length] : null, wob = (k, d = 0) => o.calm ? 0 : Math.sin(Crash.t * k + d);

  // ---- колония: тот же город, те же жители, без героев и корабля ----
  const stay = c => (Array.isArray(c.folk) ? c.folk : []).filter(k => typeof k === 'string' && /^[0-2]{4}$/.test(k) && !HERO.includes(k));
  function guest(c, on) {
    const built = (c.built || []).filter(x => TOWN.build(x.b) && TOWN.PLOTS[x.plot]), site = c.site && TOWN.build(c.site.b) && TOWN.PLOTS[c.site.plot] && !built.some(b => b.plot === c.site.plot) ? { ...c.site, p: .5, stage: 1 } : null, closed = {};
    for (const l of TOWN.LANDS) if (l.open > built.length) closed[l.id] = l.name; let n = 7 + c.n; const life = new Folk.Life(() => (n = n * 16807 % 2147483647) / 2147483647), mob = new Beast.Mob(life); life.sync({ built, site }, stay(c)); if (c.friend) mob.set({ st: 'friend', band: [], old: 0 });
    return { state: { planet: c.n, built, site, can: [], cool: null, closed, yard: null, wear: Object.fromEntries(built.map(x => [x.b, TOWN.WEAR[c.wear?.[x.b]]?.id])) }, life, on };
  }

  // ---- кисти ----
  const shadow = (x, y, r) => { g.fillStyle = '#33253f3d'; g.beginPath(); g.ellipse(x, y + 1, r, r * .36, 0, 0, TAU); g.fill(); };
  const man = (i, p, r = 19) => { const k = who(i); if (!k) return; if (!p.air) shadow(p.x, p.y, r); A.folk(g, k, { k: .8, ...p }); };
  const hero = (i, p) => { if (!p.air) shadow(p.x, p.y, 30); A.mon(g, World.HEROES[i], { k: 1.12, bump: marks ? 1 : 0, bumps: marks, look: [0, 0], ...p }); };
  function ship(x, y, p = {}) { const k = A.AT.k, sq = p.sq ?? 1; g.save(); g.translate(x, y); g.rotate(p.rot || 0); g.scale(k * (2 - sq), k * sq); A.body(g, Crash.t, o.calm, { parts: p.parts || ALL, dents: p.dents ?? dents[1], ready: p.ready, quiet: true }, { skip: p.skip }); if (p.flame) A.flame(g, p.flame, Crash.t); g.restore(); I.start(g); }
  const shipY = () => WY - A.AT.up, bed = () => { shadow(X0 + 4, WY + 8, 250); g.save(); g.translate(X0, WY); A.ground(g); g.restore(); I.start(g); };
  function beast(x, y, k, p = {}) { const M = BeastArt.MOOD; shadow(x, y, 170 * k); g.save(); g.translate(x, y); g.scale(k, k); BeastArt.draw(g, { f: M[p.mood || 'smile'], t: o.calm ? 0 : Crash.t, look: p.look || [-.6, .1], arms: p.arms || [[-176, -96], [176, -96]], walk: false, step: 0, sit: 0, sq: p.sq || 1, lean: p.lean || 0, sock: null, still: o.calm }); g.restore(); I.start(g); }
  const bundle = (x, y, k, c, a = 0) => I.put(x, y, () => { I.shape('M-12 -30Q-34 -50 -30 -34Q-26 -24 -8 -24ZM12 -30Q34 -50 30 -34Q26 -24 8 -24Z', c, 4); I.oval(0, 0, 30, 27, c, 4.5); for (const [p, q] of [[-13, -7], [10, -12], [3, 7], [-10, 13], [18, 7]]) I.oval(p, q, 3.6, 3.6, '#fffaf0', 0); I.rect(-9, -31, 18, 10, 5, c, 4); }, k, a);
  const jar = (x, y, k, a = 0) => I.put(x, y, () => { I.rect(-23, -30, 46, 56, 12, '#fff4dc', 4.5); I.rect(-23, -8, 46, 34, 10, '#ffd88a', 0); I.rect(-23, -30, 46, 56, 12, null, 4.5); I.rect(-27, -40, 54, 13, 5, '#e8472b', 4); I.rect(-12, -14, 24, 20, 4, '#fffaf0', 3); I.line([[-5, -4], [5, -4]], 3); }, k, a); // каша
  const sock = (x, y, k, c, a = 0) => I.put(x, y, () => { I.shape('M-9 0H9V22Q28 23 25 38H-4Q-12 35 -10 21Z', c, 4); I.line([[-8, 6], [8, 6]], 4, '#fffaf0'); }, k, a);
  const socks = (x, y, k, a = 0) => I.put(x, y, () => { for (const [dx, r, c] of [[-15, -.5, '#5cc4ee'], [14, .4, '#8ed672'], [0, 0, '#ffd23f']]) sock(dx, -44, .9, c, r); I.oval(0, 2, 30, 26, '#ff7fb0', 4.5); I.line([[-24, -6], [24, -6]], 4, '#fffaf0'); }, k, a);
  const THING = [socks, jar, (x, y, k, a) => bundle(x, y, k, '#5cc4ee', a), (x, y, k, a) => bundle(x, y, k * 1.7, '#e8472b', a)];
  const city = live => { if (live) o.view.step(0); o.view.draw(); K.flat(); g.clearRect(0, 0, K.w, K.h); K.toMap(); I.start(g); }, tall = () => K.h > K.w;

  // ---- 1. пришивают пуговицу ----
  function sSew(u) {
    const S = C.SEW, bx = X0 + 62, by = shipY() - 66, n = S.stitch.filter(t => u > t + .12).length, hit = Math.max(0, ...S.stitch.map(t => u > t + .05 && u < t + .4 ? 1 - (u - t - .05) / .35 : 0)), tight = ease(at(u, S.tug, S.tight)), done = u > S.tight, jolt = o.calm ? 0 : Math.max(hit * .5, done && u < S.tight + .5 ? 1 - (u - S.tight) * 2 : 0);
    K.aim(tall() ? { x: 745, y: 1265, w: 500, h: 470 } : { x: 760, y: 1222, w: 700, h: 520 }, jolt * 4); city(true); bed(); const sq = 1 - jolt * .05; ship(X0, shipY() + jolt * 6, { parts: SHY, sq, dents: dents[0] });
    // игла: подняли, воткнули
    let up = 1; for (const t of S.stitch) if (u > t - .55 && u < t + .42) up = u < t ? 1 - at(u, t - .16, t) ** 2 : ease(at(u, t + .12, t + .42)); if (u > S.stitch[2] + .2) up = 1; const ny = by - 8 - up * 62 + jolt * 6, off = done ? 1 : 0, lean = .06 * wob(2) + off * -.5, seated = ny - 196;
    A.sewn(g, bx, by + jolt * 6, .82 * (1 + jolt * .12), 0); for (let i = n; i < 3; i++) I.oval(bx + [-7, 7, 7][i], by + [-7, -7, 7][i] + jolt * 6, 3.6, 3.6, '#fff07a', 0);
    const ex = bx + Math.sin(lean) * 180 + off * 46, ey = seated + 14, px = beastX() - 96, py = 1290 - tight * 30;
    g.lineCap = 'round'; const sag = 70 * (1 - tight) * (.6 + .4 * up); for (const [w, c] of [[9, INK], [4.5, '#fff4dc']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); if (!done) { g.moveTo(ex, ey); g.quadraticCurveTo((ex + px) / 2, Math.max(ey, py) + sag, px, py); } else { g.moveTo(bx + 8, by + 6); g.quadraticCurveTo((bx + px) / 2, (by + py) / 2 + 20 * (1 - tight), px, py); } g.stroke(); }
    // бригада на крыше держит иглу, один едет верхом
    const roof = by + 2 + jolt * 6; for (const [i, d] of [[3, -66], [4, 66], [0, -33], [1, 33]]) man(i, { x: bx + d, y: roof, air: true, dir: d < 0 ? 1 : -1, hop: done ? Math.abs(wob(9, i)) * 20 : up * 9, rot: (d < 0 ? 1 : -1) * (.1 + (1 - up) * .14), sq: 1 - (1 - up) * .12 });
    I.put(bx + off * 46, ny, () => { I.shape('M0 2L-9 -38V-186Q-9 -204 0 -204Q9 -204 9 -186V-38Z', '#dfe7f5', 5); I.line([[-3, -44], [-3, -160]], 3, '#ffffff'); I.rect(-4, -194, 8, 24, 4, '#57506e', 3); }, 1, lean); man(2, { x: bx + off * 46 + Math.sin(lean) * 196, y: ny - 196, air: true, k: .74, rot: lean + wob(5) * .12, sq: 1 + (up - .5) * .1 });
    // тянут нитку
    const pull = Math.max(tight, hit * .5); if (friend) beast(beastX(), 1432, .56, { mood: done ? 'laugh' : 'hold', arms: [[-150, -240 - tight * 40], [-120, -190 - tight * 50]], lean: .05 + pull * .13, look: [-.9, -.3], sq: 1 - pull * .03 }); else for (let i = 0; i < 4; i++) man(8 + i, { x: beastX() - 62 + i * 46, y: 1410 + i * 9, dir: -1, rot: .12 + pull * .3, step: o.calm ? i : u * 9 + i });
    for (let i = 0; i < 9; i++) { const x = 432 + i * 47 + rnd(i, 1) * 14, y = 1428 + (i % 2) * 24 + rnd(i, 2) * 8; if (x > beastX() - 110) continue; man(14 + i, { x, y, dir: x < bx ? 1 : -1, hop: done ? Math.abs(wob(8, i * 1.7)) * 24 : hit * 12 * (i % 2), rot: -.06 }); }
    for (const [i, x] of [[0, 560], [1, 636], [2, 712]]) hero(i, { x, y: 1480, look: [.3, -1], hopless: 1, sq: 1 + wob(3, i) * .015, rot: done ? wob(9, i) * .08 : 0 });
    A.puff(g, bx, by, 46, at(u, S.tight, S.tight + .5), '#fff4fa', '#ffd23f');
  }
  const beastX = () => tall() ? 935 : 1000;

  // ---- 2. грузят узелки, трое бегут по трапу ----
  const DOOR = () => [X0 + 118 * A.AT.k, shipY() + 48 * A.AT.k], FOOT = [862, 1428];
  function door(open, inside) { // заплатка оказалась дверью: отстегнули снизу и подняли
    const [dx, dy] = DOOR(), k = A.AT.k, x = dx, y = shipY() + 14 * k; if (open > .02) { I.put(x, y, () => { I.rect(-52, -46, 104, 94, 16, '#3b2a52', 5); I.oval(0, 42, 44, 12, '#57407a', 0); }, k); inside?.(); I.put(x, y - 52 * k, () => { g.scale(1, lerp(1, -.55, open)); g.translate(-118, 42); PartsArt.part(g, 'patch', 0); }, k); } else I.put(shipX(), shipY(), () => PartsArt.part(g, 'patch', 0), k); I.start(g);
  }
  const shipX = () => X0;
  const ramp = q => { const [dx, dy] = DOOR(); for (const [w, c] of [[44, INK], [35, '#e0a868']]) { g.lineCap = 'butt'; g.lineWidth = w * .5; g.strokeStyle = c; g.beginPath(); g.moveTo(lerp(dx, FOOT[0], q), lerp(dy, FOOT[1], q)); g.lineTo(dx + 4, dy); g.stroke(); } for (let i = 1; i < 8; i++) { const e = i / 8 * q; I.line([[lerp(dx, FOOT[0], e) - 3, lerp(dy, FOOT[1], e) - 7], [lerp(dx, FOOT[0], e) + 3, lerp(dy, FOOT[1], e) + 7]], 3, '#8a5a2c'); } g.lineCap = 'round'; };
  function sBags(u) {
    const B = C.BAGS, [dx, dy] = DOOR(), got = B.toss.map(t => t + .5), jolt = o.calm ? 0 : Math.max(0, ...got.map((t, i) => u > t && u < t + .35 ? (1 - (u - t) / .35) * (i === 3 ? 1.6 : 1) : 0)); K.aim(tall() ? { x: 748, y: 1370, w: 430, h: 470 } : { x: 790, y: 1345, w: 660, h: 370 }, jolt * 2); city(true); bed(); const y = shipY() + jolt * 7;
    ship(X0, y, { skip: 'patch', dents: dents[0], sq: 1 - jolt * .03 }); door(1); ramp(1);
    if (friend) beast(tall() ? 1010 : 1040, 1452, .56, { arms: [[-176, -96], [150, -330 + wob(6) * 30]], look: [-.9, .2] });
    // каждый подбежал, подпрыгнул, бросил, отошёл
    B.toss.forEach((t, i) => { const q = at(u, t - 1.1, t - .05), off = ease(at(u, t + .15, t + .9)), x = lerp(800, 752, q) - off * (40 + i * 62), yy = lerp(1690, 1486, q) + off * (26 + i * 12), run = q > 0 && q < 1 || off > 0 && off < 1, big = i === 3, k = big ? .62 : .8, hx = x - 6, hy = yy - 82 * k / .8 + (big ? 12 : 0), f = at(u, t, t + .5); man(i + 5, { x, y: yy, k, dir: off > 0 && off < 1 ? -1 : 1, step: run && !o.calm ? u * 17 + i : undefined, hop: Math.sin(at(u, t - .1, t + .25) * Math.PI) * 26, sq: big && u < t ? .9 : 1 }); if (f < 1) THING[i](lerp(hx, dx, ease(f)), lerp(hy, dy - 26, f) - Math.sin(f * Math.PI) * 74, .66 * lerp(1, .7, f), -f * 5 * (i % 2 ? 1 : -1)); });
    for (let i = 0; i < 4; i++) man(20 + i, { x: 560 - i * 62, y: 1446 + (i % 2) * 20, dir: 1, rot: wob(6, i) * .09 });
    for (const i of [1, 0, 2]) { const t = B.run + [0, 1, 2][i] * B.gap, last = i === 2, q = at(u, t, t + 1.25), a = at(u, t, t + .45), b = last ? Math.min(at(u, t + .45, t + 1.1) * .62 + at(u, B.back + .65, B.back + 1) * .38, 1) : at(u, t + .45, t + 1.15); if (b >= 1 || u < t - 9) continue; const x = a < 1 ? lerp([612, 680, 838][i], FOOT[0] - 8, a) : lerp(FOOT[0] - 8, dx + 8, b), yy = a < 1 ? lerp([1452, 1462, 1462][i], 1428, a) : lerp(FOOT[1] + 2, dy + 2, b), stop = last && u > B.back - .2 && u < B.back + .65, run = q > 0 && !stop && !(last && u > t + 1.1 && u < B.back + .65);
      hero(i, { x, y: yy, air: a >= 1, k: lerp(1.12, .94, b), dir: a < 1 ? 1 : stop ? 1 : -1, step: run && !o.calm ? u * 18 + i : undefined, look: stop ? [1, .1] : a < 1 ? [.8, -.2] : [-1, -.4], rot: stop ? wob(8) * .07 : 0, open: stop && u > B.back + .35 && u < B.back + .47 ? .1 : 1 }); } // последняя оглянулась и моргнула
  }

  // ---- 3. колония машет, шишки запрыгивают ----
  const slot = i => { const [x, y, a] = A.DENTS[clamp(dents[0] + i, 0, A.DENTS.length - 1)], k = A.AT.k; return [X0 + x * k, shipY() + y * k, a]; };
  function pin(x, y, a) { I.put(x, y, () => { I.line([[-44, 0], [44, 0]], 12); I.line([[-44, 0], [44, 0]], 6, '#c98a4b'); I.rect(-28, -11, 56, 22, 10, '#f0c98f', 4.5); }, .8, a); }
  function sWave(u) {
    const W = C.WAVE, n = C.jumps(...dents.map((v, i) => i ? o.now : o.was)); if (u < W.cut) {
      const port = tall(); K.aim(port ? { x: 1205, y: 1060, w: 420, h: 520 } : { x: 1205, y: 1072, w: 680, h: 350 }); city(true); const cols = port ? 5 : 8, rows = port ? 4 : 3, gap = port ? 78 : 80, list = [];
      if (friend) beast(port ? 1205 : 1400, port ? 1075 : 1120, port ? .6 : .5, { mood: 'smile', arms: [[-176, -96], [150, -350 + wob(7) * 36]], lean: wob(3) * .04, look: [-.3, .2] });
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; if (i >= Math.max(folk.length, 1) * 1 && folk.length < rows * cols) break; list.push({ i, x: 1205 + (c - (cols - 1) / 2) * gap + (r % 2 ? 20 : -14) + rnd(i, 1) * 12, y: 1092 + r * 52 + rnd(i, 2) * 10, kind: (c * 2 + r * 3) % 5 }); }
      for (const q of list) { const a = wob(7 + rnd(q.i, 3) * 2, q.i * 1.3), kind = q.kind; if (kind === 2) { man(q.i, { x: q.x, y: q.y, sq: .95 }); const k = who(q.i + 31); if (k) A.folk(g, k, { x: q.x + a * 9, y: q.y - 62, k: .7, rot: Math.PI / 2 * .0 + a * .5 }); continue; } // машет соседом
        man(q.i, { x: q.x, y: q.y, hop: kind === 3 ? Math.abs(a) * 24 : 0, rot: kind === 0 || kind === 4 ? a * .2 : a * .05 }); if (kind === 1) pin(q.x + a * 12, q.y - 84, a * .5); if (kind === 4) sock(q.x + 26 + a * 9, q.y - 104, .85, ['#ff5a5f', '#ffd23f', '#5cc4ee'][q.i % 3], a * .5 + .2); }
      const glow = ease(at(u, W.glow - .5, W.glow)); if (glow) { const src = list.filter(q => q.kind !== 2); for (let j = 0; j < Math.min(n, src.length); j++) { const q = src[(j * 3) % src.length], t = W.go + j * .07, f = Math.max(0, u - t), x = q.x - f * f * 1500 - f * 120, y = q.y - 50 - Math.sin(Math.min(1, f * 2.2) * Math.PI) * 90 - f * 60; A.knob(g, x, y, 1.45 * pop(glow), -f * 6, .75); } } return;
    }
    // к кораблю: шишки стучат по борту и остаются
    const step = (W.last - W.first) / n, hits = Array.from({ length: n }, (_, j) => W.first + j * step), jolt = o.calm ? 0 : Math.max(0, ...hits.map(t => u > t && u < t + .2 ? 1 - (u - t) / .2 : 0)), have = hits.filter(t => u >= t).length, grow = dents[1] - dents[0], shown = dents[0] + Math.round(grow * have / n), sh = at(u, W.shut, W.shut + .2);
    K.aim(tall() ? { x: 672, y: 1275, w: 520, h: 420 } : { x: 690, y: 1272, w: 640, h: 340 }, jolt * 2.5); city(true); bed(); ship(X0 - jolt * 5, shipY(), { skip: 'patch', dents: shown, rot: -jolt * .012 });
    const [dx, dy] = DOOR(); door(1 - sh, () => { for (const [i, x] of [[0, -20], [2, 22], [1, 1]]) { g.save(); g.beginPath(); g.rect(dx - 34, dy - 90, 70, 92); g.clip(); hero(i, { x: dx + x, y: dy + 16, air: true, k: .62, look: [.9, -.3], rot: wob(7, i) * .1 }); g.restore(); } }); if (sh < 1) ramp(1 - ease(at(u, W.shut - .35, W.shut)) * .999 || .001);
    hits.forEach((t, j) => { const q = at(u, t - .62, t), [x, y, a] = slot(Math.round(grow * (j + 1) / n) - 1); if (q > 0 && q < 1) A.knob(g, lerp(1060, x, q), lerp(1180 + rnd(j, 5) * 90, y, q) - Math.sin(q * Math.PI) * 120, 1.25, lerp(-7, a, q), .7); if (u > t && u < t + .28) { g.strokeStyle = '#ffd23f'; g.lineWidth = 5; for (let r = 0; r < 5; r++) { const b = a - Math.PI / 2 + (r - 2) * .5, e = (u - t) * 60; g.beginPath(); g.moveTo(x + Math.cos(b) * (20 + e), y + Math.sin(b) * (20 + e)); g.lineTo(x + Math.cos(b) * (30 + e), y + Math.sin(b) * (30 + e)); g.stroke(); } } });
    for (let i = 0; i < 5; i++) man(26 + i, { x: 500 + i * 74, y: 1444 + (i % 2) * 18, dir: 1, hop: Math.abs(wob(7, i)) * 12 });
  }

  // ---- 4. взлёт: отжим, подскок, чих, бельё следом ----
  const path = s => { if (s <= 0) return [X0, shipY(), 0]; const e = Math.min(1, s / .9); return [X0 + 190 * s * s + 30 * s, shipY() - 150 * s * s - 90 * s * e, -.16 * e]; };
  const WASH = [(x, y, a) => sock(x, y, 1.1, '#5cc4ee', a), (x, y, a) => I.put(x, y, () => I.shape('M-26 0H26L34 42H6L0 18L-6 42H-34Z', '#ffd6e8', 4.5), 1.1, a), (x, y, a) => sock(x, y, 1.1, '#ffd23f', a), (x, y, a) => I.put(x, y, () => { I.shape('M-18 0H18L40 16L30 30L20 24V54H-20V24L-30 30L-40 16Z', '#8ed672', 4.5); I.line([[-18, 38], [18, 38]], 4, '#fffaf0'); }, 1, a), (x, y, a) => sock(x, y, 1.1, '#ff5a5f', a), (x, y, a) => I.put(x, y, () => { I.rect(-30, 0, 60, 46, 4, '#fffaf0', 4.5); I.line([[-27, 15], [27, 15]], 4, '#5cc4ee'); }, 1, a)];
  function laundry(tail, s, drop) { // верёвка от хвоста: лежала между кораблём и шестом, теперь летит следом
    const N = 7, rest = i => [405 - i * 34, 1262 + Math.sin(i / N * Math.PI) * 26 + i * 1.5], P = []; for (let i = 0; i <= N; i++) { const d = s - i * .14, free = ease(at(d, 0, .35)), [hx, hy, r] = path(Math.max(0, d)), c = Math.cos(r), n = Math.sin(r), lx = -395 * A.AT.k, a = [hx + lx * c - 18 * n, hy + lx * n + 18 * c + Math.sin(Crash.t * 6 - i) * 5 * free * (o.calm ? 0 : 1)], b = rest(i); P.push(i ? [lerp(b[0], a[0] - i * 12 * free, free), lerp(b[1], a[1], free)] : tail); }
    for (const [w, c] of [[7, INK], [3, '#fff4dc']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } for (let i = 1; i < N; i++) { const a = Math.atan2(P[i - 1][1] - P[i + 1][1], P[i - 1][0] - P[i + 1][0]) * .6; WASH[i - 1](P[i][0], P[i][1], a + wob(5, i) * .1); } return P[N];
  }
  function sLift(u) {
    const L = C.LIFT, spin = at(u, L.spin, L.spin + .5), hop = at(u, L.hop, L.hop + .6), hy = Math.sin(hop * Math.PI) * 70, land = u > L.hop + .6 && u < L.hop + .85 ? 1 - (u - L.hop - .6) / .25 : 0, pre = ease(at(u, L.sneeze - .45, L.sneeze)) * (u < L.sneeze ? 1 : 0), ach = u > L.sneeze && u < L.sneeze + .4 ? 1 - (u - L.sneeze) / .4 : 0, s = Math.max(0, u - L.go), shake = o.calm ? 0 : spin * wob(46) * (s ? 1.2 : 2.6);
    let [x, y, r] = path(s); x += shake - ach * 34; y -= hy; r += pre * -.1 + ach * .09; const f = ease(at(s, .1, 1.1)), port = tall(), c0 = port ? [610, 1262, 590, 440] : [620, 1262, 800, 400]; K.aim({ x: lerp(c0[0], x - 90, f), y: lerp(c0[1], Math.max(470, y + 110), f), w: c0[2] * (1 + f * .25), h: c0[3] * (1 + f * .25) }, ach * 5 + land * 4); city(true);
    bed(); I.line([[160, 1400], [160, 1262]], 12); I.line([[160, 1400], [160, 1262]], 6, '#e8a45a'); const c = Math.cos(r), n = Math.sin(r), lx = -395 * A.AT.k, tail = [x + lx * c - 18 * n, y + lx * n + 18 * c];
    for (let i = 0; i < 8; i++) man(i * 3 + 1, { x: 470 + i * 58, y: 1448 + (i % 2) * 24, hop: s ? Math.abs(wob(8, i)) * 26 : ach * 14, rot: ach ? .3 : wob(6, i) * .12, dir: 1 }); if (friend) beast(1020, 1440, .56, { mood: ach ? 'what' : 'smile', arms: [[-176, -96], [150, -350 + wob(7) * 34]], look: [-.5, s ? -1 : 0], lean: ach * .08 });
    const end = laundry(tail, s); // последний держится за верёвку, пока не вспомнит, что он остаётся
    { const d = u - L.drop, hang = s > .9; if (d < 0) man(12, hang ? { x: end[0] - 4, y: end[1] + 74, air: true, rot: .5 + wob(9) * .2 } : { x: 158 + ease(at(s, .55, .95)) * (end[0] - 162), y: lerp(1420, end[1] + 74, ease(at(s, .55, .95))), air: s > .6, rot: s > .5 ? .3 : 0 }); else { const [ex, ey] = dropAt(); man(12, { x: ex - d * 60, y: Math.min(1430, ey + 90 * d + 560 * d * d), air: true, rot: d * 4 }); } }
    for (let i = 0; i < 9; i++) { const q = (Crash.t * .9 + i / 9) % 1, k = spin * (1 - q); if (k > .05) I.oval(tail[0] - 10 - q * 70, tail[1] + 24 + Math.sin(i * 5) * 26 + q * 30, 5 + k * 13, 5 + k * 13, '#e6f8ff', 3); } // мыльная пена из мотора
    ship(x, y, { rot: r, sq: 1 - land * .1 + pre * .07 - ach * .06, flame: s ? 1 : 0, ready: false }); const nose = [x + 352 * A.AT.k, y + 10]; for (const [dx, dy, k] of [[40, 0, 62], [96, -26, 44], [104, 34, 40]]) A.puff(g, nose[0] + dx, nose[1] + dy, k, at(u, L.sneeze - .02, L.sneeze + .6), '#fffaf0'); A.puff(g, X0 - 60, WY, 120, at(u, L.go, L.go + .8), '#f3e6bd'); A.puff(g, X0 + 130, WY + 6, 90, at(u, L.go + .08, L.go + .8), '#f3e6bd');
  }
  const dropAt = () => { const [hx, hy] = path(C.LIFT.drop - C.LIFT.go - .98); return [hx - 350, hy + 92]; };

  // ---- 5. город сверху, всё меньше, и вот он уже звёздочка с окошками ----
  function star(x, y, k, t, hi = true) {
    I.put(x, y, () => { const glow = g.createRadialGradient(0, 0, 10, 0, 0, 92); glow.addColorStop(0, '#fff3a0cc'); glow.addColorStop(1, '#fff3a000'); g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fill(); if (hi && folk.length) { const a = o.calm ? .2 : Math.sin(t * 7) * .22; A.folk(g, who(0), { x: -13, y: -40, k: .42, rot: a }); A.folk(g, who(1), { x: 15, y: -38, k: .42, rot: -a, hop: o.calm ? 0 : Math.abs(Math.sin(t * 6)) * 10 }); }
      const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 29 : 54; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); g.lineWidth = 17; g.strokeStyle = INK; g.stroke(p); g.lineWidth = 9; g.strokeStyle = '#ffd23f'; g.stroke(p); g.fillStyle = '#ffd23f'; g.fill(p); for (const [a, b] of [[-15, -6], [5, -6], [-5, 13]]) { I.rect(a, b, 12, 13, 3, '#fffbd0', 3.4); I.line([[a + 6, b], [a + 6, b + 13]], 2); } }, k);
  }
  function sStar(u) {
    const S = C.STAR, { w, h } = K, q = ease(at(u, 0, S.orb)), cx = lerp(w / 2, w * .5, q), cy = lerp(h / 2, h * .4, q), R0 = Math.max(w / 2400, h / 1800) * 900 * 1.02, R1 = 30, R = R0 * (R1 / R0) ** q, a = lerp(4 / 3, 1, ease(at(u, .5, 1.7))), round = ease(at(u, .2, 1.3)), W = R * 2 * a, H = R * 2; K.space(-u * 20, u * 26); K.flat(); const big = ease(at(u, S.star - .1, S.star + .3));
    if (big < 1) { g.save(); g.beginPath(); g.roundRect(cx - W / 2, cy - H / 2, W, H, Math.min(W, H) / 2 * round); g.fillStyle = INK; g.save(); g.lineWidth = Math.min(14, R * .1); g.strokeStyle = INK; if (round > .1) g.stroke(); g.restore(); g.clip(); if (pic) { g.imageSmoothingQuality = 'high'; g.drawImage(pic, cx - W / 2, cy - H / 2, W, H); } const sh = g.createRadialGradient(cx - R * .3, cy - R * .4, R * .2, cx, cy, R * 1.05); sh.addColorStop(0, '#ffffff00'); sh.addColorStop(.7, '#1d174000'); sh.addColorStop(1, '#1d1740aa'); g.globalAlpha = round; g.fillStyle = sh; g.fillRect(cx - W / 2, cy - H / 2, W, H); g.restore(); }
    if (big > 0) star(cx, cy, Math.min(1.5, Math.min(w, h) / 300) * pop(big) * lerp(1, .72, at(u, S.star + .6, C.LEN.star)), Crash.t); K.flat();
    // корабль улетает мимо нас, бельё за ним
    const s = at(u, .5, C.LEN.star), z = Math.min(w / 900, h / 700) * lerp(1.15, .5, s); g.save(); g.translate(lerp(-w * .35, w * .86, s), lerp(h * .96, h * .72, s) - Math.sin(s * Math.PI) * h * .04); g.scale(z, z); g.rotate(-.12 + wob(1.6) * .03); g.translate(-X0, -shipY());
    { const tx = X0 - 395 * A.AT.k, ty = shipY() + 18, P = [[tx, ty]]; for (let i = 1; i < 7; i++) P.push([tx - i * 58, ty + Math.sin(i * .9 - (o.calm ? 0 : Crash.t * 4)) * 15 + i * 7]); for (const [lw, c] of [[7, INK], [3, '#fff4dc']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } for (let i = 1; i < 7; i++) WASH[i - 1](...P[i], .3 + wob(5, i) * .15); } ship(X0, shipY(), { flame: 1 }); g.restore();
  }

  // ---- 6. рубка: выдохнули, нитка, темнота ----
  const BX = -62, PX = [-163, 76, 190];
  function sCabin(u) {
    const B = C.CABIN, { w, h } = K; K.aim({ x: X0, y: WY - 90, w: 560, h: 420 }); // от этой точки пойдёт пыль
    if (u > B.dark) { K.flat(); g.fillStyle = '#140d26'; g.fillRect(0, 0, w, h); const z = Math.min(w / 360, h / 360), v = u - B.dark; if (v > .12) for (let i = 0; i < 3; i++) { const blink = [.5, .34, .62][i], open = v > blink && v < blink + .1 ? .12 : 1, E = [[0], [-11, 11], [-17, 0, 17]][[...HERO[i]][2]], r = [15, 11, 8][[...HERO[i]][2]], x = w / 2 + [-96, 4, 98][i] * z, y = h * .56 + [6, -6, 2][i] * z; for (const d of E) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + d * z, y, r * z, r * open * z, 0, 0, TAU); g.fill(); if (open > .5) { g.fillStyle = '#24102e'; const lx = i === 2 ? 0 : v > .3 ? .45 : 0; g.beginPath(); g.arc(x + (d + r * lx) * z, y + r * .1 * z, r * .55 * z, 0, TAU); g.fill(); } } } if (u > B.puff) { const q = (u - B.puff) / (C.LEN.cabin - B.puff); K.dust(q * .3); } return; } // в темноте двое смотрят на третью
    const t = u, tense = 1 - ease(at(t, B.sigh - .25, B.sigh)), sigh = Math.sin(at(t, B.sigh, B.sigh + .7) * Math.PI), pull = ease(at(t, B.pull, B.pop)), popd = t > B.pop, br = wob(2.2) * .012; K.room(0, 0); { g.save(); g.beginPath(); g.roundRect(-226, -620, 472, 590, 46); g.clip(); g.fillStyle = '#271d52'; g.fillRect(40, -560, 230, 250); tall() ? star(140, -330, .75, Crash.t) : star(62, -196, .5, Crash.t); g.restore(); }
    A.button(g, BX, 0, 0, 1); const by = -76; if (!popd) { I.put(BX, by, () => { g.scale(1, .5); A.sewn(g, 0, 0, 1.02, 0); }); } else { const f = t - B.pop; A.sewn(g, BX + f * 150, by - 330 * f + 700 * f * f, 1, f * 9); }
    const stick = pop(at(t, B.thread, B.thread + .25)), gx = lerp(PX[2], 34, ease(at(t, B.come, B.come + .4))) + pull * 34 + (popd ? 30 : 0), tip = t < B.bite ? [BX + 26, by - 34 * stick + wob(9) * 3] : [gx - 22, -46 - pull * 8]; if (stick > 0 && !popd) for (const [lw, c] of [[8, INK], [4, '#fff4dc']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(BX + 8, by); g.quadraticCurveTo((BX + tip[0]) / 2 + 6, t < B.bite ? by - 30 * stick : lerp(by + 18, (by + tip[1]) / 2, pull), ...tip); g.stroke(); }
    const puffy = { sq: 1 + br + tense * .05 - sigh * .1 }, scared = t > B.pull + .2, k = 1.45;
    hero(1, { x: PX[1] + 22 + ease(at(t, B.come, B.come + .35)) * 76, y: 4, k, ...puffy, look: popd ? [-.3, -1] : scared ? [-1, .2] : tense > .5 ? [-1, .5] : t > B.sigh + .9 && t < B.come ? [-.8, 0] : [-.5, .1], open: sigh > .3 ? .35 : 1, air: true });
    hero(0, { x: PX[0], y: 4, k, ...puffy, look: popd ? [.4, -1] : scared ? [1, .2] : tense > .5 ? [1, .5] : t > B.sigh + .9 && t < B.look ? [.8, 0] : [.7, .2], open: sigh > .3 ? .35 : 1, air: true });
    const hopg = Math.abs(Math.sin(at(t, B.come, B.come + .4) * Math.PI * 2)) * 16; hero(2, { x: gx, y: 4 - hopg, k, ...puffy, dir: -1, rot: popd ? .42 : pull * .3 + (t > B.pull && !popd ? wob(30) * .02 * pull : 0), look: popd ? [-.4, -1] : t > B.look ? [-1, .25] : tense > .5 ? [-1, .5] : [-.6, 0], open: sigh > .3 ? .35 : 1, air: true });
    if (sigh > .05) for (const x of [PX[0] + 52, PX[1] - 18, PX[2] - 40]) A.puff(g, x, -40 - sigh * 12, 15, at(t, B.sigh, B.sigh + .8), '#fffaf0');
  }

  // ---- 7. новая планета ----
  const MARK = [[572, WY + 82], [737, WY + 80], [655, WY + 90]];
  // Куда приехать после посадки: корабль, место первого дома и обязательно трое с шишками, всё выше нижней полоски
  function goal() { const s = o.view.safe(), v = o.view, wide = K.w > K.h, B = wide ? [330, 760, K.h > 560 ? 1560 : 1330, WY + 108] : [372, 860, 962, WY + 108], room = K.h - s.top - s.bottom, z = clamp(Math.min(K.w / (B[2] - B[0]), room / (B[3] - B[1])), Math.max(.4, v.min), 1); return { x: (B[0] + B[2]) / 2, y: B[3] - (K.h / 2 - s.bottom) / z, z, low: v.low(z) }; } // low: карту можно поднять над нижней полоской, как и в городе
  function sLand(u) {
    const L = C.LAND, v = o.view; v.visit(null); v.ship = true; const q = at(u, .9, 2.6), kick = o.calm ? 0 : Math.max(0, .5 - u) * 22; K.aim({ x: 690, y: WY - 20, w: 420, h: 330 }, kick, goal(), q); stand(u); v.draw(); K.flat(); g.clearRect(0, 0, K.w, K.h); K.toMap();
    for (let i = 0; i < 3; i++) A.puff(g, MARK[i][0], MARK[i][1] - 78, 26, at(u, L.bump[i], L.bump[i] + .4), '#ffd6e8'); K.dust(.3 + .7 * at(u, 0, L.clear)); K.letters(o.rows, u - L.title, u - L.out);
  }
  function stand(u) { const L = C.LAND; o.view.bumps = u < L.bump[0] + .15 ? marks : after; for (const a of o.view.life.list) { const i = IDS.indexOf(a.hero); if (i < 0) continue; if (a.st !== 'idle') { o.view.life.leave(a); Object.assign(a, { st: 'idle', pts: null, then: null, job: null, spot: null }); } const d = u - L.bump[i], j = d > 0 && d < .5 && !o.calm ? Math.sin(d * 2 * Math.PI) * 22 : 0; Object.assign(a, { x: MARK[i][0], y: MARK[i][1], z: Math.max(0, j), t: 2.5 + i * 1.5, at: 's1', moving: false, dir: 1, say: null, hop: 0 }); } }

  // ---- звук ----
  const sounds = ({ tone, noise, bell, pif, boing, hum }) => {
    const { T } = C, S = C.SEW, B = C.BAGS, W = C.WAVE, L = C.LIFT, Q = C.CABIN, N = C.LAND, tune = (list, v = .09, gap = .2) => list.forEach((f, i) => bell(f, i * gap, v));
    return [[0, () => hum(4.4)], ...S.stitch.map((t, i) => [t, () => { tone(150, 70, .16, .45, 'sine'); tone(700 + i * 120, 1000 + i * 120, .09, .14, 'triangle', .05); }]), [S.tug, () => tone(190, 760, .45, .16, 'sawtooth')], [S.tight, () => { pif(.6, 420); tune([523, 659, 784], .12, .08); }],
      ...B.toss.map((t, i) => [T.bags + t, () => tone(380 + i * 60, 760 + i * 60, .28, .13, 'sine')]), ...B.toss.map((t, i) => [T.bags + t + .5, () => { tone(i === 3 ? 90 : 170, 50, .2, .5, 'sine'); noise(500, .1, .25); }]), [T.bags + B.run, () => { for (let i = 0; i < 12; i++) tone(280 + i % 2 * 60, 200, .05, .13, 'triangle', i * .1); }], [T.bags + B.back, () => tune([784, 659], .1, .26)],
      [T.wave, () => { [392, 494, 587].forEach(f => tone(f, f, 2.4, .05, 'triangle', 0, .3)); tune([784, 988, 880, 784, 659, 784], .09, .34); }], [T.wave + W.glow, () => tune([1047, 1319, 1568], .08, .08)], ...Array.from({ length: 5 }, (_, i) => [T.wave + W.first + i * (W.last - W.first) / 5, () => { tone(520 + i * 90, 700 + i * 110, .09, .24, 'sine'); tone(160, 90, .1, .28, 'sine'); }]), [T.wave + W.shut, () => { noise(1800, .16, .25, 'highpass'); tone(240, 120, .12, .3, 'sine'); }],
      [T.lift + L.spin, () => { tone(70, 190, 2.3, .2, 'sawtooth', 0, .6); noise(700, 2.3, .14, 'bandpass', 0, .6); }], [T.lift + L.hop, () => boing()], [T.lift + L.sneeze - .45, () => tone(320, 720, .42, .14, 'triangle', 0, .2)], [T.lift + L.sneeze, () => { noise(1500, .4, .6, 'bandpass'); tone(520, 120, .3, .3, 'triangle'); }], [T.lift + L.go, () => { noise(420, 2.4, .5, 'lowpass', 0, .2); tone(90, 420, 2.4, .2, 'sawtooth', 0, .2); }], [T.lift + L.drop, () => tone(1100, 260, .5, .14, 'sine')],
      [T.star, () => { [262, 330, 392].forEach(f => tone(f, f, 4.2, .05, 'triangle', 0, .8)); tune([784, 659, 587, 523, 587, 392], .09, .55); }], [T.star + C.STAR.star, () => tune([1568, 2093], .1, .09)],
      [T.cabin, () => hum(2.2)], [T.cabin + Q.sigh, () => noise(900, .7, .2, 'bandpass', 0, .2)], [T.cabin + Q.thread, () => tone(700, 1500, .14, .16, 'sine')], [T.cabin + Q.pull, () => tone(220, 900, Q.pop - Q.pull, .12, 'sawtooth', 0, .2)], [T.cabin + Q.pop, () => { tone(900, 1700, .08, .34, 'sine'); }], [T.cabin + Q.dark, () => tone(260, 40, .6, .25, 'sine')], [T.cabin + Q.dark + .4, () => tone(1200, 1000, .05, .06, 'square')], [T.cabin + Q.puff, () => { noise(260, 1.1, .8); tone(100, 34, .7, .8, 'sine'); }],
      ...N.bump.map((t, i) => [T.land + t, () => { tone(200, 90, .1, .35, 'sine'); tone(560 + i * 140, 900 + i * 160, .12, .2, 'sine', .04); }]), [T.land + N.title, () => tune([523, 659, 784, 1047], .13, .1)]];
  };

  const REEL = {
    scenes: { sew: sSew, bags: sBags, wave: sWave, lift: sLift, star: sStar, cabin: sCabin, land: sLand }, sounds, label: 'Отлёт: колония пришила пуговицу, собрала узелки и машет, корабль улетел, город стал звёздочкой. Потом Глазунья потянула нитку',
    hide: (k, t) => k !== 'land' || t - C.T.land < C.LAND.out + .3, before(k) { g = K.g; A.stick(k === 'lift' ? Crash.t > C.T.lift + C.LIFT.go : k === 'star'); if (k !== 'land' && o.colony && !o.view.mine) { o.view.visit(o.city); o.view.life = o.city.life; } },
    open(opts) { o = opts; K = Crash.kit; g = K.g; const c = o.colony; folk = c ? stay(c).sort((a, b) => rnd(parseInt(a, 3), 1) - rnd(parseInt(b, 3), 1)) : []; friend = !!c?.friend; dents = [A.dented(o.was), Math.max(A.dented(o.was) + 1, A.dented(o.now))]; after = Math.min(3, Math.max(1, o.trips || 1)); marks = o.trips > 3 ? 3 : after - 1; pic = null; if (!c) return; o.city = guest(c); const extra = o.city.life; o.view.visit(o.city); A.pose(6, true); pic = o.view.photo(guest(c), Math.min(2000, Math.round(Math.max(innerWidth, innerHeight * 4 / 3) * 1.4))); extra.list = extra.list.filter(a => a.y < 1300); extra.beast = null; },
    end() { o.view.visit(null); if (o.short) return; o.view.ship = true; K.aim({ x: 690, y: WY - 20, w: 420, h: 330 }, 0, goal(), 1); stand(9); }, close() { A.stick(true); o.view.visit(null); o.view.ship = true; if (pic) pic.width = 0; pic = null; },
  };
  const play = opts => Crash.play({ ...opts, reel: { ...REEL, plan: opts.short ? C.AGAIN : C.FULL }, from: opts.colony ? 0 : C.T.land });
  return { play, guest, stay };
})();
