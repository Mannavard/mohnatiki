// Правила Гладких: следы, куст, обмены, соседи. Ни DOM, ни картинок, время приходит снаружи. Меняется только внутри db.change(). Числа и слова: slick-config.js.
// Лежит в мире: s.slick = { v: 1, st, seen, n, deals, wait, stock, swaps, home, at, won, shown, last, owed }. Полки нет, пока не нашли первый след. Отлёт её не трогает.
//   st: 'trace' видели следы, 'bush' куст ждёт, 'friend' соседи. seen: на скольких островах видели след. n: остров последнего следа. deals: сколько обменов через куст уже было.
//   wait: сколько мс куст ещё примеряет. У соседей: сколько ещё готовят следующий редкий предмет. stock: сколько готово. swaps: сколько поменяли. home: остров, где они вышли. shown: остров, на котором их уже показали.
//   last, owed: часы World.clock: идут и при закрытой игре, назад ничего не дарят.
// Гладкие никого не запирают: ни цели, ни отлёт, ни разведка их не ждут. В коллекцию из 81 не входят.
// Улетели до «Попутчиков»: соседи остаются на своём острове, а меняются через куст, он один на все острова. Открыты «Попутчики»: летят с нами и живут рядом везде.
const Slick = (() => {
  const C = typeof SLICK !== 'undefined' ? SLICK : require('./slick-config.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), M = typeof Monster !== 'undefined' ? Monster : require('./monster.js'), E = typeof Energy !== 'undefined' ? Energy : require('../world/energy.js'), { CFG, DEALS } = C;
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, isle = M.isle, ship = () => typeof Ship !== 'undefined' ? Ship : require('./ship.js'); // ship.js грузится позже
  const flies = s => Array.isArray(s.space?.feats) && s.space.feats.includes('mates'), cap = s => flies(s) ? CFG.MATES : CFG.SHELF;
  function shelf(s) { // чинит битое. null: ещё ни одного следа
    if (s.slick === undefined) return null; const q = s.slick; if (!isObj(q) || !['trace', 'bush', 'friend'].includes(q.st)) { delete s.slick; return null; }
    for (const k of ['seen', 'n', 'deals', 'stock', 'swaps', 'home', 'at', 'won', 'shown', 'wait', 'owed']) q[k] = int(q[k]); q.last = Number.isFinite(q.last) ? q.last : null; q.stock = Math.min(q.stock, CFG.MATES);
    if (q.st === 'friend') { q.deals = DEALS.length; q.home ||= isle(s); q.wait = Math.min(q.wait, CFG.WIND); } else { q.deals = Math.min(q.deals, DEALS.length - 1); q.wait = Math.min(q.wait, CFG.REST); } return q;
  }
  const friend = s => shelf(s)?.st === 'friend', traced = s => isObj(s.scout) && s.scout.n === isle(s) && Array.isArray(s.scout.done) && s.scout.done.includes('trace');
  // Новый монстр ещё голоден, его только что встретили или только что с ним подружились
  const crowded = (s, now) => !!M.near(s) || Object.values(isObj(s.beasts) ? s.beasts : {}).some(b => [b?.at, b?.won].some(t => t > 0 && Math.abs(now - t) < CFG.APART));
  // След на этом острове найден. Зовут разведка и общий подсчёт времени: в старом сохранении след могли найти раньше, чем появились Гладкие. Ответ: 'trace', 'bush' или null, если нового нет
  function call(s, now) {
    let q = shelf(s), out = null; if (!traced(s) || q && q.st !== 'trace') return null; const n = isle(s); if (!q) q = s.slick = { v: 1, st: 'trace' }, shelf(s);
    if (q.n !== n) { q.n = n; q.seen++; out = 'trace'; } if (n < CFG.FROM || crowded(s, now)) return out; Object.assign(q, { st: 'bush', at: now, shown: 0, deals: 0, wait: 0 }); return 'bush';
  }
  function tick(s, now, live = 0) { // примеряют, готовят товар и, если подошло время, моргают из куста
    const q = shelf(s); if (q && q.st !== 'trace') { const { add, owed } = W.clock(q, now, live); q.owed = owed; q.last = now; Object.assign(q, flow(s, q, add)); } return call(s, now);
  }
  function flow(s, q, add) { if (q.st === 'bush') return { wait: Math.max(0, q.wait - add) }; let { wait, stock } = q; const top = cap(s); if (stock >= top) return { wait: CFG.WIND, stock }; wait -= add; while (wait <= 0 && stock < top) { stock++; wait += CFG.WIND; } return { wait: stock >= top ? CFG.WIND : wait, stock }; }
  // Где они сейчас: null не видно, 'bush' куст ещё не знаком, 'post' куст от соседей, которые живут на своём острове, 'home' сами тут
  const place = s => { const q = shelf(s); return !q || q.st === 'trace' ? null : q.st === 'bush' ? 'bush' : q.home === isle(s) || flies(s) ? 'home' : 'post'; };
  const around = s => { const at = place(s); return at && shelf(s).shown === isle(s) ? at : null; }; // что стоит на карте
  const fresh = s => { const at = place(s), q = shelf(s); return !at || q.shown === isle(s) ? null : at === 'bush' ? q.shown ? 'again' : 'new' : at; }; // о чём на этом острове ещё не сказали: ключ из MEET
  const seen = s => { const f = fresh(s); if (!f) return null; shelf(s).shown = isle(s); return f; };
  // Что можно поменять. Ничего не пишет. at: номер обмена, отдай его в trade. ok: можно сейчас, rest: ещё примеряют или готовят. gift: [что, сколько]
  function look(s, now, live = 0) {
    const at = place(s), q = shelf(s); if (!at) return null; const f = flow(s, q, W.clock({ last: q.last, owed: q.owed }, now, live).add), old = q.st === 'friend', d = old ? { cost: CFG.PRICE, gift: ['rare', 1], junk: null } : DEALS[q.deals], rest = old ? !f.stock : f.wait > 0;
    return { at, no: old ? DEALS.length + q.swaps : q.deals, cost: d.cost, gift: d.gift[0] === 'kasha' && !E.on(s) ? ['rare', 1] : d.gift, junk: d.junk, have: s.socks, rest, poor: s.socks < d.cost, ok: !rest && s.socks >= d.cost, stock: old ? f.stock : 0, last: !old && q.deals === DEALS.length - 1 };
  }
  // Поменяться. no: номер обмена на экране у игрока: вторая вкладка и повторное нажатие получат null и не заплатят. Последний обмен через куст сразу делает соседями, той же правкой
  function trade(s, now, live = 0, no = null) {
    tick(s, now, live); const a = look(s, now), q = shelf(s); if (!a || !a.ok || no !== null && no !== a.no || !W.pay(s, a.cost)) return null; const [what, n] = a.gift;
    if (what === 'rare') { const o = ship().space(s); o.rare += n; o.found = true; } else E.shelf(s).extra += n;
    if (q.st === 'friend') { q.stock--; q.swaps++; } else { q.deals++; if (a.last) Object.assign(q, { st: 'friend', won: now, home: isle(s), shown: isle(s), wait: CFG.WIND, stock: 0 }); else q.wait = CFG.REST; } return { ...a, won: a.last };
  }
  const junk = s => { const q = shelf(s); return q ? DEALS.slice(0, q.deals).map(d => d.junk) : []; }; // нелепое, что уже вытолкнул куст
  const wants = s => isle(s) >= CFG.FROM && (shelf(s)?.st ?? 'trace') === 'trace' && !traced(s); // след на этом острове ведёт к кусту, а по нему ещё не ходили
  const sight = s => { const q = shelf(s); return !q ? C.SIGHT[0] : q.st !== 'trace' && q.n !== isle(s) ? C.OWN : q.st === 'trace' ? C.SIGHT[Math.min(Math.max(1, q.seen), C.SIGHT.length) - 1] : C.FOUND; }; // что написать в разведке о следе
  const lives = (s, n) => friend(s) && !flies(s) && shelf(s).home === n; // остались ли они в колонии на острове n
  return { shelf, friend, flies, call, tick, place, around, fresh, seen, look, trade, junk, wants, sight, lives, cap };
})();
if (typeof module !== 'undefined') module.exports = Slick;
