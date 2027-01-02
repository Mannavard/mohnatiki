// Бортовой журнал: холодильник помнит ночь аварии и отдаёт её по страничке. Каждая запись: что случилось, улика и куда за ней идти. Правила и слова, ни DOM, ни картинок. Вид в log-view.js.
// Лежит в мире: s.log = { v: 1, got: { n1: 1 | 2 }, met: { radist: '2011' }, seek }. got: 1 проступила, 2 прочитана. met: кого нашли по записке. seek: кого ищем сейчас, его огонёк мигает (lights.js). Меняется только внутри db.change().
// Тайна первого острова: двигатель выключили изнутри. Эта планета роняет всех, а с горячим двигателем не сели бы живыми: нас спас тот, кто летел без билета. Кто он, говорит последняя запись.
// Намёки на большую тайну: мы не первые (n4, n5), планета что-то делает со всеми. Почему, здесь не объясняем: чужие команды и аборигены придут позже.
// НОВАЯ ЗАПИСЬ: строка в NOTES. Строки до 60 знаков. find: кого искать, его слова при пробуждении в divan/js/wake.js. go: куда ведёт кнопка, если искать надо не человека.
const Log = (() => {
  const U = typeof Unlock !== 'undefined' ? Unlock : require('./unlock.js'), B = typeof Rubble !== 'undefined' ? Rubble : require('./rubble.js');
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), homes = s => (Array.isArray(s.town?.built) ? s.town.built : []).filter(x => x?.wait !== true).length, parts = s => (Array.isArray(s.ship?.parts) ? s.ship.parts : []).filter(x => x?.wait !== true).length, met = (s, id) => isObj(s.log?.met) && id in s.log.met;
  const WHO = { radist: 'Радист', duty: 'Дежурная' };
  const NOTES = [
    { id: 'n1', when: () => true, from: 'Ночь аварии, 02:14', text: ['Двигатель выключили изнутри.', 'Экипаж этого не делал.'], tip: 'Шаги слышал радист. Его огонёк мигает.', find: 'radist',
      talk: [['valenok', 'Изнутри? Мы втроём были в рубке.', 'wow'], ['kisel', 'Значит, на борту был кто-то ещё.', 'firm'], ['glaz', 'Радист слышал шаги. Летим за ним!', 'firm']] },
    { id: 'n2', when: s => met(s, 'radist'), from: 'Рассказ радиста', text: ['Шаги были босые. Шли от грузового люка.', 'Там летел кто-то без билета.'], tip: 'Следующая страница вырвана. Она под завалом.', go: 'rubble',
      talk: [['glaz', 'Без билета? Мы проверяли каждую камеру.', 'wow'], ['valenok', 'Страницу вырвало при ударе. Разберём завал.', 'firm']] },
    { id: 'n3', when: s => B.n(s) >= 2 || homes(s) >= 5 || s.ship?.found === true, from: 'Вырванная страница, 02:16', text: ['Он закрыл пробоину собой.', 'Держал её, пока мы падали.'], tip: 'Его видела дежурная. Она спит в тумане.', find: 'duty',
      talk: [['kisel', 'Он не ломал корабль. Он его держал.', 'wow'], ['glaz', 'Тогда зачем выключил двигатель?', 'calm'], ['valenok', 'Спросим дежурную. Её огонёк мигает.', 'firm']] },
    { id: 'n4', when: s => met(s, 'duty'), from: 'Рассказ дежурной', text: ['Он сказал: эта планета роняет всех.', 'И заплакал. Он был очень большой.'], tip: 'Проверим курс на корабле. Корабль в тумане.', go: 'ship',
      talk: [['glaz', 'Всех? Значит, мы не первые.', 'wow'], ['kisel', 'Найдём корабль и проверим курс.', 'firm']] },
    { id: 'n5', when: s => s.ship?.found === true, from: 'Карта курса', text: ['Курс цел. Нас там ждут.', 'А здесь кто-то отметил чужие падения. Много.'], tip: 'Крестики стоят не нашей рукой.',
      talk: [['glaz', 'Здесь падали до нас. И не раз.', 'wow'], ['kisel', 'Где-то рядом чужие команды. Или их следы.', 'calm'], ['valenok', 'Чиним корабль. И ищем этого, большого.', 'firm']] },
    { id: 'n6', when: s => parts(s) >= 1, from: 'Свежая запись. Ещё тёплая', text: ['Простите за двигатель. С\u00a0ним вы бы не сели.', 'Я\u00a0рядом, за пуфиком. Рычу от стеснения.'], tip: 'Отдел проверки планет. Эта не прошла.',
      talk: [['valenok', 'Так это он рычит за туманом!', 'wow'], ['kisel', 'Голодный и один. Пойдём знакомиться.', 'warm']] },
  ];
  const note = id => NOTES.find(n => n.id === id) || null, on = s => U.open(s, 'fridge');
  // Завести полку. Старое сохранение, где корабль уже чинят, никого не ищет: записи просто проступают по очереди
  function shelf(s) {
    const fresh = !isObj(s.log), q = s.log = fresh ? { v: 1 } : s.log; for (const k of ['got', 'met']) if (!isObj(q[k])) q[k] = {}; for (const id in q.got) if (!note(id) || ![1, 2].includes(q.got[id])) delete q.got[id];
    if (fresh && (homes(s) >= 4 || s.ship?.found === true)) for (const id in WHO) q.met[id] = ''; if (!WHO[q.seek] || id2(q, q.seek)) q.seek = null; return q;
  }
  const id2 = (q, id) => id in q.met, unread = s => on(s) && isObj(s.log?.got) ? NOTES.find(n => s.log.got[n.id] === 1)?.id || null : null, read = (s, id) => s.log?.got?.[id] === 2, shelfed = s => NOTES.filter(n => s.log?.got?.[n.id] > 0);
  // Проступила ли новая запись: по одной, пока прошлую не прочли, следующей нет
  const due = s => on(s) && !unread(s) ? NOTES.find(n => !s.log?.got?.[n.id] && n.when(s)) || null : null, order = n => NOTES.indexOf(n);
  const fresh = s => { const n = due(s); return n && (!order(n) || read(s, NOTES[order(n) - 1].id)) ? n : null; }; // следующая запись проступит сейчас. Ничего не меняет
  function tick(s) { const n = fresh(s); if (!n) return null; shelf(s).got[n.id] = 1; return n.id; }
  function open(s, id) { const q = shelf(s), n = note(id); if (!n || !q.got[id]) return null; const first = q.got[id] === 1; q.got[id] = 2; if (first && n.find && !id2(q, n.find)) q.seek = n.find; return { note: n, first }; }
  const seek = s => s.log?.seek || null, found = (s, who, k) => { const q = shelf(s); if (!WHO[who] || id2(q, who)) return false; q.met[who] = k; if (q.seek === who) q.seek = null; return true; };
  return { NOTES, WHO, note, on, shelf, land: shelf, unread, read, list: shelfed, fresh, tick, open, seek, met, found };
})();
if (typeof module !== 'undefined') module.exports = Log;
