// Очередь новостей и картинка у каждой цели. Запускается из test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), N = require('../news.js'), Q = require('../quest.js');
const steps = (ready, said) => Object.fromEntries(N.ORDER.map(id => [id, () => ready.includes(id) && !!said.push(id)])), goal = (act, prize) => ({ act, prize });
module.exports = {
  'новости: за раз одна, важная раньше мелкой'() {
    for (const [ready, want] of [[['pals', 'wonder'], 'wonder'], [['notes', 'pals', 'goal'], 'goal'], [['found', 'tale', 'herald'], 'tale'], [['pals'], 'pals'], [[], null]]) { const said = []; assert.equal(N.run(steps(ready, said), null), want); assert.deepEqual(said, want ? [want] : []); }
    assert.equal(new Set(N.ORDER).size, N.ORDER.length); for (const id of N.IDLE) assert(N.ORDER.indexOf(id) > N.ORDER.indexOf('found'), id + ' раньше важного');
  },
  'новости: мелочи ждут, пока на полоске награда, дом, деталь, груз или отряд'() {
    for (const q of [goal({ do: 'build' }, { socks: 5 }), goal({ do: 'open' }), goal({ do: 'fit' }), goal({ do: 'haul' }), goal({ do: 'scout', st: 'back' })]) { const said = []; assert(N.urgent(q)); assert.equal(N.run(steps(N.IDLE, said), q), null); assert.deepEqual(said, []); assert.equal(N.run(steps(['tale', ...N.IDLE], said), q), 'tale'); }
    for (const q of [null, goal({ do: 'build' }), goal({ do: 'scout', st: 'idle' }), goal({ do: 'site' })]) { assert(!N.urgent(q)); assert.equal(N.run(steps(['pals'], []), q), 'pals'); }
    assert.equal(N.run(steps(['pals'], []), goal({ do: 'fly' })), null, 'дома болтают поверх «Взлетай!»'); assert.equal(N.run(steps(['pals', 'goal'], []), goal({ do: 'fly' })), 'goal');
  },
  'новости: дружба домов одной строкой, никто не потерян'() {
    const list = [{ t: 'pals', id: 1 }, { t: 'spat', id: 2 }, { t: 'pals', id: 3 }, { t: 'peace', id: 4 }, { t: 'peace', id: 5 }, { t: 'spat', id: 6 }], out = []; for (let e; e = N.pals(list);) out.push([e.t, e.ids]);
    assert.deepEqual(out, [['peace', [4]], ['peace', [5]], ['spat', [2, 6]], ['pals', [1, 3]]]); assert.equal(list.length, 0);
  },
  // На 2-м и 6-м островах полоска была пустой: у вида «more» не было картинки, и вид падал
  'цель: картинка есть у каждого вида дела'() {
    const src = fs.readFileSync(path.join(__dirname, '../quest-view.js'), 'utf8'), body = src.slice(src.indexOf('function pic('), src.indexOf('const sum =')), table = body.slice(body.indexOf('return { part:'), body.indexOf('}[kind]()')), has = new Set([...table.matchAll(/(\w+): (?:\(|c\.)/g)].map(m => m[1])); for (const k of ['home', 'haul', 'rubble', 'log', 'dawn', 'seam']) { assert(body.includes(`kind === '${k}'`)); has.add(k); }
    const rows = [...Q.FIRST, ...Q.AGAIN, ...Q.PEACE].flatMap(c => c.rows); assert(rows.length > 30 && has.size > 12); for (const r of rows) assert(has.has(r.act[0]), `${r.id}: нет картинки у «${r.act[0]}»`);
    for (let n = 1; n < 12; n++) { const r = Q.row('new' + n); if (r) assert(has.has(r.act[0]), 'new' + n + ': ' + r.act[0]); }
  },
};
