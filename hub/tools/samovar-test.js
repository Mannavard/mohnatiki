// Самовар: уровни, время, пинки, старые сохранения. И общая панель: у каждого, кто говорит, есть имя и лицо. node hub/tools/samovar-test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), W = require('../../world/world.js'), T = require('../config.js'), V = require('../samovar.js'), TL = require('../till.js'), T0 = 1e12, M = 6e4;
const town = (n, o = {}) => { const s = W.fresh(); s.town.built = T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: 1 })); return Object.assign(s, o); }, people = (s, n) => { for (let i = 0, k = 0; k < n; i++) if (W.meet(s, i.toString(3).padStart(4, '0'))) k++; return s; };
const box = o => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
module.exports = {
  'самовар: таблица растёт, первое тепло даром'() { assert.equal(V.ROWS.length, V.MAX + 1); for (let i = 3; i <= V.MAX; i++) for (let c = 0; c < 4; c++) assert(V.ROWS[i][c] > V.ROWS[i - 1][c] || c > 1 && V.ROWS[i][c] >= V.ROWS[i - 1][c], i + ':' + c); assert.deepEqual(V.ROWS[2].slice(1), [0, 0, 0]); assert(V.ROWS[2][0] < 10e3); assert(V.ROWS.slice(2).every(r => r[3] <= T.BUILDS.length)); },
  'самовар: просит дома, спасённых и носки, снимает цену один раз'() {
    const s = town(0, { samovar: { lv: 2 }, socks: 500 }); assert.equal(V.why(s), 'homes'); s.town.built = town(1).town.built; assert.equal(V.why(s), 'folk'); people(s, 1); s.socks = 3; assert.equal(V.why(s), 'poor'); assert(!V.start(s, T0)); assert.equal(s.socks, 3); s.socks = 20; assert(V.start(s, T0)); assert.equal(s.socks, 5); assert(!V.start(s, T0), 'второй раз не греть'); assert.equal(V.why(s), 'busy');
    assert.deepEqual(V.tick(s, T0 + M - 1000), []); assert.deepEqual(V.tick(s, T0 + M), [{ t: 'samovar', lv: 3 }]); assert.deepEqual(V.tick(s, T0 + 9 * M), [], 'праздник один'); assert.equal(V.level(s), 3);
  },
  'самовар: пинок работает только в последние минуты и доводит до конца'() {
    const s = people(town(5, { samovar: { lv: 5 }, socks: 999 }), 20); assert(V.start(s, T0)); assert.equal(V.look(s, T0 + M).free, false); assert.equal(V.kick(s, T0 + M), null); const at = T0 + V.ROWS[6][0] - V.FREE; assert(V.look(s, at).free); let n = 0, done = []; while (!done.length) { assert(++n <= V.KICKS + 1); done = V.kick(s, at).events; } assert.equal(V.level(s), 6); assert.equal(V.kick(s, at), null);
  },
  'самовар: часы назад ничего не дарят, битое чинится'() {
    const s = people(town(3, { samovar: { lv: 3 }, socks: 99 }), 5); V.start(s, T0); V.tick(s, T0 - 50 * M); assert.deepEqual(V.tick(s, T0 + 1000), []); for (const q of [null, 7, [], { lv: 'кот' }, { lv: 99, up: 3 }, { lv: 2, up: { need: -5, done: 'x' } }]) { s.samovar = q; const r = V.shelf(s); assert(r.lv >= 1 && r.lv <= V.MAX); V.tick(s, T0); assert(Number.isFinite(V.look(s, T0).lv)); }
  },
  'самовар: чем горячее, тем быстрее сохнут носки'() { assert.equal(V.warm(town(1, { samovar: { lv: 1 } })), 1); assert(V.warm(town(1, { samovar: { lv: 10 } })) > 1.1); },
  'самовар: старое сохранение получает уровень по числу домов и ничего не теряет'() {
    for (let n = 0; n <= 10; n++) { const old = people(town(n, { v: 6, socks: 321 }), 12); delete old.samovar; const s = W.open(box({ [W.KEY]: old })).s; assert.equal(V.level(s), V.from(old), 'домов ' + n); assert.equal(V.level(s), Math.min(10, n + 1)); assert.equal(s.socks, 321); assert.deepEqual(s.town.built, old.town.built); assert.deepEqual(s.residents, old.residents); }
    const far = town(0, { v: 6 }); far.space = { n: 2, worlds: [{ n: 1, built: [] }] }; delete far.samovar; assert.equal(V.level(W.open(box({ [W.KEY]: far })).s), 6, 'улетел с прошлого острова: самовар с ним');
  },
  'числа экипажа нигде не названы'() {
    const root = path.join(__dirname, '../..'), bad = /\b(81|78)\b|[Вв]осемьдесят|[Сс]емьдесят восемь/; for (const f of ['hub/lines.js', 'hub/start.js', 'hub/talk.js', 'hub/quest-view.js', 'hub/hub.js', 'index.html', 'divan/index.html']) for (const [i, l] of fs.readFileSync(path.join(root, f), 'utf8').split('\n').entries()) { const t = (l.match(/(['"`])(?:(?!\1).)*[а-яё](?:(?!\1).)*\1|>[^<]*[а-яё][^<]*</gi) || []).join(' '); assert(!bad.test(t), `${f}:${i + 1}`); }
  },
};
if (require.main === module) { let bad = 0; for (const [n, f] of Object.entries(module.exports)) try { f(); console.log('ок  ' + n); } catch (e) { bad++; console.log('НЕТ ' + n + '\n' + e.stack.split('\n').slice(0, 6).join('\n')); } process.exitCode = bad ? 1 : 0; }
