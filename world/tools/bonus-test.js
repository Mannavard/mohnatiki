// Бонусы за ролик: потолки, часы, одна партия один раз. Запускается внутри world/tools/test.js
const assert = require('assert'), W = require('../world.js'), B = require('../bonus.js'), P = require('../../games/purse.js'), T = require('../../hub/config.js'), R = require('../../hub/rules.js'), Y = require('../../hub/daily.js');
const box = (o = {}) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const D = i => W.today(new Date(2026, 5, 10 + i)), H = 36e5, T0 = new Date(2026, 5, 10, 9).getTime();
const paid = (db, id, socks = 10, date = D(0), what = 'flight') => db.change(s => { W.earn(s, socks); W.count(s, 'flights', 1, date); B.slip(s, what, id, socks, date); });
const get = (db, id, date = D(0), what = 'flight', give) => B.take(db, { what, id }, give, date);
// Сколько наград подряд можно вытянуть за дату
let n = 0; const drain = (db, date) => { let got = 0; for (const what of ['flight', 'round', 'again', 'site']) for (let i = 0; i < 9; i++) { const id = 'x' + n++; if (what !== 'site') db.change(s => B.slip(s, what, id, 1, date)); got += get(db, id, date, what, () => true).ok; } return got; };
module.exports = {
  'бонус: полёт удваивается ровно на столько, сколько заплатили'() {
    const db = W.open(box()); paid(db, 'a', 84); const o = B.offer(db.s, 'flight', 'a', D(0)); assert.deepEqual(o, { what: 'flight', id: 'a', left: B.CFG.EACH.flight, socks: 84 }); assert.equal(db.s.socks, 84); const r = get(db, 'a'); assert(r.ok); assert.equal(r.socks, 84); assert.equal(db.s.socks, 168); assert.equal(B.left(db.s, 'flight', D(0)), B.CFG.EACH.flight - 1);
    assert.equal(db.s.total.socks, undefined, 'записки бонусных носков не считают');
  },
  'бонус: второй раз ту же партию не удвоить: ни подряд, ни после перезагрузки, ни в соседней вкладке'() {
    const b = box(), one = W.open(b), two = W.open(b); paid(one, 'a', 50); two.reload(); const o1 = B.offer(one.s, 'flight', 'a', D(0)), o2 = B.offer(two.s, 'flight', 'a', D(0)); assert(o1 && o2, 'ролик идёт в обеих вкладках');
    assert(B.take(one, o1, null, D(0)).ok); assert.deepEqual(B.take(two, o2, null, D(0)), { ok: false, why: 'gone' }); assert(!B.take(one, o1, null, D(0)).ok); const three = W.open(b); assert.equal(B.offer(three.s, 'flight', 'a', D(0)), null); assert(!B.take(three, o1, null, D(0)).ok);
    assert.equal(three.s.socks, 100); assert.equal(B.left(three.s, 'flight', D(0)), B.CFG.EACH.flight - 1, 'лишние попытки не потрачены'); three.change(s => B.slip(s, 'flight', 'чужая', 0, D(0))); assert.equal(B.offer(three.s, 'flight', 'чужая', D(0)), null, 'нечего удваивать');
  },
  'бонус: закрыли посреди ролика: ничего не дали и ничего не потратили'() {
    const b = box(), db = W.open(b); paid(db, 'a', 50); const was = b.m.get(W.KEY); assert(B.offer(db.s, 'flight', 'a', D(0))); assert.equal(b.m.get(W.KEY), was, 'предложение ничего не пишет'); const again = W.open(b); assert.equal(again.s.socks, 50); assert.equal(B.left(again.s, '', D(0)), B.CFG.DAY);
  },
  'бонус: награда и отметка одной записью'() {
    const b = box(), db = W.open(b); paid(db, 'a', 50); let writes = 0; const set = b.setItem; b.setItem = (k, v) => { writes++; const w = JSON.parse(v); assert.equal(w.socks === 100, !w.bonus.slips.length && w.bonus.n.flight === 1); set(k, v); }; assert(get(db, 'a').ok); assert.equal(writes, 1);
  },
  'бонус: потолок на повод и на день, завтра новый'() {
    const db = W.open(box()); for (let i = 0; i < 5; i++) { paid(db, 'f' + i); assert.equal(get(db, 'f' + i).ok, i < B.CFG.EACH.flight); } assert.equal(B.offer(db.s, 'flight', 'f4', D(0)), null); assert.deepEqual(get(db, 'f4'), { ok: false, why: 'cap' });
    assert.equal(drain(db, D(0)), B.CFG.DAY - B.CFG.EACH.flight); assert.equal(B.left(db.s, '', D(0)), 0); assert.equal(drain(db, D(1)), B.CFG.DAY); assert.equal(drain(db, D(1)), 0);
  },
  'бонус: часы назад потолок не обновляют, сколько дней ни перебирай'() {
    const db = W.open(box()); assert.equal(drain(db, D(0)), B.CFG.DAY); for (let i = -9; i <= 0; i++) assert.equal(drain(db, D(i)), 0, String(i)); assert.equal(drain(db, D(1)), B.CFG.DAY, 'настоящее завтра обычное');
    const q = W.open(box()); q.change(s => B.see(s, D(0))); assert.equal(drain(q, D(-3)), B.CFG.DAY); for (const i of [-2, -1, 0]) assert.equal(drain(q, D(i)), 0, 'день уже видели, хотя бонусов в нём не брали');
  },
  'бонус: часы убежали на годы вперёд и вернулись: потолок оживает от игры, а не от перевода'() {
    const db = W.open(box()); assert.equal(drain(db, '2031-01-01'), B.CFG.DAY); assert.equal(drain(db, D(0)), 0); db.change(s => W.count(s, 'flights', B.CFG.REPLAY - 1, D(0))); assert.equal(drain(db, D(0)), 0); db.change(s => W.count(s, 'games', 1, D(0))); assert.equal(drain(db, D(0)), B.CFG.DAY); assert.equal(drain(db, D(1)), 0);
  },
  'порядок: герои, Будильня, зрители, потом ролик на весь итог; сундук ролик не трогает'() {
    const db = W.open(box()); db.change(s => { s.town.built = [{ b: 'clock', plot: 0, at: 1 }, { b: 'tv', plot: 1, at: 1 }]; P.shelf(db, 'orkestr').rounds = 2; }); assert.equal(P.toBell(db, 'orkestr'), 0);
    const own = 20 * P.BELL_MUL, fans = P.fans(db.s, own); assert.equal(fans, 3); const got = P.finish(db, 'orkestr', 'r', { socks: own + fans }); assert.equal(got.socks, 43); const o = B.offer(db.s, 'round', 'r'); assert.equal(o.socks, 43); assert(B.take(db, o).ok); assert.equal(db.s.socks, 86); assert.equal(db.s.total.socks, 43);
    assert.equal(P.finish(db, 'orkestr', 'r', { socks: 43 }), null); assert.equal(B.offer(db.s, 'round', 'r'), null, 'повторный итог квитанцию не возвращает');
    db.change(s => { Y.visit(s, T0, D(0), []); for (const q of s.daily.set) q.base = -1e9; const n = s.bonus.slips.length, r = Y.openChest(s); assert(r.socks > 0); assert.equal(s.bonus.slips.length, n, 'сундук, календарь и находки не удваиваются'); });
  },
  'стройка: бонус сдвигает её на обещанное, но не дальше конца'() {
    const db = W.open(box()), day = D(0); db.change(s => { s.town.built = [{ b: 'box', plot: 0, at: 1 }, { b: 'boot', plot: 1, at: 1 }]; s.socks = 1e4; assert(R.start(s, 2, 'jar', T0)); }); const push = now => B.take(db, { what: 'site', id: 'jar' }, s => R.hurry(s, 'jar', now, B.CFG.SITE), day);
    const was = R.look(db.s, T0).left, r = push(T0); assert(r.ok); assert.equal(r.extra.saved, B.CFG.SITE); assert(Math.abs(was - R.look(db.s, T0).left - B.CFG.SITE) < 2); const late = R.look(db.s, T0).left - H, now = T0 + late, end = push(now); assert(Math.abs(end.extra.saved - H) < 2, 'больше, чем осталось, не дарим'); assert.equal(push(now).ok, false); assert.equal(db.s.bonus.n.site, 2);
    const [e] = db.change(s => R.tick(s, now)); assert.equal(e.t, 'done'); assert.equal(db.s.town.built.at(-1).at, Math.round(now));
  },
  'стройка: дом достроился, пока шёл ролик: попытка цела'() { const db = W.open(box()); db.change(s => R.start(s, 0, 'box', T0)); const r = B.take(db, { what: 'site', id: 'box' }, s => R.hurry(s, 'box', T0 + H, B.CFG.SITE), D(0)); assert.deepEqual(r, { ok: false, why: 'gone' }); assert.equal(B.left(db.s, 'site', D(0)), 2); assert(db.s.town.site, 'праздник ещё впереди'); },
  'без роликов: предложений нет нигде, выключатель помнится'() { const b = box(), db = W.open(b); paid(db, 'a'); assert.equal(B.toggle(db), true); const s = W.open(b).s; for (const what in B.CFG.EACH) assert.equal(B.offer(s, what, 'a', D(0)), null); assert.equal(B.toggle(db), false); assert(B.offer(db.s, 'flight', 'a', D(0))); },
  'бонус: битая полка чинится, старые сохранения открываются'() {
    for (const bonus of [null, 7, [], { date: 'вчера', n: { flight: -5, чужое: 9, site: 'x' }, slips: [null, { what: 'нет', id: 'a' }, { what: 'flight', id: 3 }], base: 1e9, off: 'да' }]) { const db = W.open(box({ [W.KEY]: { ...W.fresh(), socks: 5, bonus } })); paid(db, 'a'); assert(get(db, 'a').ok); assert.equal(db.s.socks, 25); assert.deepEqual(db.s.bonus.n, { flight: 1 }); }
    const old = W.fresh(); delete old.bonus; const db = W.open(box({ [W.KEY]: old })); assert.equal(B.left(db.s, '', D(0)), B.CFG.DAY); assert.equal(db.s.v, W.VERSION);
  },
  'малышовая игра: ни роликов, ни носков, ни общего мира'() {
    const html = require('fs').readFileSync(require('path').join(__dirname, '../../zip-src/mohnatiki-project/dodiki-malysham.html'), 'utf8'); for (const w of [/носк/i, /реклам/i, /ролик/i, /магазин/i, /купи/i, /монет/i, /кошел/i, /mohnatiki-world/, /bonus/i, /localStorage/, /<script[^>]+src/, /https?:\/\/(?!www\.w3\.org)/]) assert(!w.test(html), String(w));
  },
};
