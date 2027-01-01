// Переселение с корабля: кто вышел сам, кому какая кровать, дорога до дома, перенос старого ключа. Запускается из test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), W = require('../../world/world.js'), T = require('../config.js'), K = require('../ship.js'), S = require('../ship-config.js'), F = require('../folk.js'), Rare = require('../rare.js'), Shown = require('../../world/shown.js');
const T0 = 1.8e12, HUB = path.join(__dirname, '..'), city = (n = 0, met = []) => { const s = W.fresh(); s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: T0 })); for (const k of met) W.meet(s, k); K.land(s, T0); K.find(s); return s; };
const all81 = Array.from({ length: 81 }, (_, i) => i.toString(3).padStart(4, '0')), rng = (seed = 5) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
module.exports = {
  'переселение: старые пельмени становятся редким предметом, второй раз не прибавляются'() {
    const s = city(1); delete s.space.rare; s.space.pelmen = 7; assert.equal(K.space(s).rare, 7); assert(!('pelmen' in s.space)); assert.equal(K.space(s).rare, 7); s.space.pelmen = 2; assert.equal(K.space(s).rare, 9, 'старая вкладка дописала'); s.space = { n: 1, pelmen: 'x' }; assert.equal(K.space(s).rare, 0);
  },
  'переселение: имя редкого предмета живёт только в rare.js'() {
    const stem = Rare.forms[0].slice(0, 5).toLowerCase(); for (const f of fs.readdirSync(HUB).filter(f => f.endsWith('.js') && f !== 'rare.js')) { const t = fs.readFileSync(path.join(HUB, f), 'utf8').toLowerCase(); assert(!t.includes(stem), f); assert(!/пельмен/.test(t), f); }
    assert.equal(Rare.count(1), '1 ' + Rare.forms[0]); assert.equal(Rare.count(3), '3 ' + Rare.forms[1]); assert.equal(Rare.count(12), '12 ' + Rare.forms[2]); assert(Rare.svg.startsWith('<svg')); assert(Rare.say.every(t => t.length <= 38)); assert(S.SAY.note.every(t => t.length <= 12));
  },
  'переселение: разбуженный и вышедший сам не путаются'() {
    const s = city(1), [a, b, c] = K.asleep(s); K.wake(s, [a], T0); W.meet(s, c); assert.deepEqual(K.walkers(s), [c]); assert.deepEqual(K.shelf(s).up, [a]); assert(K.asleep(s).includes(b) && K.asleep(s).length === 48); assert.equal(K.beds(s).used, 1, 'вышедший сам кровать не занял');
    assert.deepEqual(K.news(s), [c]); assert.deepEqual(K.news(s), [], 'сказали один раз'); W.meet(s, c); assert.deepEqual(K.news(s), []); W.meet(s, b); assert.deepEqual(K.news(s), [b]);
  },
  'переселение: дома заполняются по порядку, каждому разбуженному есть куда бежать'() {
    const s = city(3); assert.deepEqual(K.way(s, 6), [0, 0, 0, 0, 1, 1]); K.wake(s, K.asleep(s).slice(0, 6), T0); assert.deepEqual(K.rooms(s).map(r => r.used), [4, 2, 0]); assert.deepEqual(K.way(s, 4), [1, 1, 1, 2]);
    K.wake(s, K.asleep(s).slice(0, K.beds(s).free), T0); assert.equal(K.beds(s).free, 0); assert.deepEqual(K.rooms(s).map(r => r.used), [4, 5, 5]); s.space.rare = 1; assert(K.cot(s)); assert.deepEqual(K.way(s, 1), [2], 'раскладушка в последнем доме'); assert(!K.cot(s), 'кончились');
    const bare = city(0); bare.space.rare = 1; assert(K.cot(bare)); assert.deepEqual(K.way(bare, 1), [], 'домов нет: к костру');
  },
  'переселение: дом под одеялом кроватей не даёт, пока его не открыли'() { const s = city(2); s.town.built[1].wait = true; assert.equal(K.beds(s).free, 4); delete s.town.built[1].wait; assert.equal(K.beds(s).free, 9); },
  'переселение: карточка дома зовёт именно тех, кому ещё не хватило кровати'() {
    const s = city(1), z = K.asleep(s); assert.deepEqual(K.guests(s, 'boot'), z.slice(4, 9), 'первые четверо займут то, что уже есть'); K.wake(s, z.slice(0, 4), T0); assert.deepEqual(K.guests(s, 'boot'), z.slice(4, 9)); assert.equal(K.guests(s, 'samovar').length, 14);
  },
  'переселение: старый готовый город, спят только незнакомые, никто не пропал'() {
    const met = all81.slice(0, 40), s = city(10, met), n = s.residents.length; assert.equal(n, s.residents.filter(r => W.has(s, r.k)).length); assert(K.asleep(s).every(k => !met.includes(k))); assert.deepEqual(K.walkers(s), [], 'старые жители не считаются сбежавшими'); assert(!K.land(s, T0 + 1)); assert.equal(s.residents.length, n);
  },
  'переселение: встречены все 81, корабль пуст и ничего не просит'() { const s = city(10, all81); assert.equal(s.residents.length, 81); assert.deepEqual(K.asleep(s), []); assert.equal(K.wake(s, ['0000'], T0), null); s.space.rare = 3; assert(!K.cot(s)); assert.equal(s.space.rare, 3); assert.deepEqual(K.guests(s, 'box'), []); },
  'переселение: дорога от корабля не идёт сквозь холодильник, участки и костёр'() {
    const P = [...T.WAY, T.NODES[T.AWAY]]; for (let i = 1; i < P.length; i++) for (let q = 0; q <= 1; q += .05) { const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * q, y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q; assert(!F.inFoot(x, y), `${x | 0},${y | 0}`); }
    const l = T.LANDS[0], [x, y] = T.WAY.at(-1); assert(((x - l.x) / l.rx) ** 2 + ((y - l.y) / l.ry) ** 2 < 1, 'дощечка кончается на Пустыре');
  },
  'переселение: все 50 добегают, город полный, никто не теряется и не раздваивается'() {
    const s = city(10, all81.slice(0, 31)), life = new F.Life(rng()), keys = () => s.residents.map(r => r.k), town = { built: s.town.built, site: null }; life.sync(town, keys()); const list = K.asleep(s), plots = K.way(s, list.length), home = new Map(); K.wake(s, list, T0); life.home = a => home.set(a.k, a.plot);
    life.depart(list.map((k, i) => ({ k, plot: plots[i] }))); life.sync(town, keys()); let t = 0; for (; t < 25 && home.size < list.length; t += .05) { life.step(.05); assert(life.list.length <= T.CFG.SHOWN); } assert.equal(home.size, list.length, 'добежали'); assert(t < 20, 'за ' + t.toFixed(1)); list.forEach((k, i) => assert.equal(home.get(k), plots[i]));
    const on = [...life.list.map(a => a.k), ...life.pool]; assert.equal(new Set(on).size, on.length); assert.deepEqual([...on].sort(), keys().sort());
  },
  'переселение: новичку показываем корабль, капсулу и дом, опытному нет'() { const s = city(1); Shown.shelf(s); for (const k of ['city.ship', 'city.pod', 'city.beds']) assert(!Shown.knows(s, k)); delete s.shown; K.wake(s, K.asleep(s).slice(0, 4), T0); Shown.shelf(s); assert(Shown.knows(s, 'city.ship') && Shown.knows(s, 'city.pod') && !Shown.knows(s, 'city.beds')); },
};
