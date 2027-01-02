// Поход и общий мир: лагерь и дошедшие. Ни DOM, ни правил. Полка игры: games.pohod.
// camp: кто ждёт в лагере (ключи). Пока отряд в пути, он тоже записан здесь: закрыл страницу, никто не потерялся.
// home: сколько всего дошло за все походы. last: кто дошёл в последнем. done: номера засчитанных походов.
// gone: seed похода, начатого на прошлом острове. Дошли в забытой вкладке уже после отлёта: эти остались там.
// road: карта незаконченного похода, { seed, took: [узлы, где носки уже забрали], paid: каша за неё съедена }. Закрыл страницу посреди пути: карта та же, второй раз носки не дают.
const Camp = (() => {
  const W = typeof World !== 'undefined' ? World : require('../../world/world.js');
  const E = () => typeof Energy !== 'undefined' ? Energy : require('../../world/energy.js'), KEEP = 50, isKey = k => /^[0-2]{4}$/.test(k), list = a => Array.isArray(a) ? a.filter(isKey) : [];
  function shelf(s) {
    const o = s.games.pohod, g = s.games.pohod = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    g.camp = list(g.camp); g.last = list(g.last); g.done = Array.isArray(g.done) ? g.done : []; g.home = g.home > 0 ? Math.floor(g.home) : 0;
    const r = g.road; if (r && Number.isInteger(r.seed) && r.seed >= 0) r.took = Array.isArray(r.took) ? r.took.filter(Number.isInteger) : []; else delete g.road;
    return g;
  }
  const tripId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const camp = s => shelf(s).camp.map(W.toMon);
  // Отряд вышел: новички (не из лагеря) записываются в лагерь, чтобы не пропасть по дороге
  const start = (s, party) => { shelf(s).camp.push(...party.filter(m => !m.c).map(W.toKey)); };
  const road = s => shelf(s).road ??= { seed: Math.random() * 2 ** 31 | 0, took: [] };
  // Выйти в поход: партия это одна карта. За начатую уже заплачено (road.paid), поэтому вернуться на неё можно сколько угодно раз. Не хватило каши: карты нет
  function pay(s, now, live) { const r = shelf(s).road; if (r?.paid === true) return { ok: true, again: true }; const seed = r ? r.seed : Math.random() * 2 ** 31 | 0, q = E().spend(s, 'pohod:' + seed, now, live); if (q.ok) Object.assign(road(s), { seed, paid: true }); return q; }
  // Носки с лёгкого узла. Ответ: сколько дали. null: тут уже забирали или этот поход закончен в другой вкладке
  function take(s, seed, id, n) {
    const r = shelf(s).road; if (!r || r.seed !== seed || r.took.includes(id)) return null;
    r.took.push(id); W.earn(s, n); W.count(s, 'socks', n); W.count(s, 'stops'); return n;
  }
  // Торшер-маяк: носков на лёгких узлах втрое больше
  // У дома есть друг (World.perk ответил 2): носков впятеро, отставших двое, чая две чашки
  const LAMP = 3, LAMP_PAL = 5, LATE_PAL = 2, TEA_PAL = 2, loot = (s, n) => { const p = W.perk(s, 'lamp'); return (p === 2 ? n * LAMP_PAL : p ? n * LAMP : n) * (W.post(s) === 'pohod' ? W.LOOT : 1); /* Ужасий сидит в походе: носит мешок */ }, tea = s => { const p = W.perk(s, 'teapot'); return p === 2 ? TEA_PAL : +p; };
  // Отряд дошёл. Один номер похода засчитывается один раз. Ответ: [{ k, isNew, n }] или null, если уже засчитан.
  // Если стоит Коробка «Не бросать», последним в списке один отставший из лагеря, boxed: true. Сначала берём вид, которого в городе ещё нет
  function arrive(s, id, party, seed) {
    const g = shelf(s); if (g.done.includes(id) || seed !== undefined && seed === g.gone) return null; if (g.road && g.road.seed === seed) delete g.road;
    g.done = [...g.done, id].slice(-KEEP); W.count(s, 'trips'); if (!party.length && !W.perk(s, 'box')) return [];
    const box = W.perk(s, 'box'), boxed = box ? late(s, g, party, box === 2 ? LATE_PAL : 1) : []; g.last = [...party.map(W.toKey), ...boxed]; g.home += g.last.length;
    const out = g.last.map(k => { const at = g.camp.indexOf(k); if (at >= 0) g.camp.splice(at, 1); const isNew = W.meet(s, k); return { k, isNew, n: W.met(s, k) }; });
    for (const x of boxed.length ? out.slice(-boxed.length) : []) x.boxed = true; W.count(s, 'found', out.length); W.count(s, 'home', out.length); return out;
  }
  function late(s, g, party, n) { // кто остаётся в лагере, когда дошедшие ушли
    const left = [...g.camp]; for (const m of party) { const i = left.indexOf(W.toKey(m)); if (i >= 0) left.splice(i, 1); } const out = []; while (left.length && out.length < n) { const i = Math.max(0, left.findIndex(k => !W.has(s, k) && !out.includes(k))); out.push(...left.splice(i, 1)); } return out;
  }
  return { shelf, tripId, camp, road, loot, tea, take, pay, start, arrive };
})();
if (typeof module !== 'undefined') module.exports = Camp;
