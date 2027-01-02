// Ремонт корабля: что важнее (next.js), бригада у корабля, деталь и находка, тексты. Запускается из test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), S = require('../ship-config.js'), K = require('../ship.js'), N = require('../next.js'), F = require('../folk.js'), Shown = require('../../world/shown.js');
const HOUR = 36e5, DAY = 24 * HOUR, T0 = 1767000000000;
const town = (n, socks = 1e5) => { const s = W.fresh(); s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: T0 - DAY })); s.socks = socks; K.land(s, T0); K.find(s); return s; };
const people = (s, n) => { let i = 0; while (s.residents.length < n) { const k = (i++).toString(3).padStart(4, '0'); if (!W.has(s, k)) W.meet(s, k); } return s.residents.map(r => r.k); };
module.exports = {
  'что важнее: открыть дом, поставить деталь, разбудить, чинить, строить'() {
    const s = town(4); assert.equal(N.step(s).do, 'up'); K.wake(s, K.asleep(s).slice(0, K.beds(s).free), T0); assert.deepEqual(N.step(s), { do: 'mend', p: 'patch' }); assert(K.start(s, 'patch', T0)); assert.equal(N.step(s).do, 'build');
    assert(R.start(s, 4, 'jar', T0)); assert.equal(N.step(s).do, 'site'); K.tick(s, T0 + 9 * DAY); assert.deepEqual(N.step(s), { do: 'fit', p: 'patch' }); R.tick(s, T0 + 9 * DAY); assert.deepEqual(N.step(s), { do: 'open', b: 'jar' }); R.open(s, 'jar'); assert.equal(N.step(s).do, 'fit'); K.open(s, 'patch'); assert.equal(N.step(s).do, 'up');
    const poor = town(0, 0); assert.deepEqual(N.step(poor), { do: 'build', b: 'box' }, 'первый дом даром'); const p3 = town(3, 0); p3.ship.woke = K.beds(p3).all; const q = N.step(p3); assert.equal(q.do, 'save'); assert(q.lack > 0); assert(!N.can(q));
  },
  'весь корабль: кнопка доводит от пустоты до «всё готово» и нигде не застревает'() {
    const s = town(0, 1e6); let now = T0, n = 0; s.samovar = { lv: 10 }; /* как греют самовар, проверяет fog-test.js */ for (; n < 400; n++) { const q = N.step(s); if (q.do === 'fly') break; if (q.do === 'open') assert(R.open(s, q.b)); else if (q.do === 'fit') assert(K.open(s, q.p)); else if (q.do === 'up') assert(K.wake(s, K.asleep(s).slice(0, q.n), now)); else if (q.do === 'mend') assert(K.start(s, q.p, now)); else if (q.do === 'build') assert(R.start(s, R.free(s)[0].id, q.b, now)); else { assert(['site', 'part'].includes(q.do), q.do); now += HOUR; R.tick(s, now); K.tick(s, now); } }
    assert(n < 400); assert(K.ready(s)); assert(!K.waiting(s).length); assert.equal(s.ship.parts.at(-1).p, 'button', 'пуговица последней'); assert(N.sail(s)); const was = JSON.stringify(s); N.step(s); assert.equal(JSON.stringify(s), was, 'пробный запуск ничего не меняет');
  },
  'деталь сделана, но не поставлена: лететь нельзя, время при закрытой игре зачтено'() {
    const s = town(10); for (const p of S.PARTS) { assert(K.start(s, p.id, T0), p.id); K.tick(s, T0 + 30 * DAY); if (!p.last) K.open(s, p.id); } assert(!N.sail(s)); assert.equal(N.step(s).p, 'button'); K.open(s, 'button'); assert(N.sail(s));
  },
  'находка: счётчик появляется с первой и больше не исчезает, даже если всё потрачено'() {
    const s = town(10); assert(!K.space(s).found); K.start(s, 'motor', T0); K.tick(s, T0 + 9 * DAY); K.open(s, 'motor'); assert.equal(K.space(s).rare, S.RARE.PART); assert(K.space(s).found); s.town.built = s.town.built.slice(0, 1); assert(K.cot(s)); assert.equal(K.space(s).rare, 0); assert(K.space(s).found);
  },
  'бригада у корабля: черты подходят, дела из текущей половины, стройка отдельно'() {
    const s = town(6), life = new F.Life(), keys = people(s, 60), site = { b: 'clock', plot: 6, stage: 0 }, base = { built: s.town.built.map(b => ({ b: b.b, plot: b.plot })), site }; life.sync({ ...base, yard: null }, keys); assert.equal(life.mending().length, 0);
    for (const stage of [0, 1]) {
      life.sync({ ...base, yard: { p: 'motor', stage } }, keys); for (let i = 0; i < 1600; i++) life.step(.05); const at = life.list.filter(a => a.st === 'yard'), jobs = S.part('motor')[stage ? 'eng' : 'sci']; assert(at.length >= 2, `у корабля ${at.length}`);
      for (const a of at) { const c = S.job(a.job); assert(jobs.includes(a.job), a.job); assert.equal(+a.k[c.t], c.v); assert.equal(life.where(a).role, stage ? 'eng' : 'sci'); assert(F.jobOf(a.job).one); assert(a.y > T.WRECK.y); } assert.equal(new Set(at.map(a => a.spot)).size, at.length, 'двое на одном месте'); assert(life.list.some(a => a.st === 'work' || a.then === 'work'), 'стройку не бросили'); assert(!life.crew().some(a => a.st === 'yard'));
    }
    life.sync({ ...base, yard: null }, keys); for (let i = 0; i < 1600; i++) life.step(.05); assert.equal(life.mending().length, 0); assert(life.list.every(a => a.st === 'in' || a.st === 'walk' || a.y < 1400 || a.st === 'work' || a.x > 900), 'кто-то забыт у корабля');
  },
  'никого подходящего: один всё равно пришёл и думает'() { const s = W.fresh(), life = new F.Life(), keys = s.residents.map(r => r.k).slice(0, 3); s.town.built = []; life.sync({ built: [{ b: 'box', plot: 0 }], site: null, yard: { p: 'patch', stage: 0 } }, keys); for (let i = 0; i < 1600; i++) life.step(.05); assert(life.mending().length <= 3); },
  'подсказки ремонта: старый игрок их уже знает, новый нет'() { const s = town(4); for (const k of ['city.part', 'city.mend', 'city.fit']) { assert(Shown.KEYS[k], k); assert(!Shown.KEYS[k][1](s), k); } s.ship.parts = [{ p: 'patch', at: T0 }]; for (const k of ['city.part', 'city.mend', 'city.fit']) assert(Shown.KEYS[k][1](s), k); },
  'каждая деталь нарисована, у каждого дела есть инструмент'() { const art = fs.readFileSync(path.join(__dirname, '../parts-art.js'), 'utf8'), yard = fs.readFileSync(path.join(__dirname, '../yard-art.js'), 'utf8'); for (const p of S.PARTS) assert(new RegExp(`\\b${p.id}\\b`).test(art), p.id); for (const c of S.CREW) assert(new RegExp(`\\n    ${c.id}\\(`).test(yard), c.id); },
};
