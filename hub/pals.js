// Правила чуда «Дома дружат»: какие верёвки натянуты, кто в ссоре, куда можно переставить дом. Ни DOM, ни картинок, время приходит снаружи.
// Лежит в городе, поэтому при отлёте начинается заново: s.town.pals = { spat: { пара: { need, done, last, owed } }, peace: [пары], told: [пары], fun: { дом: те же часы }, day }.
// spat: идёт ссора, часы те же, что у стройки (Town.clock): перевод назад не дарит. peace: помирились, больше не ссорятся. told: о ком уже рассказали. fun: глупость из посылки ещё веселит. day: день последней перестановки.
// Итог один: у дома с другом в town.built стоит pal: true. По нему World.perk отвечает 2, поэтому остальные игры о дружбе ничего не знают.
const Pals = (() => {
  const P = typeof PALS !== 'undefined' ? PALS : require('./pals-config.js'), T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), Y = typeof Daily !== 'undefined' ? Daily : require('./daily.js'), { CFG, LINKS, PAIRS, MORE } = P;
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0, on = s => Array.isArray(s.space?.feats) && s.space.feats.includes('pals');
  const clocks = (o, ok, need) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, q]) => ok(k) && isObj(q)).map(([k, q]) => [k, { need: num(q.need) || need, done: num(q.done), last: Number.isFinite(q.last) ? q.last : null, owed: num(q.owed) }]));
  function shelf(s) { // чинит битое, лишнего не выдумывает
    const t = R.shelf(s), q = t.pals = isObj(t.pals) ? t.pals : {}, ids = a => [...new Set(Array.isArray(a) ? a : [])].filter(id => P.pair(id)); q.spat = clocks(q.spat, id => P.pair(id)?.row, CFG.SPAT); q.fun = clocks(q.fun, id => T.build(id), CFG.FUN); q.peace = ids(q.peace); q.told = ids(q.told); if (typeof q.day !== 'string') q.day = ''; return q;
  }
  const near = plot => LINKS.flatMap(([a, b]) => a === plot ? [b] : b === plot ? [a] : []), pair = (a, b) => PAIRS.find(p => p.a === a && p.b === b || p.a === b && p.b === a), friends = b => PAIRS.filter(p => p.a === b || p.b === b).map(p => ({ id: p.id, b: p.a === b ? p.b : p.a, row: !!p.row }));
  // Верёвки при такой расстановке. list: [{ b, plot }]. a и b идут в том же порядке, что в паре
  const ropes = list => LINKS.flatMap(([p, q]) => { const x = list.find(h => h.plot === p), y = list.find(h => h.plot === q), k = x && y && pair(x.b, y.b); return k ? [{ id: k.id, a: k.a === x.b ? x.plot : y.plot, b: k.a === x.b ? y.plot : x.plot }] : []; });
  const opened = s => R.shelf(s).built.filter(x => !x.wait); // дом под одеялом ещё никому не друг
  // Для карты: верёвка и в каком она состоянии
  const show = s => { if (!on(s)) return []; const q = shelf(s); return ropes(opened(s)).map(r => ({ ...r, row: !!P.pair(r.id).row && !q.peace.includes(r.id) })); };
  // Сколько ещё дуться этой паре, мс
  const sulk = (s, id, now, live = 0) => { const q = shelf(s).spat[id]; return q ? Math.max(0, q.need - q.done - R.clock(q, now, live).add) : 0; };
  // Довести до now. События: { t: 'pals', id } подружились, { t: 'spat', id } поссорились, { t: 'peace', id, gift } помирились
  function tick(s, now, live = 0) {
    if (!on(s)) return []; const q = shelf(s), t = R.shelf(s), list = ropes(opened(s)), out = [], good = new Set(), run = c => { const { add, owed } = R.clock(c, now, live); c.done += add; c.owed = owed; c.last = now; return c.done >= c.need; };
    for (const id of Object.keys(q.spat)) if (!list.some(r => r.id === id)) delete q.spat[id]; // разъехались: ссориться не с кем
    for (const { id } of list) {
      const p = P.pair(id); if (p.row && !q.peace.includes(id)) { const c = q.spat[id]; if (!c) { q.spat[id] = { need: CFG.SPAT, done: 0, last: now, owed: 0 }; out.push({ t: 'spat', id }); continue; } if (!run(c)) continue;
        delete q.spat[id]; q.peace.push(id); q.told.push(id); const gift = pie(id); s.socks += gift; out.push({ t: 'peace', id, gift }); } else if (!q.told.includes(id)) { q.told.push(id); out.push({ t: 'pals', id }); } good.add(p.a).add(p.b);
    }
    for (const b of Object.keys(q.fun)) if (run(q.fun[b])) delete q.fun[b]; else good.add(b);
    for (const x of t.built) if (good.has(x.b) && !x.wait) x.pal = true; else delete x.pal; return out;
  }
  const pie = id => { const p = P.pair(id); return Math.round((T.build(p.a).cost + T.build(p.b).cost) * CFG.PIE); };
  // Глупость приехала: дом веселится сутки, с этой минуты
  const cheer = (s, b, now) => { shelf(s).fun[b] = { need: CFG.FUN, done: 0, last: now, owed: 0 }; tick(s, now); };

  // ---- куда ставить ----
  // Что выйдет, если дом b встанет на plot. Там уже кто-то живёт: меняются местами. mine: верёвки этого дома, lost: какие порвутся, swap: с кем меняется.
  // Стройка тоже сосед: дом на ней скоро появится
  function preview(s, b, plot) {
    const t = R.shelf(s), list = [...t.built, ...(t.site ? [t.site] : []), ...(t.more ? [t.more] : [])].map(({ b, plot }) => ({ b, plot })), me = list.find(x => x.b === b), who = list.find(x => x.plot === plot && x.b !== b), after = [...list.filter(x => x !== me && x !== who), { b, plot }, ...(me && who ? [{ b: who.b, plot: me.plot }] : [])];
    const was = ropes(list).map(r => r.id), now = ropes(after), q = shelf(s), cold = id => !!P.pair(id).row && !q.peace.includes(id); return { mine: now.filter(r => r.id.split('+').includes(b)).map(r => ({ ...r, row: cold(r.id) })), all: now.map(r => ({ ...r, row: cold(r.id) })), gain: now.filter(r => !was.includes(r.id)).length, lost: was.filter(id => !now.some(r => r.id === id)), swap: who?.b || null };
  }
  // Переставить: дом встаёт и идёт сам, поэтому раз в день. day: игровой день из daily.js, за часами следит он
  const day = s => Y.shelf(s).date;
  function why(s, b, plot) {
    const t = R.shelf(s), me = t.built.find(x => x.b === b), p = T.PLOTS[plot], who = t.built.find(x => x.plot === plot), today = day(s); if (!on(s) || !me || !p) return 'nothing';
    return me.wait || who?.wait ? 'wait' : !today || shelf(s).day === today ? 'tired' : me.plot === plot ? 'same' : t.site?.plot === plot || t.more?.plot === plot ? 'site' : !R.landOpen(s, p.land) ? 'plot' : null;
  }
  const rested = s => on(s) && !!day(s) && shelf(s).day !== day(s), spots = (s, b) => T.PLOTS.filter(p => !why(s, b, p.id)).map(p => p.id);
  function move(s, b, plot) {
    if (why(s, b, plot)) return null; const t = R.shelf(s), me = t.built.find(x => x.b === b), who = t.built.find(x => x.plot === plot), from = me.plot; me.plot = plot; if (who) who.plot = from; shelf(s).day = day(s); return { b, from, to: plot, swap: who?.b || null };
  }
  // ---- советчик: для проверочного бота и для пальца, который показывает первый раз ----
  // Лучше место, где друг уже есть. Иначе то, где рядом останется место для друзей, которых ещё не построили
  function best(s, b, plots = R.free(s).map(p => p.id)) {
    const t = R.shelf(s), soon = friends(b).filter(f => !R.taken(s, f.b)).length, rate = plot => { const q = preview(s, b, plot), room = near(plot).filter(p => !t.built.some(x => x.plot === p) && t.site?.plot !== p && t.more?.plot !== p).length; return q.mine.reduce((n, r) => n + (r.row ? 7 : 10), 0) + Math.min(soon, room) * 2; };
    return plots.reduce((a, p) => a == null || rate(p) > rate(a) ? p : a, null);
  }
  function bestMove(s) { // перестановка, после которой друзья есть у большего числа домов
    if (!rested(s)) return null; const glad = list => new Set(list.flatMap(r => r.id.split('+'))).size, t = R.shelf(s), was = glad(ropes(t.built)); let top = null, n = was;
    for (const x of t.built) for (const p of spots(s, x.b)) { const k = glad(preview(s, x.b, p).all); if (k > n) { n = k; top = { b: x.b, plot: p }; } } return top;
  }
  return { on, shelf, near, pair, friends, ropes, show, sulk, tick, pie, cheer, preview, why, rested, spots, move, best, bestMove, MORE };
})();
if (typeof module !== 'undefined') module.exports = Pals;
