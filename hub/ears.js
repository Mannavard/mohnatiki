// Правила чуда «Чужие уши»: раз в день двое жителей меняются одной чертой. Ни DOM, ни картинок.
// От простого обмена город не выиграл бы: ушей в нём столько же. Поэтому в чужом стараются: такой житель на этом деле идёт за BORROW (config.js) умельцев. Обмен делает двоих таких.
// Лежит в городе: s.town.ears = { day, of: { ключ: { t: '13', p } } }. t: какие черты у него чужие, p: сколько встреч было, пока он выглядел иначе.
// Видов 81, и в городе каждый живёт один раз: стать тем, кто тут уже есть, нельзя. Стал похож на спящего с корабля: спящему достаётся прежний вид, он не заметит.
const Ears = (() => {
  const W = typeof World !== 'undefined' ? World : require('../world/world.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), S = typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js'), Y = typeof Daily !== 'undefined' ? Daily : require('./daily.js');
  const HERO = W.HEROES.map(h => W.toKey(h.m)), int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, day = s => Y.shelf(s).date, on = s => K.feat(s, 'ears'), shelf = s => R.ears(s), folk = s => s.residents.map(r => r.k).filter(k => !HERO.includes(k));
  const put = (k, t, v) => k.slice(0, t) + v + k.slice(t + 1), after = (a, b, t) => [put(a, t, b[t]), put(b, t, a[t])];
  const fresh = s => on(s) && !!day(s) && shelf(s).day !== day(s); // сегодня ещё не менялись
  // Почему нельзя. same: черта и так одинаковая. twin: разница только в ней, поменяются местами, и всё. taken: такой тут уже живёт
  function why(s, a, b, t) {
    const list = folk(s); if (!on(s) || ![0, 1, 2, 3].includes(t) || a === b || !list.includes(a) || !list.includes(b)) return HERO.includes(a) || HERO.includes(b) ? 'hero' : 'nobody'; if (!fresh(s)) return 'today'; if (a[t] === b[t]) return 'same';
    const [x, y] = after(a, b, t); return x === b ? 'twin' : W.has(s, x) || W.has(s, y) ? 'taken' : null;
  }
  // Поменяться. Одной правкой переписываем всех, кто помнит жителя по виду: капсулы, гостя на диване, того, кто принёс подарок
  function swap(s, a, b, t) {
    if (why(s, a, b, t)) return null; const [x, y] = after(a, b, t), q = shelf(s), h = K.shelf(s), o = K.space(s), to = { [a]: x, [b]: y }, back = { [x]: a, [y]: b }, name = k => to[k] || k, rows = [a, b].map(k => [k, s.residents.find(r => r.k === k), q.of[k]]);
    for (const [k, r, was] of rows) { delete q.of[k]; o.album[k] = int(o.album[k]) + r.n - int(was?.p); } // встречали таким: альбом это помнит
    for (const [k, r, was] of rows) { r.k = to[k]; q.of[r.k] = { t: [...new Set((was?.t || '') + t)].sort().join(''), p: r.n - 1 }; }
    if (Array.isArray(s.monster?.band)) s.monster.band = s.monster.band.map(name); if (h.asleep) h.asleep = h.asleep.map(k => to[k] || back[k] || k); h.up = h.up.map(name); const d = s.games?.divan; if (d) for (const g of ['guest', 'guest2']) if (typeof d[g] === 'string') d[g] = name(d[g]); const gift = s.daily?.gift; if (gift) gift.who = name(gift.who);
    q.day = day(s); W.count(s, 'swaps'); return { a, b, t, x, y };
  }
  // ---- кого не хватает: стройка на этой стадии, деталь корабля, потом то, что будет дальше ----
  // Ответ: [{ t, v, have, want, at: 'site' | 'part' | 'next' }], одна черта один раз
  function needs(s, now = 0, live = 0) {
    const out = [], add = (list, at) => { for (const w of list) if (!out.some(q => q.t === w.t && q.v === w.v)) out.push({ t: w.t, v: w.v, have: w.have, want: w.want, at }); }, q = R.look(s, now, live), p = K.look(s, now, live), house = T.BUILDS.filter(b => !R.has(s, b.id) && R.buildOpen(s, b) && q?.b !== b.id).sort((a, b) => a.cost - b.cost)[0], part = S.PARTS.find(x => !K.has(s, x.id) && x.id !== p?.p && R.has(s, x.house));
    if (q) add(R.lack(s, T.build(q.b), Math.min(q.stage, 2)), 'site'); if (p) add(K.lack(s, S.part(p.p), p.stage), 'part'); if (q) for (let i = q.stage + 1; i < 3; i++) add(R.lack(s, T.build(q.b), i), 'site'); if (p && !p.stage) add(K.lack(s, S.part(p.p), 1), 'part');
    if (part) for (const i of [0, 1]) add(K.lack(s, part, i), 'next'); if (house) for (const i of [0, 1, 2]) add(R.lack(s, house, i), 'next'); return out;
  }
  const NEAR = { site: 3, part: 3, next: 1 }, worth = (list, t, v) => { const q = list.find(q => q.t === t && q.v === +v); return q ? Math.min(T.CFG.BORROW, q.want - q.have) / q.want * NEAR[q.at] : 0; };
  // Все, с кем a может поменяться чертой t, самые полезные первыми
  const mates = (s, a, t, list = []) => folk(s).filter(b => !why(s, a, b, t)).sort((p, q) => worth(list, t, p[t]) + worth(list, t, a[t]) - worth(list, t, q[t]) - worth(list, t, a[t]) > 0 ? -1 : 1);
  // Лучшая пара. Черту можно назвать заранее: t и v, которую хочется получить
  function best(s, list = needs(s), want = null) {
    if (!fresh(s)) return null; const all = folk(s); let top = null, n = -1; for (const t of want ? [want.t] : [0, 1, 2, 3]) for (let i = 0; i < all.length; i++) for (let j = 0; j < all.length; j++) { const a = all[i], b = all[j]; if (i === j || !want && j < i || want && +b[t] !== want.v || a[t] === b[t]) continue; const k = worth(list, t, a[t]) + worth(list, t, b[t]); if (k > n && !why(s, a, b, t)) { n = k; top = { a, b, t, worth: k }; } } return top;
  }
  return { on, fresh, shelf, folk, after, why, swap, needs, worth, mates, best };
})();
if (typeof module !== 'undefined') module.exports = Ears;
