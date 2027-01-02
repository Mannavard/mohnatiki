// node world/tools/test.js: импорт старых сохранений, версии и общие правила мира
const assert = require('assert'), W = require('../world.js');
const box = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, get world() { return JSON.parse(m.get(W.KEY)); } }; };
const DIVAN = { socks: 137, up: { sling: 2, spring: 1, kasha: 0, wax: 0, magnet: 3 }, album: ['0010', '1121', '2202', '0120', '2222'], seen: { '0010': 3, '1121': 1, '2202': 1, '0120': 4, '2222': 1 }, xp: [30, 12, 55], guest: '0120', best: 2345, flights: 17, wins: 1, quest: 4, mute: true, aim: [50, .8] };
const POHOD = { home: [[0, 1, 2, 0], [0, 1, 2, 0], [1, 0, 0, 2], [0, 0, 1, 0]], camp: [[2, 1, 0, 1]] }, VIL = { pop: 412.7, energy: 55, mult: 3, turbo: 0, last: 1760000000000 };
const tests = {
  'новый мир: трое героев и пустой кошелёк'() {
    const b = box(), db = W.open(b); assert.equal(b.world.v, W.VERSION); assert.equal(db.s.socks, 0); assert.deepEqual(db.s.residents.map(r => r.k), ['0010', '1121', '2202']); assert(db.saved);
  },
  'диван переезжает целиком'() {
    const b = box({ 'divan-domoy': DIVAN }), { s } = W.open(b);
    assert.equal(s.socks, 137); assert.deepEqual(s.heroes, { kisel: 30, valenok: 12, glaz: 55 });
    for (const k in DIVAN.seen) assert.equal(W.met(s, k), DIVAN.seen[k], k); assert.equal(s.residents.length, 5);
    const { up, guest, best, flights, wins, quest, mute, aim } = DIVAN; assert.deepEqual(s.games.divan, { up, guest, best, flights, wins, quest, mute, aim });
  },
  'самый ранний диван: только альбом, без встреч и опыта'() {
    const { s } = W.open(box({ 'divan-domoy': { socks: 5, album: ['0010', '1000'], crew: [[0, 0, 1, 0]] } })); assert.equal(W.met(s, '1000'), 1); assert.equal(W.met(s, '0010'), 1); assert.equal(s.heroes.glaz, 0); assert.equal(s.socks, 5);
  },
  'поход и деревня: дома жители, лагерь ждёт, счётчики деревни целы'() {
    const { s } = W.open(box({ mohnatiki: POHOD, 'mohnatiki-vil': VIL })); assert.equal(W.met(s, '0120'), 2); assert.equal(W.met(s, '1002'), 1); assert.equal(W.met(s, '0010'), 2);
    assert(!W.has(s, '2101')); assert.deepEqual(s.imported.pohod, { home: { '0120': 2, '1002': 1, '0010': 1 }, camp: { '2101': 1 } }); assert.deepEqual(s.imported.village, VIL); assert.equal(s.socks, 0);
  },
  'все три сразу складываются'() {
    const { s } = W.open(box({ 'divan-domoy': DIVAN, mohnatiki: POHOD, 'mohnatiki-vil': VIL })); assert.equal(W.met(s, '0120'), 6); assert.equal(W.met(s, '0010'), 4); assert.equal(s.residents.length, 6);
  },
  'повторное открытие ничего не начисляет, старые ключи не тронуты'() {
    const b = box({ 'divan-domoy': DIVAN, mohnatiki: POHOD, 'mohnatiki-vil': VIL }), old = ['divan-domoy', 'mohnatiki', 'mohnatiki-vil'].map(k => b.m.get(k)); W.open(b); const one = b.m.get(W.KEY);
    for (let i = 0; i < 3; i++) W.open(b).reload(); assert.equal(b.m.get(W.KEY), one);
    const db = W.open(b); db.change(s => W.pay(s, 137)); assert.equal(W.open(b).s.socks, 0); assert.deepEqual(['divan-domoy', 'mohnatiki', 'mohnatiki-vil'].map(k => b.m.get(k)), old);
  },
  'поход переехал: лагерь отдан один раз, добираем только разницу'() {
    const b = box({ mohnatiki: POHOD }), db = W.open(b); assert.deepEqual(db.s.games.pohod, { camp: ['2101'], home: 4 });
    db.change(s => { s.games.pohod.camp = []; }); assert.deepEqual(W.open(b).s.games.pohod.camp, [], 'лагерь не возвращается'); // отряд ушёл из лагеря уже в новом походе
    b.setItem('mohnatiki', JSON.stringify({ home: [...POHOD.home, [0, 1, 2, 0], [2, 2, 2, 2]], camp: [] })); const { s } = W.open(b); assert.equal(W.met(s, '0120'), 3); assert.equal(W.met(s, '2222'), 1); assert.equal(s.games.pohod.home, 6);
    const one = b.m.get(W.KEY); W.open(b); W.open(b).reload(); assert.equal(b.m.get(W.KEY), one);
  },
  'мир с шага 2: походы, сыгранные после импорта, и свежий лагерь не теряются'() {
    const s2 = { ...W.fresh(), residents: [...W.fresh().residents, { k: '0120', n: 2 }], imported: { pohod: { home: { '0120': 2 }, camp: { '2101': 1 } }, village: {} } };
    const old = { home: [[0, 1, 2, 0], [0, 1, 2, 0], [1, 1, 1, 1]], camp: [[0, 0, 0, 0], [0, 0, 0, 0]] }, { s } = W.open(box({ [W.KEY]: s2, mohnatiki: old })); assert.equal(W.met(s, '0120'), 2); assert.equal(W.met(s, '1111'), 1); assert.deepEqual(s.games.pohod, { camp: ['0000', '0000'], home: 3 });
    assert.deepEqual(W.open(box({ [W.KEY]: s2 })).s.games.pohod.camp, ['2101'], 'старого ключа уже нет: лагерь из копии');
  },
  '«Начать деревню заново» в оригинале не отнимает жителей'() {
    const b = box({ mohnatiki: POHOD }); W.open(b); b.setItem('mohnatiki', '{"home":[],"camp":[]}'); const db = W.open(b); assert.equal(W.met(db.s, '0120'), 2); assert.deepEqual(db.s.games.pohod.camp, ['2101']);
    b.setItem('mohnatiki', JSON.stringify({ home: [[0, 1, 2, 0]], camp: [] })); assert.equal(W.met(db.reload(), '0120'), 3);
  },
  'битое старое сохранение не мешает и подхватится после починки'() {
    const b = box({ 'divan-domoy': '{oops', mohnatiki: '[]' }); assert.equal(W.open(b).s.socks, 0);
    b.setItem('divan-domoy', JSON.stringify(DIVAN)); assert.equal(W.open(b).s.socks, 137); assert.equal(W.open(b).s.socks, 137);
  },
  'мусор внутри старых сохранений отсеивается'() {
    const { s } = W.open(box({ 'divan-domoy': { socks: -4, album: ['9999', null, '0001'], seen: { '0001': 'x' }, xp: 'нет' }, mohnatiki: { home: [[0, 0], null, 7, [0, 0, 0, 2]], camp: 3 } }));
    assert.equal(s.socks, 0); assert.deepEqual(s.residents.map(r => r.k), ['0010', '1121', '2202', '0001', '0002']);
  },
  'битый мир откладывается в сторону, играем дальше'() {
    const b = box({ [W.KEY]: '{"v":1,"so' }); assert(W.open(b).saved); assert.equal(b.m.get(W.KEY + '-broken'), '{"v":1,"so'); assert.equal(b.world.v, W.VERSION);
  },
  'мир из будущей версии не перезаписывается'() {
    const raw = JSON.stringify({ ...W.fresh(), v: W.VERSION + 1, socks: 9, magic: 1 }), b = box({ [W.KEY]: raw, 'divan-domoy': DIVAN }), db = W.open(b);
    assert(db.locked); assert.equal(db.s.socks, 9); db.change(s => W.earn(s, 1)); assert.equal(db.s.socks, 10); assert(!db.saved); assert.equal(b.m.get(W.KEY), raw);
  },
  'версии обновляются по одной'() {
    const steps = { 1: o => ({ ...o, a: 1 }), 2: o => ({ ...o, b: o.a + 1 }) }; assert.deepEqual(W.migrate({ v: 1 }, steps, 3), { v: 3, a: 1, b: 2 }); assert.deepEqual(W.migrate({ v: 3, z: 0 }, steps, 3), { v: 3, z: 0 });
  },
  'версии 1-4 открываются в новой: всё нажитое цело, появились корабль и космос'() {
    for (let v = 1; v <= 4; v++) {
      const old = { ...W.fresh(), v, socks: 77, heroes: { kisel: 30, valenok: 1, glaz: 2 }, residents: [...W.fresh().residents, { k: '1111', n: 4 }], day: { date: '2026-12-29', n: { flights: 3 } }, games: { divan: { best: 9 } }, later: 'да' }; delete old.ship; delete old.space; delete old.samovar; delete old.energy; delete old.till; if (v < 4) delete old.monster; if (v < 3) { delete old.total; delete old.daily; } else old.total = { flights: 50 }; if (v < 2) delete old.town; else old.town = { built: [{ b: 'box', plot: 0, at: 1 }], site: null, folk: 4 };
      const b = box({ [W.KEY]: old }), { s } = W.open(b); assert.equal(b.world.v, W.VERSION); for (const k of Object.keys(old)) if (!['v', 'games', 'imported'].includes(k)) assert.deepEqual(s[k], old[k], `${v}: ${k}`); assert.equal(s.games.divan.best, 9);
      assert.deepEqual([s.ship, s.space], [{}, { n: 1, bumps: 0, rare: 0, worlds: [], feats: [], album: {} }]); const one = b.m.get(W.KEY); W.open(b); assert.equal(b.m.get(W.KEY), one);
    }
  },
  'недостающие поля дополняются, незнакомые остаются'() {
    const { s } = W.open(box({ [W.KEY]: { v: 1, socks: 3, later: 'да', residents: [{ k: '1111', n: 2 }] } })); assert.equal(s.socks, 3); assert.equal(s.later, 'да'); assert.equal(W.met(s, '1111'), 2); assert.equal(s.residents.length, 4); assert.equal(s.heroes.kisel, 0);
  },
  'две вкладки не затирают друг друга'() {
    const b = box(), one = W.open(b), two = W.open(b); one.change(s => W.earn(s, 10)); two.change(s => W.earn(s, 5)); assert.equal(one.reload().socks, 15);
  },
  'память полна или запрещена: игра идёт, счёт не пропадает'() {
    const b = box(); b.setItem = () => { throw Error('quota'); }; const db = W.open(b); db.change(s => W.earn(s, 7)); db.change(s => W.earn(s, 7)); assert.equal(db.s.socks, 14); assert(!db.saved); assert.equal(W.open(null).s.socks, 0);
  },
  'старая деревня переезжает: одни и те же виды, один раз, ключ цел'() {
    const go = () => { const b = box({ 'mohnatiki-vil': VIL }), db = W.open(b); return { b, db, c: db.settle() }; }, a = go(), b = go(); assert.deepEqual(a.c, b.c, 'виды не зависят от случая'); assert.equal(a.c.folk.length, 12); assert.equal(new Set(a.c.folk).size, 12); assert.equal(a.db.s.residents.length, 15); assert.equal(a.db.s.socks, 55);
    const was = a.b.m.get(W.KEY); assert.equal(a.db.settle(), null); assert.equal(W.open(a.b).settle(), null); assert.equal(a.b.m.get(W.KEY), was); assert.equal(a.b.m.get('mohnatiki-vil'), JSON.stringify(VIL));
  },
  'деревня: свежие числа из ключа важнее снимка, а без ключа хватит и снимка'() {
    const b = box({ 'mohnatiki-vil': { pop: 40, energy: 5 } }); W.open(b); b.m.set('mohnatiki-vil', JSON.stringify({ pop: 70, energy: 9 })); const c = W.open(b).settle(); assert.deepEqual([c.pop, c.folk.length, c.socks], [70, 3, 9]);
    const q = box({ 'mohnatiki-vil': { pop: 40, energy: 5 } }); W.open(q); q.m.delete('mohnatiki-vil'); assert.deepEqual([W.open(q).settle().folk.length, W.open(q).s.socks], [2, 5]);
  },
  'деревня: потолок, пустая, битая и мир, где все уже есть'() {
    const big = W.open(box({ 'mohnatiki-vil': { pop: 1e12, energy: 1e12 } })), c = big.settle(); assert.deepEqual([c.folk.length, big.s.socks], [W.VILLAGE.FOLK, W.VILLAGE.SOCKS]);
    const none = W.open(box()); assert.equal(none.settle(), null); assert.equal(none.s.residents.length, 3); assert.equal(none.s.socks, 0);
    const b = box({ 'mohnatiki-vil': '{ой' }), db = W.open(b); assert.equal(db.settle(), null); assert(!db.s.imported.crowd); b.m.set('mohnatiki-vil', JSON.stringify(VIL)); assert.equal(W.open(b).settle().folk.length, 12, 'починили и переехали');
    const full = W.open(box({ 'mohnatiki-vil': VIL })); full.change(s => { for (let i = 0; i < 81; i++) W.meet(s, i.toString(3).padStart(4, '0')); }); assert.deepEqual([full.settle().folk.length, full.s.socks], [0, 55]);
  },
  'деревня: две вкладки не зовут толпу дважды'() { const b = box({ 'mohnatiki-vil': VIL }), one = W.open(b), two = W.open(b); one.settle(); assert.equal(two.settle(), null); assert.equal(two.s.socks, 55); assert.equal(two.s.residents.length, 15); },
  'польза домов: битый город не ломает вопрос'() { const s = W.fresh(); for (const town of [null, 7, {}, { built: 3 }, { built: [null, 5, { b: 'нет' }] }]) { s.town = town; assert.equal(W.perk(s, 'box'), false); assert.deepEqual(W.perks(s, 'pohod'), []); } s.town = { built: [{ b: 'teapot' }, { b: 'boot' }] }; assert.deepEqual(W.perks(s, 'pohod').map(p => p.id), ['teapot']); },
  'правила: носки, встречи, счётчики за день'() {
    const s = W.fresh(); W.earn(s, 10); assert(!W.pay(s, 11)); assert(W.pay(s, 4)); assert.equal(s.socks, 6); assert(!W.pay(s, -5)); assert.equal(s.socks, 6);
    assert.equal(W.meet(s, [0, 0, 0, 0]), true); assert.equal(W.meet(s, '0000'), false); assert.equal(W.met(s, '0000'), 2); assert.equal(W.meet(s, [3, 0, 0, 0]), false);
    W.count(s, 'flights', 2, '2026-12-28'); W.count(s, 'flights', 1, '2026-12-28'); assert.equal(W.counted(s, 'flights', '2026-12-28'), 3); W.count(s, 'flights', 1, '2026-12-29'); assert.equal(W.counted(s, 'flights', '2026-12-29'), 1); assert.equal(W.counted(s, 'flights', '2026-12-28'), 0);
    assert.equal(W.today(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  },
};
require('../../hub/config.js').CFG.TIMES = [360, 28800]; // общие правила стройки на длинных сроках: настоящую таблицу проверяет hub/tools/test.js
Object.assign(tests, require('./bonus-test.js')); // бонусы за ролик
let bad = 0; for (const [name, fn] of Object.entries(tests)) try { fn(); console.log('ок  ' + name); } catch (e) { bad++; console.log('НЕТ ' + name + '\n' + e.stack); }
console.log(bad ? `Не прошло: ${bad}` : `Все ${Object.keys(tests).length} прошли`); process.exitCode = bad ? 1 : 0;
