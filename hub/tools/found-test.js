// Корабль найден или ещё нет: правило, перенос старых сохранений, тишина до находки. Запускается из test.js
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), S = require('../ship-config.js'), K = require('../ship.js'), N = require('../next.js'), E = require('../ears.js'), I = require('../intro.js');
const T0 = 1.8e12, DAY = 864e5, houses = (s, n) => { s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: T0 - DAY })); return s; }, box = text => { const m = new Map(text ? [[W.KEY, text]] : []); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const fresh = (n = 0, socks = 1e5) => { const s = houses(W.fresh(), 0); K.land(s, T0); houses(s, n); s.socks = socks; return s; }, old = (n, ship) => { const s = houses(W.fresh(), n); K.land(s, T0); delete s.ship.found; Object.assign(s.ship, ship); return s; };
module.exports = {
  'находка: новый город без корабля, и никто к нему не ведёт'() {
    for (const n of [0, 1, 2, 3, 6]) {
      const s = fresh(n); W.meet(s, s.ship.asleep[0]); s.space.rare = 5; assert(!K.found(s), 'сам собой не нашёлся: ' + n); assert.deepEqual(K.asleep(s), []); assert.deepEqual(K.walkers(s), []); assert.deepEqual(K.news(s), []); assert.deepEqual(K.guests(s, 'boot'), []); assert(!K.cot(s)); assert.equal(s.space.rare, 5, 'рулон не потрачен');
      for (const p of S.PARTS) { assert.equal(K.why(s, p.id), 'lost'); assert(!K.start(s, p.id, T0)); } assert(!K.ready(s)); assert(!K.depart(s, T0, 1)); assert(!K.wake(s, s.ship.asleep.slice(1, 2), T0)); assert(['build', 'save'].includes(N.step(s).do), N.step(s).do); s.socks = 0; assert.equal(N.step(s).do, n ? 'save' : 'build', 'первый дом даром'); assert(!E.needs(s, T0).some(q => q.at === 'part'), 'обмен ушами не просит учёных для корабля');
    }
  },
  'находка: после третьего открытого дома, один раз, и дальше всё как было'() {
    const s = fresh(2); assert(!K.due(s)); assert(R.start(s, 3, 'teapot', T0)); R.tick(s, T0 + DAY); assert(R.waiting(s).length, 'дом готов, но под одеялом'); assert(!K.due(s), 'сначала его открывают'); R.open(s, R.waiting(s)[0].b); assert(K.due(s)); assert(!K.found(s), 'находит сцена, а не само правило');
    W.meet(s, s.ship.asleep[3]); const rest = s.ship.asleep.length - 1; assert(K.find(s)); assert(!K.find(s)); assert(!K.due(s)); assert(K.found(s)); assert.equal(s.ship.found, true); assert.equal(K.asleep(s).length, rest, 'встреченный раньше уже не спит'); assert.deepEqual(K.news(s), [], 'о давно вышедших не сыплем новостями'); assert.equal(K.walkers(s).length, 1); assert.equal(N.step(s).do, 'up');
  },
  'находка: разведка сможет найти корабль раньше трёх домов'() { const s = fresh(1); assert(K.find(s)); assert(K.found(s)); assert(K.asleep(s).length); assert(K.beds(s).free > 0); assert(K.wake(s, K.asleep(s).slice(0, 1), T0)); },
  'находка: признак переживает запись и повторный вход, домов прибавилось, а корабль ждёт сцены'() {
    const b = box(), db = W.open(b); db.change(s => K.land(s, T0)); db.change(s => houses(s, 5)); let s = W.open(b).s; assert(!K.land(s, T0)); assert(!K.found(s)); assert(K.due(s)); db.change(K.find); s = W.open(b).s; assert(K.found(s)); assert(!K.due(s)); K.land(s, T0); assert(K.found(s));
  },
  'перенос: три дома или тронутый корабль, значит он на месте, ничего не потеряно'() {
    for (const [n, ship, want] of [[3, {}, true], [10, {}, true], [1, { woke: 2, up: ['0001', '0002'] }, true], [1, { cots: 1 }, true], [0, { parts: [{ p: 'patch', at: 1 }] }, true], [2, { work: { p: 'patch', need: 10, done: 1, last: T0 } }, true], [2, {}, false], [0, {}, false]]) {
      const s = old(n, ship), sleep = [...s.ship.asleep], was = JSON.stringify([s.socks, s.residents, s.town.built, s.space.rare]); K.land(s, T0 + 1); assert.equal(K.found(s), want, n + JSON.stringify(ship)); assert.equal(s.ship.found, want, 'записано явно'); assert.deepEqual(s.ship.asleep, sleep); assert.equal(JSON.stringify([s.socks, s.residents, s.town.built, s.space.rare]), was); for (const k in ship) if (k !== 'work') assert.deepEqual(s.ship[k], ship[k], k); assert.equal(!!s.ship.work, !!ship.work);
    }
    const lost = old(4, { found: false, woke: 1 }); assert(K.found(lost), 'разбуженных не прячем, даже если признак сбит'); for (const bad of [0, 'да', null, {}, []]) { const s = old(3, { found: bad }); assert(K.found(s), String(bad)); }
  },
  'перенос: планета не первая, корабль всегда рядом'() { const s = old(0, {}); s.space.n = 2; s.space.worlds = [{ n: 1, name: 'Кудаделось', built: [], folk: [], at: 1 }]; K.land(s, T0); assert(K.found(s)); },
  'отлёт: на новом месте корабль сразу при городе, круг без тупика'() {
    const s = fresh(10); K.find(s); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: T0 })); assert(K.depart(s, T0, 1)); assert.equal(R.built(s), 0); assert(K.found(s)); assert(!K.due(s), 'сцены находки нет'); assert(K.asleep(s).length); assert(N.can(N.step(s)) || N.step(s).do === 'save', N.step(s).do); assert(!I.need({ ...s, space: { ...s.space, intro: 1 } }));
  },
  'вступление и корабль: два правила об одном и том же не расходятся'() {
    assert.equal(I.HOMES, S.CFG.FIND); for (const n of [0, 1, 2, 3, 4, 10]) for (const ship of [{}, { found: false }, { found: true }, { woke: 1, up: ['0001'] }, { cots: 2 }, { parts: [{ p: 'patch', at: 1 }] }]) { const s = old(n, ship); assert.equal(I.aboard(JSON.parse(JSON.stringify(s))), K.found(s), n + JSON.stringify(ship)); }
  },
};
