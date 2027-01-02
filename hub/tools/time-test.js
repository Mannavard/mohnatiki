// Таймеры: формат времени, рывки, ожидание нажатия и подарок один раз. Запускает hub/tools/test.js
const assert = require('assert'), W = require('../../world/world.js'), B = require('../../world/bonus.js'), T = require('../config.js'), R = require('../rules.js'), S = require('../span.js'), Mo = require('../monster.js'), Y = require('../daily.js');
const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR, T0 = 1767000000000, full = ms => S.full(ms).replaceAll('\u00a0', ' '), short = ms => S.short(ms).replaceAll('\u00a0', ' ');
const box = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const town = (n, socks = 1e5) => { const s = W.fresh(); s.socks = socks; s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: 1 })); return s; };
const toMs = t => { const p = t.split(' '), by = { 'д': DAY, 'ч': HOUR, 'мин': MIN, 'с': SEC }; let n = 0; for (let i = 0; i < p.length; i += 2) n += p[i] * by[p[i + 1]]; return n; };
module.exports = {
  'время: две старшие единицы, границы и мусор'() {
    for (const [ms, text] of [[0, '1 с'], [-5, '1 с'], [NaN, '1 с'], [1, '1 с'], [SEC, '1 с'], [SEC + 5, '2 с'], [59 * SEC, '59 с'], [59 * SEC + 500, '1 мин'], [MIN, '1 мин'], [MIN + SEC, '1 мин 1 с'], [4 * MIN + 10 * SEC, '4 мин 10 с'], [HOUR - SEC, '59 мин 59 с'],
      [HOUR, '1 ч'], [HOUR + 29 * SEC, '1 ч'], [HOUR + 31 * SEC, '1 ч 1 мин'], [3 * HOUR + 35 * MIN, '3 ч 35 мин'], [8 * HOUR, '8 ч'], [8 * HOUR + .4, '8 ч'], [8 * HOUR + 20 * SEC, '8 ч'], [8 * HOUR - 31 * SEC, '7 ч 59 мин'],
      [DAY - 31 * SEC, '23 ч 59 мин'], [DAY - 29 * SEC, '1 д'], [DAY, '1 д'], [2 * DAY + 5 * HOUR, '2 д 5 ч'], [3 * DAY, '3 д'], [3 * DAY - 31 * MIN, '2 д 23 ч'], [3 * DAY - 29 * MIN, '3 д']]) assert.equal(full(ms), text, String(ms));
    assert.equal(short(3 * HOUR + 35 * MIN), '3 ч'); assert.equal(short(2 * DAY + 5 * HOUR), '2 д'); assert(!/ /.test(S.full(5 * HOUR + MIN)), 'не переносится посередине');
  },
  'время: идёт только вниз и не врёт больше, чем на половину младшей единицы'() {
    let was = Infinity; for (let ms = 3 * DAY + HOUR; ms > 0; ms -= ms > 2 * HOUR ? 7 * SEC : 250) { const v = toMs(full(ms)); assert(v <= was, `${ms}: ${full(ms)} больше прежнего`); was = v; const err = Math.abs(v - Math.max(ms, SEC)); assert(err <= (ms >= DAY - 30 * SEC ? 30 * MIN : ms >= HOUR - SEC ? 30 * SEC : SEC) + 1, `${ms}: ${full(ms)}`); assert.equal(full(ms).indexOf(short(ms)), 0); }
  },
  'только что начатая стройка любого дома показывает то же, что карточка'() {
    for (const b of T.BUILDS) for (const n of [3, 12, 48]) { const s = town(b.open); if (R.has(s, b.id)) s.town.built.find(x => x.b === b.id).b = T.BUILDS.at(-1).id; for (let i = 0; s.residents.length < n; i++) W.meet(s, i.toString(3).padStart(4, '0')); const said = S.full(R.time(s, b)); assert(R.start(s, R.free(s)[0].id, b.id, T0), b.id); assert.equal(S.full(R.look(s, T0).left), said, b.id); }
    const s = town(1); assert.equal(full(R.time(s, T.build('yarn'))), '8 ч');
  },
  'рывки: сколько сказали, столько и сняли, и у новеньких, и у двойников, и у бонуса'() {
    const go = n => { const s = town(n); assert(R.start(s, R.free(s)[0].id, 'tv', T0)); return s; }, left = s => R.look(s, T0).left;
    let s = go(5), was = left(s); W.meet(s, '1111'); W.meet(s, '2222'); let e = R.tick(s, T0).find(e => e.t === 'folk'); assert(e.saved > MIN && Math.abs(was - left(s) - e.saved) < 2);
    s = go(5); was = left(s); W.meet(s, '0010'); [e] = R.tick(s, T0); assert.equal(e.t, 'twins'); assert(e.saved > 0 && Math.abs(was - left(s) - e.saved) < 2);
    s = go(5); was = left(s); const h = R.hurry(s, 'tv', T0, B.CFG.SITE); assert.equal(full(h.saved), '2 ч'); assert(Math.abs(was - left(s) - h.saved) < 2);
  },
  'дом ждёт нажатия: ничего не пропадает, подарок один раз, и после перезагрузки, и во второй вкладке'() {
    const b = box(), one = W.open(b); one.change(s => R.start(s, 0, 'boot', T0)); const [e] = one.change(s => R.tick(s, T0 + DAY)); assert.deepEqual(e, { t: 'done', b: 'boot', plot: 0, land: null }); assert.equal(one.s.socks, 0);
    const two = W.open(b); assert.deepEqual(R.waiting(two.s).map(x => x.b), ['boot'], 'перезагрузка помнит'); assert.deepEqual(two.change(s => R.tick(s, T0 + 30 * DAY)), [], 'месяц не заходил: дом всё ещё ждёт'); assert.equal(R.waiting(two.s).length, 1);
    const r = one.change(s => R.open(s, 'boot')); assert.deepEqual(r, { b: 'boot', plot: 0, gift: T.CFG.GIFT_MIN, land: null }); assert.equal(two.change(s => R.open(s, 'boot')), null, 'вторая вкладка опоздала'); assert.equal(one.change(s => R.open(s, 'boot')), null); assert.equal(W.open(b).change(s => R.open(s, 'boot')), null); assert.equal(W.open(b).s.socks, r.gift);
    assert.equal(R.open(two.s, 'нет'), null); assert.deepEqual(two.s.town.built, [{ b: 'boot', plot: 0, at: T0 + 6 * MIN }], 'в сохранении не осталось лишнего');
  },
  'дом ждёт, а город живёт: польза, следующая стройка, задания, земли и Ужасий'() {
    const s = W.fresh(); s.socks = 1e6; s.samovar = { lv: 10 }; let now = T0; for (const [i, b] of T.BUILDS.entries()) {
      const p = R.free(s)[0]; assert(p, 'место есть: ' + b.id); assert.equal(R.why(s, p.id, b.id), null, 'не заперто: ' + b.id); if (i) assert(Y.active(s) && Y.about(s).canBuild, 'задание «начни стройку» возможно'); assert(R.start(s, p.id, b.id, now)); const [e] = R.tick(s, now += 9 * DAY); assert.equal(e.t, 'done');
      assert.equal(W.perk(s, b.id), true, 'польза сразу'); assert.equal(R.built(s), i + 1); assert.equal(e.land, T.LANDS.find(l => l.open === i + 1)?.id || null); if (e.land) assert(R.landOpen(s, e.land)); assert.equal(Mo.arrive(s, now), i + 1 === 3, 'Ужасий по порогу'); }
    assert.equal(R.waiting(s).length, 10); assert(R.full(s)); const socks = s.socks, gifts = T.BUILDS.map(b => R.open(s, b.id).gift); assert.deepEqual(gifts, T.BUILDS.map(b => Math.max(T.CFG.GIFT_MIN, Math.round(b.cost * T.CFG.GIFT)))); assert.equal(s.socks, socks + gifts.reduce((a, b) => a + b)); assert.equal(R.waiting(s).length, 0);
  },
  'землю называет тот дом, который её открыл, и только пока там есть место'() {
    const s = town(1); s.samovar = { lv: 4 }; assert(R.start(s, 1, 'boot', T0)); R.tick(s, T0 + DAY); assert.equal(R.open(s, 'boot').land, 'west'); assert.equal(R.open(s, 'box'), null); const q = town(4); q.town.built[1].wait = true; q.town.built[2].plot = 3; q.town.built[3].plot = 4; assert.equal(R.open(q, 'boot').land, null);
  },
  'старое сохранение: стоявшие дома открыты, начатая стройка доходит и ждёт'() {
    const s = W.fresh(); s.town = { built: [{ b: 'box', plot: 0, at: 1 }, { b: 'teapot', plot: 1, at: 2, wait: 'да' }], site: { b: 'boot', plot: 2, need: 6 * MIN, done: 5 * MIN, last: T0, owed: 0 }, folk: 3, twins: 0 }; assert.deepEqual(R.waiting(s), []); assert.equal(s.town.built[1].wait, undefined);
    assert.equal(R.tick(s, T0 + MIN)[0].t, 'done'); assert.deepEqual(R.waiting(s).map(x => x.b), ['boot']); assert.equal(s.town.site, null);
  },
  'ускорение до конца: дом готов, но подарок всё равно по нажатию'() {
    const db = W.open(box()); db.change(s => { s.town.built = town(1).town.built; s.socks = 500; R.start(s, 1, 'yarn', T0); }); const now = T0 + R.look(db.s, T0).left - 40 * MIN, r = B.take(db, { what: 'site', id: 'yarn' }, s => R.hurry(s, 'yarn', now, B.CFG.SITE), '2026-05-05'); assert(r.ok && r.extra.done); assert.equal(full(r.extra.saved), '40 мин'); const socks = db.s.socks;
    assert.equal(db.change(s => R.tick(s, now))[0].t, 'done'); assert.equal(db.s.socks, socks); assert.equal(db.change(s => R.open(s, 'yarn')).gift, 12); assert.equal(db.s.socks, socks + 12);
  },
};
