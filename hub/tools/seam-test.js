// Большая тайна: порядок, награда один раз, старые сохранения, слова. Запускается из test.js
const assert = require('assert'), W = require('../../world/world.js'), T = require('../config.js'), K = require('../ship.js'), S = require('../ship-config.js'), E = require('../seam.js'), L = require('../lines.js'), Q = require('../quest.js'), SAY = require('../say.js');
const IDS = E.LIST.map(e => e.id), city = (n, { homes = 6, parts = 2 } = {}) => { const s = W.fresh(); K.land(s, 1); s.ship.found = true; s.town.built = T.BUILDS.slice(0, homes).map((b, i) => ({ b: b.id, plot: i, at: 1 })); s.ship.parts = S.PARTS.slice(0, parts).map(p => ({ p: p.id, at: 1 })); const o = K.space(s); o.n = n; o.worlds = Array.from({ length: n - 1 }, (_, i) => ({ n: i + 1, name: 'x', folk: 1, socks: 0, builds: [] })); return s; };
module.exports = {
  'тайна: события строго по порядку, каждое ждёт своего острова'() {
    assert(E.LIST.every((e, i) => !i || e.from > E.LIST[i - 1].from)); const s = city(1); assert.equal(E.due(s), 'knot'); assert.equal(E.finish(s, 'edge'), null, 'через голову нельзя'); const was = s.socks; assert.deepEqual(E.finish(s, 'knot'), { id: 'knot', socks: 30, rare: 0 }); assert.equal(s.socks, was + 30); assert.equal(E.finish(s, 'knot'), null, 'вторая вкладка'); assert.equal(s.socks, was + 30); assert.equal(E.due(s), null, 'второе ждёт нового острова');
    assert.equal(E.due(city(1, { homes: 3 })), null); const lost = city(1, { homes: 4, parts: 0 }); lost.ship = { found: false, parts: [] }; assert.equal(E.due(lost), null, 'корабль ещё не нашли');
  },
  'тайна: старое сохранение догоняет по одному, пока город растёт'() {
    const s = city(5, { homes: 4, parts: 1 }); assert.equal(E.due(s), 'knot'); E.finish(s, 'knot'); assert.equal(E.due(s), null, 'два подряд не сыплются'); s.town.built.push({ b: T.BUILDS[5].id, plot: 5, at: 1 }); assert.equal(E.due(s), 'paper');
    const end = city(10, { homes: 8, parts: 5 }); end.space.end = { at: 1, seen: true }; const got = []; for (let id; id = E.due(end);) { got.push(id); E.finish(end, id); assert(got.length < 20); } assert.deepEqual(got, IDS, 'после концовки видно всё'); assert(E.turned(end));
  },
  'тайна: чужая команда стоит там, где её нашли, и дружба не забывается'() { const s = city(2); s.seam = { v: 1, done: { knot: 1 }, mark: 0 }; assert.equal(E.finish(s, 'paper').rare, 1); assert.deepEqual([E.here(s), E.crews(s), E.friends(s)], [['paper'], ['paper'], false]); K.space(s).worlds.push({ n: 2 }); assert.deepEqual([E.here(s), E.crews(s)], [[], ['paper']]); },
  'тайна: битая полка чинится, взгляд ничего не пишет'() { for (const bad of [null, 7, 'x', [], { done: 4 }, { done: { knot: 'да', дракон: 2 }, mark: 'много' }]) { const s = city(2); s.seam = bad; E.due(s); const was = JSON.stringify(s); E.due(s); E.list(s); E.here(s); E.turned(s); assert.equal(JSON.stringify(s), was); const q = E.shelf(s); assert.deepEqual(q.done, {}); assert.equal(q.mark, 0); } },
  'тайна: слова короткие, говорят известные лица, у каждого события есть цель и герой'() {
    const who = ['kisel', 'valenok', 'glaz', 'darner', 'paper', 'tin'], face = ['calm', 'warm', 'wow', 'firm', 'sly', 'sleepy'], ok = ([w, f, t]) => assert(who.includes(w) && face.includes(f) && t.length <= SAY.MAX && !/[—–*[]/.test(t), t); assert.deepEqual(Object.keys(E.SAY), IDS); for (const id of IDS) { const q = E.SAY[id]; for (const k of ['a', 'b', 'c']) (q[k] || []).forEach(ok); assert(q.name && q.cry && q.end && q.a.length && q.b.length, id); assert.equal(Q.row('seam' + id).who, E.of(id).who); assert(L.goals.some(r => r[0] === 'seam' + id), id); } Object.values(E.IDLE).flat().forEach(ok);
    assert(!/каш|суп|ужин/i.test(JSON.stringify([E.SAY, E.IDLE])));
  },
};
