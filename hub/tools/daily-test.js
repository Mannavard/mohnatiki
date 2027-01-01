// Тесты ежедневного: задания, награды, сохранение и часы. Запускаются вместе с городом: node hub/tools/test.js
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), D = require('../daily-config.js'), Y = require('../daily.js');
const Camp = require('../../pohod/js/save.js'), Purse = require('../../games/purse.js'), HOUR = 36e5, GAMES = ['orkestr', 'institut'], ALL81 = Array.from({ length: 81 }, (_, i) => i.toString(3).padStart(4, '0'));
const box = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const at = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime(), day = ms => W.today(new Date(ms)), D1 = at(2026, 12, 29), DAY = 24 * HOUR;
const town = (n = 1, socks = 0) => { const s = W.fresh(); s.socks = socks; s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: 1 })); return s; };
const come = (s, now, games = GAMES) => Y.visit(s, now, day(now), games);
const finish = (s, now) => { for (const q of s.daily.set) { const t = D.task(q.id); W.count(s, t.key, q.n, day(now)); } };
const purse = s => JSON.stringify([s.socks, s.heroes, s.residents.length, s.daily.cal]);
const grab = s => { const was = purse(s); Y.openChest(s); Y.takeCal(s); Y.takeGift(s); return purse(s) !== was; };
module.exports = {
  'день: на пустыре тихо, после первой постройки появляется'() {
    const s = W.fresh(); assert.deepEqual(come(s, D1), { day: false, gift: false }); assert.equal(Y.waiting(s), 0); assert.deepEqual(s.daily, {});
    const q = town(1); assert.deepEqual(come(q, D1), { day: true, gift: false }); assert.equal(Y.tasks(q).length, 3); assert.equal(Y.waiting(q), 1, 'первый подарок календаря'); assert(!Y.ready(q).gift);
  },
  'задания: одинаковы после перезагрузки и у двух одинаковых миров, одно на место'() {
    const b = box({ [W.KEY]: town(3, 500) }), db = W.open(b); db.change(s => come(s, D1)); const set = db.s.daily.set, again = W.open(b); assert.deepEqual(again.s.daily.set, set); again.change(s => come(s, D1 + HOUR)); assert.deepEqual(again.s.daily.set, set);
    const c = Y.about(town(3, 500), GAMES); assert.deepEqual(Y.choose('2027-02-03', c), Y.choose('2027-02-03', c)); const other = town(3, 500); come(other, D1); assert.deepEqual(other.daily.set, set);
  },
  'задания: год без повтора вчерашнего, все места и виды встречаются'() {
    const s = town(4, 1e4), seen = {}, sets = new Set(); let last = []; for (let i = 0; i < 365; i++) { assert(come(s, D1 + i * DAY).day, 'день ' + i); const l = Y.tasks(s), ids = l.map(t => t.id); assert.equal(new Set(l.map(t => t.at)).size, 3); assert(!ids.some(k => last.includes(k)), ids + ' после ' + last); last = ids; sets.add([...ids].sort().join()); for (const k of ids) seen[k] = (seen[k] || 0) + 1; }
    assert.deepEqual(Object.keys(seen).sort(), D.TASKS.map(t => t.id).sort()); assert(sets.size > 80, 'разных наборов ' + sets.size); for (const at of ['divan', 'pohod', 'games', 'town']) assert(D.TASKS.filter(t => t.at === at).reduce((n, t) => n + seen[t.id], 0) > 100, at);
  },
  'задания: невыполнимого не бывает'() {
    const busy = town(3, 1e5); R.start(busy, R.free(busy)[0].id, 'jar', D1); const none = { ...town(3) }, next = Math.min(...T.BUILDS.filter(b => b.open <= 3 && !busy.town.built.some(x => x.b === b.id)).map(b => b.cost)), poor = town(3, next - 1), rich = town(3, next), full = town(10, 1e6);
    assert.deepEqual([busy, poor, rich, full].map(s => Y.about(s).canBuild), [false, false, true, false]); assert.equal(Y.about(town(1, 39)).canBuild, false);
    for (let i = 0; i < 500; i++) { const date = day(D1 + i * DAY), pick = (s, g = GAMES) => Y.choose(date, Y.about(s, g)); for (const s of [busy, poor, full]) assert(!pick(s).some(t => t.id === 'build')); for (const s of [none, full]) { const l = pick(s, []); assert.equal(l.length, 3); assert(!l.some(t => D.task(t.id).at === 'games')); } assert(!pick(rich, ['orkestr']).some(t => t.id === 'institut')); for (const t of pick(town(1))) assert(t.id !== 'visits' || t.n === 1); }
    for (let n = 1; n <= 10; n++) for (const best of [undefined, 0, 180, 3000, 50000, 'x']) { const s = town(n); if (best !== undefined) s.games.divan = { best }; const c = Y.about(s, GAMES); for (const t of D.TASKS) { const k = t.n(c); assert(Number.isInteger(k) && k > 0 && k <= 6000, `${t.id} ${n} ${best}: ${k}`); } }
  },
  'задания: тексты короткие, без пустых мест'() { for (let n = 1; n <= 10; n++) for (const t of D.TASKS) { const s = town(n), text = t.text(t.n(Y.about(s, GAMES))); assert(text.length <= 44, text); assert(t.joke.length <= 50, t.joke); assert(!/undefined|NaN/.test(text)); } for (const t of [...D.WHY, ...D.LOOT]) assert(t.length <= 52, t); },
  'задания: каждый счётчик растёт от настоящей игры'() {
    const b = box({ [W.KEY]: town(1, 500) }), db = W.open(b), n = k => db.s.total[k] || 0, app = require('fs').readFileSync(require('path').join(__dirname, '../../divan/js/app.js'), 'utf8') + require('fs').readFileSync(require('path').join(__dirname, '../hub.js'), 'utf8');
    const seed = db.change(Camp.road).seed; db.change(s => Camp.take(s, seed, 1, 5)); assert.equal(n('stops'), 1); db.change(s => Camp.take(s, seed, 1, 5)); assert.equal(n('stops'), 1, 'тот же узел не считается'); db.change(s => Camp.take(s, seed, 2, 0)); assert.equal(n('stops'), 2, 'пустое чудо тоже остановка');
    db.change(s => { Camp.start(s, [[1, 1, 1, 1]]); return Camp.arrive(s, 'a', [[1, 1, 1, 1]], seed); }); assert.deepEqual([n('trips'), n('home') >= 1, n('found') >= 1], [1, true, true]); db.change(s => Camp.arrive(s, 'a', [[1, 1, 1, 1]], seed)); assert.equal(n('trips'), 1);
    Purse.finish(db, 'orkestr', 'r1', { socks: 9 }); Purse.finish(db, 'orkestr', 'r1', { socks: 9 }); assert.deepEqual([n('games'), n('play:orkestr'), n('play:institut'), n('socks')], [1, 1, 0, 14]); db.change(s => R.start(s, 5, 'boot', Date.now())); db.change(s => R.start(s, 1, 'boot', Date.now())); assert.equal(n('builds'), 1);
    for (const k of ['flights', 'meters', 'kasha', 'socks', 'found', 'pokes', 'visits']) assert(app.includes(`World.count(s, '${k}'`), k); for (const t of D.TASKS) assert(['flights', 'meters', 'kasha', 'socks', 'found', 'pokes', 'visits', 'stops', 'trips', 'home', 'games', 'play:orkestr', 'play:institut', 'builds'].includes(t.key), t.key);
  },
  'сундук: только за все три, один раз, вторая вкладка и перезагрузка не платят'() {
    const b = box({ [W.KEY]: town(2) }), one = W.open(b), two = W.open(b); one.change(s => come(s, D1)); two.reload(); assert.equal(one.change(Y.openChest), null); one.change(s => { const q = s.daily.set[0]; W.count(s, D.task(q.id).key, q.n, day(D1)); }); assert.equal(one.change(Y.openChest), null, 'одного мало');
    one.change(s => finish(s, D1)); assert(Y.allDone(one.s)); const r = one.change(Y.openChest); assert.equal(r.socks, D.CFG.CHEST[0]); assert.equal(one.s.socks, r.socks); assert.equal(two.change(Y.openChest), null); assert.equal(W.open(b).change(Y.openChest), null); assert.equal(two.s.socks, r.socks);
    assert.deepEqual([one.change(Y.takeCal).t, two.change(Y.takeCal), W.open(b).change(Y.takeCal)], ['socks', null, null]); assert.equal(two.s.socks, r.socks + D.CFG.CAL[0]);
    one.change(s => come(s, D1 + 5 * HOUR)); const g = one.change(Y.takeGift); assert.equal(g.socks, Math.round(5 * D.CFG.PER_HOUR[0])); assert.equal(two.change(Y.takeGift), null); assert.equal(two.s.socks, r.socks + D.CFG.CAL[0] + g.socks);
  },
  'сундук: выполнил и не открыл, назавтра он ждёт'() { const s = town(1); come(s, D1); finish(s, D1); come(s, D1 + DAY); assert(Y.ready(s).late); assert(Y.openChest(s).late); assert.equal(Y.openChest(s), null); finish(s, D1 + DAY); assert(!Y.openChest(s).late); assert.equal(Y.openChest(s), null); },
  'календарь: пропуск ничего не сжигает, по кругу, гость новый'() {
    const s = town(1), got = []; let now = D1; for (const skip of [1, 1, 9, 1, 40, 2, 1, 1]) { come(s, now); const w = Y.week(s); assert.equal(w.findIndex(c => c.now), got.length % 7); got.push(Y.takeCal(s)); assert.equal(Y.takeCal(s), null); assert.equal(Y.week(s).filter(c => c.got).length, (got.length - 1) % 7 + 1, 'сегодня забранное остаётся на виду'); now += skip * DAY; }
    assert.deepEqual(got.map(p => p.t), [...D.DAYS.map(p => p.t), 'socks']); assert.equal(s.residents.length, 4); assert(W.has(s, got[6].k)); assert.equal(s.heroes.kisel, D.CFG.XP); for (const k of ALL81) W.meet(s, k); s.daily.cal = 6; assert.equal(Y.prize(s, 6).t, 'socks', 'все уже тут');
  },
  'подарок: меньше часа не считается, потолок 8 часов, складывается до потолка'() {
    const s = town(1); let now = D1; come(s, now); assert(!come(s, now += HOUR - 1).gift); assert(come(s, now += 3 * HOUR).gift); assert.equal(Y.giftSocks(s), Math.round(3 * D.CFG.PER_HOUR[0])); come(s, now += 3 * HOUR); assert.equal(s.daily.gift.ms, 6 * HOUR); come(s, now += 30 * DAY); assert.equal(s.daily.gift.ms, 8 * HOUR); assert(W.has(s, s.daily.gift.who)); Y.takeGift(s); assert(!come(s, now + 1000).gift);
  },
  'время: полночь при открытой игре'() {
    const s = town(1); let now = at(2026, 12, 29, 23, 50); come(s, now); Y.takeCal(s); const set = s.daily.set, days = []; for (let i = 0; i < 30; i++) { const r = come(s, now += 6e4); if (r.day) days.push(day(now)); assert(!r.gift); } assert.deepEqual(days, ['2026-12-30']); assert.notDeepEqual(s.daily.set, set); assert(Y.ready(s).cal);
  },
  'время: сыграл после полуночи, а в город зашёл потом, всё засчитано'() { const s = town(1); come(s, D1); const next = town(1); come(next, D1); come(next, D1 + DAY); for (const q of next.daily.set) W.count(s, D.task(q.id).key, q.n, day(D1 + DAY)); come(s, D1 + DAY); assert.deepEqual(s.daily.set.map(q => q.id), next.daily.set.map(q => q.id)); assert(Y.allDone(s)); },
  'время: часы назад и обратно ничего не дарят, прогресс не теряется'() {
    const s = town(2); let now = D1; come(s, now); finish(s, now); grab(s); W.count(s, 'flights', 1, day(now)); const was = purse(s), set = JSON.stringify(s.daily.set);
    for (const h of [-5, 0, -30, 0, -24 * 40, 0, -1, 0]) { come(s, D1 + h * HOUR); assert.equal(Y.waiting(s), 0, 'сдвиг ' + h); assert(!grab(s)); } assert.equal(purse(s), was); assert.equal(JSON.stringify(s.daily.set), set);
    assert(come(s, D1 + DAY).day, 'назавтра всё как обычно'); assert(Y.ready(s).cal && Y.ready(s).gift); assert.equal(s.daily.gift.ms, 8 * HOUR);
    const q = town(1); come(q, D1); q.daily.set.forEach(t => W.count(q, D.task(t.id).key, t.n - 1 || 1, day(D1))); const have = Y.tasks(q).map(t => t.have); come(q, D1 - 2 * DAY); assert.deepEqual(Y.tasks(q).map(t => t.have), have); finish(q, D1 - 2 * DAY); assert(Y.openChest(q), 'доиграть набор можно и с отстающими часами');
  },
  'время: часы вперёд и обратно не запирают игрока'() {
    const s = town(1); come(s, D1); grab(s); const far = at(2031, 5, 5); assert(come(s, far).day); grab(s); come(s, D1); assert(!grab(s)); come(s, D1 + 3 * HOUR); assert(!grab(s), 'в тот же день второй раз ничего');
    for (let i = 1; i <= 5; i++) { const r = come(s, D1 + i * DAY); assert(r.day && r.gift, 'день ' + i); assert(grab(s)); assert(!come(s, D1 + i * DAY + 3 * HOUR).gift, 'подарок раз в день, пока часы не догнали'); } assert.equal(s.daily.cal, 7);
  },
  'время: как ни крути часы, одна дата дарит один раз, и новый день потом приходит'() {
    let n = 5; const r = k => (n = n * 16807 % 2147483647) % k; for (let game = 0; game < 40; game++) { const s = town(2), dates = new Set(); let now = D1; for (let i = 0; i < 60; i++) { now = D1 + (r(80) - 40) * DAY + r(10) * HOUR; come(s, now); dates.add(day(now)); Y.takeCal(s); assert(s.daily.cal <= dates.size); assert(s.daily.gift === null || s.daily.gift.ms <= 8 * HOUR); } assert(come(s, D1 + 41 * DAY).day); assert(Y.takeCal(s)); }
  },
  'время: летнее время и смена пояса'() {
    // Дату даёт местный календарь, а отлучку считаем в UTC: день в 23 или 25 часов ничего не меняет
    const s = town(1), utc = Date.UTC(2026, 2, 28, 20); assert(Y.visit(s, utc, '2026-03-28', GAMES).day); assert(Y.visit(s, utc + 23 * HOUR, '2026-03-29', GAMES).day); assert.equal(s.daily.gift.ms, 8 * HOUR); assert(Y.visit(s, utc + 46 * HOUR, '2026-03-30', GAMES).day);
    grab(s); const was = purse(s), t = utc + 46.5 * HOUR; for (const date of ['2026-03-29', '2026-03-30', '2026-03-29', '2026-03-30']) { Y.visit(s, t, date, GAMES); assert(!grab(s), 'перелёт на запад и обратно'); } assert.equal(purse(s), was); assert(Y.visit(s, t + HOUR, '2026-03-31', GAMES).day, 'перелёт на восток: день наступил раньше');
  },
  'время: месяц перерыва'() { const s = town(1); come(s, D1); grab(s); assert.deepEqual(come(s, D1 + 31 * DAY), { day: true, gift: true }); assert.equal(s.daily.gift.ms, 8 * HOUR); assert.equal(Y.week(s).findIndex(c => c.now), 1, 'календарь ждал на том же месте'); assert.equal(Y.waiting(s), 2); grab(s); assert.equal(s.daily.cal, 2); },
  'сохранение: версия 2 открывается, сегодняшнее засчитано, ничего не потеряно'() {
    const old = town(3, 77); delete old.daily; delete old.total; old.v = 2; old.day = { date: day(D1), n: { flights: 5, socks: 900 } }; old.games = { divan: { best: 700 } }; const db = W.open(box({ [W.KEY]: old })); assert.deepEqual([db.s.v, db.s.socks, db.s.town.built.length, db.s.games.divan.best, db.s.total.flights], [W.VERSION, 77, 3, 700, 5]); db.change(s => come(s, D1)); for (const q of Y.tasks(db.s)) if (q.id === 'flights' || q.id === 'socks') assert(q.done); assert(!db.s.daily.gift, 'за время до обновления не дарим');
    const v1 = { v: 1, socks: 5, residents: [] }; assert.equal(W.open(box({ [W.KEY]: v1 })).s.v, W.VERSION);
  },
  'забрать всё: находки, день и оба сундука одной правкой, сумма сходится, второй раз пусто'() {
    const s = town(1); come(s, D1); finish(s, D1); come(s, D1 + DAY); finish(s, D1 + DAY); assert(Y.ready(s).late && Y.ready(s).cal && Y.ready(s).gift); const was = s.socks, want = Y.giftSocks(s) + Y.week(s).find(c => c.now).socks + 2 * Y.chestSocks(s), r = Y.takeAll(s);
    assert.equal(r.chests.length, 2); assert.equal(r.socks, want); assert.equal(s.socks - was, want); assert.equal(Y.waiting(s), 0); assert.equal(Y.takeAll(s), null);
    const q = town(1); come(q, D1); const c = Y.takeAll(q); assert(c.cal && !c.gift && !c.chests.length); for (const t of D.TASKS) assert(t.short.split(' ').every(w => w.length <= 9), t.short);
  },
  'сохранение: битое чинится, награды второй раз не выдаются'() {
    for (const daily of [7, null, [], { set: 'x', used: 3, seen: 'вчера', gift: 5, cal: -2, date: 'никогда' }, { gift: { ms: 1e15, who: 'xxxx', why: -1 }, set: [{ id: 'нет', n: 1, base: 0 }] }]) { const db = W.open(box({ [W.KEY]: { ...town(2), daily, total: daily } })); db.change(s => come(s, D1)); assert.equal(Y.tasks(db.s).length, 3); assert(!db.s.daily.gift); assert.equal(Y.week(db.s).length, 7); assert(Number.isFinite(db.change(s => { finish(s, D1); grab(s); return s.socks; }))); }
    const s = town(1); come(s, D1); finish(s, D1); grab(s); s.daily.set = [null]; come(s, D1); assert.equal(Y.tasks(s).length, 3); finish(s, D1); assert(!grab(s), 'сундук и календарь этого дня уже отданы');
  },
};
