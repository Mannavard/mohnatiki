// Катышки: физика и слипание. Запускается вместе с остальными (node games/tools/test.js) или отдельно
const assert = require('assert'), fs = require('fs'), path = require('path'), K = require('../katyshki/js/sim.js'), { katyshki } = require('./bots.js'), { Drum, DT, W, H, KINDS, LAST, CORNER, HOLD } = K;
const run = (d, sec, each) => { for (let i = 0; i < sec / DT && !d.over; i++) { d.step(); each?.(d); } return d; }, empty = (levels, seed = 1) => { const d = new Drum(seed, levels); d.lucky = -1; return d; }, put = (d, k, x, y, o) => { const b = d.body(k, x, y, { met: true, ...o }); d.list.push(b); return b; };
const inside = b => b.x >= b.r - 1e-6 && b.x <= W - b.r + 1e-6 && b.y <= H - b.r + 1e-6 && Number.isFinite(b.vx + b.vy + b.a) && (b.r >= CORNER || b.y <= H - CORNER || b.x >= CORNER && b.x <= W - CORNER || Math.hypot(b.x - (b.x < CORNER ? CORNER : W - CORNER), b.y - H + CORNER) <= CORNER - b.r + 1e-6);
const game = (seed, n, x, levels) => { const d = new Drum(seed, levels); for (let i = 0; i < n && !d.over; i++) { while (!d.can && !d.over) d.step(); d.drop(x(i)); } return run(d, 1); };
const print = d => JSON.stringify([d.points, d.n, d.over, d.now, d.next, d.list.map(b => [b.k, b.x, b.y, b.a, b.vx, b.vy])]);
module.exports = {
  'катышки: одно зерно и одни броски дают один итог, другое зерно другой'() {
    const xs = i => i * 37 % 100, a = game(5, 60, xs); assert.equal(print(a), print(game(5, 60, xs))); assert.notEqual(print(a), print(game(6, 60, xs)));
    const c = a.copy(), was = print(a); run(c, 2); assert.equal(print(a), was, 'копия не трогает оригинал'); run(a, 2); assert.equal(print(a), print(c)); const t = fs.readFileSync(path.join(__dirname, '../katyshki/js/sim.js'), 'utf8'); assert(!/Math\.(random|sin|cos|tan|atan2|pow|exp|log|hypot)|Date|performance|document|window/.test(t), 'в физике только то, что одинаково везде');
  },
  'катышки: ступени растут, а пара после слипания всегда занимает меньше места'() {
    assert.equal(KINDS.length, 11); for (let k = 1; k <= LAST; k++) { const a = KINDS[k - 1].r, b = KINDS[k].r; assert(b > a * 1.15 && b * b < a * a * 2, KINDS[k].id); } assert(KINDS[LAST].r * 2 < W && KINDS[LAST].r * 2 > W * .8, 'Мохнатище еле влезает'); for (const f of ['id', 'name']) assert.equal(new Set(KINDS.map(k => k[f])).size, 11);
  },
  'катышки: одинаковые слипаются, разные нет'() {
    for (let k = 0; k < LAST - 1; k++) { const d = empty(); put(d, k, 50 - KINDS[k].r * .9, 70); put(d, k, 50 + KINDS[k].r * .9, 70); run(d, .3); assert.deepEqual(d.list.map(b => b.k), [k + 1]); assert.equal(d.points, K.worth(k + 1)); assert.equal(d.merges, 1); }
    const d = empty(); put(d, 1, 46, 100); put(d, 2, 58, 100); run(d, 2); assert.equal(d.list.length, 2); assert.equal(d.points, 0);
    const far = empty(); put(far, 0, 30, 117); put(far, 0, 70, 117); run(far, 1); assert.equal(far.list.length, 2, 'не коснулись');
    const three = empty(); put(three, 3, 40, 100); put(three, 3, 50, 90); put(three, 3, 60, 100); run(three, .05); assert.equal(three.list.length, 2, 'втроём: слиплись двое');
    const top = empty(); put(top, LAST, 50, 70); put(top, LAST, 50, 60); run(top, .1); assert.equal(top.list.length, 0, 'два Мохнатища лопнули'); assert(top.ev.some(e => e.t === 'burst')); assert(!top.over);
  },
  'катышки: цепочка идёт по звеньям, каждое дороже и слышно отдельно'() {
    const d = empty(); let y = H; const at = {}; for (const k of [4, 3, 2, 1, 0]) { y -= KINDS[k].r; put(d, k, 50, y); y -= KINDS[k].r; } put(d, 0, 50, y - KINDS[0].r); const when = []; run(d, 4, d => { for (const e of d.ev.splice(0)) if (e.t === 'merge') when.push([e.gen, e.pts, d.t]); });
    assert.deepEqual(when.map(w => w[0]), [1, 2, 3, 4, 5]); assert.deepEqual(d.list.map(b => b.k), [5]); when.forEach((w, i) => { assert.equal(w[1], Math.round(K.worth(i + 1) * K.links(i + 1))); if (i) assert(w[2] - when[i - 1][2] > .1, 'звенья сливаются в одно'); }); assert.equal(d.top, 5);
    const slow = empty(); put(slow, 0, 46, 110); put(slow, 0, 54, 110); run(slow, 3); put(slow, 1, slow.list[0].x, 90); run(slow, 2); assert.equal(slow.top, 1, 'поздний сосед это не цепочка');
  },
  'катышки: никто не проходит сквозь стенки, дно и друг друга'() {
    for (let s = 1; s <= 12; s++) { const r = K.rng(s), d = new Drum(s, [15, 15, 15]); let deep = 0; for (let i = 0; i < 90 && !d.over; i++) { while (!d.can && !d.over) { d.step(); for (const b of d.list) assert(inside(b), `${s}: ${b.k} ${b.x} ${b.y}`); } d.drop(r() < .3 ? -50 : r() < .5 ? 500 : r() * 100); if (i === 30 || i === 50) d.use(1); }
      run(d, 1.5); if (!d.over) for (const a of d.list) for (const b of d.list) if (a.id < b.id && a.grow === 1 && b.grow === 1) deep = Math.max(deep, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y)); assert(deep < 1.2, `${s}: влезли друг в друга на ${deep}`); }
    const d = empty(); put(d, 0, 50, 0, { vx: 9e5, vy: 9e5 }); run(d, 3, d => d.list.forEach(b => assert(inside(b)))); const e = empty(); assert.equal(e.drop(NaN), null); assert(e.drop(-1e9)); run(e, 2); assert(inside(e.list[0]));
  },
  'катышки: куча успокаивается и не дрожит'() {
    let calm = 0; for (let s = 1; s <= 14; s++) { const d = game(s, 34, i => i * 61 % 100); run(d, 6); if (d.over) continue; const was = d.list.map(b => [b, b.x, b.y, b.a]); let most = 0; run(d, 1, d => d.list.forEach(b => { most = Math.max(most, Math.hypot(b.vx, b.vy)); })); if (most < .5 && was.every(([b, x, y]) => Math.hypot(b.x - x, b.y - y) < .02)) calm++; } assert(calm >= 11, 'стоят спокойно ' + calm + ' из 14');
  },
  'катышки: черта честная. Пролететь можно, торчать нельзя, спрятаться можно'() {
    const d = empty(); d.drop(50); run(d, 2); assert(!d.over && d.danger === 0, 'бросок через черту не страшен');
    const tall = () => { const d = empty(); put(d, LAST, 50, H - 42); put(d, 7, 50, H - 84 - 21.4); return d; }, a = tall(); let t = 0; run(a, 8, d => { if (d.danger > 0) t += DT; }); assert(a.over, 'торчал и чихнул'); assert(t > HOLD - .05 && t < HOLD + .05, t); assert.equal(a.ev.filter(e => e.t === 'end').length, 1); const was = print(a); a.step(); assert.equal(print(a), was); assert.equal(a.drop(50), null); assert(!a.use(1));
    const b = tall(); while (b.danger < .9) b.step(); b.list = b.list.slice(0, 1); run(b, 2); assert(!b.over && b.danger === 0, 'в последний миг успел'); // спасение настоящее: рано не заканчиваем
  },
  'катышки: сыпать без остановки нельзя'() { const d = empty(); let n = 0, last = -9; run(d, 12, d => { if (d.can && d.drop(n * 29 % 100)) { assert(d.t - last > .6); last = d.t; n++; } }); assert(n > 9 && n <= 19, n); },
  'катышки: у каждого героя один приём за партию, с уровнем сильнее'() {
    let d = empty(); assert(!d.use(1) && !d.use(2) && d.left.every(Boolean), 'пустому барабану пинок не нужен, приём цел'); put(d, 5, 50, 100); d.now = 1; assert(d.use(0)); assert(!d.use(0)); d.drop(50); run(d, 2); assert.deepEqual(d.list.map(b => b.k), [6], 'каша тянет большего на ступень вверх');
    const goo = lv => { const d = empty([lv, 1, 1]); [5, 3, 0, 4, 2].forEach((k, i) => put(d, k, [18, 41, 55, 72, 92][i], 100)); run(d, 1); d.now = 1; d.use(0); d.drop(41); run(d, 4); return d.list.length; }; assert(goo(9) < goo(1), 'взрослая каша клеит дальше'); assert.deepEqual([1, 5, 9, 40].map(l => K.gifts([l, 1, 1]).glue), [2, 3, 4, 5]);
    const jump = lv => { const d = empty([1, lv, 1]); put(d, 4, 50, H - KINDS[4].r); run(d, .5); d.use(1); let y = H; run(d, 1, d => { y = Math.min(y, d.list[0].y); }); assert(inside(d.list[0])); return H - y; }; assert(jump(1) > 20 && jump(9) > jump(1));
    d = empty(); [0, 1, 2, 2, 0, 1, 2, 5].forEach((k, i) => put(d, k, 6 + i * 12, 60)); assert(d.use(2)); assert.deepEqual(d.list.map(b => b.k), [5]); assert(K.gifts([1, 1, 9]).gulp > K.gifts([1, 1, 1]).gulp); d = empty(); put(d, 6, 50, 90); assert(!d.use(2) && d.left[2], 'мелочи нет: приём цел');
    let help = 0, bare = 0; for (let s = 1; s <= 14; s++) { help += katyshki({ seed: s }).sec; bare += katyshki({ seed: s, help: false }).sec; } assert(help > bare * 1.08, `герои продлевают партию: ${help / bare}`);
  },
  'катышки: партия всегда кончается, ловкость окупается, выгодных хитростей нет'() {
    const many = (o, n = 14) => Array.from({ length: n }, (_, i) => katyshki({ seed: i + 1, levels: [1, 1, 1], ...o })), sum = (a, f) => a.reduce((n, x) => n + f(x), 0), rate = a => sum(a, x => x.socks) / sum(a, x => x.sec + 8);
    const good = many({ smart: 1, aim: 1, pause: .5 }, 42), weak = many({ smart: .2, aim: 6, pause: 1.1 }, 42) /* на 14 партиях разница тонет в случае */, mash = [0, 20, 50].map(wall => many({ smart: 0, pause: 0, aim: 0, wall, help: false })); for (const a of [good, weak, ...mash]) for (const x of a) { assert(x.over && x.sec < 400, 'вечная партия'); assert(x.most < 80); assert(x.socks > 0); }
    assert(sum(good, x => x.socks) > sum(weak, x => x.socks) * 1.25); for (const a of mash) { assert(sum(a, x => x.socks) / a.length < sum(good, x => x.socks) / good.length); assert(rate(a) < rate(good) * 1.15, `${rate(a)} и ${rate(good)}`); } const t = weak.map(x => x.sec).sort((a, b) => a - b); assert(t[3] > 50 && t[21] > 60 && t[38] < 180, 'у новичка 1-3 минуты: ' + t.map(Math.round));
  },
  'катышки: комок, летящий вдоль стенки, черту не пугает'() { for (const x of [0, W]) for (const k of [0, 1, 2, 3, 4]) { const d = empty(); d.now = k; const b = d.drop(x); run(d, .6, () => { if (b.y - b.r < H * .5) { assert(!b.met, 'стенка не держит'); assert.equal(d.fill, 0); } }); run(d, 1); assert(b.met); } },
  'катышки: найденный носок честный и редкий'() { const n = Array.from({ length: 400 }, (_, i) => new Drum(i)).filter(d => d.lucky >= 0).length; assert(n > 70 && n < 130, n); const d = empty(); put(d, 1, 46, 110, { sock: true }); put(d, 1, 54, 110); const was = K.total(d).socks; run(d, .5); assert.equal(d.found, 1); assert(K.total(d).socks >= was + K.PAY.find); run(d, 2); assert.equal(d.found, 1); },
  'катышки: полный барабан считается быстро'() { const d = empty(); for (let i = 0; i < 70; i++) put(d, i % 2, 6 + i % 9 * 11, 118 - Math.floor(i / 9) * 13); const t = process.hrtime.bigint(); for (let i = 0; i < 240; i++) d.step(); const ms = Number(process.hrtime.bigint() - t) / 1e6 / 120; assert(ms < 4, `${ms.toFixed(2)} мс на кадр`); },
};
if (require.main === module) { let bad = 0; for (const [n, f] of Object.entries(module.exports)) try { f(); console.log('✓', n); } catch (e) { bad++; console.log('✗', n, '\n ', e.stack.split('\n').slice(0, 4).join('\n  ')); } process.exitCode = bad ? 1 : 0; }
