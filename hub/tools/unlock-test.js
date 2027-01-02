// Порядок открытия: что видно сразу, что за чем, один за раз, без тупиков, перенос старых сохранений. Запускается из test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), S = require('../ship-config.js'), K = require('../ship.js'), M = require('../monster.js'), Y = require('../daily.js'), D = require('../daily-config.js'), N = require('../next.js'), U = require('../unlock.js');
const T0 = 1.8e12, DAY = 864e5, TOWN = U.LIST.filter(r => !r.at), GAMES = ['orkestr', 'institut', 'katyshki', 'troyka'], ids = s => U.LIST.filter(r => U.open(s, r.id)).map(r => r.id);
const fresh = () => { const s = W.fresh(); K.land(s, T0); U.land(s); return s; }, homes = (s, n) => { s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: T0 })); return s; }, guest = s => W.meet(s, s.residents.some(r => r.k === '2222') ? '2221' : '2222');
const box = text => { const m = new Map(text ? [[W.KEY, text]] : []); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); } }; }, press = (s, id) => { assert(U.grow(s, id), 'вырос ' + id); U.use(s, id); };
const old = fn => { const s = W.fresh(); delete s.open; fn(s); return s; };
module.exports = {
  'открытие: в самом начале нет ничего, кроме стройки'() { const s = fresh(); assert.deepEqual(ids(s), []); assert.equal(U.next(s), null); assert.equal(U.next(s, { at: 'divan', rich: true }), null); assert.equal(N.step(s).do, 'build'); assert.equal(R.price(s, T.build(N.step(s).b)), 0, 'первый дом даром'); assert(!Y.active(s)); },
  'открытие: весь первый круг идёт по таблице'() {
    const s = fresh(), seen = [], go = want => { const id = U.next(s); assert.equal(id, want); if (id === 'ship') assert(K.find(s)); else { assert(U.grow(s, id)); if (U.pending(s)) { assert.equal(U.pending(s), id); assert.equal(U.next(s), null, 'пока ' + id + ' ждёт, новое не растёт'); assert(U.use(s, id)); } } seen.push(id); };
    assert(R.start(s, 0, 'box', T0)); go('divan'); assert.equal(U.next(s), null); R.tick(s, T0 + DAY); assert.equal(U.next(s), null, 'дом ещё под одеялом'); R.open(s, 'box'); go('purse'); W.train(s, 'kisel', 3); go('heroes'); guest(s); go('folk'); assert.equal(U.next(s), null);
    homes(s, 2); go('till'); go('help'); go('zoom'); assert.equal(U.next(s), null); homes(s, 3); go('pohod'); go('daily'); go('ship'); assert.equal(U.next(s), null); homes(s, 4); go('orkestr'); go('energy'); assert.equal(U.next(s), null);
    s.ship.parts = [{ p: 'patch', at: T0, wait: true }]; assert.equal(U.next(s), null, 'деталь ещё не поставили'); delete s.ship.parts[0].wait; assert(!M.arrive(s, T0)); go('institut'); assert(!M.arrive(s, T0), 'Ужасий ждёт своей очереди'); go('monster'); assert(M.arrive(s, T0)); assert.equal(U.next(s), null); homes(s, 5); go('katyshki'); assert.equal(U.next(s), null); homes(s, 6); go('troyka'); assert.equal(U.next(s), null); assert.deepEqual(seen, TOWN.map(r => r.id));
  },
  'открытие: подошло сразу всё, а растёт по одному'() {
    const s = homes(fresh(), 5); guest(s); s.socks = 50; W.train(s, 'glaz', 50); s.ship.parts = [{ p: 'patch', at: T0 }]; s.ship.found = false; let n = 0; while (U.next(s)) { const was = ids(s).length, id = U.next(s); if (id === 'ship') { K.find(s); s.ship.found = true; } else U.grow(s, id); assert.equal(ids(s).length, was + 1); assert(TOWN.filter(r => s.open.on[r.id] === 1).length <= 1); if (U.pending(s)) { assert.equal(U.next(s), null); U.use(s, id); } assert(++n < 30); }
  },
  'открытие: не нажал два раза или долго, очередь не заперта'() {
    const s = homes(fresh(), 3); guest(s); press(s, 'divan'); for (const id of ['purse', 'folk', 'till', 'help', 'zoom', 'heroes']) U.grow(s, id); assert.equal(U.next(s), 'pohod'); U.grow(s, 'pohod'); assert.equal(U.next(s), null); assert.equal(U.next(s, { tired: true }), 'daily'); U.skip(s); assert.equal(U.next(s), null); U.skip(s); assert.equal(U.next(s), 'daily'); assert(U.grow(s, 'daily')); assert.equal(U.pending(s), 'daily'); assert.equal(s.open.on.pohod, 2); assert.equal(U.next(s), null, 'счёт начался заново'); assert(!U.grow(s, 'daily')); assert(!U.use(s, 'pohod'));
  },
  'открытие: экран дивана, своя очередь'() {
    const s = fresh(), div = c => U.next(s, { at: 'divan', ...c }); press(s, 'divan'); s.games.divan = { flights: 1 }; guest(s); assert.equal(div({ rich: true }), null, 'первый полёт: только рогатка'); s.games.divan.flights = 2; assert.equal(div({ rich: true }), 'shop'); U.grow(s, 'shop'); assert.equal(div({ rich: true }), null); assert.notEqual(U.next(s), null, 'город не ждёт диван'); U.use(s, 'shop'); assert.equal(div(), null, 'не сразу следом'); s.games.divan.flights = 3; assert.equal(div(), 'crew');
  },
  'открытие: тупика нет, на следующий дом носки всегда есть откуда взять'() {
    for (let n = 0; n < T.BUILDS.length; n++) for (const socks of [0, 5, 39, 40, 100, 1e5]) for (const busy of [false, true]) {
      const s = homes(fresh(), n); s.socks = socks; if (busy) { const b = N.house(s); if (!b || R.price(s, b) > socks) continue; assert(R.start(s, R.free(s)[0].id, b.id, T0)); }
      U.all(s, { ship: () => K.find(s) }); const q = N.step(s); if (q.do === 'save' || q.do === 'savePart') assert(U.open(s, 'divan'), `${n} домов, ${socks} носков`); if (n === 0 && !busy) assert.equal(q.do, 'build');
    }
  },
  'открытие: старое сохранение видит всё, что видело'() {
    for (const [name, fn] of [['дом', s => homes(s, 1)], ['стройка', s => R.start(s, 0, 'box', T0)], ['полёт', s => { s.games.divan = { flights: 1 }; }], ['поход', s => { s.games.pohod = { home: 2 }; }], ['в пути', s => { s.games.pohod = { road: {} }; }], ['лагерь', s => { s.games.pohod = { camp: ['0000'] }; }], ['житель', guest], ['оркестр', s => { s.games.orkestr = { rounds: 1 }; }]]) {
      const s = old(fn); const want = TOWN.filter(r => !r.is && !r.late && r.id !== 'monster').map(r => r.id); for (const id of want) assert(U.open(s, id), `${name}, до записи: ${id}`); assert(U.land(s)); assert(!U.land(s)); for (const id of want) assert(U.open(s, id), `${name}: ${id}`); assert.equal(U.pending(s), null, 'праздновать нечего'); assert.equal(U.pending(s, 'divan'), null);
    }
    const big = old(s => homes(s, 6)); U.land(big); assert(M.arrive(big, T0), 'Ужасий приходит как раньше'); const here = old(s => { homes(s, 3); s.monster = { st: 'here', band: [] }; }); U.land(here); assert(U.open(here, 'monster')); K.land(big, T0); for (const id of ['till', 'energy', 'katyshki', 'troyka']) { assert.equal(U.next(big), id, 'новое старому игроку показываем'); U.grow(big, id); if (U.pending(big)) U.use(big, id); } assert.equal(U.next(big), null);
    const none = old(() => {}); U.land(none); assert.deepEqual(ids(none), [], 'видел только вступление: новичок');
  },
  'открытие: переживает запись, починку и отлёт'() {
    const b = box(), db = W.open(b); db.change(s => { K.land(s, T0); U.land(s); homes(s, 1); press(s, 'divan'); U.grow(s, 'purse'); }); let s = W.open(b).s; assert.deepEqual(ids(s), ['divan', 'purse']); s.open.on.xxx = 2; s.open.on.folk = 'да'; s.open.skip = 'нет'; U.land(s); assert.deepEqual(s.open.on, { divan: 2, purse: 2 }); for (const bad of [7, null, [], {}, { on: 3 }]) { s.open = bad; assert(U.land(s)); assert(U.open(s, 'divan')); }
    const q = homes(fresh(), 10); q.ship.found = true; U.grow(q, 'divan'); U.grow(q, 'pohod'); q.ship.parts = S.PARTS.map(p => ({ p: p.id, at: T0 })); assert(K.depart(q, T0, 1)); for (const r of U.LIST) assert(U.open(q, r.id), 'на новом острове: ' + r.id); assert.equal(U.pending(q), null); assert.equal(U.next(q), null); assert(!U.grow(q, 'orkestr'));
  },
  'открытие: записки не зовут туда, где закрыто'() {
    const s = homes(fresh(), 3); guest(s); U.all(s); assert(Y.active(s)); assert(!U.open(s, 'orkestr')); for (let i = 1; i < 29; i++) for (const n of [0, 1]) { const q = structuredClone(s); q.socks = n * 1000; q.daily = {}; const now = new Date(2027, 1, i, 12).getTime(); Y.visit(q, now, W.today(new Date(now)), GAMES); const set = Y.tasks(q); assert.equal(set.length, 3); assert(set.every(t => t.at !== 'games'), set.map(t => t.id).join()); }
    const no = homes(fresh(), 2); guest(no); U.all(no); assert(!Y.active(no)); const c = Y.about(no, GAMES); assert.deepEqual(c.games, []); assert.deepEqual(c.shut, ['pohod']);
    const one = homes(fresh(), 4); guest(one); U.all(one, { ship: () => K.find(one) }); assert(U.open(one, 'orkestr') && !U.open(one, 'institut')); assert.deepEqual(Y.about(one, GAMES).games, ['orkestr']); assert(D.TASKS.find(t => t.id === 'institut').ok(Y.about(one, GAMES)) === false);
  },
  'открытие: страницы игр спрашивают правила раньше, чем запускаются'() { for (const [f, id] of [['divan', 'divan'], ['pohod', 'pohod'], ['games/orkestr', 'orkestr'], ['games/institut', 'institut'], ['games/katyshki', 'katyshki'], ['games/troyka', 'troyka']]) { const t = fs.readFileSync(path.join(__dirname, '../..', f, 'index.html'), 'utf8'), a = t.indexOf('world/world.js'), b = t.indexOf('hub/unlock.js'), c = t.indexOf(`Unlock.enter('${id}'`); assert(a > 0 && b > a && c > b && t.indexOf('js/app.js') > c, f); } const t = fs.readFileSync(path.join(__dirname, '../../games/list.js'), 'utf8'); for (const [, id] of t.matchAll(/id: '(\w+)'/g)) assert(U.LIST.some(r => r.id === id), 'нет строки в LIST: ' + id); },
};
