// Поход и общий мир: лагерь и дошедшие. Ни DOM, ни правил. Полка игры: games.pohod.
// camp: кто ждёт в лагере (ключи). Пока отряд в пути, он тоже записан здесь: закрыл страницу, никто не потерялся.
// home: сколько всего дошло за все походы. last: кто дошёл в последнем. done: номера засчитанных походов.
// gone: seed похода, начатого на прошлой планете. Дошли в забытой вкладке уже после отлёта: эти остались там.
// road: карта незаконченного похода, { seed, took: [узлы, где носки уже забрали] }. Закрыл страницу посреди пути: карта та же, второй раз носки не дают.
const Camp = (() => {
  const W = typeof World !== 'undefined' ? World : require('../../world/world.js');
  const KEEP = 50, isKey = k => /^[0-2]{4}$/.test(k), list = a => Array.isArray(a) ? a.filter(isKey) : [];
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
  // Носки с лёгкого узла. Ответ: сколько дали. null: тут уже забирали или этот поход закончен в другой вкладке
  function take(s, seed, id, n) {
    const r = shelf(s).road; if (!r || r.seed !== seed || r.took.includes(id)) return null;
    r.took.push(id); W.earn(s, n); W.count(s, 'socks', n); W.count(s, 'stops'); return n;
  }
  // Торшер-маяк: носков на лёгких узлах втрое больше
  const loot = (s, n) => W.perk(s, 'lamp') ? n * 3 : n;
  // Отряд дошёл. Один номер похода засчитывается один раз. Ответ: [{ k, isNew, n }] или null, если уже засчитан.
  // Если стоит Коробка «Не бросать», последним в списке один отставший из лагеря, boxed: true. Сначала берём вид, которого в городе ещё нет
  function arrive(s, id, party, seed) {
    const g = shelf(s); if (g.done.includes(id) || seed !== undefined && seed === g.gone) return null; if (g.road && g.road.seed === seed) delete g.road;
    g.done = [...g.done, id].slice(-KEEP); W.count(s, 'trips'); if (!party.length && !W.perk(s, 'box')) return [];
    const boxed = W.perk(s, 'box') ? late(s, g, party) : null; g.last = [...party.map(W.toKey), ...(boxed ? [boxed] : [])]; g.home += g.last.length;
    const out = g.last.map(k => { const at = g.camp.indexOf(k); if (at >= 0) g.camp.splice(at, 1); const isNew = W.meet(s, k); return { k, isNew, n: W.met(s, k) }; });
    if (boxed) out.at(-1).boxed = true; W.count(s, 'found', out.length); W.count(s, 'home', out.length); return out;
  }
  function late(s, g, party) { // кто остаётся в лагере, когда дошедшие ушли
    const left = [...g.camp]; for (const m of party) { const i = left.indexOf(W.toKey(m)); if (i >= 0) left.splice(i, 1); } return left.find(k => !W.has(s, k)) || left[0] || null;
  }
  return { shelf, tripId, camp, road, loot, take, start, arrive };
})();
if (typeof module !== 'undefined') module.exports = Camp;
