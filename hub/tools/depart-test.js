// Отлёт: что летит и что остаётся, колонии, краски планет, ход сцены. Запускается из test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), K = require('../ship.js'), S = require('../ship-config.js'), N = require('../next.js'), Y = require('../daily.js'), P = require('../planet.js'), C = require('../sail-plan.js'), Shown = require('../../world/shown.js'), Camp = require('../../pohod/js/save.js'), Intro = require('../intro.js');
const T0 = 1767000000000, DAY = 864e5, key = i => i.toString(3).padStart(4, '0'), box = () => { const m = new Map(); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const town = (n = 7, folk = 20, socks = 400) => { const s = W.fresh(); for (let i = 0; s.residents.length < folk; i++) W.meet(s, key(i)); s.socks = socks; K.land(s, T0); s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: 1 })); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: 1 })); return s; };
module.exports = {
  'перед отлётом: «что ещё прибавит» считает честно'() {
    const s = town(7, 23, 400), p = K.promise(s), m = Object.fromEntries(p.more.map(x => [x.id, x])); assert.deepEqual([m.house.need, m.house.n, m.friend.n, m.folk.need, m.socks.need], [3, 3, 2, 7, 750]); assert.deepEqual([p.built, p.folk, p.left, p.bag], [7, 20, 250, 150]);
    const all = () => K.gain(s).all, was = all(); while (s.residents.length < 30) W.meet(s, key(s.residents.length + 1)); assert.equal(all(), was + 1, 'обещали за жителей'); s.socks += m.socks.need; assert.equal(all(), was + 2, 'обещали за носки'); s.monster = { st: 'friend' }; assert.equal(all(), was + 4);
    const full = town(10, 81, 1e5); full.monster = { st: 'friend' }; assert.deepEqual(K.promise(full).more, [], 'больше не набить: не зовём остаться зря');
  },
  'отлёт: сказанное на экране сбывается до последнего носка'() {
    for (const [n, folk, socks, fr] of [[7, 3, 0, false], [8, 20, 149, true], [10, 81, 9000, true]]) { const s = town(n, folk, socks); if (fr) { s.monster = { st: 'friend' }; K.tick(s, T0); } const p = K.promise(s), r = K.depart(s, T0 + DAY, 1), c = r.colony; assert.deepEqual([c.built.length, c.folk.length - 3, c.socks, c.friend, r.bumps, r.feat, r.name], [p.built, p.folk, p.left, p.friend, p.bumps.all, p.feat.id, p.to]); assert.deepEqual([s.socks, s.space.rare, s.town.swift], [p.bag, p.rolls, p.will]); }
  },
  'новая планета: встреча ждёт, пока её не покажут, и только один раз'() {
    const b = box(), db = W.open(b), s0 = town(); b.setItem(W.KEY, JSON.stringify(s0)); db.reload(); db.change(s => K.depart(s, T0, 1)); let s = W.open(b).s; assert.equal(K.space(s).hello, 2, 'закрыли посреди сцены'); assert(db.change(K.welcomed)); assert(!db.change(K.welcomed)); assert.equal(K.space(W.open(b).s).hello, undefined); s.space.hello = 'x'; assert.equal(K.space(s).hello, undefined);
  },
  'новая планета: подсказки, вступление, звук и находки те же, ничего старого не осталось'() {
    const s = town(10, 40, 800); Intro.done(s); Shown.shelf(s); Shown.did(s, 'city.plot'); const shown = JSON.stringify(s.shown); s.monster = { st: 'friend', mute: true }; s.space.found = s.space.shown = true; K.tick(s, T0); s.space.rare = 4; assert(R.why(s, 0, 'box')); K.depart(s, T0, 1);
    assert(!Intro.need(s)); assert.equal(JSON.stringify(s.shown), shown); assert(Shown.knows(s, 'city.plot'), 'палец новичка не вернулся'); assert.equal(s.monster.mute, true); assert.deepEqual([s.space.found, s.space.shown, s.space.rare], [true, true, 4 + S.RARE.FLY]); assert.equal(N.step(s).do, 'build'); assert.equal(R.price(s, T.build('box')), 0); assert(!R.waiting(s).length && !K.waiting(s).length);
    const t = R.time(s, T.build('box')), o = R.time(town(0, 3), T.build('box')); assert(t < o * .8, 'первый дом заметно быстрее');
  },
  'записки: набор старого города снят, выполненный сундук не сгорел, новый повесят с первым домом'() {
    const s = town(7, 20); s.total = {}; const turn = at => Y.visit(s, at, '2026-01-01', []); turn(T0); const d = Y.shelf(s); assert(d.set.length, 'записки висят'); for (const q of d.set) q.base = -1e6; assert(Y.allDone(s)); d.chest = false; const due = d.due; d.gift = { ms: 3600e3, who: '1012', why: 1 };
    K.depart(s, T0 + 1000, 1); assert.deepEqual([Y.shelf(s).set.length, Y.shelf(s).due], [0, due + 1]); assert(!Y.active(s)); assert.equal(Y.shelf(s).gift.who, '0010'); s.town.built = [{ b: 'box', plot: 0, at: 1 }]; turn(T0 + 2000); assert(Y.shelf(s).set.length, 'новые'); assert(!Y.allDone(s), 'старое не засчитано');
  },
  'поход из забытой вкладки: старая планета не присылает жителей на новую'() {
    const s = town(7, 20); s.games = { pohod: { done: [], home: 2, camp: ['1111'], last: [], road: { seed: 77, took: ['1112'] } } }; K.depart(s, T0, 1); const n = s.residents.length; assert.equal(Camp.arrive(s, 'trip-old', ['1112', '1120'], 77), null); assert.equal(s.residents.length, n); assert(Camp.arrive(s, 'trip-new', ['1112'], 78)); assert.equal(s.residents.length, n + 1);
  },
  'десять колоний по 81 жителю: сохранение маленькое, колонии открываются'() {
    const s = town(10, 81, 1e6); for (let i = 1; i <= 10; i++) { while (s.residents.length < 81) for (let j = 0; j < 81; j++) W.meet(s, key(j)); s.town.built = T.BUILDS.map((b, j) => ({ b: b.id, plot: j, at: 1 })); K.land(s, T0); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: 1 })); s.socks = 1e5; assert(K.depart(s, T0 + i * DAY, i), 'отлёт ' + i); }
    const size = JSON.stringify(s).length; assert(size < 30000, size + ' букв, а места 5 миллионов'); const b = box(); b.setItem(W.KEY, JSON.stringify(s)); const t = W.open(b).s; assert.equal(K.space(t).worlds.length, 10); assert(K.space(t).worlds.every(c => c.built.length === 10 && c.folk.length === 81)); assert(t.town.swift <= 3);
  },
  'старое сохранение версии 4 с готовым городом: можно дочинить и улететь'() {
    const o = JSON.parse(JSON.stringify(town(10, 30, 900))); o.v = 4; delete o.ship; delete o.space; const b = box(); b.setItem(W.KEY, JSON.stringify(o)); const db = W.open(b); db.change(s => { K.land(s, T0); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: 1 })); }); const r = db.change(s => K.depart(s, T0, 1)); assert.equal(r.colony.built.length, 10); assert.equal(W.open(b).s.space.n, 2);
  },
  'планеты: десять разных ковров, первая прежняя, узор нигде не кричит'() {
    const L = Array.from({ length: 10 }, (_, i) => P.look(i + 1)), lum = c => { const v = [1, 3, 5].map(i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= .04 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    assert.equal(L[0].rug[0], '#a893cf'); assert.equal(L[0].wet[0], '#8ed672'); assert.equal(new Set(L.map(l => l.rug[0])).size, 10); assert.equal(P.look(11), P.look(1), 'дальше по кругу'); for (const n of [0, -1, NaN, 'x', undefined]) assert.equal(P.look(n).id, 0);
    L.forEach((l, i) => { for (const c of l.rug.slice(1)) assert(ratio(l.rug[0], c) < 1.45, `планета ${i + 1}: ромбы рябят`); assert(ratio(l.rug[0], '#33253f') > 3.4, `планета ${i + 1}: контур не виден на ковре`); assert(ratio(l.wet[0], '#33253f') > 4, `планета ${i + 1}: контур не виден на траве`); if (i) { const [h1, s1, l1] = P.hsl(l.rug[0]), [h0, s0, l0] = P.hsl(L[i - 1].rug[0]), d = Math.abs((h1 - h0 + 540) % 360 - 180); assert(d > 18 || Math.abs(s1 - s0) + Math.abs(l1 - l0) > .15, `планета ${i + 1} похожа на соседнюю`); } });
  },
  'сцена отлёта: шесть кадров, около 30 секунд, потом посадка; пересмотр кончается темнотой'() {
    assert.equal(C.ORDER.length, 7); assert(C.T.land > 29 && C.T.land < 33, String(C.T.land)); assert.equal(C.AGAIN.T.end, C.T.land); assert.equal(C.FULL.T.end, C.T.end); for (const R of [C.FULL, C.AGAIN]) { let t = 0, n = 0; while (t < R.T.end) { const to = R.next(t); assert(to > t); t = to; n++; } assert(n <= 7); }
    for (let t = 0; t < C.T.end; t += .05) { const q = C.still(t); assert.equal(C.scene(q), C.scene(t), 'стоячий кадр из той же сцены: ' + t); } assert(C.FULL.title > C.T.land && C.FULL.title < C.T.end);
  },
  'сцена отлёта: экран целиком меняется не чаще трёх раз в секунду'() { for (let i = 2; i < C.CUTS.length; i++) assert(C.CUTS[i] - C.CUTS[i - 2] > .66, String(C.CUTS[i])); for (const k of C.ORDER) { const L = C.STILLS[k]; assert.equal(L[0][0], 0); for (let i = 1; i < L.length; i++) assert(L[i][0] - L[i - 1][0] >= .39, k); } },
  'шишки на борт: видно каждую, но не больше десяти сразу'() { assert.deepEqual([C.jumps(0, 1), C.jumps(0, 7), C.jumps(30, 58)], [3, 7, 10]); },
  'слова отлёта: без длинных тире и не обещают готовых чудес'() { for (const f of ['depart.js', 'sail.js', 'sail-plan.js', 'planet.js', 'depart.css']) { const t = fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); assert(!/[—–]/.test(t), f); } assert(/скоро/.test(S.SOON)); assert(S.AGAIN.some(t => /шесть деталей/.test(t)), 'про корабль сказано честно'); },
};
