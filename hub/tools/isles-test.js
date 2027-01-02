// node hub/tools/isles-test.js: тайна островов. Какая земля на какой ступени и не проговаривается ли игра, сколько их всего
const assert = require('assert'), fs = require('fs'), path = require('path'), T = require('../config.js'), I = require('../isles.js'), R = require('../rules.js'), F = require('../folk.js'), W = require('../../world/world.js'), HUB = path.join(__dirname, '..');
const PLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], town = (n, wait = 0) => ({ built: T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: PLOTS[i], ...(i >= n - wait ? { wait: true } : {}) })), site: null }), ids = q => [q.open.join(), q.next?.id, q.cloud?.id];
const tests = {
  'ступени по домам: открытые, один под пылью, одно облако'() {
    const want = { 0: ['mid', 'west', 'east'], 1: ['mid', 'west', 'east'], 2: ['mid,west', 'east', 'north'], 3: ['mid,west', 'east', 'north'], 4: ['mid,west,east', 'north', 'south'], 6: ['mid,west,east,north', 'south', 'mist'], 7: ['mid,west,east,north', 'south', 'mist'], 8: ['mid,west,east,north,south', undefined, 'mist'], 10: ['mid,west,east,north,south', undefined, 'mist'] };
    for (const n in want) assert.deepEqual(ids(I.look(town(+n))), want[n], 'домов: ' + n);
    for (let n = 0; n <= 10; n++) { const q = I.look(town(n)); assert(q.cloud, 'облако есть всегда'); assert(I.shown(q).length <= q.open.length + 2); assert.deepEqual(q.open, T.LANDS.filter(l => R.landOpen({ town: town(n), residents: [] }, l.id)).map(l => l.id), 'то же, что в правилах стройки'); }
  },
  'пустой, битый и странный город'() { for (const t of [null, undefined, {}, { built: [] }, { built: [{ b: 'box', plot: 77 }], site: null }, { built: [], site: { plot: 99 } }]) { const q = I.look(t); assert.deepEqual(ids(q), ['mid', 'west', 'east']); } },
  'остров ждёт, пока дом распакуют'() {
    const q = I.look(town(2, 1)); assert.deepEqual(ids(q), ['mid', 'west', 'east']); assert.deepEqual(q.need, ['on', 'gift']); assert.equal(I.opened(q, I.look(town(2))), 'west');
    assert.deepEqual(I.look(town(0)).need, ['off', 'off']); assert.deepEqual(I.look(town(3)).need, ['on', 'off']); assert.deepEqual(I.look(town(8)).need, []);
    for (const t of [{ built: [{ b: 'box', plot: 5 }] }, { built: [{ b: 'box', plot: 5, wait: true }] }, { built: [], site: { b: 'box', plot: 5 } }]) assert(I.look(t).open.includes('east'), 'где стоит дом или стройка, там открыто');
  },
  'праздник только за один шаг'() {
    const at = n => I.look(town(n)); for (let n = 0; n < 10; n++) assert.equal(I.opened(at(n), at(n + 1)), T.LANDS.find(l => l.open === n + 1)?.id ?? null);
    assert.equal(I.opened(null, at(8)), null, 'старое сохранение'); assert.equal(I.opened(at(0), at(8)), null, 'много сразу'); assert.equal(I.opened(at(8), at(0)), null, 'новая планета'); assert.equal(I.opened(at(3), at(3)), null);
  },
  'край ковра: растёт, держит всё видимое и не показывает пустоту после него'() {
    let was = null; for (let n = 0; n <= 10; n++) { const q = I.look(town(n)), [a, b] = I.box(q); assert(a >= 0 && b <= T.CFG.H); for (const l of I.shown(q)) assert(l.y - l.ry >= a && l.y + l.ry <= b, n + l.id); if (was) assert(a <= was[0] && b >= was[1], 'назад не сжимается'); was = [a, b]; }
    const [a, b] = I.box(I.look(town(0))); assert(b - a < T.CFG.H, 'вначале край ближе'); assert(b - a >= 1400, 'но не тесно'); assert(800 / (b - a) < .61, 'на телефоне стоя можно отъехать'); for (const y of [T.WRECK.y + 45, T.NOSE.y + 30, T.NODES[T.GATE][1]]) assert(y > a && y < b);
  },
  'последнее облако ничего не закрывает'() { const m = T.MIST; for (const l of T.LANDS) { let hit = false; for (let a = 0; a < 6.3; a += .05) hit ||= ((l.x + Math.cos(a) * l.rx - m.x) / m.rx) ** 2 + ((l.y + Math.sin(a) * l.ry - m.y) / m.ry) ** 2 < 1; assert(!hit, l.id); } },
  'то же правило для любого списка: разведка и полка «Игры»'() { const L = ['a', 'b', 'c', 'd'], s = k => I.steps(L, x => k.includes(x)); assert.deepEqual(s(''), { open: [], next: 'a', cloud: 'b' }); assert.deepEqual(s('ab'), { open: ['a', 'b'], next: 'c', cloud: 'd' }); assert.deepEqual(s('abc'), { open: ['a', 'b', 'c'], next: 'd', cloud: null }); assert.equal(I.steps(L, () => true, 'e').cloud, 'e'); assert.deepEqual(s('ac'), { open: ['a', 'c'], next: 'b', cloud: 'd' }); },
  'жители ходят только по островам, которые видит игрок'() {
    const t = town(4, 1), q = I.look(t); let n = 5; const life = new F.Life(() => (n = n * 16807 % 2147483647) / 2147483647); life.sync({ built: t.built, site: null, open: q.n }, Array.from({ length: 40 }, (_, i) => i.toString(3).padStart(4, '0')));
    for (let i = 0; i < 6000; i++) { life.step(.05); for (const a of life.list) assert(a.x < 1740, a.x + ' восток ещё под пылью'); }
  },
  'сохранение не меняется: ступени только считаются'() { const t = town(5, 1), was = JSON.stringify(t); I.look(t); I.box(I.look(t)); assert.equal(JSON.stringify(t), was); },
  'земли целиком перебирают только те, кто их не показывает'() {
    const ok = ['config.js', 'isles.js', 'isles-view.js', 'fog.js', 'rules.js', 'folk.js', 'ground.js', 'view.js', 'hub.js']; for (const f of fs.readdirSync(HUB).filter(f => f.endsWith('.js'))) if (/\bLANDS\b/.test(fs.readFileSync(path.join(HUB, f), 'utf8'))) assert(ok.includes(f), f + ': спроси ступени у Isles.look');
    for (const f of fs.readdirSync(HUB).filter(f => f.endsWith('.js') && f !== 'config.js')) for (const l of T.LANDS) assert(!fs.readFileSync(path.join(HUB, f), 'utf8').includes(l.name), `${f}: имя «${l.name}» лежит только в config.js`);
  },
};
let bad = 0; for (const [n, f] of Object.entries(tests)) try { f(); console.log('ок   ' + n); } catch (e) { bad++; console.log('СБОЙ ' + n + '\n     ' + e.message); } process.exit(bad ? 1 : 0);
