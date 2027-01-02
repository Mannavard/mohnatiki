// Боты разной ловкости для всех игр. Ими пользуются balance.js и test.js
const O = require('../orkestr/js/rules.js'), I = require('../institut/js/sim.js'), K = require('../katyshki/js/sim.js'), T = require('../troyka/js/sim.js'), C = require('../chemodan/js/sim.js'), P = require('../purse.js');
const gauss = r => Math.sqrt(-2 * Math.log(1 - r() * .999)) * Math.cos(6.283 * r());
// Оркестр: рука дрожит на jitter секунд, часть нот бот прозевал
function orkestr({ song, seed = 1, jitter = .05, skip = .05, levels = [1, 1, 1], mash = 0 }) {
  const r = O.rng(seed), sheet = song.seed === null ? O.fresh(song, r) : O.score(song), con = new O.Concert({ sheet, levels, boost: P.boost(levels) }), acts = [];
  if (mash) for (let t = 0; t < sheet.end; t += mash) acts.push([t, 'down', 'l', true], [t + mash / 2, 'up', 'l', true]);
  else for (const n of sheet.notes) { if (r() < skip) continue; const at = n.t + gauss(r) * jitter;
    if (n.k === 'g') { acts.push([at, 'down', 'l'], [at + .07, 'up', 'l']); if (r() > skip) { const b = n.t + gauss(r) * jitter; acts.push([b, 'down', 'r'], [b + .07, 'up', 'r']); } }
    else { const s = n.k === 'k' ? 'l' : 'r'; acts.push([at, 'down', s], [at + (n.k === 'k' ? n.len + gauss(r) * jitter * 2 : .07), 'up', s]); } }
  acts.sort((a, b) => a[0] - b[0]); let i = 0; for (let t = 0; !con.done; t += 1 / 60) { while (i < acts.length && acts[i][0] <= t) { const [at, f, s, a] = acts[i++]; con.update(at); con[f](s, at, a); } con.update(t); con.ev.length = 0; }
  return { socks: con.socks, sec: sheet.end + 2, xp: con.xp, score: con.quality * 100, s: con.s };
}
// Институт: из looks бросков бот берёт лучший, но рука уводит его на wobble радиан
function institut({ seed = 1, looks = 6, wobble = .06, tap = .3, levels = [1, 1, 1] }) {
  const r = I.rng(seed), rooms = []; let sec = 0, clears = 0;
  for (let l = 0; l < I.ROOMS; l++) {
    const room = new I.Room(I.make(l, r() * 2 ** 32 >>> 0).plan, levels); sec += 2.6;
    while (!room.over) {
      let best = null; for (let i = 0; i < looks; i++) { const s = I.shot(room, r), c = room.copy(); c.launch(...s); I.run(c); if (!best || c.felled > best.n) best = { s, n: c.felled }; }
      const [who, a, p] = best.s; room.launch(who, a + gauss(r) * wobble, p + gauss(r) * wobble); let use = r() < tap ? .25 + r() * .8 : 9;
      while (room.hero) { if (room.airT > use) { use = 9; const near = room.mons.filter(m => !m.down).sort((a, b) => Math.hypot(a.x - room.hero.x, a.y - room.hero.y) - Math.hypot(b.x - room.hero.x, b.y - room.hero.y))[0]; if (near) room.use(near.x, near.y); } room.step(); sec += I.DT; }
      sec += 3.6; room.ev.length = 0; // столько уходит на прицел и передышку
    }
    clears += room.clear; rooms.push(room);
  }
  const t = I.total(rooms, P.boost(levels)); return { ...t, sec, score: t.points, clears, best: Math.max(...rooms.map(q => q.best)), throws: rooms.reduce((a, q) => a + q.throws, 0), xp: I.xp(rooms) };
}
// Катышки: с вероятностью smart бот ищет сверху такой же комок, рука уводит на aim, думает pause секунд. help: зовёт героев, когда куча у черты, всех или из списка. wall: сыпет в одно место
function katyshki({ seed = 1, smart = .8, aim = 3, pause = .9, help = true, wall = null, levels = [1, 1, 1], limit = 900 }) {
  const d = new K.Drum(seed, levels), r = K.rng(seed * 7 + 1); let next = 0, most = 0;
  while (!d.over && d.t < limit) {
    if (d.can && d.t >= next) {
      const rad = K.KINDS[d.now].r; let x = wall ?? rad + r() * (K.W - 2 * rad);
      if (r() < smart) { let best = -1e9; for (let i = 0; i <= 24; i++) { const c = K.Drum.clampX(d.now, i / 24 * K.W); let y = K.H - rad, hit = null; for (const b of d.list) { const R = b.r + rad, dx = c - b.x; if (Math.abs(dx) < R) { const q = b.y - Math.sqrt(R * R - dx * dx); if (q < y) { y = q; hit = b; } } } const s = y / K.H * 1.2 + (hit ? hit.k === d.now ? 2 : -Math.abs(hit.k - d.now) * .12 : 0); if (s > best) { best = s; x = c; } } }
      d.drop(x + (r() - .5) * 2 * aim); next = d.t + pause * (.7 + r() * .6);
    }
    if (help && d.danger > .35 && d.n % 30 === 0) { const w = [1, 2, 0].find(w => d.left[w] && (help === true || help.includes(w))); if (w !== undefined) d.use(w); }
    d.step(); d.ev.length = 0; if (d.list.length > most) most = d.list.length;
  }
  return { ...K.total(d, P.boost(levels)), sec: d.t + 2, score: d.points, xp: K.xp(d), best: d.best, drops: d.drops, chain: d.top, most, over: d.over, d };
}
// Тройка носков: с вероятностью smart бот примеряет все ходы на копии поля (новых носков она не знает) и берёт лучший, иначе ходит наугад. pause: сколько думает. help: зовёт героев, когда куча высоко. До limit ходов
function troyka({ seed = 1, smart = .35, pause = 1.4, help = true, levels = [1, 1, 1], limit = 900 }) {
  const d = new T.Field(seed, levels), r = T.rng(seed * 7 + 1); let sec = 2;
  while (!d.over && d.moves < limit) {
    if (help && d.danger >= .8) { const w = [1, 0, 2].find(w => d.left[w] && (help === true || help.includes(w))); if (w !== undefined && d.use(w)) sec += 1; }
    const o = d.options(); let b = o[Math.floor(r() * o.length)];
    if (r() < smart) { let best = -1e9; for (const m of o) { const c = d.copy(3), was = c.points; c.play(...m); const s = (c.points - was) / 40 - c.h.reduce((a, x) => a + x * x, 0) * .25 - (c.over ? 99 : 0); if (s > best) { best = s; b = m; } } }
    sec += pause * (.7 + r() * .6) + .15 + d.play(...b).filter(e => e.gen).length * .33; // обмен и каждое звено цепочки на экране
  }
  return { ...T.total(d, P.boost(levels)), sec, score: d.points, xp: T.xp(d), moves: d.moves, guests: d.guest, chain: d.top, mixes: d.mixes, made: d.made, combos: d.combos, over: d.over, d };
}
// Чемодан: с вероятностью smart бот примеряет все места на копии чемодана (будущих вещей она не знает) и берёт то, после которого просторнее и ровнее, иначе кладёт наугад. pause: секунд на вещь. help: зовёт героев, когда тесно
function chemodan({ seed = 1, smart = .5, pause = 1.5, help = true, levels = [1, 1, 1], limit = 1500, log = null }) {
  const d = new C.Case(seed, levels), r = C.rng(seed * 7 + 1), { W, N } = C; let sec = 2;
  const worth = c => { let free = 0, rough = 0; for (let i = 0; i < N; i++) { const e = !c.g[i]; if (e) free++; if (i % W < W - 1 && e !== !c.g[i + 1]) rough++; if (i + W < N && e !== !c.g[i + W]) rough++; } return free * 1.2 - rough * .8; };
  while (!d.over && d.moves < limit) {
    if (d.stuck || help && d.fill > .7) { const w = [0, 2, 1].find(w => d.can(w) && (help === true || d.stuck || help.includes?.(w))); if (w !== undefined) { d.use(w); sec += 1.5; log?.(d); continue; } }
    const o = d.tray.flatMap((q, s) => q ? d.spots(q).map(p => [s, ...p]) : []); let b = o[Math.floor(r() * o.length)];
    if (r() < smart) { let most = -1e9; for (const m of o) { const c = d.copy(); c.place(...m); const v = worth(c) + Math.min(12, (c.points - d.points) / 120) + r() * .5; if (v > most) { most = v; b = m; } } }
    const p = d.place(...b).find(e => e.t === 'pack'); sec += pause * (.7 + r() * .6) + .35 + (p ? .25 + p.steps.length * .12 : 0); log?.(d, p);
  }
  return { ...C.total(d, P.boost(levels)), sec, score: d.points, xp: C.xp(d), moves: d.moves, packed: d.packed, fresh: d.known - C.FIRST, long: d.long, chain: d.chain, many: d.best, over: d.over, d };
}
const LEVELS = { новичок: [1, 1, 1], середина: [5, 5, 5], взрослые: [9, 9, 9] };
const HANDS = [['неловкий', { jitter: .1, skip: .3 }, { looks: 1, wobble: .14, tap: .1 }, { smart: .2, aim: 6, pause: 1.1 }, { smart: 0, pause: 2.2 }, { smart: .2, pause: 2.1 }], ['обычный', { jitter: .055, skip: .08 }, { looks: 3, wobble: .06, tap: .4 }, { smart: .7, aim: 3, pause: .8 }, { smart: .35, pause: 1.4 }, { smart: .7, pause: 1.6 }], ['ловкий', { jitter: .025, skip: .01 }, { looks: 14, wobble: .02, tap: .3 }, { smart: 1, aim: 1, pause: .5 }, { smart: .85, pause: .9 }, { smart: 1, pause: 1.1 }]];
module.exports = { orkestr, institut, katyshki, troyka, chemodan, LEVELS, HANDS };
