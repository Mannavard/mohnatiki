// Огоньки в тумане: криокамеры, которые ещё светят. Кто в них спит, далеко ли лететь, что будет после удачи и неудачи. Ни DOM, ни картинок. Вид: lights-view.js, сам полёт: divan/js.
// Лежит в мире: s.lights = { v: 1, lap, n, lv, next, aim, list: [{ id, k: [ключи спящих], way, left, land, at }], home: [ключи] }. Меняется только внутри db.change().
// n: скольких полётов хватило, чтобы кого-то спасти. lv: насколько далёкие огоньки видно. way: сколько до огонька было сначала, left: сколько осталось. land: над какой землёй лететь.
// aim: к какому огоньку летим. home: кто уже разбужен, но на берег ещё не сошёл: город встречает их (Lights.meet) и очищает список.
// Огонёк не пропадает никогда. Не долетел: половина пути остаётся пройденной, и в следующий раз он ближе.
const Lights = (() => {
  const W = typeof World !== 'undefined' ? World : require('../world/world.js');
  const CFG = { FIRST: 240, MIN: 130, MAX: 7600, KEEP: .5, NEAR: .7, FAR: 1.35, SHOW: [1, 2, 3], GROUNDS: 5 };
  const num = n => Number.isFinite(n) ? n : 0, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), isKey = k => typeof k === 'string' && /^[0-2]{4}$/.test(k), round = m => Math.round(m / 10) * 10, lapOf = s => Math.max(1, num(s.space?.n)), sofa = s => isObj(s.games?.divan) ? s.games.divan : {};
  const HERO = new Set(W.HEROES.map(h => W.toKey(h.m)));
  // Путь до обычного огонька: сначала рукой подать, потом плавно дальше
  const way = lv => round(Math.min(CFG.MAX, CFG.FIRST + 100 * lv + 9 * lv * lv)), level = m => { let lv = 0; while (lv < 30 && way(lv) < m) lv++; return lv; };
  // Полка. Старое сохранение уже летало: ему сразу три огонька, и не у самого берега
  function shelf(s) {
    const q = s.lights = isObj(s.lights) ? s.lights : {}, d = sofa(s), old = num(d.flights) > 0; if (q.v !== 1) { q.v = 1; q.n = old ? 2 : 0; q.lv = old ? level(num(d.best) * .4) : 0; }
    q.n = Math.max(0, Math.floor(num(q.n))); q.lv = Math.max(0, num(q.lv)); q.next = Math.max(1, Math.floor(num(q.next))); q.home = (Array.isArray(q.home) ? q.home : []).filter(isKey);
    if (q.lap !== lapOf(s)) { q.lap = lapOf(s); q.list = []; q.home = []; q.aim = null; } // новый остров: небо вокруг другое
    q.list = (Array.isArray(q.list) ? q.list : []).filter(l => isObj(l) && Array.isArray(l.k) && l.k.length && l.k.every(isKey) && num(l.way) > 0).map(l => ({ ...l, left: Math.max(CFG.MIN, Math.min(num(l.left) || l.way, l.way)) })); return q;
  }
  const open = s => isObj(s.unlock) || num(sofa(s).flights) > 0 || isObj(s.lights);
  // Кто ещё спит: сначала те, кого нигде больше не найти, потом спящие с корабля. Все знакомы: прилетит двойник, он тоже человек
  function pick(s, q, n) { const busy = new Set(q.list.flatMap(l => l.k)), ship = new Set(Array.isArray(s.ship?.asleep) ? s.ship.asleep : []), all = W.queue(W.VILLAGE.SEED + 41 * q.lap + 7).filter(k => !HERO.has(k) && !busy.has(k)), fresh = all.filter(k => !W.has(s, k)), a = [...fresh.filter(k => !ship.has(k)), ...fresh.filter(k => ship.has(k))]; return (a.length >= n ? a : [...a, ...all.filter(k => W.has(s, k)).slice(q.next % 20)]).slice(0, n); }
  // Сколько огоньков видно сейчас. Ближний с одним, дальний с двумя: за далёкий путь двое сразу
  function fill(s) {
    const q = shelf(s), want = CFG.SHOW[Math.min(q.n, CFG.SHOW.length - 1)]; for (const l of q.list) if (l.k.every(k => W.has(s, k)) && !l.twin) l.k = pick(s, q, l.k.length); /* кто-то нашёлся сам, в походе: в камере другой */ q.list = q.list.filter(l => l.k.length);
    while (q.list.length < want) { const kinds = q.list.map(l => l.kind), kind = !q.n ? 'first' : !kinds.includes('far') ? 'far' : !kinds.includes('near') ? 'near' : 'mid', k = pick(s, q, kind === 'far' ? 2 : 1); if (!k.length) break;
      const m = q.n ? Math.max(CFG.MIN, way(q.lv) * (kind === 'far' ? CFG.FAR : kind === 'near' ? CFG.NEAR : 1)) : CFG.FIRST, id = q.next++;
      const L = { id, kind, k, way: round(m), left: round(m), land: (id - 1) % CFG.GROUNDS }; if (k.every(x => W.has(s, x))) L.twin = true; q.list.push(L); }
    const seek = isObj(s.log) && !q.list.some(l => l.who === s.log.seek) ? s.log.seek : null; if (seek && q.n) { const l = q.list.find(l => l.kind === 'near' && !l.who) || q.list.find(l => !l.who); if (l) { l.who = seek; const she = seek === 'duty', fits = k => (k[1] === '2') === she; /* people.js: вторая цифра это лицо, с пучком дежурная */ if (!fits(l.k[0])) { const k = pick(s, q, 999).find(fits); if (k) l.k[0] = k; } } } // кого ищем по записке из журнала (log.js): он в ближнем огоньке
    return q.list;
  }
  const get = (s, id) => shelf(s).list.find(l => l.id === id) || null, aim = (s, id) => { const l = get(s, id); if (l) shelf(s).aim = id; return l; };
  const near = s => [...fill(s)].sort((a, b) => a.left - b.left)[0] || null, target = s => { fill(s); return get(s, shelf(s).aim) || q1(s) || near(s); }, q1 = s => shelf(s).list.find(l => l.who); // никого не выбрал: летим к ближнему
  // Самый первый огонёк: диван дотолкают, сколько бы раз он ни сел
  const sure = s => shelf(s).n === 0;
  // Не долетел. Пролетел dist метров: половина остаётся
  function miss(s, id, dist) { const q = shelf(s), l = get(s, id); if (!l) return null; const was = l.left; l.left = Math.max(CFG.MIN, Math.min(was, round(was - Math.max(0, num(dist)) * CFG.KEEP))); q.lv = Math.max(0, q.lv - .5); return { was, left: l.left, gain: was - l.left }; }
  // Долетел и открыл. Люди сразу в мире, а на берег сойдут, когда диван вернётся. Ответ: ключи
  function win(s, id) { const q = shelf(s), l = get(s, id); if (!l) return null; q.list = q.list.filter(x => x !== l); q.aim = null; q.n++; q.lv += l.kind === 'far' ? 1.5 : l.kind === 'near' ? .5 : 1; const fresh = l.k.filter(k => !W.has(s, k)); for (const k of l.k) W.meet(s, W.toMon(k)); q.home.push(...l.k); if (l.who && isObj(s.log)) { s.log.met = { ...s.log.met, [l.who]: l.k[0] }; if (s.log.seek === l.who) s.log.seek = null; } fill(s); return { k: l.k, fresh, who: l.who || null }; }
  const pay = l => Math.round((30 + l.way * .12) / 5) * 5; // носки, которые спали в камере вместе с хозяином
  const bring = (s, keys) => { const q = shelf(s); q.home.push(...keys.filter(k => isKey(k) && !q.home.includes(k))); }; // подобрали по дороге
  const waiting = s => isObj(s.lights) && Array.isArray(s.lights.home) ? s.lights.home : [], meet = s => { const q = shelf(s), a = q.home; q.home = []; return a; };
  const wins = s => isObj(s.lights) && s.lights.v === 1 ? num(s.lights.n) : num(sofa(s).flights) > 0 ? 2 : 0;
  return { CFG, way, level, shelf, open, fill, get, aim, near, target, sure, miss, win, pay, bring, waiting, meet, wins };
})();
if (typeof module !== 'undefined') module.exports = Lights;
