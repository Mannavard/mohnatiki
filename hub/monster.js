// Правила монстра: когда приходит, сколько собрано, когда подружились. Ни DOM, ни картинок.
// Лежит в мире: s.monster = { st, need, band, at, shown, told }. Меняется только внутри db.change().
// st: 'none' ещё не пришёл, 'here' злой и ждёт, 'friend' живёт в городе. band: ключи ополченцев по порядку прихода, их пишет World.meet.
// need: сколько нужно, запоминается при приходе. shown: приход показан. told: о скольких ополченцах город уже рассказал.
const Monster = (() => {
  const M = typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), U = typeof Unlock !== 'undefined' ? Unlock : require('./unlock.js'), { CFG } = M;
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, isKey = k => typeof k === 'string' && /^[0-2]{4}$/.test(k);
  function shelf(s) { // чинит битое, лишнего не выдумывает
    const m = s.monster = isObj(s.monster) ? s.monster : {}; if (!['here', 'friend'].includes(m.st)) m.st = 'none'; if (m.st === 'none') { m.band = []; return m; }
    m.need = int(m.need) || CFG.NEED; m.band = (Array.isArray(m.band) ? m.band : []).filter(isKey).slice(0, m.need); m.shown = m.shown === true; m.told = Math.min(int(m.told), m.band.length); return m;
  }
  const here = s => shelf(s).st === 'here', friend = s => shelf(s).st === 'friend', count = s => shelf(s).band.length, ready = s => here(s) && count(s) >= shelf(s).need;
  // Пришёл, как только город дорос и до него дошла очередь (unlock.js). С этой правки World.meet считает ополчение. Ответ: true, если именно сейчас
  function arrive(s, now) { const m = shelf(s); if (m.st !== 'none' || R.built(s) < CFG.FROM || !U.open(s, 'monster')) return false; Object.assign(m, { st: 'here', need: CFG.NEED, band: [], at: now, shown: false, told: 0 }); return true; }
  // Сколько пополнения, о котором ещё не говорили
  function news(s) { const m = shelf(s), n = m.st === 'here' ? m.band.length - m.told : 0; if (n) m.told = m.band.length; return n; }
  // Защекотали. Досмотрел, пропустил, вторая вкладка: дорога одна, второй раз вернётся false
  function win(s, now) { if (!ready(s)) return false; const m = shelf(s); m.st = 'friend'; m.won = now; return true; }
  // Посадить Ужасия, когда он летает с нами. Сколько раз за день пересядет, столько и пересядет
  const seat = (s, id) => { const W = typeof World !== 'undefined' ? World : require('../world/world.js'); if (W.post(s) === null || !W.POSTS.some(p => p.id === id)) return false; if (s.monster.post !== id) s.monster.post = id; W.count(s, 'seats'); return true; };
  return { seat, shelf, here, friend, count, ready, arrive, news, win };
})();
if (typeof module !== 'undefined') module.exports = Monster;
