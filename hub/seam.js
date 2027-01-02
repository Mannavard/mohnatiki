// Большая тайна планеты по шагам: кто завязывает бантики, кто тут упал раньше нас и отчего мир мохнатый. Правила и слова, ни DOM, ни картинок. Рисунки в seam-art.js, сцены с пальцем в seam-view.js.
// Тайна. Триста лет назад над планетой прошла Большая Стирка и вывернула её наизнанку, как носок. Изнанка мохнатая, поэтому всё мохнатое, корабли падают, а носки пропадают по одному. Местные, Штопальщики, вяжут пары бантиком: бантики держат шов мира.
// Игрок сначала думает, что они вредители, и сам развязывает бантики. На пятом острове край мира отгибается, и видно, кто его держал.
// Лежит в мире: s.seam = { v: 1, done: { knot: остров }, mark }. Меняется только внутри db.change(). События идут строго по порядку, пропустил на одном острове, встретишь на следующем. Старое сохранение догоняет по одному: следующее ждёт, пока город не подрастёт (mark).
// НОВОЕ СОБЫТИЕ: строка в LIST, слова в SAY, сцена в seam-view.js, реплика цели в lines.js.
const Seam = (() => {
  const W = typeof World !== 'undefined' ? World : require('../world/world.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js');
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), homes = s => R.shelf(s).built.filter(x => !x.wait).length, parts = s => K.shelf(s).parts.filter(x => !x.wait).length, isle = s => K.space(s).worlds.length + 1;
  // from: с какого острова. when: чего ждёт от города. who, goal: цель на полоске. socks, rare: чем благодарят. at: house у последнего дома, ship у корабля, camp на поляне. crew: чужая команда остаётся жить рядом
  const LIST = [
    { id: 'knot',  from: 1,  when: s => K.found(s) && homes(s) >= 4, who: 'valenok', goal: 'Развяжи дом', socks: 30, at: 'house' },
    { id: 'paper', from: 2,  when: s => homes(s) >= 3, who: 'glaz', goal: 'Разверни бумажку', socks: 40, rare: 1, at: 'camp', crew: true },
    { id: 'sewn',  from: 3,  when: s => K.whole(s) && parts(s) >= 1, who: 'valenok', goal: 'Отпори корабль', socks: 40, at: 'ship' },
    { id: 'edge',  from: 5,  when: s => parts(s) >= 1, who: 'glaz', goal: 'Что там трещит?', socks: 50, at: 'camp' },
    { id: 'clock', from: 6,  when: s => homes(s) >= 3, who: 'valenok', goal: 'Заведи ключ', socks: 50, rare: 1, at: 'camp', crew: true },
    { id: 'pairs', from: 7,  when: s => parts(s) >= 1, who: 'kisel', goal: 'Свяжи пары', socks: 60, at: 'camp' },
    { id: 'wash',  from: 8,  when: s => parts(s) >= 2, who: 'valenok', goal: 'Держи шов!', socks: 80, rare: 1, at: 'camp' },
    { id: 'turn',  from: 10, when: s => K.sock(s) || K.ended(s), who: 'kisel', goal: 'Выверни мир', socks: 100, at: 'camp' },
  ];
  const of = id => LIST.find(e => e.id === id) || null, lap = s => isle(s) * 100 + homes(s) + parts(s);
  function shelf(s) { const q = s.seam = isObj(s.seam) ? s.seam : { v: 1 }; if (!isObj(q.done)) q.done = {}; for (const k in q.done) if (!of(k) || !Number.isInteger(q.done[k]) || q.done[k] < 1) delete q.done[k]; if (!Number.isFinite(q.mark)) q.mark = 0; return q; }
  const seen = s => isObj(s.seam?.done) ? s.seam.done : {}, done = (s, id) => seen(s)[id] > 0;
  const next = s => LIST.find(e => !done(s, e.id)) || null;
  // Что ждёт игрока сейчас: id или null. Ничего не меняет
  function due(s) { const e = next(s); if (!e || isle(s) < e.from || !e.when(s)) return null; return K.ended(s) || K.last(s) || lap(s) > (Number(s.seam?.mark) || 0) ? e.id : null; }
  // Сцена сыграна. Награда и отметка одной правкой, вторая вкладка получит null
  function finish(s, id) { if (due(s) !== id) return null; const q = shelf(s), e = of(id); q.done[id] = isle(s); q.mark = lap(s); W.earn(s, e.socks); if (e.rare) K.space(s).rare += e.rare; return { id, socks: e.socks, rare: e.rare || 0 }; }
  const list = s => LIST.filter(e => done(s, e.id)).map(e => e.id);
  const crews = s => LIST.filter(e => e.crew && done(s, e.id)).map(e => e.id), here = s => crews(s).filter(id => seen(s)[id] === isle(s)); // here: кто стоит на этом острове
  const turned = s => done(s, 'turn'), friends = s => done(s, 'edge'); // turned: мир на лицевой стороне. friends: правда про Штопальщиков уже известна

  // ---- слова: [кто, лицо, текст до 60 знаков] ----
  // a: до дела, b: после, c и дальше: после второго дела. cry: крик на карте. end: строка на полоске
  const SAY = {
    knot: { name: 'Дом завязали', cry: 'РАЗВЯЗАЛИ!', end: 'Кто-то ушёл отсюда на руках',
      a: [['valenok', 'wow', 'Дом завязали. Бантом. Ночью.'], ['glaz', 'firm', 'И следы вокруг. Только ладони.'], ['kisel', 'firm', 'Вредители! Тяни за ленту.']],
      b: [['darner', 'wow', 'Ой. Держалось же…'], ['glaz', 'wow', 'Вон он! На руках убегает!'], ['valenok', 'firm', 'Это они носки связали. Ну, погоди.']] },
    paper: { name: 'Бумажная команда', cry: 'РАЗВЕРНУЛИ!', end: 'Бумажная команда отдыхает рядом',
      a: [['glaz', 'wow', 'Бумажка. Размером с корабль.'], ['valenok', 'calm', 'Внутри кто-то шуршит. Разворачивай.']],
      b: [['paper', 'warm', 'Спасибо! Нас сложили девять лет назад.'], ['kisel', 'wow', 'Вы тоже упали?'], ['paper', 'calm', 'Все падают. Потом приходят эти, с бантиками.'], ['glaz', 'firm', 'Опять они. Что им от нас надо?']] },
    sewn: { name: 'Корабль пришили', cry: 'ОТПОРОЛИ!', end: 'Стежки были очень ровные',
      a: [['valenok', 'wow', 'Корабль пришили к земле! Суровой ниткой.'], ['glaz', 'firm', 'Они нас не выпустят. Пори!']],
      b: [['darner', 'wow', 'Не надо! Край отойдёт!'], ['valenok', 'firm', 'Какой ещё край? Это наш корабль.'], ['darner', 'calm', 'Вы распороли. Нам опять шить. Всю ночь.'], ['kisel', 'calm', 'Странные вредители. Грустные.']] },
    edge: { name: 'Край мира', cry: 'ДЕРЖИТСЯ!', end: 'Вредителями были мы',
      a: [['glaz', 'wow', 'Земля трещит. По шву!'], ['darner', 'wow', 'Скорее! Один не удержу!']],
      b: [['kisel', 'wow', 'С той стороны трава. Обычная.'], ['darner', 'calm', 'Там лицо мира. А мы живём на изнанке.'], ['darner', 'calm', 'Нас вывернула Большая Стирка. Триста лет назад.'], ['glaz', 'wow', 'Так бантики держали шов?'], ['valenok', 'calm', 'А мы их развязывали. Дай сюда ленту.']],
      c: [['darner', 'warm', 'Крепко вяжешь. Научим остальных.'], ['kisel', 'warm', 'Простите нас. Мы думали, вы вредители.']] },
    clock: { name: 'Заводная команда', cry: 'ЗАВЕЛИ!', end: 'Заводная команда тикает рядом',
      a: [['valenok', 'wow', 'Жестяные. Застыли на полуслове.'], ['glaz', 'calm', 'У них кончился завод. Крути ключ.']],
      b: [['tin', 'wow', '…ите, падаем! А. Уже упали?'], ['glaz', 'calm', 'Девять лет назад.'], ['tin', 'firm', 'Мы видели её сверху. Она круглая и крутится.'], ['valenok', 'wow', 'Большая Стирка! Она вернётся?'], ['tin', 'calm', 'Она всегда делает второй круг.']] },
    pairs: { name: 'Связать пары', cry: 'СВЯЗАЛИ!', end: 'Не хватает только одной пары',
      a: [['darner', 'firm', 'Стирка близко. Вяжем всё, что есть!'], ['kisel', 'warm', 'Показывай. У меня твёрдая рука.']],
      b: [['darner', 'warm', 'Держит! Осталась самая большая пара.'], ['glaz', 'calm', 'И где второй носок?'], ['darner', 'calm', 'Его растащило по полоске. По всем островам.']] },
    wash: { name: 'Большая Стирка', cry: 'УСТОЯЛИ!', end: 'Она ушла, но не насовсем',
      a: [['glaz', 'wow', 'Небо открыло крышку!'], ['tin', 'wow', 'Это она! Второй круг!'], ['valenok', 'firm', 'Все за ленту! Держим!']],
      b: [['paper', 'wow', 'Мы мокрые. Но целые.'], ['darner', 'calm', 'Ушла. Третий раз шов не выдержит.'], ['kisel', 'firm', 'Значит, вывернем мир обратно. Сами.']] },
    turn: { name: 'Лицевая сторона', cry: 'ВОТ ТАК БЫЛО!', end: 'Трава. Просто трава',
      a: [['darner', 'warm', 'Второй носок собран. Это он, за пятку и тяни.'], ['kisel', 'calm', 'А если порвётся?'], ['darner', 'warm', 'Сшито на совесть. Тяни!']],
      b: [['darner', 'wow', 'Голова сверху. Какое всё высокое!'], ['kisel', 'wow', 'Трава. Просто трава.'], ['valenok', 'sly', 'А мы всё ещё мохнатые.'], ['glaz', 'warm', 'И ладно. Теперь можно домой.']] },
  };
  // Тронули того, кто остался рядом: говорит по очереди
  const IDLE = {
    paper: [['paper', 'warm', 'Сушимся. Нам нельзя мокнуть.'], ['paper', 'calm', 'Курс у нас на боку написан. Мелко.'], ['paper', 'sly', 'Ветер дунет, и мы готовы к взлёту.']],
    clock: [['tin', 'warm', 'Тик. Всё хорошо. Так.'], ['tin', 'calm', 'Корабль наш в разборе. Винтик к винтику.'], ['tin', 'firm', 'Заводите нас по вторникам.']],
    darner: [['darner', 'warm', 'Шов держится. Я проверяю.'], ['darner', 'calm', 'Носок пропал? Он где-то держит край.'], ['darner', 'sly', 'На руках ходить удобнее. Голове не падать.']],
    up: [['darner', 'warm', 'Ноги. Какое удобное изобретение!'], ['darner', 'calm', 'Теперь руки свободны. Не знаю, куда деть.'], ['darner', 'sly', 'Бантики оставим. Красиво же.']],
  };
  return { LIST, SAY, IDLE, of, shelf, land: shelf, done, next, due, finish, list, crews, here, turned, friends, isle };
})();
if (typeof module !== 'undefined') module.exports = Seam;
