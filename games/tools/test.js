// node games/tools/test.js: правила игр, список, кошелёк
const assert = require('assert'), fs = require('fs'), path = require('path'), W = require('../../world/world.js'), P = require('../purse.js'), O = require('../orkestr/js/rules.js'), I = require('../institut/js/sim.js');
const { orkestr, institut } = require('./bots.js'), root = path.join(__dirname, '../..'), near = (a, b, e = 1e-9) => assert(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const store = (o = {}) => ({ o, getItem: k => k in o ? o[k] : null, setItem(k, v) { o[k] = String(v); } });
const tests = {
  ...require('./katyshki-test.js'),
  ...require('./troyka-test.js'),
  ...require('./chemodan-test.js'),
  'список: формат ждёт город, страницы на месте'() {
    const window = {}; new Function('window', fs.readFileSync(path.join(root, 'games/list.js'), 'utf8'))(window); assert.equal(window.GAMES.length, 5);
    for (const g of window.GAMES) { assert.deepEqual(Object.keys(g), ['id', 'title', 'path', 'icon']); assert(/^games\/[a-z]+\/$/.test(g.path)); assert(g.icon.startsWith('<svg ') && g.icon.endsWith('</svg>')); const html = fs.readFileSync(path.join(root, g.path, 'index.html'), 'utf8'); for (const [, f] of html.matchAll(/(?:src|href)="(\.\.\/[^"]+|js\/[^"]+|style\.css)"/g)) assert(fs.existsSync(path.join(root, g.path, f)), f); }
  },
  'кошелёк: партия платит один раз, даже после перезагрузки и в двух вкладках'() {
    const s = store(), a = W.open(s), b = W.open(s), id = P.roundId(), r = { socks: 50, score: 70, kind: 'march', xp: [20, 0, 5] };
    const one = P.finish(a, 'orkestr', id, r); assert.equal(one.socks, 50); assert.equal(one.rec, false); assert.deepEqual(one.grew, [{ name: 'Кисель', l: 2 }]);
    assert.equal(P.finish(a, 'orkestr', id, r), null); assert.equal(P.finish(b, 'orkestr', id, r), null); assert.equal(P.finish(W.open(s), 'orkestr', id, r), null);
    const c = W.open(s); assert.equal(c.s.socks, 50); assert.equal(c.s.heroes.kisel, 20); assert.equal(c.s.games.orkestr.rounds, 1); assert.equal(W.counted(c.s, 'games'), 1); assert.equal(W.counted(c.s, 'socks'), 50);
    assert.equal(P.finish(b, 'orkestr', P.roundId(), { ...r, score: 60 }).best, 70); assert.equal(P.finish(b, 'orkestr', P.roundId(), { ...r, score: 90 }).rec, true); assert.equal(W.open(s).s.socks, 150);
  },
  'кошелёк: чужое и битое переживаем'() {
    const s = store({ [W.KEY]: JSON.stringify({ ...W.fresh(), socks: 7, games: { divan: { best: 5 }, institut: { best: 3, paid: null, rounds: 'x', later: 1 } } }) }), db = W.open(s);
    P.finish(db, 'institut', 'a', { socks: 3.9, score: 10 }); assert.equal(db.s.socks, 10); assert.equal(db.s.games.divan.best, 5); assert.equal(db.s.games.institut.later, 1); assert.deepEqual(db.s.games.institut.best, { all: 10 });
    for (let i = 0; i < 60; i++) P.finish(db, 'institut', 'r' + i, { socks: 1 }); assert.equal(db.s.games.institut.paid.length, 40); near(P.boost([1, 1, 1]), 1); assert(P.boost([5, 1, 1]) > 1);
  },
  'Будильня и Телетеатр: каждая третья партия и носок от зрителя'() {
    const m = new Map(), db = W.open({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }), wait = () => P.toBell(db, 'x'), play = i => P.finish(db, 'x', 'r' + i, { socks: 1 }); assert.equal(wait(), null); assert.equal(P.fans(db.s, 9), 0);
    db.change(s => { s.town.built = [{ b: 'clock', plot: 0 }, { b: 'tv', plot: 1 }]; }); assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => { const w = wait(); play(i); return w; }), [2, 1, 0, 2, 1, 0]); assert.equal(P.fans(db.s, 9), 3, 'по числу жителей'); assert.equal(P.fans(db.s, 2), 2, 'не больше заработанного');
  },
  'оркестр: ноты играются двумя руками'() {
    for (const song of O.SONGS) for (let k = 0; k < (song.seed === null ? 60 : 1); k++) { const r = O.rng(k), s = song.seed === null ? O.fresh(song, r) : O.score(song), sec = s.end; assert(sec > 45 && sec < 75, song.id + sec);
      assert(s.notes[0].t >= 8 * s.step - 1e-9); for (const h of 'kvg') assert(s.notes.filter(n => n.k === h).length >= s.notes.length * .1, song.id + ' ' + h);
      for (const hand of ['kg', 'vg']) { const l = s.notes.filter(n => hand.includes(n.k)); for (let i = 1; i < l.length; i++) { const gap = l[i].t - l[i - 1].t - l[i - 1].len; assert(gap > .02, `${song.id}: рука занята, ${gap}`); assert(l[i].t - l[i - 1].t > .2); } } }
    assert.deepEqual(O.score(O.SONGS[1]), O.score(O.SONGS[1]));
  },
  'оркестр: попадания, промахи и три героя'() {
    const sheet = ns => ({ step: .25, end: 9, song: { pay: 1 }, notes: ns.map(([k, t, len = 0], id) => ({ id, k, t, len })) }), con = (ns, levels) => new O.Concert({ sheet: sheet(ns), levels }), ev = c => c.ev.splice(0).map(e => e.t);
    let c = con([['v', 1], ['v', 2], ['v', 3], ['v', 4]]); c.down('r', 1.03); c.down('r', 2.1); c.down('l', 3); c.down('r', 2.83); assert.deepEqual(ev(c), ['hit', 'hit', 'blow', 'miss']); assert.equal(c.combo, 0); c.update(4.2); assert.equal(c.s.miss, 2);
    c = con([['v', 1]]); c.down('r', 1); assert.equal(c.combo, 2); c = con([['v', 1]], [1, 10, 1]); c.down('r', 1); assert.equal(c.combo, 4); // Валенок
    c = con([['k', 1, 1], ['k', 3, 1], ['k', 5, 1]]); c.down('l', 1); c.update(2.01); c.down('l', 3); c.up('l', 3.4); c.down('l', 5); c.up('l', 5.9); assert.deepEqual(ev(c), ['slurp', 'slurped', 'slurp', 'bite', 'slurp', 'slurped']); assert.equal(c.s.miss, 0);
    c = con([['g', 1], ['g', 2], ['g', 3]]); c.down('l', 1); c.down('r', 1.05); c.down('r', 2); c.update(2.2); c.down('l', 3, true); assert.deepEqual(ev(c), ['half', 'found', 'hit', 'half', 'halfhit', 'found', 'hit']); assert.equal(c.s.half, 1);
    c = con([...[1, 2, 3, 4, 5].map(t => ['v', t]), ['v', 6], ['v', 7]]); for (const t of [1, 2, 3]) c.down('r', t); c.update(4.5); assert.equal(c.s.saved, 1); assert(c.combo >= 5); c.update(5.5); assert.equal(c.combo, 0); // каша одна
    c.update(9); assert(c.done); const n = c.socks; c.update(10); c.down('r', 10); assert.equal(c.socks, n);
  },
  'оркестр: молотить по кнопке невыгодно, играть выгодно'() { for (const song of O.SONGS) { const a = orkestr({ song, mash: .09 }), b = orkestr({ song }); assert(a.score < 35, song.id + a.score); assert(a.socks < b.socks * .45, song.id); } },
  'оркестр: часы идут по звуку, а не по кадрам'() {
    const c = new O.Clock(); let worst = 0; for (let p = 0; p < 20; p += p % 1 < .5 ? 1 / 60 : 1 / 13) { const audio = 5 + Math.floor(p * 1.0002 / .0107) * .0107; c.sync(p, audio); if (p > 2) worst = Math.max(worst, Math.abs(c.at(p) - 5 - p * 1.0002)); } assert(worst < .02, worst);
    c.sync(21, 60); near(c.at(21), 60); const beats = [1, 2, 3, 4, 5, 6]; assert.equal(O.tapDelay(beats.map(b => b + .12), beats), 120); assert.equal(O.tapDelay([1.1], beats), null); assert.equal(O.tapDelay([1.08, 2.09, 3.07, 4.3, 5.08, 5.9], beats), 80);
  },
  'институт: каждый кабинет проходится, и проверка повторяется ход в ход'() {
    for (let l = 0; l < I.ROOMS; l++) for (let s = 0; s < 40; s++) { const { plan, moves } = I.make(l, s * 991), r = new I.Room(plan); assert.equal(plan.mons.length, I.count(l)); assert(moves.length <= 3); for (const m of moves) { assert(r.launch(...m)); I.run(r); } assert(r.clear, `${l} ${s}`);
      const all = [...plan.mons, ...plan.posts]; all.forEach((a, i) => all.slice(i + 1).forEach(b => assert(Math.hypot(a.x - b.x, a.y - b.y) > a.rad + b.rad))); }
  },
  'институт: никто не вылетает и всё останавливается'() {
    for (let s = 0; s < 80; s++) { const r = new I.Room(I.layout(s % 5, s), [15, 15, 15]), q = I.rng(s); for (const w of [0, 1, 2]) { if (r.over) break; r.launch(w, q() * 7, 1); let n = 0; while (r.hero) { if (n === 40) r.use(q() * 100, q() * 150); r.step(); assert(++n < 1800); for (const b of [r.hero, ...r.mons]) if (b) assert(b.x >= 0 && b.x <= I.W && b.y >= 0 && b.y <= I.H && Number.isFinite(b.vx)); } } }
  },
  'институт: у героев разный ход и разные приёмы'() {
    const bare = { posts: [], bananas: [], puddles: [], mons: [{ x: 8, y: 8, rad: I.R }] }, far = w => { const r = new I.Room(bare); r.launch(w, Math.PI * .9, .5); let d = 0; while (r.hero) { d += Math.hypot(r.hero.vx, r.hero.vy) * I.DT; r.step(); } return d; }; assert(far(2) > far(0) * 1.3 && far(1) < far(0));
    const wall = { ...bare, mons: [30, 42, 54, 66].map(x => ({ x, y: 60, rad: I.R })) }, go = (w, x, y) => { const r = new I.Room(wall); r.launch(w, -Math.PI / 2, .8); while (r.hero && r.hero.y > 78) r.step(); const h = r.hero, v = Math.hypot(h.vx, h.vy); assert(r.use(x, y)); assert(!r.use(x, y)); return { r, h, v, now: Math.hypot(h.vx, h.vy) }; };
    let q = go(0); assert.equal(q.now, 0); assert(q.r.felled >= 2); q = go(1); assert(q.now > q.v + 100); q = go(2, 95, 80); assert(q.h.vx > 100 && Math.abs(q.h.vy) < 40);
    const ban = { ...bare, bananas: [{ x: 50, y: 100 }] }, r = new I.Room(ban); r.launch(0, -Math.PI / 2, .4); const v = Math.abs(r.hero.vy); while (r.hero && !r.bananas[0].used) r.step(); assert(Math.abs(r.hero.vy) > v);
  },
  'институт: прицел не врёт и ничего не портит'() { for (let s = 0; s < 40; s++) { const r = new I.Room(I.layout(2, s)), q = I.rng(s), a = -Math.PI * q(), was = JSON.stringify(r.mons), t = r.trace(0, a, .8); assert.equal(JSON.stringify(r.mons), was); assert(!r.hero); if (!t.hit) continue; r.launch(0, a, .8); while (r.hero && !r.felled) r.step(); assert(r.mons.find(m => m.id === t.hit.id).down, 'задел другого: ' + s); } },
  'боты: играют партию до конца, ловкость окупается'() { const m = f => [1, 2, 3, 4, 5, 6, 7, 8].reduce((a, s) => a + f(s).socks, 0); assert(m(seed => institut({ seed, looks: 12, wobble: .02 })) > m(seed => institut({ seed, looks: 1, wobble: .16 })) * 1.2); },
};
let bad = 0; for (const [name, f] of Object.entries(tests)) try { f(); console.log('✓', name); } catch (e) { bad++; console.log('✗', name, '\n ', e.stack.split('\n').slice(0, 4).join('\n  ')); }
console.log(bad ? `Не прошло: ${bad}` : 'Все проверки прошли'); process.exitCode = bad ? 1 : 0;
