// node hub/tools/fog-test.js: как открываются земли (дома и самовар) и что видно в тумане
const assert = require('assert'), T = require('../config.js'), I = require('../isles.js'), R = require('../rules.js'), F = require('../fog.js'), V = require('../samovar.js'), N = require('../next.js'), Q = require('../quest.js'), W = require('../../world/world.js'), K = require('../ship.js'), M = require('../monster-config.js'), SL = require('../slick-config.js');
const T0 = Date.UTC(2027, 0, 2), town = (n, lv = 1, more = {}) => { const s = W.fresh(); s.samovar = { lv }; s.town = { built: T.BUILDS.slice(0, n).map((b, i) => ({ b: b.id, plot: i, at: 1 })), site: null, folk: 3, ...more }; return s; }, folk = (s, n) => { for (let i = 0; s.residents.length < n + 3; i++) W.meet(s, i.toString(3).padStart(4, '0')); return s; };
const state = (s, more = {}) => ({ lv: V.level(s), open: I.look(R.shelf(s)).open, homes: s.town.built.map(x => x.plot), spot: F.spot(R.free(s))?.id ?? null, nose: true, ...more }), seen = (q, x, y) => F.depth(F.holes(q), x, y) < 1;
const tests = {
  'новичок видит только поляну у костра: самовар, диван, место для дома, дальше туман'() {
    const s = W.fresh(), q = state(s); assert.deepEqual(q.open, ['mid']); for (const p of [T.FIRE, T.HEARTH.samovar, T.HEARTH.sofa, T.NOSE, T.PLOTS[q.spot]]) assert(seen(q, p.x, p.y), JSON.stringify(p)); for (const l of T.LANDS.slice(1)) assert(!seen(q, l.x, l.y), l.id); assert(!seen(q, T.PLOTS[0].x, T.PLOTS[0].y)); assert(!seen(q, T.WRECK.x, T.WRECK.y)); assert(!F.clear(q));
  },
  'самовар греет, и просвет только растёт'() { let was = 0; for (let lv = 1; lv <= 10; lv++) { const q = state(town(0, lv)), c = F.holes(q).find(h => h.id === 'camp'); assert(c.rx >= was); was = c.rx; } for (const p of T.PLOTS.filter(p => p.land === 'mid')) assert(seen(state(town(0, 4)), p.x, p.y)); },
  'земля открывается, когда хватает и домов, и тепла'() {
    for (let i = 1; i < T.LANDS.length; i++) { const l = T.LANDS[i], lands = i; assert.equal(R.landOpen(town(l.open, l.heat - 1, { lands }), l.id), false, l.id + ' холодно'); assert.equal(R.landOpen(town(l.open - 1, l.heat, { lands }), l.id), false, l.id + ' мало домов'); const s = town(l.open, l.heat, { lands }); assert(R.landOpen(s, l.id)); R.shelf(s); assert.equal(s.town.lands, i + 1); assert(seen(state(s), l.x, l.y)); }
    assert.equal(R.lands(town(0, 10)), 1, 'новый остров с горячим самоваром начинается с поляны');
  },
  'открытое назад не закрывается: запись, перезагрузка, холодный самовар'() { const s = town(2, 4, { lands: 1 }); R.shelf(s); const q = JSON.parse(JSON.stringify(s)); q.samovar.lv = 1; R.shelf(q); assert.equal(R.lands(q), 2); assert(I.look(q.town).open.includes('west')); },
  'старое сохранение без записи: что было открыто, открыто'() { for (let n = 1; n <= 10; n++) { const s = town(n, 1); R.shelf(s); assert.deepEqual(T.LANDS.filter(l => R.landOpen(s, l.id)).map(l => l.id), T.LANDS.filter(l => l.open <= n).map(l => l.id), 'домов ' + n); assert.equal(s.town.lands, T.LANDS.filter(l => l.open <= n).length); } },
  'битая запись чинится, а земля под домом открыта всегда'() { for (const lands of [-4, 99, 'x', NaN, null, {}, 1.7]) { const s = town(3, 1, { lands }); R.shelf(s); assert(Number.isInteger(s.town.lands) && s.town.lands >= 1 && s.town.lands <= 5, String(lands)); } const s = town(1, 1, { lands: 1 }); s.town.built[0].plot = 5; R.shelf(s); assert(R.landOpen(s, 'east')); assert(seen(state(s), T.PLOTS[5].x, T.PLOTS[5].y)); },
  'новая игра до десятого дома: место есть всегда, а когда нет, его открывает самовар'() {
    const s = folk(W.fresh(), 30); K.land(s, T0); s.socks = 1e7; let now = T0, waits = 0; const lands = [1];
    for (let i = 0; i < 500 && R.built(s) < 10; i++) {
      const w = R.waiting(s)[0]; if (w) { R.open(s, w.b); continue; } if (R.shelf(s).site) { now += 864e5; R.tick(s, now); V.tick(s, now); continue; }
      const b = N.house(s), p = F.spot(R.free(s)); if (b && p) { assert(R.start(s, p.id, b.id, now), R.why(s, p.id, b.id)); continue; }
      waits++; V.tick(s, now); const busy = V.look(s, now).up; if (!busy) { assert.equal(V.why(s), null, 'самовар просит невозможного: ' + V.why(s)); assert.equal(N.step(s).do, 'samovar'); assert(V.start(s, now)); } now += 9 * 36e5; V.tick(s, now); if (R.lands(s) !== lands.at(-1)) lands.push(R.lands(s));
    }
    assert.equal(R.built(s), 10); assert(waits > 0); assert.deepEqual(lands, [1, 2, 3, 4, 5]);
  },
  'строить негде: цель ведёт к самовару, а не к дому без места'() { const s = folk(town(3, 2, { lands: 1 }), 9); K.land(s, T0); s.ship.asleep = []; Q.land(s); s.socks = 1e5; assert.equal(R.free(s).length, 0); assert.equal(N.step(s).do, 'samovar'); for (const c of ['camp', 'settle', 'find']) s.quest.ch[c] = 1; const q = Q.look(s, T0); assert.notEqual(q.act.do, 'build'); s.samovar.up = { need: 1e6, done: 0, last: T0, owed: 0 }; assert.notEqual(N.step(s).do, 'build'); assert.notEqual(Q.look(s, T0).act.do, 'build'); },
  'самовар никогда не просит домов больше, чем есть мест'() { for (let lv = 2; lv <= 10; lv++) { const open = T.LANDS.filter(l => l.heat < lv).map(l => l.id), room = T.PLOTS.filter(p => open.includes(p.land)).length; assert(V.ROWS[lv][3] <= room, 'уровень ' + lv); } },
  'каждый, кого можно нажать, виден сквозь туман'() { const q = state(town(3, 4), { ship: true, beast: true, mobs: M.LIST.filter(m => m.x).map(m => m.id), slick: [SL.AT.x, SL.AT.y] }); for (const p of [T.WRECK, M.LAIR, { x: M.CAMP.x + 200, y: M.CAMP.y }, ...M.LIST.filter(m => m.x), SL.AT]) assert(seen(q, p.x, p.y), JSON.stringify(p)); for (const [x, y] of T.WAY) assert(seen(q, x, y), 'дорога от корабля ' + x); },
  'огоньки светят у самой кромки'() { const list = F.holes(state(W.fresh())); for (let a = 0; a < 6.3; a += .3) { const d = F.depth(list, ...F.edge(list, a)); assert(d > 1 && d < 1.35, a + ' ' + d); } },
  'десять домов и тепло: тумана больше нет'() { assert(F.clear(state(town(10, 10)))); assert(!F.clear(state(town(7, 8)))); },
};
let bad = 0; for (const [n, f] of Object.entries(tests)) try { f(); console.log('ок   ' + n); } catch (e) { bad++; console.log('СБОЙ ' + n + '\n     ' + e.message); } process.exit(bad ? 1 : 0);
