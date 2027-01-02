// Завалы: земля открылась, а место под дом засыпано обломками и бельём. Разобрал кучу в «Тройке» (games/troyka, ?rubble=2), место твоё. Ни DOM, ни картинок.
// Лежит в мире: s.rubble = { v: 1, left: [участки], n, fresh }. Меняется только внутри db.change(). left: что ещё завалено, n: сколько разобрано, fresh: разобрали только что, город это ещё не показал.
// Только первый остров: дальше всё умеют. Завал не выигрывает никогда: куча не растёт, каша не тратится, начинать можно сколько угодно. Занятое место смотрит rules.js (free), порядок строк это порядок рассказа.
const Rubble = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js');
  // plot: участок. heap: высота кучи по колонкам поля. socks: сколько носков под ней
  const LIST = [
    { plot: 2, heap: [0, 1, 2, 2, 2, 1, 0], socks: 25 },
    { plot: 0, heap: [1, 2, 2, 3, 2, 2, 1], socks: 40 },   // под этой лежала вырванная страница: log.js
    { plot: 3, heap: [2, 2, 3, 3, 3, 2, 2], socks: 60 },
    { plot: 6, heap: [2, 3, 3, 4, 3, 3, 2], socks: 120, part: 'motor' }, // и мотор корабля: нашли, значит, носков за него не просят
    { plot: 8, heap: [3, 3, 4, 4, 4, 3, 3], socks: 250 },
  ];
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), lap = s => (Array.isArray(s.space?.worlds) ? s.space.worlds.length : 0) > 0, row = plot => LIST.find(r => r.plot === plot) || null, used = s => { const t = R.shelf(s); return [...t.built.map(x => x.plot), t.site?.plot, t.more?.plot]; };
  // part: какую деталь корабля нашли под завалом. Помнит s.rubble.part, цену спрашивает ship.js
  const found = s => on(s) && row2(s.rubble.part) ? s.rubble.part : null, row2 = id => LIST.some(r => r.part && r.part === id);
  // Завести полку: при входе в город. Старое сохранение: земли, что уже открыты, расчищены, завалены только будущие
  function land(s) {
    if (lap(s)) { delete s.rubble; return; } const busy = used(s), q = s.rubble;
    if (!isObj(q) || !Array.isArray(q.left)) { const old = R.built(s) > 0 || !!R.shelf(s).site; s.rubble = { v: 1, left: LIST.filter(r => !old || !R.landOpen(s, T.PLOTS[r.plot].land)).map(r => r.plot), n: 0, fresh: null }; return; }
    q.left = LIST.map(r => r.plot).filter(p => q.left.includes(p) && !busy.includes(p)); q.n = Number.isInteger(q.n) && q.n > 0 ? q.n : 0; if (!row(q.fresh)) q.fresh = null; if (!row2(q.part)) delete q.part;
  }
  const on = s => isObj(s.rubble) && Array.isArray(s.rubble.left) && !lap(s), left = s => on(s) ? s.rubble.left : [], n = s => on(s) ? s.rubble.n || 0 : 0;
  const seen = s => LIST.filter(r => left(s).includes(r.plot) && R.landOpen(s, T.PLOTS[r.plot].land)).map(r => r.plot), next = s => seen(s)[0] ?? null; // завалы на открытых землях, первый из них зовёт
  // Разобрал. Второй раз и вторая вкладка получат null. Носки это находка, записку «заработай носки» они не двигают
  function clear(s, plot) { if (!seen(s).includes(plot)) return null; const q = s.rubble, r = row(plot); q.left = q.left.filter(p => p !== plot); q.n = n(s) + 1; q.fresh = plot; if (r.part) q.part = r.part; W.earn(s, r.socks); W.count(s, 'rubble'); return { plot, socks: r.socks, n: q.n, ...(r.part && { part: r.part }) }; }
  const fresh = s => on(s) && row(s.rubble.fresh) ? s.rubble.fresh : null, shown = s => { const p = fresh(s); if (p != null) s.rubble.fresh = null; return p; }; // город показал расчистку
  return { LIST, row, land, on, found, left, n, seen, next, clear, fresh, shown };
})();
if (typeof module !== 'undefined') module.exports = Rubble;
