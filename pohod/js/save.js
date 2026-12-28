// Поход и общий мир: лагерь и дошедшие. Ни DOM, ни правил. Полка игры: games.pohod.
// camp: кто ждёт в лагере (ключи). Пока отряд в пути, он тоже записан здесь: закрыл страницу, никто не потерялся.
// home: сколько всего дошло за все походы. last: кто дошёл в последнем. done: номера засчитанных походов.
const Camp = (() => {
  const W = typeof World !== 'undefined' ? World : require('../../world/world.js');
  const KEEP = 50, isKey = k => /^[0-2]{4}$/.test(k), list = a => Array.isArray(a) ? a.filter(isKey) : [];
  function shelf(s) {
    const o = s.games.pohod, g = s.games.pohod = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    g.camp = list(g.camp); g.last = list(g.last); g.done = Array.isArray(g.done) ? g.done : []; g.home = g.home > 0 ? Math.floor(g.home) : 0; return g;
  }
  const tripId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const camp = s => shelf(s).camp.map(W.toMon);
  // Отряд вышел: новички (не из лагеря) записываются в лагерь, чтобы не пропасть по дороге
  const start = (s, party) => { shelf(s).camp.push(...party.filter(m => !m.c).map(W.toKey)); };
  // Отряд дошёл. Один номер похода засчитывается один раз. Ответ: [{ k, isNew, n }] или null, если уже засчитан
  function arrive(s, id, party) {
    const g = shelf(s); if (g.done.includes(id)) return null;
    g.done = [...g.done, id].slice(-KEEP); if (!party.length) return [];
    g.last = party.map(W.toKey); g.home += party.length;
    const out = g.last.map(k => { const at = g.camp.indexOf(k); if (at >= 0) g.camp.splice(at, 1); const isNew = W.meet(s, k); return { k, isNew, n: W.met(s, k) }; });
    W.count(s, 'found', party.length); return out;
  }
  return { shelf, tripId, camp, start, arrive };
})();
if (typeof module !== 'undefined') module.exports = Camp;
