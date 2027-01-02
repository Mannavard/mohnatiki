// Правила перевозки: корабль лежит там, где нашёлся, и едет в лагерь по кускам. Ни DOM, ни картинок, время приходит снаружи. Меняется только внутри db.change().
// Лежит в мире: s.ship.haul = { got: [id], here: [id], done, last, owed, folk }. got: куски, которые уже стоят у города. here: приехали и лежат у края ковра, ждут нажатия. done: сколько сделано по нынешней ходке, мс работы.
// Полки haul нет, а корабль найден: он целый. Так у всех старых сохранений и на следующих островах, там корабль падает вместе со всеми. Довезли всё: полка исчезает, остаётся s.ship.hauled = true.
// Ходки идут сами, одна за другой, и при закрытой игре тоже: часы как у стройки (World.clock), назад переведённые ничего не дарят. Чем больше жителей, тем быстрее, по той же формуле. Денег перевозка не берёт и отряду разведки не мешает.
// Чинит полку Ship.shelf, он же отвечает, целый ли корабль (whole) и на месте ли спальня со спящими (bunk).
const Haul = (() => {
  const S = typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js');
  const MIN = 60000, ALL = S.HAUL, shelf = s => K.shelf(s).haul || null, piece = id => ALL.find(p => p.id === id) || null, need = p => p.min * MIN;
  const rest = q => ALL.filter(p => !q.got.includes(p.id) && !q.here.includes(p.id)); // что ещё лежит там, где упало. Первый из них едет сейчас
  const speed = (s, folk = R.crew(s)) => R.aid(s) * (1 + Math.max(0, folk - T.CFG.CREW) * T.CFG.PER);
  // Корабль только что нашли: все берутся за верёвку. Зовёт разведка, scout.js. Второй раз ничего не сделает
  function begin(s, now) { const h = K.shelf(s); if (h.found !== true || h.haul || h.hauled || h.parts.length || h.work) return false; h.haul = { got: [], here: [], done: 0, last: now, owed: 0, folk: R.crew(s) }; return true; }
  // Сколько ходок успели: { q: что стало, out: что приехало }. Ничего не меняет
  function run(s, now, live) {
    const q = shelf(s), { add, owed } = W.clock(q, now, live), v = speed(s, q.folk), here = [...q.here], out = []; let done = q.done + add * v;
    for (const p of rest(q)) { if (done < need(p)) return { here, out, done, owed }; done -= need(p); here.push(p.id); out.push(p.id); } return { here, out, done: 0, owed };
  }
  // Довести до now. Ответ: [{ t: 'haul', id }] на каждый приехавший кусок
  function tick(s, now, live = 0) { const q = shelf(s); if (!q || !rest(q).length) return []; const r = run(s, now, live); q.here = r.here; q.done = r.done; q.owed = r.owed; q.last = now; q.folk = R.crew(s); return r.out.map(id => ({ t: 'haul', id })); }
  const waiting = s => shelf(s)?.here || [];
  // Поставить на место всё, что приехало: один раз. Ответ: { ids, left, whole } или null
  function take(s) {
    const q = shelf(s); if (!q || !q.here.length) return null; const ids = q.here; q.got = ALL.map(p => p.id).filter(id => q.got.includes(id) || ids.includes(id)); q.here = []; const left = ALL.length - q.got.length;
    if (!left) { const h = K.shelf(s); delete h.haul; h.hauled = true; } return { ids, left, whole: !left };
  }
  // Для экрана, ничего не меняет. null: везти нечего. id: что едет сейчас или null, p: сколько ходки пройдено, left: сколько до приезда, lies: что ещё лежит вдали
  function look(s, now, live = 0) {
    const q = shelf(s); if (!q) return null; const r = rest(q).length ? run(s, now, live) : { here: q.here, done: 0 }, lies = ALL.map(p => p.id).filter(id => !q.got.includes(id) && !r.here.includes(id)), c = piece(lies[0]), v = speed(s);
    return { got: [...q.got], here: r.here, lies, id: c?.id || null, p: c ? r.done / need(c) : 1, left: c ? (need(c) - r.done) / v : 0, speed: v, folk: R.crew(s) };
  }
  const count = s => shelf(s) ? shelf(s).got.length : K.shelf(s).hauled ? ALL.length : 0; // сколько кусков привёз и поставил игрок
  return { ALL, shelf, piece, begin, tick, waiting, take, look, count, speed };
})();
if (typeof module !== 'undefined') module.exports = Haul;
