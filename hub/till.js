// Дома сами копят носки: сушат их в корзине у двери, и пока игра закрыта, тоже. Ни DOM, ни картинок, время приходит снаружи.
// Лежит в мире: s.till = { got: { boot: 3.4 }, last, owed }. Меняется только внутри db.change(). Числа: TILL в config.js. Открывается со второго дома (unlock.js). Диван, который летает сам (улучшение 'sofa' из ship.js), лежит тут же под именем sofa: копит как дом, только больше.
// got: сколько лежит у каждого открытого дома, дробное. Потолок: столько, сколько дом наберёт за TILL.HOURS. Часы те же, что у стройки: назад ничего не дарят.
const Till = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), U = typeof Unlock !== 'undefined' ? Unlock : require('./unlock.js');
  const beasts = () => typeof Monster !== 'undefined' ? Monster : require('./monster.js'); // спрашиваем, когда собирают: monster.js грузится позже
  const warm = (typeof Samovar !== 'undefined' ? Samovar : require('./samovar.js')).warm; // чем горячее самовар, тем быстрее сохнет
  const { HOURS, FIRST, RATE } = T.TILL, HOUR = 36e5, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0, on = s => U.open(s, 'till');
  const self = s => Array.isArray(s.space?.feats) && s.space.feats.includes('sofa') && U.open(s, 'divan'), each = (s, b) => RATE[b] * (b === 'sofa' ? 1 : W.rule(s, 'till') * warm(s)); // each: носков в час, у острова свои порядки
  const homes = s => [...(isObj(s.town) && Array.isArray(s.town.built) ? s.town.built : []).filter(x => isObj(x) && x.wait !== true && x.b !== 'sofa' && RATE[x.b] > 0), ...(self(s) ? [{ b: 'sofa', plot: -1 }] : [])], rate = s => homes(s).reduce((n, x) => n + each(s, x.b), 0); // носков в час со всего города
  function shelf(s) { const q = s.till = isObj(s.till) ? s.till : {}, old = isObj(q.got) ? q.got : Object.fromEntries(homes(s).map(x => [x.b, each(s, x.b) * FIRST])); q.got = {}; for (const x of homes(s)) q.got[x.b] = Math.min(num(old[x.b]), each(s, x.b) * HOURS); q.last = Number.isFinite(q.last) ? q.last : null; q.owed = num(q.owed); return q; }
  function dry(s, now, live) { const q = shelf(s), { add, owed } = W.clock(q, now, live), got = {}; for (const b in q.got) got[b] = Math.min(each(s, b) * HOURS, q.got[b] + each(s, b) * add / HOUR); return { got, owed }; }
  function tick(s, now, live = 0) { if (!on(s)) return; const r = dry(s, now, live); Object.assign(s.till, r, { last: now }); }
  // Для экрана: { sum, rate, full, list: [{ b, plot, n, k }] }. n: целых носков, k: насколько полна корзина
  function look(s, now, live = 0) {
    if (!on(s)) return null; const { got } = dry(s, now, live), list = homes(s).map(({ b, plot }) => ({ b, plot, n: Math.floor(got[b] + 1e-9), k: got[b] / (each(s, b) * HOURS) })); return { sum: list.reduce((n, x) => n + x.n, 0), rate: rate(s), full: list.length > 0 && list.every(x => x.k >= 1), list };
  }
  // Забрать со всех домов сразу. Остаток меньше носка сохнет дальше. Второй раз вернётся null. ate: сколько сгрызла голодная Моль, more: сколько принесла сытая. Это происходит только тут: закрытую игру и кошелёк она не трогает
  function take(s, now, live = 0) { const q = look(s, now, live); if (!q) return null; tick(s, now, live); if (!q.sum) return null; for (const x of q.list) s.till.got[x.b] = Math.max(0, s.till.got[x.b] - x.n); const ate = beasts().bite(s, q.sum), more = Math.round(q.sum * (W.aid(s, 'till') - 1)), socks = q.sum - ate + more; W.earn(s, socks); W.count(s, 'till', 1, W.today(new Date(now))); if (q.list.some(x => x.b === 'sofa' && x.n)) W.count(s, 'sofa', 1, W.today(new Date(now))); return { socks, ate, more, list: q.list.filter(x => x.n) }; }
  return { shelf, on, rate, tick, look, take };
})();
if (typeof module !== 'undefined') module.exports = Till;
