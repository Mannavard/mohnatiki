// Чемодан: правила поля, кубики, выдача, герои и честность. Запускается вместе с остальными (node games/tools/test.js) или отдельно
const assert = require('assert'), fs = require('fs'), path = require('path'), C = require('../chemodan/js/sim.js'), { chemodan } = require('./bots.js'), { W, H, N, FORMS, SIZE, FIRST, LAST, Case } = C;
const at = (x, y) => y * W + x, K = id => C.THINGS.findIndex(q => q.id === id), print = d => JSON.stringify([d.points, d.moves, d.packed, d.known, d.over, d.g, d.tray, [...d.things.values()]]);
// Случайный ход: любая вещь на любое место. Не лезет ничего: зовём героя
const any = (d, r) => { const o = d.tray.flatMap((q, i) => q ? d.spots(q).map(([x, y]) => [i, x, y]) : []); if (!o.length) return d.use([0, 1, 2].find(w => d.can(w))); return d.place(...o[Math.floor(r() * o.length)]); };
const game = (seed, n = 1e4, levels) => { const d = new Case(seed, levels), r = C.rng(seed + 99); for (let i = 0; i < n && !d.over; i++) any(d, r); return d; };
const empty = levels => { const d = new Case(1, levels); d.lucky = -1; return d; };
const set = (d, k, x, y, pose = 0, cube = false) => { const id = ++d.id, p = { k, pose, id, sock: false, x, y, cube, cells: cube ? [at(x, y)] : d.cells({ k, pose }, x, y) }; for (const i of p.cells) { assert(!d.g[i]); d.g[i] = id; } d.things.set(id, p); return id; };
const hand = (d, k, pose = 0) => { d.tray = [{ k, pose, id: ++d.id, sock: false }, { k: 0, pose: 0, id: ++d.id, sock: false }, null]; };
// Поле и список вещей говорят одно и то же, полных рядов не осталось
function sound(d) {
  const seen = Array(N).fill(0); for (const p of d.things.values()) { assert.equal(p.cells.length, p.cube ? 1 : SIZE[p.k]); for (const i of p.cells) { assert(!seen[i], 'две вещи в одной клетке'); seen[i] = p.id; } } assert.deepEqual(d.g, seen);
  const l = d.full(); assert.equal(l.rows.length + l.cols.length, 0, 'полный ряд не утрамбовался'); assert(d.over || d.tray.some(Boolean)); assert.equal(d.over, d.stuck && ![0, 1, 2].some(w => d.can(w)), 'конец только когда не лезет ничего и звать некого');
}
module.exports = {
  'чемодан: одно зерно и одни ходы дают один итог, другое зерно другой'() {
    for (let s = 1; s < 8; s++) assert.equal(print(game(s)), print(game(s))); assert.notEqual(print(game(1, 9)), print(game(2, 9)));
    const d = game(3, 9), was = print(d), c = d.copy(); for (let i = 0; i < 20 && !c.over; i++) any(c, Math.random); assert.equal(print(d), was, 'копия не трогает оригинал');
    assert(!/Math\.random|Date|performance|document|window/.test(fs.readFileSync(path.join(__dirname, '../chemodan/js/sim.js'), 'utf8')), 'в правилах нет ни времени, ни экрана');
  },
  'чемодан: формы цельные, позы разные, вещей шестнадцать'() {
    assert.equal(C.THINGS.length, 16); const all = new Set(); FORMS.forEach((l, k) => l.forEach(f => { const s = f.cells.join('|'); assert(!all.has(s), C.THINGS[k].name + ': такая поза уже есть'); all.add(s); assert(f.w <= 5 && f.h <= 5); const go = [f.cells[0]], left = new Set(f.cells.slice(1).map(String)); for (const [x, y] of go) for (const q of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (left.delete(String(q))) go.push(q); assert.equal(left.size, 0, 'форма развалилась'); }));
  },
  'чемодан: после каждого хода поле целое, партия всегда кончается'() {
    let n = 0, calls = 0; for (let s = 1; s <= 150; s++) { const d = new Case(s, s % 2 ? [1, 1, 1] : [15, 15, 15]), r = C.rng(s); sound(d); while (!d.over && n < 1e5) { const e = any(d, r); assert(e, 'ход не нашёлся, а партия не кончилась'); if (e[0].t === 'hero') calls++; sound(d); n++; } assert(d.over, 'вечная партия'); assert.equal(d.place(0, 0, 0), null); assert.equal(d.use(0), null); } assert(n > 3000 && calls > 300, `${n} ${calls}`);
  },
  'чемодан: в занятое и за край нельзя, и это ничего не стоит'() {
    const d = game(5, 8), was = print(d); let n = 0; for (let i = 0; i < 3; i++) for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) if (!d.tray[i] || !d.fits(d.tray[i], x, y)) { assert.equal(d.place(i, x, y), null); n++; } assert(n > 50); assert.equal(print(d), was);
  },
  'чемодан: вещь ужимается целиком, кубики сгребает к краю'() {
    let d = empty(); set(d, K('pillow'), 2, 5); set(d, K('loaf'), 4, 6); hand(d, K('sausage')); let e = d.place(0, 0, 6).find(e => e.t === 'pack'); assert.deepEqual([e.rows, e.cols, e.steps.length], [[6], [], 1]); assert.equal(d.g[at(2, 5)], 0, 'верх подушки ужался вместе с низом'); assert.deepEqual([0, 1, 2].map(x => d.things.get(d.g[at(x, 6)]).cube), [true, true, true]); assert.equal(d.g.filter(Boolean).length, 3);
    d = empty(); set(d, K('giraffe'), 0, 0, 1); hand(d, K('sausage'), 1); e = d.place(0, 0, 5).find(e => e.t === 'pack'); assert.deepEqual(e.cols, [0]); assert(d.g[at(0, 6)] && d.g[at(0, 5)] && !d.g[at(0, 4)], 'из столбца вниз');
  },
  'чемодан: кубик в ряду лопается и ужимает соседей, дальше цепочкой'() {
    const d = empty(); set(d, K('giraffe'), 0, 6); set(d, 0, 5, 6, 0, true); set(d, 0, 5, 5, 0, true); set(d, 0, 5, 4, 0, true); const far = set(d, K('boot'), 5, 1); hand(d, 0); const e = d.place(0, 6, 6).find(e => e.t === 'pack');
    assert.deepEqual(e.steps.map(s => [s.squash.length, s.pop.length]), [[2, 1], [0, 1], [0, 1], [1, 0]]); assert(d.things.get(far).cube); assert.equal(d.things.size, 3); sound(d);
  },
  'чемодан: семь кубиков, сложившихся в новый ряд, лопаются сами'() {
    const d = empty(); for (let x = 0; x < 6; x++) set(d, 1, x, 5, 1); hand(d, 1, 1); const e = d.place(0, 6, 5).find(e => e.t === 'pack'); assert.deepEqual(e.steps.map(s => [s.squash.length, s.pop.length]), [[7, 0], [0, 7]]); assert(e.empty); sound(d);
  },
  'чемодан: сразу два ряда, серия и цепочка дороже'() {
    const one = (n, streak) => { const d = empty(); d.streak = streak; for (let y = 7 - n; y < 7; y++) { set(d, K('giraffe'), 0, y); set(d, 0, 5, y); } hand(d, n === 1 ? 0 : K('sausage'), n === 1 ? 0 : 1); const e = d.place(0, 6, 7 - n).find(e => e.t === 'pack'); assert.equal(e.n, n); return e.pts; };
    assert(one(2, 0) > one(1, 0) * 3); assert.equal(one(1, 1), one(1, 0) * 2); assert.equal(one(1, 9), one(1, 0) * C.HEAT, 'множитель с потолком');
    const d = empty(); d.streak = 2; for (let i = 0; i < C.HOT; i++) { assert(d.streak); hand(d, 0); d.place(0, i * 2, i); } assert.equal(d.streak, 0, 'серия остыла ровно через HOT вещей');
  },
  'чемодан: выдача не смотрит на поле, а безвыходную тройку перебирает для всех одинаково'() {
    for (let s = 1; s < 60; s++) { const a = new Case(s), b = new Case(s); set(b, K('pillow'), 0, 0); set(b, K('pillow'), 5, 5); a.ev = []; b.ev = []; a.deal(); b.deal(); const see = d => d.tray.map(q => [q.k, q.pose]); assert.deepEqual(see(a), see(b), 'лежит другое, а пришло то же'); }
    let none = 0, all = 0; for (let s = 1; s <= 80; s++) { const d = new Case(s), r = C.rng(s); while (!d.over) { const e = any(d, r); if (e.some(x => x.t === 'deal')) { all++; if (!d.tray.some(q => q && d.room(q))) none++; } } } assert(all > 400 && none / all < .05, `безвыходных ${none} из ${all}`);
    const n = Array(FIRST).fill(0), d = new Case(7); for (let i = 0; i < 3000; i++) { d.deal(); for (const q of d.tray) n[q.k]++; } assert(Math.min(...n) > 250, 'выпадает всё: ' + n.join()); assert.deepEqual(d.known, FIRST);
  },
  'чемодан: новая вещь приходит по счёту и заранее видна'() {
    let most = 0; for (let s = 1; s <= 60; s++) { const d = new Case(s), r = C.rng(s); while (!d.over) { const was = d.known, e = any(d, r), f = e.find(x => x.t === 'deal' && x.fresh >= 0); assert(d.known <= was + 1); if (f) { assert.equal(f.fresh, was); assert(f.tray.some(q => q.k === was), 'обещали и не дали'); } if (d.next) assert.equal(d.next.k, d.known); else assert.equal(d.known, LAST + 1); } most = Math.max(most, d.known); } assert(most > FIRST + 3); assert.equal(C.need(1), C.STEP.from);
  },
  'чемодан: у каждого героя один приём за партию, с уровнем сильнее'() {
    const a = C.gifts([1, 1, 1]), b = C.gifts([9, 9, 9]); for (const k in a) assert(b[k] > a[k], k);
    for (const lv of [1, 9]) { const q = C.gifts([lv, lv, lv]);
      let d = empty([lv, lv, lv]); set(d, K('giraffe'), 0, 6); let e = d.use(0); assert(e[1].goo.length <= q.holes && e[1].rows.includes(6)); assert.equal(d.use(0), null); sound(d);
      d = empty([lv, lv, lv]); for (let i = 0; i < 6; i++) set(d, 1, (i % 3) * 2, i); set(d, K('pillow'), 0, 5); e = d.use(1); assert.equal(e[1].gone.length, Math.min(7, q.kick)); assert.equal(e[1].gone[0].k, K('pillow'), 'сначала большие'); assert.equal(d.use(1), null);
      d = empty([lv, lv, lv]); hand(d, K('pillow')); d.use(2); assert(d.tray.every(q => q && SIZE[q.k] <= 2)); assert.equal(d.use(2), null); for (let i = 0; i < q.small - 3; i++) { if (!i) d.deal(); assert(SIZE[d.tray[i].k] <= 2); } }
    const d = empty(); assert.equal(d.use(0), null); assert.equal(d.use(1), null); assert(d.left[0] && d.left[1], 'лить и пинать нечего: приём цел');
    let help = 0, bare = 0; for (let s = 1; s <= 30; s++) { help += game(s).moves; const b = new Case(s), r = C.rng(s + 99); b.left = [false, false, false]; while (!b.over) any(b, r); bare += b.moves; } assert(help > bare * 1.2, `герои продлевают партию: ${help / bare}`);
  },
  'чемодан: не лезет ничего, а герой есть: партия ждёт, часов нет'() {
    let n = 0; for (let s = 1; s <= 60; s++) { const d = new Case(s), r = C.rng(s); while (!d.over) { const e = any(d, r); if (e.some(x => x.t === 'stuck')) { n++; assert(d.stuck && !d.over); assert([0, 1, 2].some(w => d.can(w))); } } assert.equal(d.ev.at(-1).t, 'end'); } assert(n > 60, n);
  },
  'чемодан: ловкость окупается, молотить наугад невыгодно'() {
    const many = (o, n = 30) => Array.from({ length: n }, (_, i) => chemodan({ seed: i + 1, ...o })), sum = (a, f) => a.reduce((n, x) => n + f(x), 0), rate = a => sum(a, x => x.socks) / sum(a, x => x.sec + 8), good = many({ smart: .85, pause: .9 }), weak = many({ smart: 0, pause: 2.2 }), mash = many({ smart: 0, pause: .2, help: false });
    for (const a of [good, weak, mash]) for (const x of a) assert(x.over && x.socks > 0); assert(sum(good, x => x.socks) > sum(weak, x => x.socks) * 1.5); assert(sum(mash, x => x.socks) < sum(good, x => x.socks) * .6, 'за миску наугад выходит мало'); assert(rate(mash) < rate(good) * 1.25, `${rate(mash)} и ${rate(good)}`);
    const t = weak.map(x => x.sec).sort((a, b) => a - b); assert(t[3] > 50 && t[15] > 60 && t[26] < 220, 'у новичка 1-3 минуты: ' + t.map(Math.round));
  },
  'чемодан: найденный носок честный и редкий'() { const n = Array.from({ length: 400 }, (_, i) => new Case(i)).filter(d => d.lucky >= 0).length; assert(n > 70 && n < 130, n); let got = 0; for (let s = 1; s <= 150; s++) { const d = game(s); assert(d.found <= (d.lucky >= 0 ? 1 : 0)); got += d.found; } assert(got > 3, 'носок не достать'); },
  'чемодан: ход считается быстро'() { let all = 0, n = 0; for (let s = 1; s <= 6; s++) { const d = new Case(s); while (!d.over) { const t = process.hrtime.bigint(), h = d.hint(); if (h) d.place(h.slot, h.x, h.y); else d.use([0, 1, 2].find(w => d.can(w))); all += Number(process.hrtime.bigint() - t) / 1e6; n++; } } assert(all / n < 3, `${(all / n).toFixed(2)} мс на ход`); },
};
if (require.main === module) { let bad = 0; for (const [n, f] of Object.entries(module.exports)) try { f(); console.log('✓', n); } catch (e) { bad++; console.log('✗', n, '\n ', e.stack.split('\n').slice(0, 6).join('\n  ')); } process.exitCode = bad ? 1 : 0; }
