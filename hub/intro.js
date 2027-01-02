// Начало игры: кому и когда показывать. Сама сцена в start.js. Без браузера и без других файлов: его первым читает заставка, пока мир ещё не загружен.
// Отметка лежит в общем сохранении: s.space.intro = 2, единица осталась от первой версии. Начало видит только тот, кто ещё не играл: старому городу его не навязываем.
// Полка space переживает отлёт, поэтому на новом острове сцена сама не повторится.
const Intro = (() => {
  const SEEN = 2, HOMES = 3, LATEST = 7, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o); // LATEST: версия мира, которую умеет эта игра. Мир новее открыт только для чтения, отметку в него не записать
  // Корабль уже при городе. То же правило, что Ship.found, только по сырому сохранению: тест следит, чтобы они не разошлись
  const some = a => Array.isArray(a) && a.length > 0, aboard = s => { const h = isObj(s.ship) ? s.ship : {}; return h.found === true || h.woke > 0 || h.cots > 0 || some(h.up) || some(h.parts) || isObj(h.work) || h.found !== false && (some(s.space?.worlds) || isObj(s.town) && Array.isArray(s.town.built) && s.town.built.length >= HOMES); };
  // Играл хоть немного: дом, носки, спасённые, полёт или другой остров. Такому начало само не включается, оно есть в «?»
  const played = s => isObj(s) && (some(s.town?.built) || isObj(s.town?.site) || s.socks > 0 || Array.isArray(s.residents) && s.residents.length > 3 || aboard(s) || isObj(s.games) && Object.values(s.games).some(g => isObj(g) && Object.values(g).some(v => v > 0 || some(v))));
  const need = s => !(isObj(s) && isObj(s.space) && s.space.intro >= 1) && !played(s);
  // По сырой строке сохранения. Нет её или битая: новичок, ему показываем
  function raw(text) { let o = null; try { o = JSON.parse(text); } catch (e) {} return isObj(o) && o.v > LATEST ? false : need(o); }
  // Что открыть при запуске: 'story' вступление, 'splash' обычная заставка, null сразу город.
  // text: сохранение или null. store: хранилище работает. fresh: новый запуск, а не возврат из игры. game: сразу открыта игра внутри города, сцена подождёт
  function opening({ text, store, fresh, game }) { if (game) return null; if (raw(text) && (store || fresh)) return 'story'; return fresh ? 'splash' : null; } // без хранилища отметка не живёт, поэтому только при новом запуске
  function done(s) { if (!isObj(s.space)) s.space = {}; if (s.space.intro >= SEEN) return false; s.space.intro = SEEN; delete s.space.tries; return true; }
  // Который это запуск: со второго раза есть кнопка «Пропустить»
  function begin(s) { if (!isObj(s.space)) s.space = {}; return s.space.tries = (Number.isFinite(s.space.tries) ? s.space.tries : 0) + 1; }
  return { SEEN, HOMES, LATEST, aboard, played, need, raw, opening, begin, done };
})();
if (typeof module !== 'undefined') module.exports = Intro;
