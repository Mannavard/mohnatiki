// Вступление «Крушение»: кому и когда показывать. Без браузера и без других файлов: его первым читает заставка, пока мир ещё не загружен.
// Отметка лежит в общем сохранении: s.space.intro = 1. Полка space переживает отлёт, поэтому на новой планете сцена сама не повторится.
const Intro = (() => {
  const SEEN = 1, LATEST = 5, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o); // LATEST: версия мира, которую умеет эта игра. Мир новее открыт только для чтения, отметку в него не записать
  const need = s => !(isObj(s) && isObj(s.space) && s.space.intro >= SEEN);
  // По сырой строке сохранения. Нет её или битая: новичок, ему показываем
  function raw(text) { let o = null; try { o = JSON.parse(text); } catch (e) {} return isObj(o) && o.v > LATEST ? false : need(o); }
  // Что открыть при запуске: 'story' вступление, 'splash' обычная заставка, null сразу город.
  // text: сохранение или null. store: хранилище работает. fresh: новый запуск, а не возврат из игры. game: сразу открыта игра внутри города, сцена подождёт
  function opening({ text, store, fresh, game }) { if (game) return null; if (raw(text) && (store || fresh)) return 'story'; return fresh ? 'splash' : null; } // без хранилища отметка не живёт, поэтому только при новом запуске
  function done(s) { if (!isObj(s.space)) s.space = {}; if (!need(s)) return false; s.space.intro = SEEN; return true; }
  return { SEEN, LATEST, need, raw, opening, done };
})();
if (typeof module !== 'undefined') module.exports = Intro;
