// Чудеса из шага 7.12: дома дружат, чужие уши, посылка. Запускается из test.js
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), K = require('../ship.js'), S = require('../ship-config.js'), Y = require('../daily.js'), P = require('../pals.js'), PC = require('../pals-config.js'), E = require('../ears.js'), Q = require('../parcel.js'), N = require('../wonder.js'), M = require('../monster.js'), MIN = 6e4, HOUR = 36e5, DAY = 864e5, T0 = Date.UTC(2026, 0, 5, 9);
const box = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const date = n => W.today(new Date(2026, 0, 5 + n)), visit = (s, n = 0) => Y.visit(s, T0 + n * DAY, date(n), []), HERO = W.HEROES.map(h => W.toKey(h.m));
const colony = (n, o = {}) => ({ n, name: 'Мир ' + n, from: 1, at: 2, built: T.BUILDS.map((b, i) => ({ b: b.id, plot: i })), wear: {}, site: null, folk: [...HERO, '0000', '1111', '2222', '0121', '1200'], friend: true, socks: 900, bumps: 9, ...o });
// мир на острове feats+1. built: { дом: участок }
function world(feats = 3, built = { box: 0 }, folk = ['0000', '0102', '1210', '2121', '0220', '1011']) {
  const s = W.fresh(); s.space = { n: feats + 1, bumps: 30, worlds: Array.from({ length: feats }, (_, i) => colony(i + 1)), feats: S.FEATS.slice(0, feats).map(f => f.id), album: {} }; for (const k of folk) W.meet(s, k);
  s.town = { built: Object.entries(built).map(([b, plot]) => ({ b, plot, at: 1 })), site: null, folk: s.residents.length }; s.ship = { asleep: [] }; s.socks = 500; visit(s); return s;
}
const pal = (s, b) => s.town.built.find(x => x.b === b).pal === true, copy = o => JSON.parse(JSON.stringify(o));
module.exports = {
  'дружба: у каждого дома есть друзья, соседи рядом на карте, слова короткие'() {
    for (const b of T.BUILDS) { assert(P.friends(b.id).length >= 1, b.id); assert(PC.MORE[b.id], b.id); assert(!/[—–%]/.test(PC.MORE[b.id])); } for (const p of T.PLOTS) assert(P.near(p.id).length, 'участок один ' + p.id);
    for (const [a, b] of PC.LINKS) assert(Math.hypot(T.PLOTS[a].x - T.PLOTS[b].x, T.PLOTS[a].y - T.PLOTS[b].y) < 820, a + ' ' + b); assert.equal(new Set(PC.PAIRS.map(p => p.id)).size, PC.PAIRS.length);
    for (const p of PC.PAIRS) { assert(T.build(p.a) && T.build(p.b)); assert(p.say.length >= 2); for (const t of [...p.say, ...(p.row || [])].flat()) assert(t.length <= 32 && !/[—–]/.test(t), t); }
    for (const t of [...Object.values(Q.HELLO).flat(), ...Object.values(Q.SILLY).flat()]) assert(t.length <= 46 && !/[—–]/.test(t), t); for (const b of T.BUILDS) assert(Q.SILLY[b.id], b.id);
  },
  'дружба: первые два дома могут подружиться, и до второго острова её нет'() {
    const s = world(0, { box: 0, boot: 1 }); assert.deepEqual(P.tick(s, T0), []); assert(!pal(s, 'box')); assert.equal(W.perk(s, 'box'), true); assert.equal(s.town.pals, undefined, 'на первой планете даже следа нет'); assert.deepEqual(P.show(s), []); assert.equal(P.why(s, 'box', 2), 'nothing');
    const t = world(1, { box: 0, boot: 1 }); assert.deepEqual(P.tick(t, T0), [{ t: 'pals', id: 'box+boot' }]); assert.equal(W.perk(t, 'box'), 2); assert.equal(W.perk(t, 'boot'), 2); assert.deepEqual(P.tick(t, T0 + 1), [], 'рассказали один раз');
  },
  'дружба: все пары на всех соседних участках, порознь не дружат'() {
    for (const p of PC.PAIRS) for (const [x, y] of PC.LINKS) for (const [q, w] of [[x, y], [y, x]]) { const s = world(1, { [p.a]: q, [p.b]: w }), e = P.tick(s, T0); assert.equal(e.length, 1); assert.equal(e[0].t, p.row ? 'spat' : 'pals'); assert.equal(pal(s, p.a), !p.row); const r = P.show(s)[0]; assert.deepEqual([r.a, r.b, r.row], [q, w, !!p.row]); }
    const far = world(1, { box: 0, boot: 6 }); assert.deepEqual(P.tick(far, T0), []); assert(!pal(far, 'box')); const under = world(1, { box: 0, boot: 1 }); under.town.built[1].wait = true; assert.deepEqual(P.tick(under, T0), [], 'дом под одеялом ещё не друг');
  },
  'ссора: мирятся через SPAT, пирог один раз, часы назад не дарят'() {
    const s = world(1, { clock: 0, tv: 1 }), L = PC.CFG.SPAT, id = 'clock+tv'; P.tick(s, T0); assert(!pal(s, 'tv')); assert.equal(P.sulk(s, id, T0), L); assert.deepEqual(P.tick(s, T0 + L / 2), []); assert.deepEqual(P.tick(s, T0 - DAY), []); assert.deepEqual(P.tick(s, T0 + L / 2), [], 'туда и обратно ничего не дало'); assert.equal(P.sulk(s, id, T0 + L / 2), L / 2);
    const had = s.socks, e = P.tick(s, T0 + L + 1); assert.deepEqual(e, [{ t: 'peace', id, gift: P.pie(id) }]); assert.equal(s.socks, had + P.pie(id)); assert(pal(s, 'clock')); assert.deepEqual(P.tick(s, T0 + 9 * DAY), []);
    s.town.built[1].plot = 6; P.tick(s, T0 + 9 * DAY); assert(!pal(s, 'tv')); s.town.built[1].plot = 1; assert.deepEqual(P.tick(s, T0 + 9 * DAY), [], 'второй раз не ссорятся'); assert(pal(s, 'tv')); assert.equal(s.socks, had + P.pie(id), 'и второго пирога нет');
  },
  'перестановка: раз в день, на занятое место меняются, под одеялом и стройка на месте'() {
    const s = world(1, { box: 0, teapot: 1, boot: 2 }); P.tick(s, T0); assert(!pal(s, 'box')); const v = P.preview(s, 'boot', 1); assert.equal(v.swap, 'teapot'); assert.deepEqual(v.mine.map(r => r.id), ['box+boot']);
    assert.equal(P.why(s, 'boot', 2), 'same'); assert.equal(P.why(s, 'boot', 5), 'plot'); s.town.site = { b: 'yarn', plot: 3, need: 9e9, done: 0, last: T0, owed: 0 }; s.town.built.push({ b: 'jar', plot: 4, at: 1, wait: true }); assert.equal(P.why(s, 'boot', 3), 'site'); assert.equal(P.why(s, 'boot', 4), 'wait'); assert.equal(P.why(s, 'jar', 1), 'wait');
    assert.deepEqual(P.move(s, 'boot', 1), { b: 'boot', from: 2, to: 1, swap: 'teapot' }); assert.equal(s.town.built.find(x => x.b === 'teapot').plot, 2); P.tick(s, T0); assert(pal(s, 'box') && pal(s, 'boot')); assert.equal(P.why(s, 'boot', 0), 'tired'); assert.equal(P.move(s, 'boot', 0), null);
    Y.visit(s, T0 - DAY, date(-1), []); assert(!P.rested(s), 'вчера по часам не новый день'); visit(s, 1); assert(P.rested(s)); R.shelf(s); assert.equal(new Set(s.town.built.map(x => x.plot)).size, 4);
  },
  'советчик: ставит рядом с другом, а перестановка никого не ссорит зря'() {
    const s = world(1, { box: 0 }); s.samovar = { lv: 10 }; s.town.built.push({ b: 'samovar', plot: 1, at: 1 }); assert.equal(P.best(s, 'yarn'), P.best(s, 'yarn', R.free(s).map(p => p.id))); assert(P.near(0).includes(P.best(s, 'yarn'))); const m = world(1, { box: 0, teapot: 1, boot: 2 }), b = P.bestMove(m); assert(b); P.move(m, b.b, b.plot); P.tick(m, T0); assert(m.town.built.filter(x => x.pal).length >= 2);
  },
  'дружба меняет пользу: вдвое у конторы, стройка посчитана той же мерой'() {
    const run = near => { const s = world(1, { box: 5, jar: 0, clock: near ? 1 : 6 }); P.tick(s, T0); s.socks = 9999; R.start(s, 3, 'yarn', T0); W.meet(s, '0000'); W.meet(s, '0000'); R.tick(s, T0); return s.town.site.done / s.town.site.need; }; assert(Math.abs(run(true) / run(false) - 2) < 1e-6);
  },
  'обмен: каждая черта, все на месте, герои и двойники нельзя'() {
    for (const t of [0, 1, 2, 3]) {
      const s = world(2), n = s.residents.length, sum = s.residents.reduce((m, r) => m + r.n, 0), p = E.best(s, [], null), b = E.folk(s).flatMap(a => E.mates(s, a, t).map(b => [a, b]))[0]; assert(p && b, 'есть с кем ' + t); const alb = K.album(s), r = E.swap(s, b[0], b[1], t); assert(r, String(t));
      assert.equal(s.residents.length, n); assert.equal(new Set(s.residents.map(r => r.k)).size, n); assert.equal(s.residents.reduce((m, r) => m + r.n, 0), sum); assert(W.has(s, r.x) && W.has(s, r.y)); assert(!W.has(s, b[0]) && !W.has(s, b[1])); assert.equal(r.x[t], b[1][t]);
      const now = K.album(s); for (const k in alb) assert(now[k] >= alb[k], 'альбом забыл ' + k); assert.equal(now[r.x], 1); assert.equal(E.why(s, r.x, r.y, t), 'today'); assert.equal(E.swap(s, r.x, r.y, t), null); assert.deepEqual(copy(R.tick(s, T0)), [], 'стройка никого не приняла за новенького');
    }
    const s = world(2, { box: 0 }, ['0000', '0001', '0002', '1000', '1002']); assert.equal(E.why(s, '0000', HERO[0], 1), 'hero'); assert.equal(E.why(s, '0000', '0001', 0), 'same'); assert.equal(E.why(s, '0000', '0001', 3), 'twin'); assert.equal(E.why(s, '0000', '1002', 3), 'taken', 'такой тут уже живёт'); assert.equal(E.why(s, '0000', '2222', 1), 'nobody'); assert.equal(E.why(world(1), '0000', '0102', 1), 'nobody', 'чудо ещё не открыто');
  },
  'обмен: за чужие уши трое, не хватавших хватает'() {
    const s = world(2, { box: 0 }, ['0000', '1222']); s.socks = 9999; R.start(s, 1, 'yarn', T0); const need = E.needs(s, T0); assert(need.length); const p = E.best(s, need); assert(p && p.worth > 0); const was = R.look(s, T0).left, v = [+p.a[p.t], +p.b[p.t]], have = (t, v) => R.count(s.residents.map(r => r.k), { t, v }, R.lent(s)), h = v.map(x => have(p.t, x)); E.swap(s, p.a, p.b, p.t);
    v.forEach((x, i) => assert.equal(have(p.t, x), h[i] + T.CFG.BORROW - 1)); assert(R.look(s, T0).left < was, 'стройка пошла быстрее');
  },
  'обмен: спящие, капсулы, ополчение, подарок и гость на диване помнят своих'() {
    const s = world(2, { box: 0 }, ['0000', '1222']); s.ship = { asleep: ['0000', '1000', '2200'], woke: 1, up: ['0000'] }; s.monster = { st: 'here', need: 100, band: ['0000', '1222', '0000'], at: 1, shown: true, told: 3 }; s.daily.gift = { ms: 5 * HOUR, who: '0000', why: 0 }; s.games.divan = { guest: '0000', guest2: '1222' };
    const sleep = K.asleep(s).length, free = K.beds(s).free; const r = E.swap(s, '0000', '1222', 0); assert.equal(r.x, '1000'); assert.equal(K.asleep(s).length, sleep, 'спящий не пропал'); assert(!K.asleep(s).includes('1000')); assert.equal(K.beds(s).free, free); assert.deepEqual(s.ship.up, ['1000']); assert.deepEqual(K.walkers(s), []); assert.deepEqual(M.shelf(s).band, ['1000', '0222', '1000']);
    assert.equal(Y.shelf(s).gift.who, '1000'); assert.deepEqual([s.games.divan.guest, s.games.divan.guest2], ['1000', '0222']); assert.equal(new Set([...K.asleep(s), ...s.residents.map(r => r.k)]).size, sleep + s.residents.length);
  },
  'обмен: 60 дней подряд и перезагрузки, никто не потерялся'() {
    const b = box({ [W.KEY]: world(2, { box: 0, boot: 1, teapot: 2 }, Array.from({ length: 81 }, (_, i) => i.toString(3).padStart(4, '0')).filter((_, i) => (i * 37 + 11) % 81 < 44)) }); let n = 0; const size = W.open(b).s.residents.length;
    for (let d = 0; d < 60; d++) { const db = W.open(b); db.change(s => { visit(s, d); const old = K.album(s), p = E.best(s, [{ t: d % 4, v: d % 3, have: 0, want: 9, at: 'site' }]); if (p && E.swap(s, p.a, p.b, p.t)) n++; const now = K.album(s); for (const k in old) assert(now[k] >= old[k], k); }); const s = W.open(b).s; assert.equal(s.residents.length, size); assert.equal(new Set(s.residents.map(r => r.k)).size, size); } assert(n > 50, String(n));
  },
  'посылка: три разные коробки, одна в день, перезагрузка не меняет, вторая вкладка не возьмёт'() {
    const s = world(3); s.socks = 0; assert(Q.ready(s)); const p = Q.look(s); assert.deepEqual(p.boxes.map(x => x.t), ['socks', 'guest', 'silly']); assert.deepEqual(Q.look(copy(s)), p); assert(!W.has(s, p.boxes[1].k)); assert(!HERO.includes(p.who));
    const b = box({ [W.KEY]: s }), one = W.open(b), two = W.open(b); assert(one.change(s => Q.take(s, 'guest', p.key, T0))); assert.equal(two.change(s => Q.take(s, 'socks', p.key, T0)), null); const e = W.open(b).s; assert(W.has(e, p.boxes[1].k)); assert(!Q.stay(e.space.worlds[p.i]).includes(p.boxes[1].k), 'в колонии его больше нет'); assert.equal(Q.look(e), null);
    Y.visit(e, T0 - 3 * DAY, date(-3), []); assert(!Q.ready(e), 'часы назад не дают'); Y.visit(e, T0, date(0), []); assert(!Q.ready(e)); visit(e, 1); const q = Q.look(e); assert.equal(q.i, 1, 'завтра шлёт другая колония'); assert.equal(Q.take(e, 'socks', p.key, T0), null, 'вчерашнее окно');
    for (const t of ['socks', 'silly']) { const s = world(3), p = Q.look(s), had = s.socks, r = Q.take(s, t, p.key, T0); assert(r); if (t === 'socks') assert.equal(s.socks, had + r.socks); else { assert(pal(s, r.b), 'глупость веселит дом'); P.tick(s, T0 + PC.CFG.FUN + 1); assert(!pal(s, r.b)); assert.equal(s.town.silly[r.b], r.id); } }
  },
  'посылка: бедная и пустая колония, старые записи, после отлёта второй нет'() {
    for (const c of [{ built: [], folk: [...HERO], socks: 0 }, { built: null, folk: null, socks: 'x' }, { built: [{ b: 'нет', plot: 0 }], folk: ['9999', 7], gone: 5 }]) { const s = world(3); s.space.worlds = [colony(1, c)]; const p = Q.look(s); assert(p.boxes.length >= 2); assert.equal(p.boxes[1].t, 'kasha'); assert(p.boxes[0].socks >= 5); for (const x of p.boxes) assert(Q.take(copy(s), x.t, p.key, T0)); }
    const rich = world(3), poor = world(3); rich.space.worlds = [colony(1, { socks: 9e9 })]; poor.space.worlds = [colony(1, { built: [], socks: 0 })]; assert(Q.look(rich).boxes[0].socks > Q.look(poor).boxes[0].socks); assert(Q.look(rich).boxes[0].socks <= Y.chestSocks(rich) * 1.6);
    const s = world(3); Q.take(s, 'socks', Q.look(s).key, T0); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: 1 })); assert(K.depart(s, T0 + MIN, 4)); s.town.built.push({ b: 'box', plot: 0, at: 1 }); visit(s); assert(!Q.ready(s), 'тот же день'); visit(s, 1); assert(Q.ready(s)); assert.equal(Q.look(s).boxes.length, 3);
  },
  'чудеса: открытие показывают по одному и один раз, будущие молчат'() {
    const s = world(5); assert.equal(N.fresh(s).id, 'choice', 'пропущено пять: показываем одно, самое новое'); assert(N.met(s, 'choice')); assert(!N.met(s, 'choice')); assert.equal(N.fresh(s), null, 'остальные ждут в списке, а не экранами подряд'); assert.deepEqual([...s.space.met].sort(), S.FEATS.slice(0, 5).map(f => f.id).sort()); s.space.met = ['pals', 'ears', 'parcel']; assert(N.met(s, 'rider')); assert.equal(N.fresh(s).id, 'choice', 'старое не закрывает новое'); assert.equal(N.fresh(world(0)), null); assert(!N.met(world(0), 'pals')); for (let n = 1; n <= 9; n++) { const all = world(n); all.space.met = S.FEATS.slice(0, n - 1).map(f => f.id); assert.equal(N.fresh(all)?.id, S.FEATS[n - 1].id, 'обычный игрок видит каждое в свой отлёт'); assert(N.met(all, S.FEATS[n - 1].id)); assert.equal(N.fresh(all), null); }
  },
  'чудеса: битое чинится, отлёт всё начинает заново, открытое остаётся'() {
    for (const bad of [null, 5, [], { spat: 3, peace: {}, told: 'x', fun: [1], day: 7 }, { spat: { 'clock+tv': { need: 'x', last: null }, 'нет': {} }, fun: { box: 4, дом: {} } }]) { const s = world(3, { clock: 0, tv: 1 }); s.town.pals = bad; P.tick(s, T0); P.tick(s, T0 + 9 * DAY); assert(pal(s, 'tv')); }
    for (const bad of [null, 5, [], { day: 4, of: 7 }, { day: '', of: { '0000': 5, '2222': { t: '1', p: 1 }, '0102': { t: 'x' } } }]) { const s = world(3); s.town.ears = bad; assert.deepEqual(R.ears(s).of, {}); assert(E.best(s)); R.start(s, 1, 'boot', T0); R.tick(s, T0); }
    for (const bad of [null, 5, [], { day: 8, n: -3 }]) { const s = world(3); s.space.post = bad; assert(Q.look(s)); }
    const s = world(3, { box: 0, boot: 1 }); P.tick(s, T0); const e = E.best(s); E.swap(s, e.a, e.b, e.t); const was = K.album(s); s.ship.parts = S.PARTS.map(p => ({ p: p.id, at: 1 })); K.depart(s, T0, 4); assert.equal(s.town.pals, undefined); assert.equal(s.town.ears, undefined); assert(K.feat(s, 'pals') && K.feat(s, 'ears') && K.feat(s, 'parcel')); const now = K.album(s); for (const k in was) assert(now[k] >= was[k] && (HERO.includes(k) || now[k] === was[k]), k);
  },
};
