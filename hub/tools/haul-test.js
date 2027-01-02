// Перевозка корабля: ходки идут сами и честно, кусок забирают один раз, спальня первая, старые сохранения целы. Запускается из test.js
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), S = require('../ship-config.js'), R = require('../rules.js'), K = require('../ship.js'), U = require('../unlock.js'), Q = require('../quest.js'), N = require('../next.js'), X = require('../scout.js'), M = require('../monster.js'), TA = require('../tales.js'), H = require('../haul.js');
const T0 = 1.8e12, MIN = 6e4, HOUR = 36e5, IDS = S.HAUL.map(p => p.id), box = text => { const m = new Map(text ? [[W.KEY, text]] : []); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const town = (s, n) => { s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: T0 })); return s; }, folk = (s, n) => { const q = new Set(s.ship?.asleep || []); for (let i = 0; i < 81 && s.residents.length < n; i++) { const k = i.toString(3).padStart(4, '0'); if (!q.has(k)) W.meet(s, k); } return s; };
const fresh = (n = 3) => { const s = W.fresh(); K.land(s, T0); U.land(s); X.land(s); Q.land(s); town(s, n); U.grow(s, 'scout'); return s; };
const found = n => { const s = fresh(n); for (const id of ['trail', 'ship']) { s.scout = { v: 1, n: 1, done: id === 'ship' ? ['trail'] : [], sent: 0, trip: null }; assert(X.send(s, id, T0 - 10 * MIN)); assert(X.take(s, T0)); } return s; }, old = fn => { const s = W.fresh(); delete s.open; fn(s); for (let i = 0; i < 2; i++) { K.land(s, T0); U.land(s); X.land(s); Q.land(s); TA.land(s); } return s; };
const time = (id, v = 1) => H.piece(id).min * MIN / v;
module.exports = {
  'перевозка: таблица цельная, спальня первая и близко, куски закрывают весь корпус'() {
    assert(IDS.length >= 3 && IDS.length <= 5); assert.equal(new Set(IDS).size, IDS.length); assert.equal(IDS[0], 'bunk'); assert(S.HAUL[0].min <= 3, 'первый разбуженный не ждёт'); for (const p of S.HAUL) assert(p.min > 0 && p.name.length <= 10 && p.x[0] < p.x[1], p.id);
    const x = S.HAUL.map(p => p.x).sort((a, b) => a[0] - b[0]); for (let i = 1; i < x.length; i++) assert.equal(x[i][0], x[i - 1][1]); assert(S.HAUL.reduce((n, p) => n + p.min, 0) < T.build('yarn').min / 2, 'корабль приезжает раньше, чем построят Клубок: второй очереди подряд нет');
  },
  'перевозка: нашли, и корабль остался лежать далеко'() {
    const s = found(); assert(K.found(s) && !K.whole(s) && !K.bunk(s)); assert.deepEqual(s.ship.haul.got, []); assert.equal(K.asleep(s).length, 0, 'спящие ещё в пути'); assert.equal(K.wake(s, [s.ship.asleep[0]], T0), null); assert(!S.PARTS.some(p => !K.why(s, p.id))); const q = H.look(s, T0); assert.deepEqual([q.id, q.lies, q.here], ['bunk', IDS, []]);
    R.shelf(s).built.push({ b: 'yarn', plot: 5, at: T0 }); s.socks = 1e5; assert.equal(K.why(s, 'patch'), 'apart'); assert(!K.start(s, 'patch', T0)); assert.equal(s.socks, 1e5); assert.equal(H.begin(s, T0), false, 'второй раз не начать');
  },
  'перевозка: ходки идут сами одна за другой, нажатие одно'() {
    const s = found(), v = H.speed(s); let now = T0 + Math.ceil(time('bunk', v)) + 1; assert.deepEqual(H.tick(s, now), [{ t: 'haul', id: 'bunk' }]); assert.deepEqual(H.waiting(s), ['bunk']); assert(!K.bunk(s), 'пока не поставили, будить некого'); assert.equal(N.step(s).do, 'haul'); assert.equal(Q.look(s, now).act.do, 'haul');
    assert.deepEqual(H.take(s), { ids: ['bunk'], left: 3, whole: false }); assert.equal(H.take(s), null); assert(K.bunk(s) && !K.whole(s) && K.asleep(s).length); assert.equal(H.count(s), 1);
    now += 3 * 24 * HOUR; assert.deepEqual(H.tick(s, now).map(e => e.id), IDS.slice(1), 'за ночь доехало всё'); assert.deepEqual(H.tick(s, now + HOUR), []); assert.deepEqual(H.take(s), { ids: IDS.slice(1), left: 0, whole: true }); assert(K.whole(s) && s.ship.hauled && !('haul' in s.ship)); assert.equal(H.look(s, now), null); assert.equal(H.count(s), IDS.length); assert.equal(H.take(s), null); R.shelf(s).built.push({ b: 'yarn', plot: 5, at: T0 }); s.socks = 1e5; assert(K.start(s, 'patch', now));
  },
  'перевозка: больше жителей, быстрее. Разбуженные помогают со следующей минуты'() {
    const a = found(), b = folk(found(), 30); assert(H.look(b, T0).left < H.look(a, T0).left / 1.8); b.ship.haul.folk = 3; H.tick(b, T0 + MIN); assert(Math.abs(b.ship.haul.done - MIN) < 1, 'прошлое считается по прошлым рукам'); H.tick(b, T0 + MIN + 1000); assert(b.ship.haul.done > MIN + 1800);
    const c = found(); M.shelf(c).st = 'friend'; assert(H.speed(c) > H.speed(a), 'Ужасий тоже тянет');
  },
  'перевозка: часы назад и вперёд ничего не дарят, просмотр не пишет'() {
    const s = found(), was = JSON.stringify(s); H.look(s, T0 + HOUR); assert.equal(JSON.stringify(s), was); H.tick(s, T0 - 5 * HOUR); H.tick(s, T0); assert.equal(s.ship.haul.done, 0); assert.deepEqual(H.waiting(s), []); H.tick(s, T0 + MIN); assert(s.ship.haul.done > 0 && s.ship.haul.done < 2 * MIN); const live = found(); H.tick(live, T0 - HOUR, MIN); assert(live.ship.haul.done >= MIN, 'игра открыта: тянут');
  },
  'перевозка: вторая вкладка второй раз не возьмёт'() {
    const s = found(), b = box(JSON.stringify(s)), one = W.open(b), two = W.open(b), now = T0 + HOUR; one.change(s => H.tick(s, now)); two.change(s => H.tick(s, now)); assert(one.change(s => H.take(s))); assert.equal(two.change(s => H.take(s)), null); const q = W.open(b).s; assert.equal(new Set([...q.ship.haul.got, ...q.ship.haul.here]).size, q.ship.haul.got.length + q.ship.haul.here.length);
  },
  'перевозка: даром и разведке не мешает, обе очереди идут разом'() {
    const s = found(); K.space(s).rare = 3; const was = s.socks; assert.equal(X.why(s), null); assert(X.send(s, 'heap', T0)); H.tick(s, T0 + 3 * HOUR); X.tick(s, T0 + 3 * HOUR); assert(H.waiting(s).length); assert.equal(X.look(s, T0 + 3 * HOUR).st, 'back'); H.take(s); assert.equal(K.space(s).rare, 2, 'рулон ушёл только на отряд'); assert.equal(s.socks, was); assert(X.take(s, T0 + 3 * HOUR));
  },
  'перевозка: полоска ведёт через все куски и не запирает главу'() {
    const s = found(); let now = T0; for (const c of ['camp', 'settle']) s.quest.ch[c] = 1; assert(Q.chapter(s).rows.some(r => r.id === 'bunk')); const row = id => Q.FIRST.flatMap(c => c.rows).find(r => r.id === id); assert.equal(row('bunk').have(s), 0); assert(!row('wake1').can(s) && !row('wake1').gone(s), 'спальня в пути, цель «разбуди» не пропускаем'); H.tick(s, now += HOUR); H.take(s); assert(row('wake1').can(s)); assert.equal(row('bunk').have(s), 1);
    s.quest.ch.find = 1; s.socks = 0; town(s, 4); assert(Q.chapter(s).rows.find(r => r.id === 'tow').n === IDS.length); H.tick(s, now += 9 * HOUR); assert.equal(Q.look(s, now).act.do, 'haul'); H.take(s); assert(Q.sweep(s).includes('tow'));
  },
  'старое сохранение: корабль стоит целый, ни ходок, ни сцен, ни праздника'() {
    for (const [name, fn] of [['до разведки, три дома', s => { town(s, 3); delete s.ship; }], ['нашёл в шаге 12', s => { town(s, 4); s.ship = { found: true, asleep: ['0000', '0001', '0002'], woke: 1, up: ['0000'] }; W.meet(s, '0000'); }], ['чинит', s => { town(s, 5); s.ship = { found: true, asleep: ['0001'], parts: [{ p: 'patch', at: T0 }] }; }], ['новый остров', s => { town(s, 1); s.space = { n: 2, worlds: [{ n: 1, built: [] }], bumps: 9 }; s.ship = { found: true }; }]]) {
      const s = old(fn); assert(K.found(s) && K.whole(s) && K.bunk(s), name); assert.equal(H.shelf(s), null); assert.equal(H.look(s, T0), null); assert.deepEqual(H.tick(s, T0 + HOUR), []); assert.equal(H.take(s), null); X.take(s, T0 + HOUR); assert(!('haul' in s.ship)); if (name !== 'новый остров') assert(TA.seen(s, 'whole') && TA.next(s) !== 'whole', name);
      const was = s.socks; assert(!Q.sweep(s).some(id => ['bunk', 'tow'].includes(id)), name); assert.equal(Q.prize(s)?.ids.some(id => ['bunk', 'tow'].includes(id)) || false, false); assert.equal(s.socks, was); assert(!['bunk', 'tow'].includes(Q.look(s, T0).id), name);
    }
    const mid = old(s => { town(s, 4); s.ship = { found: true, asleep: ['0001'] }; s.quest = { v: 1, lap: 0, done: { trail: 1 }, ch: { camp: 1, settle: 1, find: 1 }, said: {}, told: {} }; }); assert.equal(Q.chapter(mid).id, 'build'); assert(!Q.sweep(mid).includes('tow')); assert.equal(mid.quest.done.tow, 2, 'глава идёт дальше, за прошлое не платим');
    const way = old(s => { town(s, 3); s.ship = { found: false }; s.scout = { v: 1, n: 1, done: ['trail'], sent: 2, trip: { id: 'ship', need: 3 * MIN, done: 3 * MIN, last: T0, owed: 0 } }; }); assert(X.take(way, T0)); assert(!K.whole(way), 'кто искал корабль прямо сейчас, тот его и повезёт');
  },
  'перевозка: новый остров начинается с целым кораблём'() { const s = found(); H.tick(s, T0 + 99 * HOUR); H.take(s); town(s, 9); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: T0 })); assert(K.depart(s, T0 + 100 * HOUR, 1)); assert(K.whole(s) && !s.ship.hauled && !s.ship.haul); assert(K.asleep(s).length); },
  'перевозка: битая полка чинится, корабль не теряется'() {
    for (const bad of [5, null, 'x', []]) { const s = found(); s.ship.haul = bad; assert(K.whole(s), String(bad)); } const s = found(); s.ship.haul = { got: ['nose', 'nose', 'нет'], here: ['nose', 'belly'], done: 1e12, last: 'x', folk: -3 }; K.shelf(s); assert.deepEqual([s.ship.haul.got, s.ship.haul.here], [['nose'], ['belly']]); assert(H.look(s, T0).p <= 1); H.tick(s, T0); H.tick(s, T0 + 99 * HOUR); assert(H.take(s).whole);
    const w = found(); w.ship.woke = 3; K.shelf(w); assert(w.ship.haul.got.includes('bunk'), 'уже будили: спальня у города'); const p = found(); p.ship.parts = [{ p: 'patch', at: T0 }]; assert(K.whole(p), 'уже чинили: целый'); const b = box(JSON.stringify(found())); assert.deepEqual(W.open(b).s.ship.haul.got, []);
  },
  'перевозка: сцена «Кто тут главный» ждёт последний кусок'() { const s = found(); TA.land(s); for (const id of ['home', 'night']) TA.done(s, id); assert.equal(TA.next(s), null); H.tick(s, T0 + 5 * MIN); H.take(s); assert.equal(TA.next(s), 'ship'); TA.done(s, 'ship'); H.tick(s, T0 + 99 * HOUR); H.take(s); assert.equal(TA.next(s), 'whole'); },
};
if (require.main === module) { let bad = 0; for (const [n, f] of Object.entries(module.exports)) try { f(); console.log('ок  ' + n); } catch (e) { bad++; console.log('НЕТ ' + n + '\n' + e.stack.split('\n').slice(0, 5).join('\n')); } process.exitCode = bad ? 1 : 0; }
