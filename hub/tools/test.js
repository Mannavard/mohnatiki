// node hub/tools/test.js: правила города, часы, старые сохранения, карта
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), R = require('../rules.js'), F = require('../folk.js'), { TALK, Talk } = require('../talk.js'), MIN = 60000, T0 = 1767000000000;
const box = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const folk = (s, n) => { for (let i = 0; s.residents.length < n; i++) W.meet(s, i.toString(3).padStart(4, '0')); return s; };
const world = (n = 3, socks = 0) => { const s = folk(W.fresh(), n); s.socks = socks; return s; };
const raise = (s, id, plot, now) => { assert(R.start(s, plot, id, now), R.why(s, plot, id)); const end = now + R.look(s, now).left + 1; return [end, R.tick(s, end)]; };
const hot = s => { s.samovar = { lv: 10 }; return s; }; // горячий самовар: земли открывают только дома, как на новых островах
const all = s => { let now = T0; hot(s); s.socks = 1e6; for (const b of T.BUILDS) [now] = raise(s, b.id, R.free(s)[0].id, now); return now; };
const tests = {
  'новая игра: пустырь, первая постройка бесплатная и быстрая'() {
    const s = W.open(box()).s; assert.deepEqual(s.town, { built: [], site: null, folk: 0 }); assert.equal(R.free(s).length, 3);
    for (const b of T.BUILDS.filter(b => !b.open)) { assert.equal(R.why(s, 0, b.id), null); assert.equal(R.price(s, b), 0); assert(R.time(s, b) <= 8 * MIN); }
    assert.equal(R.why(s, 0, 'samovar'), 'early'); assert.equal(R.why(s, 9, 'box'), 'plot'); assert.equal(R.why(s, 0, 'дворец'), 'nothing'); assert.equal(R.why(s, 77, 'box'), 'nothing');
  },
  'стадии идут по порядку: площадка, каркас, крыша, готово'() {
    const s = world(), q = R.long(0), at = p => R.look(s, T0 + q * p); R.start(s, 1, 'teapot', T0);
    assert.deepEqual([0, .1, .3, .61, .7, .99].map(p => at(p).name), ['Площадка', 'Площадка', 'Каркас', 'Каркас', 'Крыша', 'Крыша']); assert.equal(at(1).stage, 3); assert.equal(R.built(s), 0, 'просмотр ничего не меняет');
    assert.deepEqual(R.tick(s, T0 + q * .5), []); const e = R.tick(s, T0 + q); assert.equal(e[0].t, 'done'); assert.equal(s.town.site, null); assert.deepEqual(s.town.built, [{ b: 'teapot', plot: 1, at: T0 + q, wait: true }]);
  },
  'цена снимается один раз, вторую стройку одновременно не начать'() {
    const s = world(3, 45); let [now] = raise(s, 'box', 0, T0); const had = s.socks; assert(R.start(s, 1, 'boot', now)); assert.equal(s.socks, had - 40);
    assert.equal(R.why(s, 2, 'teapot'), 'busy'); assert(!R.start(s, 2, 'teapot', now)); assert.equal(s.socks, had - 40); [now] = [now + 1e9]; R.tick(s, now);
    assert.equal(R.why(s, 2, 'box'), 'have'); assert.equal(R.why(s, 0, 'teapot'), 'plot'); assert.equal(R.why(s, 2, 'teapot'), 'poor');
  },
  'чем больше жителей, тем быстрее'() {
    const t = [3, 4, 12, 48, 81].map(n => R.time(world(n), T.build('jar'))); for (let i = 1; i < t.length; i++) assert(t[i] <= t[i - 1] + 1); assert(t[0] / t[4] > 2);
    for (const b of T.BUILDS.filter(b => b.open > 1)) { const few = R.time(world(3), b); assert(few <= R.long(0) + 1, 'мало жителей, а ждать не дольше таблицы'); assert(R.time(world(81), b) < few * .9, b.id + ': толпа заметно быстрее'); const s = world(3, 1e5); s.town.built = T.BUILDS.slice(0, b.open).map((x, i) => ({ b: x.b || x.id, plot: i, at: 1 })); const said = R.time(s, b); assert(R.start(s, R.free(s)[0].id, b.id, T0), b.id); assert(Math.abs(R.look(s, T0).left - said) < 2, 'обещанное время честное'); }
  },
  'новенький посреди стройки: рывок и скорость, старое время не пересчитано'() {
    const s = world(3); s.town.built.push({ b: 'box', plot: 0, at: 1 }); s.socks = 999; R.start(s, 1, 'yarn', T0); const need = s.town.site.need, was = R.look(s, T0 + need * .6), before = was.left; W.meet(s, '1111');
    const [e] = R.tick(s, T0 + need * .6); assert.equal(e.t, 'folk'); assert.equal(e.n, 1); const now = R.look(s, T0 + need * .6); assert.equal(e.fit, 'plank', 'сапожки нужны каркасу'); assert(Math.abs(s.town.site.done / need - was.p - T.CFG.RUSH_FIT) < 1e-9); assert(now.left < before * .9, 'ускорение заметно'); assert(Math.abs(before - now.left - e.saved) < 1);
    assert.deepEqual(R.tick(s, T0 + need * .6), [], 'второй раз тот же житель не считается'); W.meet(s, '1111'); assert.deepEqual(R.tick(s, T0 + need * .6), [], 'повторная встреча не новенький');
  },
  'игра закрыта: стройка идёт, и время окончания честное'() {
    const b = box(); let db = W.open(b); db.change(s => R.start(s, 0, 'boot', T0)); db = W.open(b); const e = db.change(s => R.tick(s, T0 + 5e8)); assert.equal(e[0].t, 'done'); assert.equal(db.s.town.built[0].at, T0 + 6 * MIN);
  },
  'частые подсчёты дают то же, что один большой'() {
    const a = world(10), b = world(10); for (const s of [a, b]) R.start(s, 0, 'teapot', T0); for (let i = 1; i <= 200; i++) R.tick(a, T0 + i * 1000, 1000); R.tick(b, T0 + 200000); assert(Math.abs(a.town.site.done - b.town.site.done) < 1);
  },
  'часы назад и обратно ничего не дарят'() {
    const s = world(3, 1e4); s.town.built.push({ b: 'box', plot: 0, at: 1 }, { b: 'boot', plot: 1, at: 1 }); R.start(s, 2, 'jar', T0); const v = R.look(s, T0).speed; R.tick(s, T0 + 10 * MIN); const done = s.town.site.done;
    for (let i = 0; i < 5; i++) { R.tick(s, T0 - 300 * MIN); assert.equal(s.town.site.done, done); R.tick(s, T0 + 10 * MIN); assert.equal(s.town.site.done, done); }
    R.tick(s, T0 + 30 * MIN); assert(Math.abs(s.town.site.done - 30 * MIN * v) < 1, 'дальше время идёт как обычно');
  },
  'часы назад не замораживают: при открытой игре стройка идёт'() {
    const s = world(); R.start(s, 0, 'box', T0); let now = T0 - 9e9; R.tick(s, now); assert(R.look(s, now).rewound); assert.equal(s.town.site.done, 0);
    for (let i = 0; i < 60; i++) R.tick(s, now += 1000, 1000); assert(Math.abs(s.town.site.done - 60000) < 1); const [e] = R.tick(s, now += 10 * MIN, 10 * MIN); assert.equal(e.t, 'done');
  },
  'часы ушли назад прямо при открытой игре'() {
    const s = world(); R.start(s, 0, 'box', T0); R.tick(s, T0 - 3600000, 1000); assert.equal(s.town.site.done, 1000); R.tick(s, T0 + 1000); assert.equal(s.town.site.done, 1000);
  },
  'награда за дом одна: повтор, две вкладки, ручная правка'() {
    const b = box(), one = W.open(b), two = W.open(b); one.change(s => R.start(s, 0, 'box', T0)); two.reload(); const end = T0 + 1e9; one.change(s => R.tick(s, end)); assert.equal(one.s.socks, 0, 'подарок ждёт нажатия'); one.change(s => R.open(s, 'box')); const socks = one.s.socks; assert.equal(socks, T.CFG.GIFT_MIN);
    assert.deepEqual(two.change(s => R.tick(s, end)), []); assert.equal(two.s.socks, socks); assert.equal(two.s.town.built.length, 1);
    two.change(s => { s.town.site = { b: 'box', plot: 1, need: 1, done: 1, last: end }; }); assert.deepEqual(two.change(s => R.tick(s, end + 1)), []); assert.equal(two.s.socks, socks);
  },
  'старое сохранение с 48 жителями: все на месте, пустырь с нуля, первая постройка доступна'() {
    const old = world(48, 0); delete old.town; old.v = 1; old.heroes.kisel = 300; old.games = { divan: { best: 777 }, pohod: { camp: ['2101'], home: 60, last: [], done: [] } };
    const b = box({ [W.KEY]: old }), db = W.open(b); assert.equal(db.s.v, W.VERSION); assert.equal(db.s.residents.length, 48); assert.equal(db.s.heroes.kisel, 300); assert.equal(db.s.games.divan.best, 777); assert.deepEqual(db.s.games.pohod.camp, ['2101']);
    assert.deepEqual(db.s.town, { built: [], site: null, folk: 0 }); assert(db.change(s => R.start(s, 0, 'box', T0))); assert.deepEqual(db.change(s => R.tick(s, T0 + 1000)), [], '48 старых жителей не считаются новенькими'); assert(R.look(db.s, T0).left > 30000, 'стройку успеваешь увидеть');
  },
  'битый город чинится'() {
    for (const town of [7, null, [], { built: 'x', site: 3, folk: 'y' }, { built: [{ b: 'box', plot: 0 }, { b: 'box', plot: 1 }, { b: 'boot', plot: 0 }, { b: 'нет', plot: 2 }, null], site: { b: 'jar', plot: 2, need: NaN, done: -4, last: 'вчера' } }]) {
      const db = W.open(box({ [W.KEY]: { ...W.fresh(), town } })), t = R.shelf(db.s); assert(t.built.length <= 1); db.change(s => R.tick(s, T0)); if (t.site) { assert.equal(R.shelf(db.s).site.done, 0); assert.equal(R.shelf(db.s).site.last, T0); } }
  },
  'весь город строится: места хватает на каждом шаге, все земли открываются'() {
    const s = world(); all(s); assert.equal(R.built(s), T.BUILDS.length); assert.equal(R.free(s).length, 0); assert(T.LANDS.every(l => R.landOpen(s, l.id)));
    for (let n = 0; n < T.BUILDS.length; n++) { const q = world(3, 1e6); q.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i })); assert(R.free(q).length > 0, 'участок ' + n); assert(T.BUILDS.some(b => !R.has(q, b.id) && R.buildOpen(q, b)), 'постройка ' + n); }
  },
  'тропинки связаны на каждом этапе и не идут сквозь дома и костёр'() {
    const near = (p, x, y, rx, ry) => ((p[0] - x) / rx) ** 2 + ((p[1] - y) / ry) ** 2 < 1;
    for (const [a, b] of T.EDGES) { const A = T.NODES[a], B = T.NODES[b]; assert(A && B, a + ' ' + b); for (let i = 0; i <= 40; i++) { const q = i / 40, p = [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q]; for (const o of T.PLOTS) assert(!near(p, o.x, o.y, T.FOOT.rx, T.FOOT.ry), `${a}-${b} сквозь участок ${o.id}`); assert(!near(p, T.FIRE.x, T.FIRE.y, 60, 32), `${a}-${b} сквозь костёр`); } }
    for (let n = 0; n <= 10; n++) { const open = new Set(T.LANDS.filter(l => l.open <= n).map(l => l.id)), ok = k => open.has(T.NODES[k][2]), seen = new Set(['a']), q = ['a']; while (q.length) { const k = q.pop(); for (const e of T.EDGES) if (e.includes(k)) { const o = e[0] === k ? e[1] : e[0]; if (ok(o) && !seen.has(o)) { seen.add(o); q.push(o); } } } assert.equal(seen.size, Object.keys(T.NODES).filter(ok).length, 'открыто ' + n); }
  },
  'гуляют по тропинкам: не сквозь дома, никто не теряется, счёт сходится'() {
    let seed = 7; const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (const [n, people, site] of [[0, 3, true], [0, 48, true], [3, 20, true], [6, 60, false], [9, 81, true], [10, 81, false]]) {
      const s = world(people), built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i })), life = new F.Life(rng), town = { built, site: site && n < 10 ? { b: T.BUILDS[n].id, plot: n } : null }, seen = {}, said = new Set(); life.sync(town, s.residents.map(r => r.k));
      let into = 0, trips = 0; const was = new Map();
      for (let i = 0; i < 5000; i++) { life.step(.05); assert(life.talking().length <= T.CFG.TALK + 1);
        for (const a of life.list) { seen[a.st] = (seen[a.st] || 0) + 1; if (a.say) said.add(a.say.text); assert(Number.isFinite(a.x + a.y + a.z), 'координаты'); if (was.get(a) !== a.st) { trips += a.st === 'walk'; was.set(a, a.st); }
          if (a.st === 'walk' && a.then !== 'in' && a.then !== 'work') for (const h of built) { const p = T.PLOTS[h.plot]; if (((a.x - p.x) / 90) ** 2 + ((a.y - p.y) / 40) ** 2 < 1 && a.pts.length < 9 && !(a.y > p.y)) into++; } } }
      const t = life.tally(); assert.equal(t.all, people); assert.equal(t.walk + t.work + t.home + t.grass, people); assert(life.list.length <= T.CFG.SHOWN); assert.equal(new Set([...life.list.map(a => a.k), ...life.pool]).size, people); for (const h of W.HEROES) assert(life.list.some(a => a.hero === h.id));
      assert.equal(into, 0, `${n} домов: сквозь дом ${into}`); assert(said.size > 20, 'болтают'); if (people > 3) assert(trips > people * 3 && seen.fire && seen.chat, 'ходят, греются, беседуют'); if (n) assert(seen.in, 'заходят в дома'); if (town.site) assert(seen.work, 'строят');
    }
  },
  'новенький сам приходит на стройку'() {
    const s = world(3), life = new F.Life(), keys = () => s.residents.map(r => r.k), town = { built: [], site: { b: 'box', plot: 0 } }; life.sync(town, keys()); W.meet(s, '1111'); life.sync(town, keys(), 1);
    const a = life.list.find(a => a.k === '1111'); assert.deepEqual([a.at, a.fresh > 0], ['in0', true]); for (let i = 0; i < 1200 && a.st !== 'work'; i++) life.step(.05); assert.equal(a.st, 'work');
  },
  'без дела не остаётся ни одна черта, и на каждой стадии дела поровну'() {
    const seen = new Set(); for (const w of T.WORK) { seen.add(w.t + '=' + w.v); assert(TALK.job[w.id].length >= 2, w.id); } assert.equal(seen.size, 12); assert.equal(T.WORK.length, 12); for (const i of [0, 1, 2]) assert.deepEqual(T.WORK.filter(w => w.stage === i).map(w => w.t).sort(), [0, 1, 2, 3]);
    for (let i = 0; i < 81; i++) { const k = i.toString(3).padStart(4, '0'); assert.equal([0, 1, 2].reduce((n, g) => n + T.workOf(k, g).length, 0), 4, k); }
  },
  'нужный умелец ускоряет именно свою стадию'() {
    const b = T.build('jar'), base = R.speeds(['0010', '1121', '2202'], b), plus = k => R.speeds(['0010', '1121', '2202', k], b).map((v, i) => v / base[i]);
    const by = [plus('0022'), plus('1111'), plus('2200')]; by.forEach((v, i) => { assert.equal(v.indexOf(Math.max(...v)), i, 'стадия ' + i); assert(v[i] > 1.12, 'заметно: ' + v[i]); }); // мастер площадки, каркаса, крыши
    assert(R.speeds(['0010', '1121', '2202'], T.build('box')).every(v => v === 1), 'на первых домах героев хватает на всё');
  },
  'кого не хватает: список честный, подмога его сокращает'() {
    const s = world(3), b = T.build('yarn'); for (const i of [0, 1, 2]) { const l = R.lack(s, b, i); assert.equal(l.length, 4); assert(l.every(w => w.have === 1 && w.want === b.team)); }
    for (const k of ['0002', '0012', '1002', '1012', '2012']) W.meet(s, k); assert(!R.lack(s, b, 0).some(w => w.id === 'cart')); assert.notEqual(R.lack(s, b, 0)[0].id, 'dig'); assert.equal(R.power(world(81).residents.map(r => r.k), T.build('samovar'), 2), 1, 'полного города хватает на всё');
  },
  'толпа новеньких не достраивает дом за раз'() { const s = world(3, 1e5); s.town.built.push({ b: 'box', plot: 0, at: 1 }, { b: 'boot', plot: 1, at: 1 }); R.start(s, 2, 'jar', T0); folk(s, 60); const [e] = R.tick(s, T0); assert.equal(e.n, 57); assert.equal(s.town.site.done, s.town.site.need * T.CFG.RUSH_MAX); },
  'Огуречная контора: двойники помогают, без неё ничего не меняется'() {
    const go = jar => { const s = world(3, 1e5); s.town.built.push({ b: 'box', plot: 0, at: 1 }, { b: 'boot', plot: 1, at: 1 }, { b: jar ? 'jar' : 'yarn', plot: 2, at: 1 }); R.start(s, 3, 'clock', T0); W.meet(s, '0010'); W.meet(s, '0010'); const e = R.tick(s, T0); return { s, e, again: R.tick(s, T0) }; };
    const a = go(true), b = go(false); assert.deepEqual([a.e[0].t, a.e[0].n, a.s.town.site.done, a.again], ['twins', 2, 2 * T.CFG.TWIN * MIN, []]); assert(a.e[0].saved > 0); assert.deepEqual([b.e, b.s.town.site.done], [[], 0]);
    for (let i = 0; i < 5e3; i++) W.meet(a.s, '0010'); const was = a.s.town.site.done; R.tick(a.s, T0); assert(Math.abs(a.s.town.site.done - was - a.s.town.site.need * T.CFG.TWIN_MAX) < 1, 'потолок');
  },
  'стройка, начатая до ролей, продолжается: сделанное и старые двойники на месте'() {
    const s = world(5); s.residents[0].n = 40; s.town = { built: [{ b: 'box', plot: 0, at: 1 }, { b: 'jar', plot: 1, at: 1 }], site: { b: 'boot', plot: 2, need: 360000, done: 120000, last: T0, owed: 0 }, folk: 5 };
    assert.deepEqual(R.tick(s, T0), []); assert.equal(s.town.site.done, 120000); assert.equal(R.look(s, T0).stage, 1);
  },
  'у каждого дома ровно одна польза, и она включается с постройкой'() {
    assert.deepEqual(W.PERKS.map(p => p.id).sort(), T.BUILDS.map(b => b.id).sort()); const s = world(); for (const p of W.PERKS) { assert(p.gives.length > 20 && !/%/.test(p.gives)); assert(!W.perk(s, p.id)); }
    s.town.site = { b: 'box', plot: 0, need: 9, done: 0, last: T0 }; assert(!W.perk(s, 'box'), 'стройка ещё не дом'); s.town.site = null; all(s); assert(W.PERKS.every(p => W.perk(s, p.id)));
  },
  'на стройке каждый берётся за дело своей черты, на новой стадии бригада меняется'() {
    let seed = 11; const life = new F.Life(() => (seed = seed * 16807 % 2147483647) / 2147483647), keys = world(48).residents.map(r => r.k);
    for (const done of [0, .3, .7]) { const i = R.stageAt(done), town = { built: [], site: { b: 'jar', plot: 0, stage: i } }; life.sync(town, keys); for (let n = 0; n < 2400; n++) life.step(.05); const at = life.list.filter(a => a.st === 'work'), jobs = at.map(a => T.WORK.find(w => w.id === a.job)).filter(Boolean); assert(jobs.length >= 5, `стадия ${i}: ${jobs.length}`);
      for (const a of at) { const w = T.WORK.find(w => w.id === a.job); if (w) { assert.equal(w.stage, i, a.job); assert.equal(+a.k[w.t], w.v, a.k + ' ' + a.job); } } assert(new Set(jobs).size >= 3, 'дела разные'); }
  },
  'наряды: только когда стоит весь город, цена растёт до потолка, двойной клик не купит второй'() {
    const s = world(3, 0); assert.equal(R.dress(s, 'box'), null); all(s); s.socks = 1000; const p = R.wearPrice(s); assert.equal(p, T.CFG.WEAR); const w = R.dress(s, 'box', p); assert.equal(w.id, T.WEAR[0].id); assert.equal(R.dress(s, 'box', p), null, 'цена уже другая'); assert.equal(s.socks, 1000 - p); assert.equal(R.wearing(s, 'box').id, w.id); assert.equal(R.wearing(s, 'boot'), null);
    s.socks = 1e6; for (let i = 0; i < 50; i++) assert(R.dress(s, 'box')); assert.equal(R.wearPrice(s), T.CFG.WEAR_MAX); s.socks = 0; assert.equal(R.dress(s, 'box'), null); for (const wear of [7, null, { box: 99 }, { box: 'x' }]) { s.town.wear = wear; assert.equal(R.wearing(s, 'box'), null); assert.equal(R.nextWear(s, 'box'), 0); }
  },
  'реплик хватает, и они помещаются в облачко'() {
    assert(Talk.total() >= 80, String(Talk.total())); for (const b of T.BUILDS) assert(TALK.house[b.id].length >= 3, b.id); for (const h of W.HEROES) assert(TALK.hero[h.id].length >= 5); const walk = o => typeof o === 'string' ? assert(o.length <= 38, o) : Object.values(o).forEach(walk); walk(TALK);
  },
};
// Общие правила стройки проверяем на длинных сроках, настоящую таблицу отдельно
const TIMES = T.CFG.TIMES, LONG = [360, 28800]; T.CFG.TIMES = LONG; const real = fn => () => { T.CFG.TIMES = TIMES; try { fn(); } finally { T.CFG.TIMES = LONG; } };
const upTo = (s, i) => { s.town.built = T.BUILDS.slice(0, i).map((x, n) => ({ b: x.id, plot: n, at: 1 })); s.town.site = null; return s; };
tests['таймеры домов: ровно таблица по порядку, какой бы дом ни выбрали'] = real(() => {
  assert.equal(TIMES.length, T.BUILDS.length); for (let i = 1; i < TIMES.length; i++) assert(TIMES[i] > TIMES[i - 1]); const s = W.fresh(); s.socks = 1e6;
  for (let i = 0; i < T.BUILDS.length; i++) for (const b of T.BUILDS.filter(b => !upTo(s, i).town.built.some(x => x.b === b.id))) { const t = R.time(s, b); assert(t <= TIMES[i] * 1000 + 1 && t > TIMES[i] * 400, `${i} ${b.id}: ${t}`); }
  upTo(s, 0); assert(R.start(s, 0, 'box', T0)); assert(!R.tick(s, T0 + 4000).some(e => e.t === 'done')); assert(R.tick(s, T0 + 5100).some(e => e.t === 'done'), 'первый дом стоит через 5 секунд');
});
tests['старая долгая стройка укорачивается один раз, сделанная доля остаётся'] = real(() => {
  const s = upTo(W.fresh(), 3), HOUR = 60 * MIN; s.town.site = { b: 'yarn', plot: 3, need: 20 * HOUR, done: 10 * HOUR, last: T0, owed: 0 }; const q = R.shelf(s).site; assert.equal(q.need, TIMES[3] * 1000); assert.equal(q.done, q.need / 2); R.shelf(s); assert.equal(q.done, q.need / 2, 'второй раз ничего');
});
tests['пинок Валенка: даром, только последние две минуты, пять пинков на всё'] = real(() => {
  const s = upTo(W.fresh(), 4); s.socks = 1e6; const had = s.residents.length; assert(R.start(s, 4, 'jar', T0)); const purse = s.socks; assert.equal(R.look(s, T0).free, false); assert.equal(R.kick(s, T0), null, 'рано');
  const now = T0 + R.look(s, T0).left - T.CFG.FREE * 1000 + 10; let q = R.look(s, now); assert(q.free && Math.abs(q.kick - 24000) < 1); let n = 0, e; while (e = R.kick(s, now)) { n++; if (e.events.length) break; } assert.equal(n, 5); assert.equal(e.events[0].t, 'done'); assert.equal(s.socks, purse, 'даром'); assert.equal(s.residents.length, had); assert.equal(R.kick(s, now), null);
  const z = upTo(W.fresh(), 1); z.socks = 1e6; R.start(z, 1, 'boot', T0); q = R.look(z, T0); assert(q.free && Math.abs(q.kick - q.left / 5) < 1, 'короткую стройку тоже за пять');
});
Object.assign(tests, require('./daily-test.js'), require('./monster-test.js'), require('./time-test.js'), require('./ship-test.js'), require('./found-test.js'), require('./move-test.js'), require('./crash-test.js'), require('./parts-test.js'), require('./depart-test.js'), require('./wonder-test.js'), require('./seam-test.js'), require('./unlock-test.js'), require('./energy-test.js'), require('./lines-test.js'), require('./tales-test.js'), require('./quest-test.js'), require('./log-test.js'), require('./haul-test.js'), require('./scout-test.js'), require('./mobs-test.js'), require('./slick-test.js'), require('./news-test.js'), require('./samovar-test.js')); // каждый день, Ужасий, новые местные, Гладкие, таймеры, корабль, вступление, ремонт, чудеса, каша и носки с домов
let bad = 0; for (const [name, fn] of Object.entries(tests)) try { fn(); console.log('ок  ' + name); } catch (e) { bad++; console.log('НЕТ ' + name + '\n' + e.stack); }
console.log(bad ? `Не прошло: ${bad}` : `Все ${Object.keys(tests).length} прошли`); process.exitCode = bad ? 1 : 0;
