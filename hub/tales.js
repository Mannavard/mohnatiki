// Короткие сцены троих на поворотах: какая и когда. Без браузера. Слова в lines.js, показ в tales-view.js.
// Лежит в мире: s.tales = { v: 1, seen: { home: 1, ship: 2 }, left }. 1: посмотрел, 2: поворот случился раньше, чем появились сцены, или момент прошёл. Отлёт полку не трогает: каждая сцена одна на всю игру.
// left: когда игрок в последний раз ушёл из города. По нему узнаём первое возвращение.
const Tales = (() => {
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), len = a => Array.isArray(a) ? a.length : 0, AWAY = 3 * 36e5; // столько не заходил, чтобы прошла «ночь»
  const homes = s => isObj(s.town) && Array.isArray(s.town.built) ? s.town.built.filter(x => x?.wait !== true).length : 0, fitted = s => isObj(s.ship) && Array.isArray(s.ship.parts) ? s.ship.parts.filter(x => x?.wait !== true).length : 0, woken = s => Number(s.total?.woken) || 0, lap = s => len(s.space?.worlds);
  const old = s => s.ship?.found === true && (!s.ship.haul || len(s.ship.haul.got) > 0); // корабль у города, хотя бы спальня. Последний кусок привезли: hauled, правила в haul.js
  const NEW = (typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js')).LIST.filter(m => !m.walks);
  // when: поворот случился. gone: говорить о нём уже поздно. own: зовёт не тихая минута, а само событие
  const LIST = [
    { id: 'home', when: s => homes(s) >= 1, gone: s => homes(s) >= 3 },
    { id: 'night', when: (s, c) => homes(s) >= 1 && c.slept, gone: s => lap(s) > 0 },
    { id: 'ship', when: old, gone: s => fitted(s) >= 2 || lap(s) > 0 },
    { id: 'whole', when: s => s.ship?.hauled === true, gone: s => fitted(s) >= 2 || lap(s) > 0 || old(s) && !s.ship.haul && s.ship.hauled !== true /* стоял тут всегда, не возили */ },
    { id: 'wake', when: s => woken(s) > 0, gone: s => woken(s) > 12 || lap(s) > 0 },
    { id: 'part', when: s => fitted(s) >= 1, gone: s => fitted(s) >= 3 || lap(s) > 0 },
    { id: 'monster', when: s => s.monster?.st === 'here' && s.monster.shown === true, gone: s => s.monster?.st === 'friend' },
    // новые местные: сцена сразу после дружбы, на любом острове. Закрыли игру раньше: дождётся тихой минуты
    ...NEW.map(({ id }) => ({ id, when: s => s.beasts?.[id]?.st === 'friend', gone: () => false })),
    { id: 'slick', when: s => s.slick?.st === 'friend', gone: () => false }, // Гладкие вышли из куста
    { id: 'friend', when: s => s.monster?.st === 'friend', gone: () => false },
    { id: 'fly', own: true, when: s => lap(s) > 0, gone: s => lap(s) > 1 },
  ];
  const row = id => LIST.find(r => r.id === id);
  // Завести полку: при входе в город. Всё, что уже случилось без сцен, считается прошедшим: пачкой за прошлое ничего не сыплется
  function land(s) {
    if (isObj(s.tales) && isObj(s.tales.seen)) { const q = s.tales.seen; for (const id in q) if (!row(id) || ![1, 2].includes(q[id])) delete q[id]; if (!Number.isFinite(s.tales.left)) delete s.tales.left; return false; }
    const seen = {}, c = { slept: true }; for (const r of LIST) if (r.when(s, c) || r.gone(s)) seen[r.id] = 2; s.tales = { v: 1, seen }; return true;
  }
  const seen = (s, id) => isObj(s.tales?.seen) && s.tales.seen[id] > 0;
  // Какую показать сейчас: id или null. Только одну. c.slept: вернулся после долгого перерыва
  const next = (s, c = {}) => isObj(s.tales?.seen) && LIST.find(r => !r.own && !seen(s, r.id) && r.when(s, c) && !r.gone(s))?.id || null;
  function done(s, id) { land(s); if (!row(id) || s.tales.seen[id] === 1) return false; s.tales.seen[id] = 1; return true; }
  // Моменты, которые прошли мимо: больше не ждём
  function sweep(s) { land(s); let n = 0; for (const r of LIST) if (!seen(s, r.id) && r.gone(s)) { s.tales.seen[r.id] = 2; n++; } return n; }
  const leave = (s, now) => { if (isObj(s.tales)) s.tales.left = now; }, slept = (s, now) => Number.isFinite(s.tales?.left) && now - s.tales.left >= AWAY;
  const shelf = s => LIST.filter(r => seen(s, r.id)).map(r => r.id); // что можно пересмотреть
  return { LIST, AWAY, land, next, done, sweep, seen, leave, slept, shelf };
})();
if (typeof module !== 'undefined') module.exports = Tales;
