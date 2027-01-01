// Боты разной ловкости для обеих игр. Ими пользуются balance.js и test.js
const O = require('../orkestr/js/rules.js'), I = require('../institut/js/sim.js'), P = require('../purse.js');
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
const LEVELS = { новичок: [1, 1, 1], середина: [5, 5, 5], взрослые: [9, 9, 9] };
const HANDS = [['неловкий', { jitter: .1, skip: .3 }, { looks: 1, wobble: .14, tap: .1 }], ['обычный', { jitter: .055, skip: .08 }, { looks: 3, wobble: .06, tap: .4 }], ['ловкий', { jitter: .025, skip: .01 }, { looks: 14, wobble: .02, tap: .3 }]];
module.exports = { orkestr, institut, LEVELS, HANDS };
