// Короткие сцены: какая, когда, один раз. Запускается из test.js
const assert = require('assert'), T = require('../tales.js'), L = require('../lines.js'), W = require('../../world/world.js'), K = require('../ship.js'), SC = require('../ship-config.js'), CFG = require('../config.js'), H = 36e5;
const town = n => CFG.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: 1 })), fresh = () => { const s = W.fresh(); T.land(s); return s; }, run = (s, c) => { const out = []; for (let id; (id = T.next(s, c)) && out.length < 20;) { out.push(id); T.done(s, id); } return out; };
module.exports = {
  'сцены: у каждой есть реплики и название'() { for (const r of T.LIST) { assert(L[r.id] && L.titles[r.id], r.id); } },
  'сцены: новичок получает их по ходу игры, каждую один раз'() {
    const s = fresh(); assert.equal(T.next(s), null); s.town.built = town(1); assert.equal(T.next(s), 'home'); assert(T.done(s, 'home')); assert(!T.done(s, 'home')); assert.equal(T.next(s), null); assert.equal(T.next(s, { slept: true }), 'night'); T.done(s, 'night'); assert.equal(T.next(s, { slept: true }), null);
    s.town.built = town(3); s.ship = { found: true, parts: [] }; s.ship.haul = { got: [] }; assert.equal(T.next(s), null, 'лежит далеко, говорить рано'); s.ship.haul.got = ['bunk']; assert.equal(T.next(s), 'ship'); T.done(s, 'ship'); assert.equal(T.next(s), null); delete s.ship.haul; s.ship.hauled = true; assert.equal(T.next(s), 'whole'); T.done(s, 'whole'); s.total.woken = 1; assert.equal(T.next(s), 'wake'); T.done(s, 'wake'); s.ship.parts = [{ p: SC.PARTS[0].id, at: 1 }]; assert.equal(T.next(s), 'part'); T.done(s, 'part');
    s.monster = { st: 'here', shown: false }; assert.equal(T.next(s), null, 'сначала его увидят'); s.monster.shown = true; assert.equal(T.next(s), 'monster'); T.done(s, 'monster'); s.monster.st = 'friend'; assert.equal(T.next(s), 'friend'); T.done(s, 'friend'); assert.equal(T.next(s, { slept: true }), null); assert.deepEqual(T.shelf(s), ['home', 'night', 'ship', 'whole', 'wake', 'part', 'monster', 'friend']);
  },
  'сцены: новый дом ещё в коробке, рано'() { const s = fresh(); s.town.built = [{ ...town(1)[0], wait: true }]; assert.equal(T.next(s), null); },
  'старое сохранение: за прошлое ничего не сыплется, новое приходит'() {
    const s = W.fresh(); delete s.tales; s.town.built = town(6); s.ship = { found: true, parts: [{ p: SC.PARTS[0].id, at: 1 }] }; s.total.woken = 9; s.monster = { st: 'here', shown: true }; assert(T.land(s)); assert.deepEqual(run(s, { slept: true }), []); s.monster.st = 'friend'; assert.deepEqual(run(s, { slept: true }), ['friend']); assert(!T.seen(s, 'fly')); assert(!T.land(s), 'второй раз не заводим');
  },
  'сцены: момент прошёл мимо, больше не ждём'() { const s = fresh(); s.town.built = town(4); s.ship = { found: true, parts: [] }; s.monster = { st: 'friend', shown: true }; assert(T.sweep(s) >= 2); assert(T.seen(s, 'home') && T.seen(s, 'monster')); assert.deepEqual(run(s), ['ship', 'friend']); },
  'сцены: отлёт полку не стирает, на новой планете не повторяются'() {
    const s = fresh(); s.town.built = CFG.BUILDS.map((b, i) => ({ b: b.id, plot: i, at: 1 })); K.land(s, 1); s.ship.parts = SC.PARTS.map(p => ({ p: p.id, at: 1 })); for (const r of T.LIST) T.done(s, r.id); const was = JSON.stringify(s.tales); assert(K.depart(s, 2, 1)); assert.equal(JSON.stringify(s.tales), was); s.town.built = town(1); assert.deepEqual(run(s, { slept: true }), []);
  },
  'сцены: полка переживает запись и открытие, битая чинится'() {
    const m = new Map(), box = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }, db = W.open(box); db.change(s => { T.land(s); s.town.built = town(1); T.done(s, 'home'); T.leave(s, 5); }); const s = W.open(box).s; assert(T.seen(s, 'home')); assert.equal(s.tales.left, 5);
    for (const bad of [null, 5, [], { seen: 7 }]) { const s = W.fresh(); s.tales = bad; T.land(s); assert.equal(T.next(s), null); } s.tales = { seen: { home: 9, чужое: 1 }, left: 'x' }; T.land(s); assert.deepEqual(s.tales.seen, {}); assert(!('left' in s.tales));
  },
  'ночь: только после долгого перерыва'() { const s = fresh(); assert(!T.slept(s, 1e9)); T.leave(s, 1e9); assert(!T.slept(s, 1e9 + H)); assert(T.slept(s, 1e9 + 4 * H)); assert(!T.slept(s, 1e9 - H), 'часы перевели назад'); },
};
