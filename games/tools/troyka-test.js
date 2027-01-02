// Тройка носков: правила поля, дичь, куча и честность. Запускается вместе с остальными (node games/tools/test.js) или отдельно
const assert = require('assert'), fs = require('fs'), path = require('path'), T = require('../troyka/js/sim.js'), { troyka } = require('./bots.js'), { W, H, N, IRON, WASH, VAC, Field } = T;
const print = d => JSON.stringify([d.points, d.moves, d.over, d.h, d.guest, d.worn, d.bag, d.g.map(p => p && [p.id, p.k, p.sp, p.dir])]), at = (r, c) => r * W + c;
// Поле без единой тройки: соседи всегда разные. Куча ровная, высотой low
const flat = (low = 1, levels) => { const d = new Field(1, levels); d.lucky = -1; d.h = Array(W).fill(low); d.g = d.g.map((_, i) => d.lump(i) ? null : d.sock((T.col(i) + T.row(i) * 2) % 6)); assert.equal(d.groups().length, 0); return d; };
const wild = (d, i, sp, dir = 0) => { d.g[i] = { ...d.sock(-1), sp, dir }; }, play = (d, m) => { const e = d.play(...m); assert(e); return e; };
const game = (seed, n, levels) => { const d = new Field(seed, levels), r = T.rng(seed + 99); for (let i = 0; i < n && !d.over; i++) { const o = d.options(); d.play(...o[Math.floor(r() * o.length)]); } return d; };
// Всё ли в порядке: бельё внизу, носки над ним без дыр, номера не повторяются, троек нет, ход есть
function sound(d) {
  const ids = new Set(); d.g.forEach((p, i) => { assert.equal(!!p, !d.lump(i), 'дыра или носок в белье'); if (p) { assert(!ids.has(p.id)); ids.add(p.id); assert(p.sp ? p.k === -1 && p.sp <= VAC : p.k >= 0 && p.k < 6); } });
  assert.equal(d.groups().length, 0, 'осталась тройка'); assert(d.h.every(h => h >= 0 && h < H)); assert(d.hint(), 'хода нет'); assert(d.options().length > 0); assert.equal(d.fires.length, 0);
}
module.exports = {
  'тройка: одно зерно и одни ходы дают один итог, другое зерно другой'() {
    for (let s = 1; s < 8; s++) assert.equal(print(game(s, 40)), print(game(s, 40))); assert.notEqual(print(game(1, 9)), print(game(2, 9)));
    const d = game(3, 9), was = print(d), c = d.copy(5); for (let i = 0; i < 5; i++) c.play(...c.hint()); c.use(1); c.use(2); assert.equal(print(d), was, 'копия не трогает оригинал');
    assert(!/Math\.random|Date|performance|document|window/.test(fs.readFileSync(path.join(__dirname, '../troyka/js/sim.js'), 'utf8')), 'в правилах нет ни времени, ни экрана');
  },
  'тройка: после каждого хода поле целое, троек не осталось, ход есть'() {
    let n = 0, mixes = 0; for (let s = 1; s <= 120; s++) { const d = new Field(s, s % 2 ? [1, 1, 1] : [15, 15, 15]), r = T.rng(s); sound(d); while (!d.over && d.moves < 500) { if (d.moves === 12) d.use(s % 3); const o = d.options(); d.play(...o[Math.floor(r() * o.length)]); n++; if (!d.over) sound(d); } assert(d.over, 'вечная партия'); mixes += d.mixes; } assert(n > 1500 && mixes > 0, `${n} ${mixes}`);
  },
  'тройка: тупик сам перемешивается и ничего не стоит'() {
    let stuck = null; for (let s = 1; s < 4000 && !stuck; s++) { const d = new Field(s), r = T.rng(s); d.h = [6, 6, 6, 6, 6, 6, 6]; d.g = d.g.map((_, i) => d.lump(i) ? null : d.sock(Math.floor(r() * 6))); if (!d.groups().length && !d.hint()) stuck = d; } assert(stuck, 'тупик не нашёлся');
    const h = [...stuck.h], p = stuck.points, m = stuck.moves; stuck.ev = []; stuck.alive(); sound(stuck); assert.deepEqual([stuck.h, stuck.points, stuck.moves], [h, p, m]); assert(['mix', 'deal'].includes(stuck.ev[0].t));
  },
  'тройка: ошибочный обмен возвращается и ничего не стоит'() {
    let n = 0; for (let s = 1; s < 20; s++) { const d = game(s, 5), was = print(d); for (let i = 0; i < N; i++) for (const j of [i + 1, i + W]) { if (j >= N || !T.near(i, j) || !d.g[i] || !d.g[j] || d.fits(i, j)) continue; assert.deepEqual(d.play(i, j).map(e => e.t), ['back']); n++; } assert.equal(print(d), was); }
    assert(n > 300); const d = flat(); for (const m of [[0, 2], [0, 8], [W - 1, W], [-1, 0], [N, N], [3, 3], [at(6, 0), at(7, 0)]]) assert.equal(d.play(...m), null, m.join());
  },
  'тройка: из четырёх утюг, из уголка стирка, из пяти пылесос, и там, куда тянули'() {
    const make = (cells, hand) => { const d = flat(); d.g.forEach(p => { if (p && p.k === 0) p.k = 1; }); for (const i of cells) d.g[i].k = 0; d.hand = hand; const m = d.groups().find(m => m.k === 0); return [m.sp, m.dir, m.at]; };
    const line = (r, c, n, s) => Array.from({ length: n }, (_, q) => at(r, c) + q * s); assert.equal(make(line(3, 1, 3, 1))[0], 0); assert.deepEqual(make(line(3, 1, 4, 1), [at(3, 2), at(2, 2)]), [IRON, 0, at(3, 2)]); assert.deepEqual(make(line(1, 2, 4, W)).slice(0, 2), [IRON, 1]);
    assert.equal(make([...line(3, 1, 3, 1), ...line(4, 1, 2, W)])[0], WASH); assert.equal(make([...line(3, 1, 3, 1), at(2, 2), at(4, 2)])[0], WASH); assert.equal(make(line(3, 1, 5, 1))[0], VAC);
  },
  'тройка: дичь делает то, что обещает картинка'() {
    const first = (d, m) => play(d, m).find(e => e.t === 'boom'), ids = e => new Set(e.gone.map(x => x.i));
    let d = flat(2); wild(d, at(3, 3), IRON, 0); let g = ids(first(d, [at(3, 3), at(3, 3)])); for (let c = 0; c < W; c++) if (c !== 3) assert(g.has(at(3, c))); assert.equal(g.size, 6);
    d = flat(2); wild(d, at(3, 3), IRON, 1); let e = first(d, [at(3, 3), at(3, 3)]); assert.equal(e.h[3], 0, 'утюг вниз выжигает бельё');
    d = flat(3); wild(d, at(2, 3), WASH); e = first(d, [at(2, 3), at(2, 3)]); assert.deepEqual(e.h, Array(W).fill(2), 'стирка снимает верх кучи');
    d = flat(1); wild(d, at(3, 3), VAC); const k = d.g[at(3, 4)].k, all = d.g.flatMap((p, i) => p?.k === k ? [i] : []); e = first(d, [at(3, 3), at(3, 4)]); assert.equal(e.gone.filter(x => x.k === k).length, all.length); assert(e.gone.every(x => x.k === k));
  },
  'тройка: любые две дичи складываются, и вместе сильнее, чем врозь'() {
    const sum = (a, b, pair) => { let n = 0; for (let s = 1; s <= 40; s++) { const d = new Field(s); d.lucky = -1; d.h = Array(W).fill(3); d.deal(); wild(d, at(2, 2), a, s % 2); if (pair) wild(d, at(2, 3), b); const was = d.points; const ev = pair ? d.play(at(2, 2), at(2, 3)) : d.play(at(2, 2)); if (pair) { assert.equal(d.combos, 1); assert.deepEqual(ev.find(e => e.t === 'merge').combo, [Math.min(a, b), Math.max(a, b)]); } if (!d.over) sound(d); n += d.points - was; } return n / 40; };
    const one = [0, 1, 2, 3].map(a => a && sum(a)); for (const [a, b] of [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 2], [2, 3], [3, 2], [3, 3]]) { const v = sum(a, b, true); assert(v > Math.max(one[a], one[b]), `${a}+${b}: ${v} против ${one[a]} и ${one[b]}`); }
    const d = flat(3); wild(d, at(1, 1), VAC); wild(d, at(1, 2), VAC); assert.deepEqual(play(d, [at(1, 1), at(1, 2)]).find(e => e.t === 'boom').h, Array(W).fill(0), 'два пылесоса: пусто');
  },
  'тройка: куча растёт по ходам, заранее видно где, и чем дальше, тем быстрее'() {
    for (let s = 1; s < 30; s++) { const d = new Field(s), r = T.rng(s); while (!d.over) { const next = [...d.next], rate = d.rate, o = d.options(), e = d.play(...o[Math.floor(r() * o.length)]), g = e.find(e => e.t === 'grow'); const got = g ? g.list.map(x => x.c) : []; if (d.over) assert(got.every(c => next.includes(c))); else assert.deepEqual(got, next, 'вылезло не то, что обещано'); assert(d.rate > rate); if (d.over) assert(d.h.some(h => h >= H)); else assert(d.h.every(h => h < H)); } const was = print(d); assert.equal(d.play(0, 1), null); assert.equal(d.use(0), null); assert.equal(print(d), was); }
  },
  'тройка: у каждого героя один приём за партию, с уровнем сильнее'() {
    for (const lv of [1, 9]) { const q = T.gifts([lv, lv, lv]); let d = flat(3, [lv, lv, lv]); d.deal(); assert(d.use(0)); assert.equal(d.use(0), null); assert.deepEqual(d.next, []); for (let i = 0; i < q.glue; i++) assert(!play(d, d.hint()).some(e => e.t === 'grow'), 'жижа держит'); assert(play(d, d.hint()).some(e => e.t === 'grow'));
      d = flat(5, [lv, lv, lv]); const e = d.use(1); assert.equal(e[0].lumps.length, q.kick); assert.equal(d.use(1), null); sound(d); d = flat(3, [lv, lv, lv]); d.use(2); assert.equal(d.g.filter(p => p?.sp === IRON).length, q.irons); assert.equal(d.use(2), null); assert.equal(d.moves, 0); }
    const a = T.gifts([1, 1, 1]), b = T.gifts([9, 9, 9]); for (const k in a) assert(b[k] > a[k], k); const d = flat(0); assert.equal(d.use(1), null); assert(d.left[1], 'пинать нечего: приём цел');
    let help = 0, bare = 0; for (let s = 1; s <= 40; s++) { help += troyka({ seed: s }).moves; bare += troyka({ seed: s, help: false }).moves; } assert(help > bare * 1.08, `герои продлевают партию: ${help / bare}`);
  },
  'тройка: новые носки случайны, никто не подыгрывает'() {
    const n = Array(6).fill(0); for (let s = 1; s <= 80; s++) { const d = new Field(s), r = T.rng(s); while (!d.over) { const o = d.options(); for (const e of d.play(...o[Math.floor(r() * o.length)])) if (e.t === 'fall') for (const f of e.fresh) n[f.k]++; } } const all = n.reduce((a, b) => a + b); assert(all > 5000); for (const x of n) assert(Math.abs(x / all - 1 / 6) < .015, n.join());
  },
  'тройка: партия всегда кончается, ловкость окупается, молотить наугад невыгодно'() {
    const many = (o, n = 40) => Array.from({ length: n }, (_, i) => troyka({ seed: i + 1, ...o })), sum = (a, f) => a.reduce((n, x) => n + f(x), 0), rate = a => sum(a, x => x.socks) / sum(a, x => x.sec + 8), good = many({ smart: .85, pause: .9 }), weak = many({ smart: 0, pause: 2.2 }), mash = many({ smart: 0, pause: .2, help: false });
    for (const a of [good, weak, mash]) for (const x of a) { assert(x.over && x.moves < 200 && x.sec < 400); assert(x.socks > 0); } assert(sum(good, x => x.socks) > sum(weak, x => x.socks) * 1.5); assert(sum(mash, x => x.socks) < sum(good, x => x.socks) * .6, 'за миску наугад выходит мало'); assert(rate(mash) < rate(good) * 1.25, `${rate(mash)} и ${rate(good)}`);
    const t = weak.map(x => x.sec).sort((a, b) => a - b); assert(t[4] > 55 && t[20] > 60 && t[36] < 200, 'у новичка 1-3 минуты: ' + t.map(Math.round));
  },
  'тройка: найденный носок честный и редкий'() { const n = Array.from({ length: 400 }, (_, i) => new Field(i)).filter(d => d.lucky >= 0).length; assert(n > 70 && n < 130, n); for (let s = 1; s < 60; s++) { const d = game(s, 300); assert(d.found <= 1); assert.equal(d.found, d.lucky >= 0 && d.lumps >= d.lucky ? 1 : 0); } },
  'тройка: ход считается быстро'() { const d = [1, 2, 3, 4, 5, 6].map(s => new Field(s)); let worst = 0, n = 0, all = 0; for (const f of d) while (!f.over) { const t = process.hrtime.bigint(); f.play(...f.hint()); const ms = Number(process.hrtime.bigint() - t) / 1e6; worst = Math.max(worst, ms); all += ms; n++; } assert(all / n < 3, `${(all / n).toFixed(2)} мс на ход, худший ${worst.toFixed(1)}`); },
};
if (require.main === module) { let bad = 0; for (const [n, f] of Object.entries(module.exports)) try { f(); console.log('✓', n); } catch (e) { bad++; console.log('✗', n, '\n ', e.stack.split('\n').slice(0, 6).join('\n  ')); } process.exitCode = bad ? 1 : 0; }
