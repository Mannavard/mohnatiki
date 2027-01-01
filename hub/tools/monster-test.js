// Ужасий: приход, счёт ополчения, итог щекотки, старые сохранения, вторая вкладка, сценарий катсцены, жизнь на карте. Запускается из test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), F = require('../folk.js'), Y = require('../daily.js'), M = require('../monster-config.js'), Mo = require('../monster.js'), Beast = require('../beast.js'), P = require('../battle-plan.js'), Camp = require('../../pohod/js/save.js'), T0 = 1767000000000, NEED = M.CFG.NEED;
const box = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const built = n => T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: 1 })), key = i => (i % 81).toString(3).padStart(4, '0');
const come = (n = M.CFG.FROM) => { const s = W.fresh(); s.town.built = built(n); assert(Mo.arrive(s, T0)); return s; };
const seeded = (n = 7) => () => (n = n * 16807 % 2147483647) / 2147483647;
module.exports = {
  'Ужасий: приходит с нужной постройкой и один раз'() {
    const s = W.fresh(); for (let n = 0; n < M.CFG.FROM; n++) { s.town.built = built(n); assert(!Mo.arrive(s, T0)); assert.equal(s.monster.st, 'none'); } s.town.built = built(M.CFG.FROM); assert(Mo.arrive(s, T0)); assert.deepEqual([s.monster.st, s.monster.need, s.monster.band, s.monster.at, s.monster.shown], ['here', NEED, [], T0, false]);
    W.meet(s, '1111'); assert(!Mo.arrive(s, T0 + 9)); assert.equal(Mo.count(s), 1, 'второй приход не обнуляет');
  },
  'ополчение: считаются все пришедшие после монстра, повторные тоже, раньше никто'() {
    const s = W.fresh(); for (let i = 0; i < 60; i++) W.meet(s, key(i)); assert.deepEqual(s.monster.band, []); s.town.built = built(9); Mo.arrive(s, T0); assert.equal(Mo.count(s), 0);
    assert.equal(W.meet(s, '1111'), false); W.meet(s, [1, 1, 1, 1]); W.meet(s, '2222', 3); assert.deepEqual(s.monster.band, ['1111', '1111', '2222', '2222', '2222']); W.meet(s, 'ерунда'); W.meet(s, '3000'); W.meet(s, '0000', -4); W.meet(s, '0000', 0); assert.equal(Mo.count(s), 5);
    W.meet(s, '0000', 1e6); assert.equal(Mo.count(s), NEED, 'не больше, чем нужно'); assert.equal(W.met(s, '0000'), 1e6 + 1);
  },
  'ополчение: поход, подарок календаря и диван приводят по одному разу'() {
    const s = come(), n = Camp.arrive(s, 't1', [[0, 1, 2, 0], [0, 1, 2, 0], [2, 2, 2, 2]]).length; assert.equal(Mo.count(s), n); assert.equal(Camp.arrive(s, 't1', [[0, 1, 2, 0]]), null); assert.equal(Mo.count(s), n, 'тот же поход второй раз');
    s.town.built = built(3).filter(x => x.b !== 'box'); s.daily = { date: '2026-12-29', cal: 6, calDate: '', used: ['2026-12-29'] }; const g = Y.takeCal(s); assert.equal(g.t, 'guest'); assert.deepEqual(s.monster.band.slice(n), [g.k]); assert.equal(Y.takeCal(s), null); assert.equal(Mo.count(s), n + 1);
    const root = path.join(__dirname, '../..'), text = f => fs.readFileSync(path.join(root, f), 'utf8'); assert.equal(text('divan/js/app.js').match(/World\.meet\(/g).length, 1); // диван зовёт ту же функцию
    for (const f of ['divan/js/app.js', 'pohod/js/save.js', 'pohod/js/app.js', 'hub/daily.js', 'hub/hub.js', 'games/purse.js']) assert(!/residents\.push|\.band\.push/.test(text(f)), f + ' не должен писать жителей мимо World.meet');
  },
  'старое сохранение: переезд, починка и додики ополчение не наполняют'() {
    const old = { ...W.fresh(), v: 3, socks: 77, residents: Array.from({ length: 81 }, (_, i) => ({ k: key(i), n: 9 })), town: { built: built(10), site: null, folk: 81 } }; delete old.monster; const b = box({ [W.KEY]: old, 'mohnatiki-vil': { pop: 900, energy: 9 }, mohnatiki: { home: [[0, 1, 2, 0]], camp: [] } }), db = W.open(b);
    assert.deepEqual([db.s.v, db.s.socks, db.s.residents.length, db.s.town.built.length, db.s.monster.st], [W.VERSION, 77, 81, 10, 'none']); assert(db.change(s => Mo.arrive(s, T0)), 'приходит при следующем входе'); assert.equal(Mo.count(db.s), 0);
    db.settle(); b.setItem('mohnatiki', JSON.stringify({ home: Array(50).fill([1, 1, 1, 1]), camp: [] })); for (let i = 0; i < 4; i++) assert.equal(Mo.count(W.open(b).s), 0, 'перезагрузка ' + i); assert.equal(W.open(b).change(s => { W.meet(s, '0000'); return Mo.count(s); }), 1);
  },
  'битая полка монстра чинится и не пускает лишних'() {
    for (const monster of [null, 7, 'x', [], { st: 'дракон' }, { st: 'none', band: ['0000'] }]) { const db = W.open(box({ [W.KEY]: { ...W.fresh(), monster } })); db.change(s => W.meet(s, '0000')); assert.deepEqual([Mo.shelf(db.s).st, Mo.count(db.s), Mo.ready(db.s)], ['none', 0, false]); }
    const s = come(); s.monster.band = ['0000', 5, null, '9999', '1111']; s.monster.need = 'много'; s.monster.told = 400; assert.deepEqual([Mo.count(s), Mo.shelf(s).need, s.monster.told], [2, NEED, 2]); s.monster.band = 'нет'; W.meet(s, '0000'); assert.equal(Mo.count(s), 0);
  },
  'щекотка: раньше сотни нельзя, итог один, перезагрузка посреди катсцены ничего не меняет'() {
    const b = box(), db = W.open(b); db.change(s => { s.town.built = built(4); s.socks = 50; Mo.arrive(s, T0); }); for (let i = 0; i < NEED - 1; i++) db.change(s => W.meet(s, key(i * 7))); assert(!Mo.ready(db.s)); assert.equal(db.change(s => Mo.win(s, T0)), false); assert.equal(db.s.monster.st, 'here');
    db.change(s => W.meet(s, '2222')); assert(Mo.ready(db.s)); const raw = b.m.get(W.KEY), folk = JSON.stringify(db.s.residents), again = W.open(b); assert(Mo.ready(again.s), 'закрыли посреди катсцены: ополчение на месте'); assert.equal(b.m.get(W.KEY), raw);
    const two = W.open(b); assert.equal(again.change(s => Mo.win(s, T0 + 5)), true); assert.equal(two.change(s => Mo.win(s, T0 + 9)), false, 'вторая вкладка'); assert.equal(again.change(s => Mo.win(s, T0 + 9)), false, 'пересмотр'); const s = W.open(b).s; assert.deepEqual([s.monster.st, s.monster.won, s.socks, JSON.stringify(s.residents), s.monster.band.length], ['friend', T0 + 5, 50, folk, NEED]);
    two.change(s => W.meet(s, '0000')); assert.equal(two.s.monster.band.length, NEED, 'для пересмотра толпа та же'); assert(!two.change(s => Mo.arrive(s, T0 + 99)), 'второй раз не приходит');
  },
  'две вкладки собирают ополчение вместе'() { const b = box(), one = W.open(b), two = W.open(b); one.change(s => { s.town.built = built(3); Mo.arrive(s, T0); }); two.change(s => { Mo.arrive(s, T0 + 5); W.meet(s, '0000'); }); one.change(s => W.meet(s, '1111')); assert.deepEqual(two.reload().monster.band, ['0000', '1111']); assert.equal(two.s.monster.at, T0); assert.equal(one.change(Mo.news), 2); assert.equal(two.change(Mo.news), 0, 'о пополнении говорит одна вкладка'); },
  'помощь Ужасия: стройка быстрее ровно на заявленное, злой ничего не тормозит'() {
    const go = st => { const s = come(); s.socks = 1e5; s.monster.st = st; assert(R.start(s, R.free(s)[0].id, 'yarn', T0)); return [R.look(s, T0).left, s.town.site.need]; }, none = go('none'), here = go('here'), fr = go('friend'); assert.deepEqual(here, none); assert.equal(fr[1], none[1], 'работы столько же'); assert(Math.abs(none[0] / fr[0] - M.CFG.HELP) < 1e-9);
    const s = come(); s.socks = 1e5; s.monster.st = 'friend'; R.start(s, R.free(s)[0].id, 'yarn', T0); const { left } = R.look(s, T0); assert.deepEqual(R.tick(s, T0 + left - 1000), []); assert.equal(R.tick(s, T0 + left + 1)[0].t, 'done', 'обещанный срок честный');
  },
  'катсцена: 30-45 секунд, злость, удивление, хохот и улыбка по порядку'() {
    assert(P.T.end >= 30 && P.T.end <= 45); const seen = []; for (let t = 0; t < P.T.end; t += .1) { const f = P.face(t).to; if (seen.at(-1) !== f) seen.push(f); } assert.deepEqual(seen, ['evil', 'roar', 'what', 'hold', 'giggle', 'laugh', 'pant', 'smile']); const ts = Object.values(P.T); assert.deepEqual(ts, [...ts].sort((a, b) => a - b));
    for (const list of [P.LINES.map(l => [l[1], l[2], l[3]]), P.CRIES]) list.forEach(([text, a, b], i) => { assert(b > a && b <= P.T.end, text); if (i) assert(a >= list[i - 1][2], text); }); for (const [, text, a, b] of P.LINES) assert((b - a) * 21 >= text.length, 'успеть прочитать: ' + text);
  },
  'катсцена: каждый боец всегда на поле, до сигнала стоит, потом добегает'() {
    for (const n of [1, 37, NEED]) for (let i = 0; i < n; i++) { let was = null; for (let t = 0; t < P.T.end; t += .25) { const p = P.fighter(i, n, t); for (const k of ['x', 'y', 'z']) assert(Number.isFinite(p[k]), `${i} ${t} ${k}`); assert(p.y > -80 && p.y < 160 && Math.abs(p.x) < 1500 && p.z >= -1); if (t < P.T.run) assert(!p.run && p.x < -400); if (was && t < P.T.roll - .6) assert(p.x >= was.x - 1 || was.x > -480, 'назад не бегут'); was = p; } assert(P.fighter(i, n, 22.4).tick, `боец ${i} щекочет к перелому`); }
  },
  'на карте: проделки идут по кругу и ничего не меняют, толпа растёт до своих мест'() {
    const life = new F.Life(seeded()), b = new Beast.Mob(life), town = { built: built(3), site: null }, keys = Array.from({ length: 30 }, (_, i) => key(i * 5)).concat('0010', '1121', '2202'); life.sync(town, [...new Set(keys)]); const band = keys.slice(0, 20); b.set({ st: 'here', band, old: 12 }); const before = JSON.stringify(town), acts = new Set(); let train = 0;
    for (let i = 0; i < 6000; i++) { life.step(.05); acts.add(b.act); train += life.list.some(a => a.st === 'train'); assert(b.x > 1700 && b.x < 2330); } for (const a of ['stand', 'walk', 'sneeze', 'bench', 'sock']) assert(acts.has(a), a); assert(train > 2000, 'герои тренируют: ' + train); assert(!life.list.some(a => a.hero === 'valenok' && a.st === 'train')); assert.equal(JSON.stringify(town), before);
    b.troop.forEach((q, i) => { const [x, y] = Beast.seat(i); assert(Math.abs(q.x - x) < 1 && Math.abs(q.y - y) < 1); }); for (let i = 0; i < NEED; i++) { const [x, y] = Beast.seat(i); assert(x < T.CFG.W - 40 && y < 1490, 'на ковре: ' + x + ' ' + y); }
  },
  'добрый Ужасий: не стоит на месте, ходит на стройку, катает и всех ссаживает'() {
    const life = new F.Life(seeded(5)), b = new Beast.Mob(life), town = { built: built(4).map(x => ({ ...x })), site: { b: 'jar', plot: 5, stage: 1 } }; life.sync(town, Array.from({ length: 50 }, (_, i) => key(i)).concat('1121', '2202')); b.set({ st: 'friend', band: [], old: 0 }); let still = 0, longest = 0, rode = 0, work = 0;
    for (let i = 0; i < 16000; i++) { life.step(.05); if (b.moving) still = 0; else longest = Math.max(longest, still += .05); rode += b.riders.length > 0; work += b.act === 'work'; assert(b.riders.length <= M.CFG.RIDERS); for (const a of life.list) if (a.st === 'ride') assert(b.riders.includes(a)); assert([b.x, b.y].every(Number.isFinite)); if (i === 8000) life.sync({ built: town.built, site: null }, life.list.map(a => a.k).concat(life.pool)); }
    assert(longest < 17, 'дольше не загораживает: ' + longest); assert(rode > 500 && work > 500, `${rode} ${work}`);
  },
  'места отдыха Ужасия не закрывают участки, костёр и холодильник'() { const w = 105, h = 200; for (const k of Beast.SPOTS) { const [x, y] = T.NODES[k]; for (const p of [T.FIRE, T.FRIDGE, ...T.PLOTS]) assert(!(Math.abs(p.x - x) < w && p.y < y && p.y - 26 > y - h), `${k} закрывает ${p.x},${p.y}`); } },
  'реплики Ужасия короткие'() { for (const [k, list] of Object.entries(M.SAY)) { assert(list.length >= 2, k); for (const t of list) assert(t.length <= 38, t); } },
};
