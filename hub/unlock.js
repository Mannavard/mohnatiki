// Что уже открыто и что откроется следующим. Одно место на всю игру: его спрашивают зубы внизу, шапка, окна, подсказки, записки, Ужасий и сами страницы игр. Ни DOM, ни картинок.
// Лежит в мире: s.open = { v: 1, on: { divan: 2, purse: 2, pohod: 1 }, skip: { town: 1 } }. Меняется только внутри db.change().
// on[id]: нет, значит закрыто. 1: вещь выросла и ждёт, когда на неё нажмут. 2: открыта. В одном месте ждёт всегда не больше одной вещи, остальные стоят в очереди.
// skip: сколько раз игрок вернулся на экран (town город, divan диван), так и не нажав на новую вещь. После второго раза очередь идёт дальше: запереть игру она не может.
// Порядок это порядок строк в LIST. Новая вещь: строка здесь, место на экране в hub.js и палец в teach.js.
const Unlock = (() => {
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, len = a => Array.isArray(a) ? a.length : 0, CREW = 3; // CREW: столько жителей это сами герои
  const houses = s => isObj(s.town) && Array.isArray(s.town.built) ? s.town.built.filter(isObj) : [], site = s => isObj(s.town) && isObj(s.town.site) ? s.town.site : null, own = (s, id) => isObj(s.games) && isObj(s.games[id]) ? s.games[id] : {};
  const homes = s => houses(s).filter(x => x.wait !== true).length, folk = s => len(s.residents) - CREW, flights = s => num(own(s, 'divan').flights), fitted = s => isObj(s.ship) && Array.isArray(s.ship.parts) ? s.ship.parts.filter(x => x?.wait !== true).length : 0; // дом или деталь ещё под одеялом: сначала праздник, потом новое
  const heat = s => num(s.samovar?.lv), past = (s, ch) => !isObj(s.quest) || !isObj(s.quest.ch) || s.quest.ch[ch] > 0; // past: глава позади. Без проводника (боты, страницы игр) не держит
  const morning = s => isObj(s.dawn) && !s.dawn.end; // первое утро ещё идёт
  const lap = s => len(s.space?.worlds) > 0; // уже улетал: на новом острове открыто всё, что было
  // Носков не хватает даже на самый дешёвый следующий дом. Тот, что уже строится, не в счёт
  function poor(s) {
    const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), h = houses(s), q = site(s), n = h.length + (q ? 1 : 0); if (!n) return false; /* первый дом даром */
    const left = T.BUILDS.filter(b => b.open <= n && q?.b !== b.id && !h.some(x => x.b === b.id)).map(b => b.cost); return left.length > 0 && Math.min(...left) > num(s.socks);
  }

  // when: пора ли. door: вещь ждёт нажатия, остальные просто появляются. at: на каком экране, без него в городе. is: открыто ли, если это знает кто-то другой. late: появилось позже самих правил, старому сохранению его надо показать, а не считать знакомым. with: у кого открыто то, у того открыто и это: вещь переехала. c: что знает только сам экран
  const LIST = [
    { id: 'divan', door: true, when: s => !morning(s) && poor(s) }, /* в первое утро его выкапывают и учат летать, открывает dawn.js через хаб */                                       // первый дом уже строится, на второй нужны носки
    { id: 'purse', when: s => s.socks > 0 },                                        // кошелёк с нулём никому не нужен
    { id: 'heroes', when: s => Object.values(s.heroes || {}).some(x => x > 0) },    // герои с уровнями в шапке, на телефоне их нет
    { id: 'folk', when: s => folk(s) > 0 },
    { id: 'till', late: true, when: s => homes(s) >= (isObj(s.dawn) ? 1 : 2) },                            // дома сами сушат носки: till.js
    { id: 'help', when: s => homes(s) >= 2 }, { id: 'zoom', when: s => homes(s) >= 2 },
    { id: 'fridge', late: true, with: 'daily', when: s => heat(s) >= 4 && past(s, 'camp') }, // конец первой главы: самовар отодвинул туман, а там холодильник. Это бортовой журнал, log.js
    { id: 'scout', door: true, with: 'pohod', when: s => homes(s) >= 3 && past(s, 'camp') }, /* журнал первым: зуб карты ждёт нажатия и заслонял его */           // карта в тумане, scout.js. Поход это место на ней
    { id: 'pohod', door: true, when: s => Array.isArray(s.scout?.done) && s.scout.done.includes('trail') }, // отряд нашёл следы. Открывает та же правка, что забирает находку
    { id: 'daily', door: true, when: s => folk(s) > 0 && open(s, 'divan') && open(s, 'pohod') && open(s, 'fridge') }, // подарки и задания: им нужны три разных места
    { id: 'ship', is: s => s.ship?.found === true, when: () => false }, // приносит разведка своей сценой, find.js
    { id: 'fire', late: true, with: 'orkestr', when: s => homes(s) >= 6 && past(s, 'find') }, // вечер у костра: одна игра в день, по желанию. На дорогу она не выходит
    ...['orkestr', 'institut', 'katyshki', 'troyka'].map(id => ({ id, is: s => open(s, 'fire') || has(s) && s.open.on[id] > 0, when: () => false })),
    { id: 'energy', late: true, when: s => homes(s) >= 5 && past(s, 'settle') }, // каша, world/energy.js. Первый вечер она не тратится: обрывать его нельзя
    { id: 'monster', when: s => fitted(s) >= 1 },            // сам приход в monster.js, показывает его herald() в hub.js
    { id: 'chemodan', late: true, when: s => homes(s) >= 7 }, // собрать чемодан перед взлётом. Дверь к нему открывает сама цель
    // экран дивана: своя очередь
    { id: 'shop', at: 'divan', door: true, when: (s, c) => flights(s) > 1 && !!c.rich }, // c.rich: хватает хотя бы на одну покупку
    { id: 'crew', at: 'divan', door: true, when: s => flights(s) > 2 && folk(s) > 0 },
  ];
  const row = id => LIST.find(r => r.id === id), place = r => r.at || 'town';

  // Сохранение до этих правил. Играл хоть немного: всё, что тогда было на экране, остаётся. Ничего не начал: идёт по порядку, как новичок
  const played = s => { const p = own(s, 'pohod'), t = isObj(s.total) ? s.total : {}; return houses(s).length > 0 || !!site(s) || flights(s) > 0 || folk(s) > 0 || num(t.trips) + num(t.games) > 0 || len(p.done) + len(p.camp) + num(p.home) > 0 || isObj(p.road) || num(own(s, 'orkestr').rounds) + num(own(s, 'institut').rounds) > 0; };
  const before = (s, id) => id === 'fire' ? houses(s).length >= 4 && num(own(s, 'orkestr').rounds) + num(own(s, 'institut').rounds) > 0 : row(id).late ? false : id === 'monster' ? ['here', 'friend'].includes(s.monster?.st) || houses(s).length >= 3 : played(s); // Ужасий раньше приходил к третьему дому
  const has = s => isObj(s.open) && isObj(s.open.on);
  function open(s, id) { const r = row(id); if (!r) return open(s, 'orkestr'); /* незнакомая мини-игра живёт за тем же зубом */ if (r.is) return r.is(s); return lap(s) || (has(s) ? s.open.on[id] > 0 || !!r.with && s.open.on[r.with] > 0 : before(s, id)); }
  // Завести полку: один раз, при входе в город или в игру. Битое чинит
  function land(s) {
    if (has(s)) { const o = s.open; for (const r of LIST) if (r.with && o.on[r.with] > 0) o.on[r.id] ||= 2; for (const id in o.on) if (!row(id) || ![1, 2].includes(o.on[id])) delete o.on[id]; o.skip = isObj(o.skip) ? { town: num(o.skip.town), divan: num(o.skip.divan) } : {}; return false; }
    const on = {}; for (const r of LIST) if (!r.is && before(s, r.id)) on[r.id] = 2; s.open = { v: 1, on, skip: {} }; return true;
  }
  // Что выросло и ждёт нажатия
  const pending = (s, at = 'town') => has(s) && !lap(s) && LIST.find(r => place(r) === at && s.open.on[r.id] === 1)?.id || null;
  // Чья очередь: id или null. tired: игрок давно не замечает прошлую вещь, хватит ждать
  function next(s, { at = 'town', tired = false, ...c } = {}) { if (pending(s, at) && !tired && num(s.open.skip?.[at]) < 2) return null; return LIST.find(r => place(r) === at && !open(s, r.id) && r.when(s, c))?.id || null; }
  // Вырастить вещь. Прошлая, если её так и не нажали, становится обычной. Второй раз вернёт false
  function grow(s, id) { const r = row(id); if (!r || r.is || open(s, id)) return false; land(s); const was = pending(s, place(r)); if (was) s.open.on[was] = 2; s.open.on[id] = r.door ? 1 : 2; s.open.skip = { ...s.open.skip, [place(r)]: 0 }; return true; }
  function use(s, id) { if (!has(s) || s.open.on[id] !== 1) return false; s.open.on[id] = 2; return true; } // нажал сам
  const skip = (s, at = 'town') => { if (pending(s, at)) s.open.skip = { ...s.open.skip, [at]: num(s.open.skip?.[at]) + 1 }; }; // вернулся, а новое так и ждёт
  // Для ботов и тестов: открыть и нажать всё, что пора
  function all(s, c = {}) { const out = []; for (let id; (id = pending(s, c.at)) || (id = next(s, c));) { grow(s, id); use(s, id); out.push(id); } return out; }

  // Страница игры: закрыто, значит обратно в город. Открыто, значит на новую вещь нажали. Хранилище не работает: пускаем, помнить всё равно нечем
  // free(s): есть другая причина пустить, хотя вещь ещё закрыта (завал, rubble.js)
  function enter(id, home, free) {
    const db = World.open(); if (free?.(db.s)) return true; if (!db.saved || open(db.s, id)) { if (db.s.open?.on[id] === 1) db.change(s => use(s, id)); return true; }
    if (parent === window) { document.documentElement.hidden = true; location.replace(home); } /* window.stop() тут нельзя: он отменит и сам переход */ return false;
  }
  return { LIST, open, land, pending, next, grow, use, skip, all, enter };
})();
if (typeof module !== 'undefined') module.exports = Unlock;
