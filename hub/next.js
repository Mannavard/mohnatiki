// Что сейчас важнее всего: дом, спящие или деталь. Одно решение на всю игру, поэтому жёлтая кнопка на карте, на экране корабля и палец подсказки не спорят.
// Порядок: готовое открыть и поставить, разбудить, кому есть кровать (чем больше рук, тем быстрее всё), чинить корабль (без деталей не улететь), строить. Так же играет проверочный бот в tools/rounds.js.
// Ответ: { do, ... }. open { b }, fit { p }, haul (приехал кусок корабля, поставить), up { n }, mend { p }, build { b }, rubble { id } (разобрать завал), samovar (строить негде, земля в тумане), fly, stars (корабль цел, но на последнюю деталь не хватает полосок от колоний): всё это можно сделать сейчас. Остальное ждёт: site (стройка идёт), save { b, lack }, part (деталь делают), savePart { p, lack }, tow (корабль ещё везут), rest.
const Next = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), S = typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js'), H = typeof Haul !== 'undefined' ? Haul : require('./haul.js'), B = typeof Rubble !== 'undefined' ? Rubble : require('./rubble.js'), V = typeof Samovar !== 'undefined' ? Samovar : require('./samovar.js');
  const NOW = ['open', 'fit', 'haul', 'up', 'mend', 'build', 'rubble', 'samovar', 'fly', 'stars'];
  const house = s => T.BUILDS.filter(b => !R.taken(s, b.id) && R.buildOpen(s, b)).sort((a, b) => a.cost - b.cost)[0]; // самый дешёвый из открытых
  const part = s => S.PARTS.find(p => !K.why(s, p.id)) || null, poor = s => S.PARTS.find(p => K.why(s, p.id) === 'poor') || null;
  const sail = s => K.ready(s) && !K.waiting(s).length; // все детали на месте
  function step(s) {
    const w = R.waiting(s)[0], f = K.waiting(s)[0], t = R.shelf(s), h = K.shelf(s), b = house(s), p = part(s), q = poor(s), free = K.beds(s).free, room = R.free(s).length > 0, n = h.asleep ? Math.min(free, K.asleep(s).length) : 0;
    if (w) return { do: 'open', b: w.b }; if (f) return { do: 'fit', p: f.p }; if (H.waiting(s).length) return { do: 'haul' }; if (n) return { do: 'up', n }; if (p) return { do: 'mend', p: p.id };
    if (b && room && R.idle(s) && s.socks >= R.price(s, b)) return { do: 'build', b: b.id }; if (b && !room && B.next(s) != null && R.idle(s)) return { do: 'rubble', id: B.next(s) }; /* место есть, но завалено */ if (b && !room && !V.why(s)) return { do: 'samovar' }; /* места кончились: греем самовар, туман отступит */ if (sail(s)) return { do: 'fly' }; if (K.sockless(s)) return { do: 'stars' }; if (t.site) return { do: 'site', b: t.site.b };
    if (b && room) return { do: 'save', b: b.id, lack: R.price(s, b) - s.socks }; if (h.work) return { do: 'part', p: h.work.p }; if (q) return { do: 'savePart', p: q.id, lack: K.cost(s, q) - s.socks }; return { do: H.shelf(s) ? 'tow' : 'rest' };
  }
  return { step, house, part, sail, can: q => NOW.includes(q.do) };
})();
if (typeof module !== 'undefined') module.exports = Next;
