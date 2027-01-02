// Корабль: спящие и кровати, детали, часы, отлёт, шишки, старые сохранения. Запускается из test.js
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), M = require('../monster.js'), Y = require('../daily.js'), S = require('../ship-config.js'), K = require('../ship.js'), Camp = require('../../pohod/js/save.js');
const MIN = 6e4, HOUR = 60 * MIN, DAY = 24 * HOUR, T0 = 1767000000000, key = i => i.toString(3).padStart(4, '0');
const box = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const built = n => T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: T0 - DAY })), fix = s => { s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: T0 })); return s; };
const town = (n, socks = 1e5) => { const s = W.fresh(); s.town.built = built(n); s.socks = socks; assert(K.land(s, T0)); K.find(s); return s; };
module.exports = {
  'корабль: черты все при деле, тексты помещаются, у каждой детали свой дом'() {
    for (let i = 0; i < 81; i++) for (const role of ['sci', 'eng']) assert.equal(S.CREW.filter(c => c.role === role && +key(i)[c.t] === c.v).length, 2, key(i) + role);
    assert.equal(new Set(S.PARTS.map(p => p.house)).size, S.PARTS.length); for (const p of S.PARTS) { assert(T.build(p.house), p.id); for (const r of ['sci', 'eng']) { assert.equal(p[r].length, 2); assert(p[r].every(j => S.job(j).role === r)); } } assert.deepEqual(new Set(S.PARTS.flatMap(p => [...p.sci, ...p.eng])).size, S.CREW.length, 'каждое дело кому-то нужно');
    for (const [k, l] of Object.entries(S.SAY)) for (const t of l) assert(t.length <= 38, `${k}: ${t}`); assert.equal(S.FEATS.length, 9); assert.equal(1 + S.CFG.BOOST, 3, 'Town.shelf принимает не больше 3');
  },
  'спящие: без героев и жителей, один и тот же список, второй раз корабль не падает'() {
    const s = town(0), a = K.asleep(s); assert.equal(a.length, S.CFG.SLEEP); assert(a.every(k => !W.has(s, k))); assert(!K.land(s, T0 + 9)); assert.deepEqual(K.asleep(town(0)), a); assert.equal(K.beds(s).free, 0); assert.equal(K.wake(s, [a[0]], T0), null, 'без дома будить некуда');
  },
  'кровати: сколько мест, столько и разбудишь, пришедшие сами кроватей не занимают'() {
    const s = town(1), a = K.asleep(s), seats = T.BUILDS[0].seats; for (let i = 0; i < 30; i++) if (!a.includes(key(i))) W.meet(s, key(i)); assert.equal(K.beds(s).free, seats);
    assert.equal(K.wake(s, a.slice(0, seats + 1), T0), null); assert.equal(K.wake(s, [a[0], '0010'], T0), null, 'герой не спит'); const n = R.crew(s); assert.deepEqual(K.wake(s, a.slice(0, seats), T0).who, a.slice(0, seats)); assert.equal(R.crew(s), n + seats); assert.equal(K.beds(s).free, 0); assert.equal(K.wake(s, [a[seats]], T0), null);
    s.town.built = built(2); assert.equal(K.beds(s).free, T.BUILDS[1].seats, 'новый дом: снова есть куда');
  },
  'лунатик: встретился в походе, значит на корабле его больше нет, и двоих не будет'() {
    const s = town(1), a = K.asleep(s); W.meet(s, a[0]); assert(!K.asleep(s).includes(a[0])); assert.equal(K.asleep(s).length, a.length - 1); assert.equal(K.wake(s, [a[0]], T0), null); assert.equal(K.beds(s).free, T.BUILDS[0].seats); assert.equal(W.met(s, a[0]), 1);
  },
  'разбуженные: рывка стройке нет, прошедшее время не пересчитано, дальше быстрее. В ополчение идут'() {
    const s = town(3), q = town(3); for (const x of [s, q]) { M.arrive(x, T0); assert(R.start(x, 3, 'yarn', T0)); } const now = T0 + 2 * HOUR; R.tick(q, now); K.wake(s, K.asleep(s).slice(0, 10), now);
    assert(Math.abs(s.town.site.done - q.town.site.done) < 1); assert.deepEqual(R.tick(s, now), []); assert(R.look(s, now).left < R.look(q, now).left); assert.equal(M.count(s), 10);
  },
  'деталь: нужен дом, носки и свободные руки, пуговица последней'() {
    const s = town(3); assert.equal(K.why(s, 'нет'), 'nothing'); assert.equal(K.why(s, 'patch'), 'house'); s.town.built = built(10); s.socks = 79; assert.equal(K.why(s, 'patch'), 'poor'); assert(!K.start(s, 'patch', T0)); s.socks = 1000; assert.equal(K.why(s, 'button'), 'last');
    assert(K.start(s, 'patch', T0)); assert.equal(s.socks, 920); assert.equal(K.why(s, 'pilot'), 'busy'); assert(!K.start(s, 'patch', T0)); assert.deepEqual(K.tick(s, T0 + 10 * DAY), [{ t: 'part', p: 'patch' }]); assert.equal(K.why(s, 'patch'), 'have'); assert.equal(K.waiting(s).length, 1); assert(K.open(s, 'patch')); assert.equal(K.open(s, 'patch'), null);
  },
  'деталь: сначала учёные, потом инженеры, нужные умельцы ускоряют, сказанное время сбывается'() {
    const s = town(10), p = S.part('pilot'), said = K.time(s, p); assert(said <= p.most * HOUR + 1); K.start(s, 'pilot', T0); assert.equal(K.look(s, T0).role, 'sci'); assert(Math.abs(K.look(s, T0).left - said) < 2); assert.equal(K.look(s, T0 + said * .95).role, 'eng'); assert.deepEqual(K.tick(s, T0 + said - 2000), []); assert.equal(K.tick(s, T0 + said + 2).length, 1);
    const few = K.power(['1111'], p, 0), many = K.power(Array(9).fill('1122'), p, 0); assert(few < many); assert.equal(many, 1); assert(K.lack(s, p, 0).every(c => c.role === 'sci' && c.have < c.want));
  },
  'деталь: закрытая игра считается, часы туда-сюда ничего не дарят'() {
    const go = () => { const s = town(10); K.start(s, 'motor', T0); return s; }; const s = go(), q = go(); K.tick(s, T0 + 5 * HOUR); K.tick(q, T0 - 3 * DAY); K.tick(q, T0 + 5 * HOUR); assert(Math.abs(s.ship.work.done - q.ship.work.done) < 1);
    for (let i = 0; i < 5; i++) { K.tick(q, T0 - DAY); K.tick(q, T0 + 5 * HOUR); } assert(Math.abs(s.ship.work.done - q.ship.work.done) < 1); K.tick(q, T0 - DAY); const was = q.ship.work.done; K.tick(q, T0 - DAY + 1000, 1000); assert(q.ship.work.done > was, 'при открытой игре работа не замирает');
  },
  'редкий предмет: за деталь, за Ужасия и за отлёт, по одному разу, тратятся с толком'() {
    const s = town(10), have = () => K.space(s).rare; K.tick(s, T0); assert.equal(have(), 0); s.monster = { st: 'friend' }; assert.equal(K.tick(s, T0)[0].n, S.RARE.FRIEND); assert.deepEqual(K.tick(s, T0), []); let n = S.RARE.FRIEND; assert.equal(have(), n);
    K.start(s, 'motor', T0); const was = K.look(s, T0).left, r = K.spark(s, T0); assert(Math.abs(was - K.look(s, T0).left - r.saved) < 2); assert.equal(r.saved, S.RARE.SPARK_MS); assert.equal(have(), n -= S.RARE.SPARK); assert.equal(K.spark(s, T0), null, 'не хватает'); assert.equal(have(), n);
    K.tick(s, T0 + 9 * DAY); K.open(s, 'motor'); K.open(s, 'motor'); assert.equal(have(), n += S.RARE.PART); assert.equal(K.spark(s, T0 + 9 * DAY), null, 'толкать нечего');
    assert(!K.cot(s), 'кроватей и так хватает'); assert.equal(have(), n); s.town.built = built(1); const free = K.beds(s).free; assert(K.cot(s)); assert.equal(K.beds(s).free, free + 1); assert.equal(have(), n -= S.RARE.COT); fix(s); K.depart(s, T0, 1); assert.equal(have(), n + S.RARE.FLY, 'летят с игроком'); assert.equal(K.shelf(s).cots, 0);
  },
  'редкий предмет: седьмой подарок и один поход из десяти, за старое не платят, перезагрузка не переигрывает'() {
    const s = town(3); s.space = { n: 1 }; s.total.trips = 100; s.daily.cal = 20; s.ship = {}; K.land(s, T0); const go = () => K.tick(s, T0).map(e => e.why + e.n); assert.deepEqual(go(), []); s.daily.cal = 21; assert.deepEqual(go(), ['week1']); assert.deepEqual(go(), []);
    const n = S.RARE.TRIPS, hit = []; s.total.trips = 104; go(); const was = s.space.rare; for (let i = 0; i < n * 5; i++) { W.count(s, 'trips'); if (go().length) hit.push(i); } assert.equal(hit.length, 5); assert.equal(s.space.rare, was + 5); assert(new Set(hit.map(i => i % n)).size > 1, 'каждый раз в другом походе');
    const q = JSON.parse(JSON.stringify(s)); for (const x of [s, q]) { x.total.trips += n; K.tick(x, T0); } assert.equal(s.space.rare, q.space.rare); fix(s); const had = s.space.rare; K.depart(s, T0, 1); assert.deepEqual(K.tick(s, T0), []); assert.equal(s.space.rare, had + S.RARE.FLY);
  },
  'отлёт: только со всеми деталями и по подтверждению, вторая вкладка опоздала'() {
    const s0 = town(9, 5400), b = box({ [W.KEY]: s0 }), one = W.open(b), two = W.open(b); assert.equal(one.change(s => K.depart(s, T0, 1)), null, 'деталей нет'); one.change(fix); const p = K.promise(one.s); assert.equal(one.change(s => K.depart(s, T0, 2)), null);
    const r = one.change(s => K.depart(s, T0, p.n)); assert.equal(r.bumps, p.bumps.all); assert.equal(r.name, p.to); assert.equal(two.change(s => K.depart(s, T0, p.n)), null); assert.equal(two.s.space.n, 2); assert.equal(W.open(b).s.space.worlds.length, 1);
  },
  'отлёт: что остаётся, что начинается заново'() {
    const s = fix(town(10, 3000)); for (let i = 0; i < 40; i++) W.meet(s, key(i)); W.meet(s, '0010', 5); s.heroes.kisel = 300; s.town.wear = { box: 1 }; s.monster = { st: 'friend' }; s.games = { divan: { up: { sling: 4 }, best: 900, guest: '0000', guest2: '0001' }, pohod: { camp: ['0000'], last: ['0001'], home: 7, done: ['a'], road: { seed: 4, took: [] } }, orkestr: { best: { polka: 90 } } };
    s.total = { flights: 9 }; s.bonus = { date: '2026-01-01', n: { site: 1 }, slips: [{ what: 'flight', id: 'x', socks: 9 }] }; s.daily = { date: '2026-01-01', used: ['2026-01-01'], cal: 4, due: 1, gift: { ms: 2 * HOUR, who: '0000', why: 1 } }; const folk = s.residents.length, met = W.met(s, '0010'), r = K.depart(s, T0, 1), c = s.space.worlds[0];
    assert.deepEqual([c.n, c.name, c.built.length, c.folk.length, c.friend, c.wear.box, c.socks], [1, 'Кудаделось', 10, folk, true, 1, 3000 - S.CFG.BAG]); assert.equal(r.bumps, 10 + 10 + Math.floor(folk / 10) + 2 + 2); assert.equal(r.feat, 'pals');
    assert.deepEqual([s.socks, s.residents.length, s.town.built.length, s.monster.st, s.ship.parts.length, K.asleep(s).length], [S.CFG.BAG, 3, 0, 'none', 0, S.CFG.SLEEP]); assert.equal(s.heroes.kisel, 300); assert.equal(s.games.divan.up.sling, 4); assert.equal(s.games.divan.best, 900); assert.equal(s.games.divan.guest, null); assert.equal(s.games.orkestr.best.polka, 90); assert.deepEqual([s.games.pohod.home, Camp.shelf(s).camp, s.games.pohod.road], [7, [], undefined]);
    assert.equal(K.album(s)['0010'], met + 1); assert.equal(Object.keys(K.album(s)).length, folk); assert.equal(s.total.flights, 9); assert.equal(Y.shelf(s).cal, 4); assert(Y.takeGift(s), 'подарок не пропал'); assert.equal(s.bonus.n.site, 1, 'потолок роликов отлётом не обновить'); assert.deepEqual(s.bonus.slips, []);
  },
  'шишки: строят быстрее, но не бесконечно, и переживают перезагрузку'() {
    const b = box(), db = W.open(b); db.change(s => { K.land(s, T0); const before = R.time(s, T.build('boot')); s.town.built = built(8); s.socks = 1e4; fix(s); const d = K.depart(s, T0, 1); assert(Math.abs(before / R.time(s, T.build('boot')) - K.boost(d.bumps)) < .01); });
    const s = W.open(b).s; assert(s.town.swift > 1.5); let was = 1; for (const n of [10, 30, 60, 300, 1e6, 1e12]) { const v = K.boost(n); assert(v >= was && v <= 3); was = v; } s.town.swift = 99; R.shelf(s); assert.equal(s.town.swift, undefined); K.land(s, T0); assert.equal(s.town.swift, K.boost(s.space.bumps));
  },
  'старты: девять неудачных, каждый выше прошлого, улучшение за каждый, десятый в космос и ничего не отнимает'() {
    assert.equal(S.STARTS.length, 10); for (const [i, r] of S.STARTS.entries()) { if (i) assert(r.high > S.STARTS[i - 1].high, r.stop); assert.equal(!!r.space, i === 9); assert.equal(r.feat, S.FEATS[i]?.id); assert(r.where); } assert.equal(new Set(S.STARTS.map(r => r.stop)).size, 10);
    const s = town(7); for (let i = 1; i <= 9; i++) { s.town.built = built(7); fix(s); const p = K.promise(s); assert.equal(p.high, S.STARTS[i - 1].high); assert.equal(p.was0, i > 1 ? S.STARTS[i - 2].high : 0); const r = K.depart(s, T0 + i * DAY, i); assert(!r.space); assert.equal(r.feat, S.FEATS[i - 1].id); }
    assert.equal(s.space.worlds.length, 9); assert.equal(new Set(s.space.worlds.map(w => w.name)).size, 9); assert.equal(K.island(11), 'Кудаделось-2'); assert(JSON.stringify(s).length < 30000);
    s.town.built = built(7); fix(s); assert(K.last(s) && K.sockless(s) && !K.ready(s), 'без носка не взлететь'); assert.equal(K.depart(s, T0, 10), null); for (let i = 0; i < 9; i++) { assert(K.stripe(s, i)); assert(!K.stripe(s, i), 'вторая полоска от той же колонии'); } assert(!K.stripe(s, 9)); assert(K.ready(s));
    R.shelf(s); const was = JSON.stringify([s.town, s.residents, s.socks, s.space.worlds, s.space.feats]), rare = s.space.rare, r = K.depart(s, T0 + 20 * DAY, 10); assert(r.space && r.colony.folk.length); assert.equal(JSON.stringify([s.town, s.residents, s.socks, s.space.worlds, s.space.feats]), was, 'город на месте'); assert.equal(s.space.rare, rare + S.RARE.END); assert(K.ended(s) && !K.ready(s) && !K.next(s)); assert.equal(K.depart(s, T0 + 21 * DAY, 10), null, 'второй раз не улететь'); assert(K.seen(s)); assert(!K.seen(s));
  },
  'концовка: из двух вкладок один раз, закрыли посреди показа: покажут снова'() {
    const b = box(), one = W.open(b), two = W.open(b); one.change(s => { const t = town(8); s.town = t.town; s.ship = t.ship; fix(s); s.space = { n: 10, worlds: Array.from({ length: 9 }, (_, i) => ({ n: i + 1, name: 'x', built: [], folk: [] })) }; K.space(s); for (let i = 0; i < 9; i++) K.stripe(s, i); }); two.reload(); const rare = one.s.space.rare || 0;
    assert(one.change(s => K.depart(s, T0, 10)).space); assert.equal(two.change(s => K.depart(s, T0 + 5, 10)), null); assert.equal(W.open(b).s.space.rare, rare + S.RARE.END); assert.deepEqual(W.open(b).s.space.end, { at: T0 }); assert(two.change(K.seen)); assert(!one.change(K.seen)); assert.equal(W.open(b).s.space.end.seen, true);
  },
  'старое сохранение: отлёты это старты, улучшения догоняют, улетевший больше девяти раз летит в космос ближайшим стартом'() {
    for (const n of [1, 4, 9, 14]) { const s = town(8, 500); s.space = { n: n + 1, bumps: 40, feats: ['pals', 'ears', 'parcel'].slice(0, n), worlds: Array.from({ length: n }, (_, i) => ({ n: i + 1, name: 'Старая ' + i, built: [], folk: ['0000'] })) }; const folk = s.residents.length; K.space(s);
      assert.equal(s.space.worlds.length, n); assert.equal(s.space.worlds[0].name, 'Старая 0', 'имена старых колоний не меняем'); assert.equal(s.residents.length, folk); assert.equal(s.space.feats.length, Math.min(n, 9)); assert.deepEqual([...s.space.feats].sort(), S.FEATS.slice(0, Math.min(n, 9)).map(f => f.id).sort()); assert.equal(!!K.next(s).space, n >= 9); fix(s);
      if (n < 9) { assert(K.depart(s, T0, n + 1)); continue; } for (let i = 0; i < 9; i++) assert(K.stripe(s, n - 1 - i)); assert(K.depart(s, T0, n + 1).space); assert.equal(s.space.worlds.length, n); }
  },
  'двери: суп есть всегда, одна заперта, выбор действует только на следующем острове, чужую дверь не подсунуть'() {
    const s = fix(town(8)); assert.deepEqual(K.doors(s), []); s.space = { n: 6, feats: S.FEATS.slice(0, 5).map(f => f.id), worlds: Array.from({ length: 5 }, (_, i) => ({ n: i + 1, built: [], folk: [] })) }; const d = K.doors(s); assert.equal(d.length, 3); assert.equal(d[0].id, 'soup'); const no = W.DOORS.find(x => !d.includes(x)), q = JSON.parse(JSON.stringify(s)), pick = d[2].id; assert(K.depart(s, T0, 6, 0, pick)); assert.equal(W.law(s).id, pick); K.depart(q, T0, 6, 0, no.id); assert.equal(W.law(q).id, 'soup'); delete q.space.feats; q.space.feats = []; q.space.worlds = []; q.space.n = 1; K.space(q); assert.equal(W.law(q), null);
  },
  'стройка посреди отлёта и неоткрытый дом достаются колонии'() {
    const s = fix(town(8)); s.town.built[7].wait = true; assert(R.start(s, 8, 'samovar', T0)); K.depart(s, T0 + MIN, 1); const c = s.space.worlds[0]; assert.deepEqual(c.site, { b: 'samovar', plot: 8 }); assert(c.built.every(x => !x.wait)); assert.equal(s.town.site, null);
  },
  'битый корабль чинится и не падает'() {
    for (const ship of [7, null, [], { asleep: 3, parts: 'x', work: { p: 'нет' } }, { asleep: ['9', '0000', '0000'], woke: -4, parts: [null, { p: 'patch' }, { p: 'patch' }], work: { p: 'patch' } }, { work: { p: 'pilot', need: 'x', done: NaN, last: 'y' } }]) for (const space of [undefined, 5, { n: 'x', bumps: -3, worlds: 7, feats: ['нет', 'ears', 'ears'] }]) { const s = W.fresh(); s.ship = ship; s.space = space; K.land(s, T0); K.tick(s, T0); K.look(s, T0); K.beds(s); K.promise(s); assert.equal(K.space(s).n, 1); assert(K.shelf(s).parts.length <= 1); assert(new Set(K.asleep(s)).size === K.asleep(s).length); }
  },
  'старый город версии 4: ничего не пропало, корабль лёг рядом, детали можно делать сразу'() {
    const v4 = { ...W.fresh(), v: 4, socks: 640, heroes: { kisel: 300, valenok: 5, glaz: 7 }, residents: Array.from({ length: 50 }, (_, i) => ({ k: key(i), n: 2 })) }; delete v4.ship; delete v4.space; v4.town = { built: built(6), site: { b: 'washer', plot: 6, need: 1e9, done: 5e8, last: T0, owed: 0 }, folk: 50, twins: 50 }; v4.monster = { st: 'here', need: 100, band: ['0000'], at: 5, shown: true, told: 1 }; v4.games = { divan: { best: 5 } };
    const db = W.open(box({ [W.KEY]: v4 })); let s = db.s; assert.equal(s.v, W.VERSION); for (const k of ['socks', 'heroes', 'town', 'monster', 'daily', 'bonus', 'total']) assert.deepEqual(s[k], v4[k], k); assert.equal(s.games.divan.best, 5); assert(v4.residents.every(r => W.met(s, r.k) === r.n));
    const left = R.look(s, T0).left; assert(db.change(s => K.land(s, T0))); s = db.s; assert.equal(R.look(s, T0).left, left, 'стройка идёт как шла'); assert(K.asleep(s).length > 0 && K.asleep(s).every(k => !v4.residents.some(r => r.k === k))); assert.equal(K.why(s, 'patch'), null); assert.equal(s.ship.at, T0 - DAY);
    const all = W.fresh(); all.residents = Array.from({ length: 81 }, (_, i) => ({ k: key(i), n: 1 })); all.town.built = built(10); K.land(all, T0); assert.equal(K.asleep(all).length, 0); fix(all); assert(K.depart(all, T0, 1), 'все давно проснулись, лететь можно');
  },
};
