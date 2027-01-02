// Проводник: одна главная цель, главы и награды. Что делать сейчас, что ждать и чем заняться пока. Ни DOM, ни картинок. Показывает полоска в hub.js, реплики героев в lines.js (goals).
// Лежит в мире: s.quest = { v: 2, lap, done: { id: 1 | 2 }, ch: { id: 1 | 2 }, said, told: { id, n } }. Меняется только внутри db.change().
// done: 1 сделано и оплачено, 2 сделано до появления проводника или прошло мимо: за это не платим и не празднуем. ch: то же про главы. lap: сколько раз уже улетали, на новом острове цепочка другая.
// said: { id: 1 }, о каких целях герой уже сказал. told: какой счёт игрок видел в прошлый раз, по нему видно, что игра продвинула цель.
//
// НОВАЯ ЦЕЛЬ (шаги 13-16): строка в rows нужной главы и реплика с тем же id в lines.js. Больше ничего. Порядок строк это порядок рассказа, но впереди всегда то, что можно сделать сейчас.
//   have(s): сколько сделано, n: сколько надо (без n одна). act: что делать, вид действия из DO. can(s): уже можно браться. gone(s): сюжет ушёл дальше, цель больше не держим: так ни одна не запрёт главу.
//   free: цель по желанию (новые местные). Её видно, пока она есть, но конца главы она не держит и в нитку не считается.
//   pay: носки. Ноль там, где уже платит кто-то другой: новоселье за дом, находка за деталь, корзины, подарки, сама сцена. Дважды за одно не платим.
const Quest = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), U = typeof Unlock !== 'undefined' ? Unlock : require('./unlock.js'), S = typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js'), G = typeof Slick !== 'undefined' ? Slick : require('./slick.js');
  const N = typeof Next !== 'undefined' ? Next : require('./next.js'), M = typeof Monster !== 'undefined' ? Monster : require('./monster.js'), Y = typeof Daily !== 'undefined' ? Daily : require('./daily.js'), TL = typeof Till !== 'undefined' ? Till : require('./till.js'), E = typeof Energy !== 'undefined' ? Energy : require('../world/energy.js'), C = typeof Scout !== 'undefined' ? Scout : require('./scout.js'), H = typeof Haul !== 'undefined' ? Haul : require('./haul.js'), B = typeof Rubble !== 'undefined' ? Rubble : require('./rubble.js'), SM = typeof Seam !== 'undefined' ? Seam : require('./seam.js'), L = typeof Log !== 'undefined' ? Log : require('./log.js'), D = typeof Dawn !== 'undefined' ? Dawn : require('./dawn.js');
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0, own = (s, id) => isObj(s.games?.[id]) ? s.games[id] : {}, total = (s, k) => num(s.total?.[k]);
  const homes = s => R.shelf(s).built.filter(x => !x.wait).length, home = (s, b) => R.shelf(s).built.some(x => x.b === b && !x.wait), parts = s => K.shelf(s).parts.filter(x => !x.wait).length, part = (s, p) => K.shelf(s).parts.some(x => x.p === p && !x.wait);
  const played = (s, id) => Math.max(total(s, 'play:' + id), num(own(s, id).rounds)), woke = s => K.found(s) ? K.shelf(s).woke : 0, band = s => M.friend(s) ? 1e9 : M.here(s) ? M.count(s) : 0;

  const house = (id, b, who, text) => ({ id, who, text, have: s => +home(s, b), act: ['home', b] }), fix = (id, p, who, text) => ({ id, who, text, have: s => +part(s, p), act: ['part', p] });
  const early = s => K.whole(s) && !H.count(s); // корабль стоит тут с тех пор, как его ещё не возили: везти нечего, цель молча закрыта
  const V = typeof Samovar !== 'undefined' ? Samovar : require('./samovar.js'), heat = (lv, who, text, gone) => ({ id: 'sam' + lv, who, text, have: s => +(V.level(s) >= lv), act: ['samovar'], gone });
  const game = (id, who, text, pay, gone) => ({ id, who, text, pay, have: s => +(played(s, id) > 0), can: s => U.open(s, id), act: ['go', id], gone: s => parts(s) >= gone });

  // ---- первый круг ----
  // next: загадка, чья тень видна в конце нитки. cry: крик в конце главы. from: по этому старое сохранение узнаёт свою главу
  // after: что случается сразу после главы, кричит не герой, а сюжет. Показывает hub.js (AFTER)
  const note = (id, who, text, gone) => ({ id: 'log' + id, who, text, have: s => +L.read(s, 'n' + id), can: s => !!(L.unread(s) || L.seek(s)), /* непрочитанной может быть и запись пораньше: сначала её. Ждём человека с огонька: летим за ним */ act: ['log'], gone }), find = (id, who, text, gone) => ({ id, who, text, pay: 10, have: s => +L.met(s, id), can: s => L.seek(s) === id, act: ['go', 'divan'], gone });
  const rub = (n, who, text, gone, can = () => true) => ({ id: 'rub' + n, who, text, have: s => +(B.n(s) >= n), can: s => B.next(s) != null && can(s), act: ['rubble'], gone: s => isObj(s.rubble) && !B.left(s).length || gone(s) }); // полки ещё нет: мир только заводят, завал впереди
  const afar = s => K.found(s) || homes(s) >= 6; // сюжет ушёл далеко вперёд: записки и завалы главу уже не держат
  const dawn = (id, who, text, n) => ({ id, who, text, n, have: s => D.have(s, id), can: s => D.step(s) === id, act: ['dawn', id], gone: s => !D.on(s), skip: s => !isObj(s.dawn) }); // skip: этой цели в его истории не было, в нитку главы она не идёт
  // Большая тайна, seam.js: события ждут своего острова, главу не держат, платят сами
  const made = {}, seam = id => { const e = SM.of(id); return made[id] ||= { id: 'seam' + id, who: e.who, text: e.goal, free: true, have: s => +SM.done(s, id), can: s => SM.due(s) === id, act: ['seam', id] }; };
  // первое утро: dawn.js. У старой игры его не было
  const FIRST = [
    { id: 'camp', name: 'Первый лагерь', cry: 'ЛАГЕРЬ СТОИТ!', next: 'fridge', pay: 15, from: () => true, rows: [
      dawn('junk', 'valenok', 'Собери обломки', D.JUNK.length),
      { id: 'sofa', who: 'glaz', text: 'Лети к огонькам', pay: 5, have: s => +(num(own(s, 'divan').flights) > 0), can: s => U.open(s, 'divan'), act: ['go', 'divan'], gone: s => homes(s) >= 3 },
      { id: 'first', who: 'valenok', text: 'Поставь первый дом', have: s => +(R.built(s) > 0 || !!R.shelf(s).site), act: ['home'] },
      heat(2, 'valenok', 'Почини самовар', s => homes(s) >= 2),
      { id: 'door', who: 'kisel', text: 'Открой дом', have: s => +(homes(s) >= 1), act: ['home'] },
      { id: 'till', who: 'kisel', text: 'Забери носки у дома', have: s => +(total(s, 'till') > 0), can: s => U.open(s, 'till'), act: ['till'], gone: s => homes(s) >= 5 },
      dawn('couch', 'valenok', 'Кто там ворчит?', D.DIG), dawn('socks', 'glaz', 'Сними носки', D.SOCKS.length), dawn('radar', 'valenok', 'Собери радар'),
      heat(3, 'kisel', 'Согрей самовар', s => homes(s) >= 4),
      rub(1, 'valenok', 'Разбери завал', s => homes(s) >= 2, s => !D.on(s)),
      { id: 'home2', who: 'valenok', text: 'Построй второй дом', n: 2, have: homes, act: ['home'] },
      heat(4, 'glaz', 'Отгони туман', s => homes(s) >= 5 || H.count(s) > 0),
    ] },
    { id: 'settle', name: 'Бортовой журнал', cry: 'КТО ТАМ?!', next: 'beast', pay: 25, after: 'growl', from: s => homes(s) >= 2, rows: [
      note(1, 'glaz', 'Прочти журнал', s => homes(s) >= 4),
      find('radist', 'glaz', 'Найди радиста', s => homes(s) >= 5),
      note(2, 'kisel', 'Что слышал радист?', s => homes(s) >= 5),
      { id: 'shop', who: 'valenok', text: 'Прокачай диван', pay: 10, have: s => +Object.values(isObj(own(s, 'divan').up) ? own(s, 'divan').up : {}).some(n => n > 0), can: s => U.open(s, 'shop'), act: ['go', 'divan'], gone: s => homes(s) >= (U.open(s, 'shop') ? 4 : 3) },
      { id: 'home3', who: 'glaz', text: 'Построй третий дом', n: 3, have: homes, act: ['home'] },
      rub(2, 'valenok', 'Найди страницу', s => homes(s) >= 5, s => L.met(s, 'radist')), // о странице знает радист
      note(3, 'glaz', 'Прочти страницу', s => homes(s) >= 5),
    ] },
    { id: 'find', name: 'Кто рычит?', cry: 'НАШЛИСЬ!', next: 'ship', pay: 20, rare: 1, from: s => homes(s) >= 3, rows: [
      { id: 'trail', who: 'glaz', text: 'Отправь отряд', have: s => +C.has(s, 'trail'), can: s => U.open(s, 'scout'), act: ['scout'] },
      heat(5, 'valenok', 'Согрей весь берег', s => K.found(s) || homes(s) >= 6),
      { id: 'trip', who: 'glaz', text: 'Сходи в поход', pay: 15, have: s => +(total(s, 'trips') > 0), can: s => U.open(s, 'pohod'), act: ['go', 'pohod'], gone: s => homes(s) >= 6 || parts(s) >= 1 },
      { id: 'home4', who: 'valenok', text: 'Построй четвёртый дом', n: 4, have: homes, act: ['home'], gone: K.found },
      find('duty', 'glaz', 'Найди дежурную', afar),
      note(4, 'kisel', 'Что видела дежурная?', afar),
      { id: 'gift', who: 'kisel', text: 'Забери подарки', have: s => +(num(s.daily?.cal) > 0), can: s => Y.active(s), act: ['gifts'], gone: s => homes(s) >= 5 },
      { id: 'ship', who: 'glaz', text: 'Найди корабль', have: s => +K.found(s), can: s => U.open(s, 'scout'), act: ['scout'] },
    ] },
    { id: 'wake', name: 'Спящий корабль', cry: 'ВЕСЬ БЕРЕГ СВЕТИТСЯ!', next: 'patch', pay: 40, from: K.found, rows: [
      note(5, 'glaz', 'Проверь курс', s => parts(s) >= 1),
      { id: 'bunk', who: 'valenok', text: 'Притащи спальню', have: s => +(H.count(s) > 0), can: K.found, act: ['haul'], gone: early },
      { id: 'wake1', who: 'kisel', text: 'Разбуди первого', have: s => +(woke(s) > 0), can: K.bunk, act: ['wake'], gone: s => K.bunk(s) && !K.asleep(s).length },
      { id: 'home5', who: 'valenok', text: 'Построй пятый дом', n: 5, have: homes, act: ['home'], gone: s => parts(s) >= 1 },
      heat(6, 'valenok', 'Пусть самовар кипит', s => parts(s) >= 2),
      { id: 'wake10', who: 'valenok', text: 'Разбуди десятерых', n: 10, have: woke, can: K.bunk, act: ['wake'], gone: s => K.bunk(s) && !K.asleep(s).length },
    ] },
    { id: 'build', name: 'Собрать корабль', cry: 'СОБРАЛИ!', next: 'glass', pay: 150, rare: 1, from: s => K.found(s) && homes(s) >= 4 || parts(s) > 0 || !!K.shelf(s).work, rows: [ seam('knot'),
      { id: 'tow', who: 'kisel', text: 'Притащи корабль', n: H.ALL.length, have: H.count, can: K.found, act: ['haul'], gone: early },
      house('yarn', 'yarn', 'glaz', 'Построй Клубок'), fix('patch', 'patch', 'valenok', 'Залатай корабль'),
      note(6, 'glaz', 'Кто это написал?', s => parts(s) >= 3),
      house('jar', 'jar', 'glaz', 'Построй контору'), fix('pilot', 'pilot', 'kisel', 'Посади огурца за руль'),
      house('clock', 'clock', 'kisel', 'Построй Будильню'), fix('bell', 'bell', 'valenok', 'Поставь будильник'),
      house('washer', 'washer', 'valenok', 'Построй Баню'), fix('motor', 'motor', 'valenok', 'Поставь мотор'),
      { id: 'band', who: 'valenok', text: 'Собери ополчение', n: 10, pay: 30, slow: true, have: band, can: s => M.here(s) && M.shelf(s).shown || M.friend(s), act: ['army'], gone: s => parts(s) >= 4 || M.friend(s) },
    ] },
    { id: 'fly', name: 'Взлететь', next: '?', from: s => parts(s) >= 4, rows: [
      game('chemodan', 'valenok', 'Собери чемодан', 30, 5),
      house('tv', 'tv', 'glaz', 'Построй Телетеатр'), fix('glass', 'glass', 'kisel', 'Вставь лобовой телевизор'), house('lamp', 'lamp', 'glaz', 'Построй Торшер'), fix('button', 'button', 'valenok', 'Пришей пуговицу'),
      { id: 'fly', who: 'kisel', text: 'Взлетай!', have: () => 0, can: K.ready, act: ['fly'] }, // кончается отлётом: платит он сам
    ] },
  ];
  // ---- новые острова: всё уже умеют, поэтому коротко. На каждом своя первая цель: попробовать улучшение, с которым тут проснулись ----
  // Ключ: сколько отлётов позади. gone: не захотел, глава не держит
  // Новый местный ждёт: одна цель на каждого, пока с ним не подружились. Встретить его ведёт den: отряд к логову. Сами правила в monster.js
  const at = (s, id) => isObj(s.beasts?.[id]) && ['here', 'friend'].includes(s.beasts[id].st) && s.beasts[id].n === M.isle(s) ? M.shelf(s, id) : null, mob = ({ id, goal: [who, text], want }) => ({ id, who, text, n: want.n, free: true, have: s => at(s, id)?.fed || 0, can: s => at(s, id)?.shown === true, act: ['mob', id], gone: s => M.friend(s, id) && !at(s, id) });
  const MOBS = (typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js')).LIST.filter(m => !m.walks).map(mob), den = { id: 'den', who: 'glaz', text: 'Узнай, кто сопит', free: true, have: () => 0, can: s => !!M.due(s) && C.why(s) !== 'none' && C.look(s, 0).st !== 'rare', act: ['scout'] };
  // Гладкие: сначала по следу, потом к кусту, пока из него не вышли. Примеряют: цель молчит, торопиться некуда
  const SLED = { id: 'sled', who: 'glaz', text: 'Иди по гладкому следу', free: true, have: () => 0, can: s => G.wants(s) && ['idle', 'away', 'back'].includes(C.look(s, 0).st) && C.look(s, 0).next?.id === 'trace', act: ['scout'] }, BUSH = { id: 'bush', who: 'glaz', text: 'Загляни в куст', free: true, have: s => +(G.friend(s) && G.shelf(s).home === M.isle(s)), can: s => G.around(s) === 'bush' && !G.look(s, 0).rest, act: ['slick'], gone: s => G.friend(s) && G.shelf(s).home !== M.isle(s) };
  const late = s => parts(s) >= 3, since = (s, k) => total(s, k) > 0;
  const NEW = {
    1: { id: 'new1', who: 'kisel', text: 'Подружи четыре дома', n: 4, pay: 20, have: s => R.shelf(s).built.filter(x => x.pal).length, act: ['more'], gone: late },
    2: { id: 'new2', who: 'glaz', text: 'Поменяй двоим уши', pay: 20, have: s => +since(s, 'swaps'), can: s => U.open(s, 'folk') && homes(s) > 0, act: ['ears'], gone: late },
    3: { id: 'new3', who: 'glaz', text: 'Открой посылку', pay: 20, have: s => +since(s, 'parcels'), can: s => Y.active(s), act: ['post'], gone: late },
    4: { id: 'new4', who: 'valenok', text: 'Посади Ужасия', pay: 20, have: s => +since(s, 'seats'), act: ['army'], gone: late },
    5: { id: 'new5', who: 'glaz', text: 'Построй пять домов', n: 5, pay: 40, have: homes, act: ['more'], gone: late },
    6: { id: 'new6', who: 'valenok', text: 'Строй два дома сразу', pay: 40, have: s => +since(s, 'second'), act: ['pair'], gone: late },
    7: { id: 'new7', who: 'kisel', text: 'Разбуди двадцать', n: 20, pay: 40, have: woke, act: ['wake'], gone: s => !K.asleep(s).length },
    8: { id: 'new8', who: 'kisel', text: 'Встреть диван', pay: 40, have: s => +since(s, 'sofa'), can: s => !!s.till, act: ['till'], gone: late },
    9: { id: 'new9', who: 'glaz', text: 'Собери полоски', n: S.STRIPES, pay: 100, have: s => K.ended(s) ? S.STRIPES : K.stripes(s).length, act: ['stars'] },
  };
  const bare = s => K.last(s) && !K.ended(s) && !K.sock(s); // последний носок ещё не собран: старое сохранение эту главу не перепрыгнет
  const SEAMS = SM.LIST.map(e => seam(e.id));
  const AGAIN = [
    { id: 'camp2', name: 'Новый лагерь', cry: 'ЛАГЕРЬ!', next: 'patch', pay: 40, from: () => true, rows: [
      { id: 'again3', who: 'valenok', text: 'Построй три дома', n: 3, have: homes, act: ['home'] },
      { id: 'again10', who: 'kisel', text: 'Разбуди десятерых', n: 10, have: woke, act: ['wake'], gone: s => !K.asleep(s).length },
    ] },
    { id: 'new', name: 'Новое дело', cry: 'ОГО!', next: 'glass', pay: 30, from: s => homes(s) >= 3, rows: Object.values(NEW) },
    { id: 'build2', name: 'Собрать корабль', cry: 'СОБРАЛИ!', next: 'glass', pay: 100, from: s => parts(s) > 0 && !bare(s), rows: [...SEAMS, ...MOBS, BUSH, { id: 'parts5', who: 'glaz', text: 'Почини корабль', n: 5, have: parts, act: ['parts'] }, den, SLED] },
    { id: 'fly2', name: 'Взлететь', next: '?', from: s => parts(s) >= 5 && !bare(s), rows: [...SEAMS, fix('button2', 'button', 'valenok', 'Пришей пуговицу'), { id: 'fly2', who: 'valenok', text: 'Взлетай!', have: () => 0, can: K.ready, act: ['fly'] }, ...MOBS, BUSH, SLED] },
  ];
  // ---- после концовки: торопиться некуда, улетать больше не надо ----
  const PEACE = [{ id: 'peace', name: 'Просто жить', cry: 'ДОМА!', next: 'till', pay: 300, from: () => true, rows: [...SEAMS, ...MOBS, BUSH,
    { id: 'all10', who: 'valenok', text: 'Построй весь город', n: T.BUILDS.length, have: homes, act: ['home'] },
    { id: 'all81', who: 'kisel', text: 'Найди всех до одного', n: 81, quiet: true /* сколько их было, никто не помнит */, have: s => s.residents.length, can: s => U.open(s, 'pohod'), act: ['go', 'pohod'] }, den, SLED,
  ] }, { id: 'tea', name: 'Просто жить', next: 'till', from: () => false, rows: [...SEAMS, ...MOBS, BUSH, den, SLED, { id: 'nap', who: 'glaz', text: 'Покатай диван', have: () => 0, act: ['go', 'divan'] }] }];
  const lap = s => K.space(s).worlds.length, ALL = [...FIRST, ...AGAIN, ...PEACE], mine = {};
  const again = n => mine[n] ||= AGAIN.map(c => c.id === 'new' ? { ...c, rows: [NEW[n]] } : c), chapters = s => K.ended(s) ? PEACE : lap(s) ? again(Math.min(lap(s), 9)) : FIRST, row = id => ALL.flatMap(c => c.rows).find(r => r.id === id) || null;

  // ---- что сделано ----
  const need = r => r.n || 1, have = (s, r) => Math.max(0, Math.min(need(r), Math.floor(num(r.have(s))))), full = (s, r) => r.have(s) >= need(r), past = (s, r) => !!r.gone?.(s);
  // Полка. Её нет или улетели на новый остров: сначала всё, что уже позади, отмечаем двойкой. Глава та, до которой дошёл сюжет
  function shelf(s) {
    const q = s.quest, n = lap(s);
    if (isObj(q) && q.lap === n && isObj(q.done) && isObj(q.ch)) { for (const o of [q.done, q.ch]) for (const k in o) if (![1, 2].includes(o[k])) delete o[k]; if (!isObj(q.told)) q.told = {}; if (!isObj(q.said)) q.said = {}; if (q.v !== 2) { q.v = 2; const list = chapters(s), at = list.findLastIndex(c => q.ch[c.id]); for (const c of list.slice(0, Math.max(0, at))) q.ch[c.id] ||= 2; } /* глав стало больше: пройденное раньше второй раз не празднуем */ return q; }
    const list = chapters(s), at = list.findLastIndex(c => c.from(s)), o = s.quest = { v: 2, lap: n, done: {}, ch: {}, said: {}, told: {} };
    for (const [i, c] of list.entries()) { if (i > at) break; for (const r of c.rows) if (i < at && !r.free || full(s, r) || past(s, r)) o.done[r.id] = 2; if (c.pay && c.rows.every(r => r.free || o.done[r.id])) o.ch[c.id] = 2; } return o;
  }
  const chapter = s => { const q = shelf(s), l = chapters(s); return l.find(c => !q.ch[c.id]) || l.at(-1); };
  const over = (s, r) => shelf(s).done[r.id] > 0 || full(s, r) || past(s, r);
  // Что можно забрать прямо сейчас: за цели и за главу разом. null: нечего
  function prize(s) {
    const q = shelf(s), c = chapter(s), ids = c.rows.filter(r => r.pay && !q.done[r.id] && full(s, r)).map(r => r.id), end = !!c.pay && c.rows.every(r => r.free || over(s, r)); if (!ids.length && !end) return null;
    return { ids, end: end ? c.id : null, socks: ids.reduce((n, id) => n + row(id).pay, 0) + (end ? c.pay : 0), rare: end ? c.rare || 0 : 0 };
  }
  // Забрать. Награда и отметка одной правкой, второй раз и вторая вкладка получат null. Носки приходят подарком: записку «заработай носки» не двигают
  function take(s) {
    const p = prize(s); if (!p) return null; const q = shelf(s); sweep(s); for (const id of p.ids) q.done[id] = 1; if (p.end) { for (const r of chapter(s).rows) if (!r.free) q.done[r.id] ||= 2; q.ch[p.end] = 1; }
    W.earn(s, p.socks); if (p.rare) K.space(s).rare += p.rare; return p;
  }
  // Отметить сделанное, за что платить не надо. Ответ: что закрылось сейчас. Мимо прошедшее закрывается молча
  function sweep(s) { const q = shelf(s), out = []; for (const r of chapter(s).rows) { if (q.done[r.id]) continue; if (full(s, r)) { if (!r.pay) { q.done[r.id] = 1; out.push(r.id); } } else if (past(s, r)) q.done[r.id] = 2; } return out; }

  const due = s => { const q = shelf(s); return chapter(s).rows.some(r => !q.done[r.id] && (full(s, r) ? !r.pay : past(s, r))); }; // есть ли что отмечать

  // ---- что делать ----
  // DO: samovar (греть), heat (греется), open { b }, fit { p }, build { b }, mend { p }, up { n }, go { to: divan, pohod или игра }, till, gifts, army, fly, scout { st }, log (прочесть запись), rubble { id } (разобрать завал), seam { id } (событие тайны), haul (поставить приехавший кусок): можно сейчас. save { cost, have }: копим. site, part, trek (отряд в пути), tow (корабль тащат), soon: само дойдёт. meal: каша варится
  const READY = ['open', 'fit', 'build', 'mend', 'up', 'go', 'till', 'gifts', 'fly', 'scout', 'haul', 'stars', 'post', 'ears', 'seat', 'mob', 'slick', 'samovar', 'log', 'rubble', 'dawn', 'seam'], rank = (r, a, fed = true) => r.slow ? 3 : a.do === 'go' && !fed ? 2 : READY.includes(a.do) ? 1 : a.do === 'save' ? 2 : 4;
  const save = (s, cost, pic) => ({ do: 'save', cost, have: s.socks, pic });
  function raise(s, b) { // дом b, а если его пока нельзя или он не назван, то следующий по цене
    const t = R.shelf(s), w = R.waiting(s)[0]; if (w) return { do: 'open', b: w.b }; if (t.site && !R.idle(s)) return { do: 'site', b: t.site.b }; const want = b && !R.taken(s, b) && R.buildOpen(s, T.build(b)) ? T.build(b) : N.house(s); if (want && !R.free(s).length && B.next(s) != null) return DO.rubble(s); /* место есть, но завалено */ if (want && !R.free(s).length) return t.site ? { do: 'site', b: t.site.b } : DO.samovar(s, true); /* строить негде: самовар отодвинет туман */ if (!want) return t.site ? { do: 'site', b: t.site.b } : { do: 'soon' };
    return s.socks >= R.price(s, want) ? { do: 'build', b: want.id } : save(s, R.price(s, want), 'house:' + want.id);
  }
  function repair(s, id) {
    const f = K.waiting(s)[0], p = S.part(id), why = K.why(s, id); if (f) return { do: 'fit', p: f.p }; if (!why) return { do: 'mend', p: id }; if (why === 'busy') return { do: 'part', p: K.shelf(s).work.p };
    if (why === 'house') return raise(s, p.house); if (why === 'poor') return save(s, K.cost(s, p), 'part:' + id); if (why === 'apart') return DO.haul(s); if (why === 'last') return repair(s, K.missing(s).find(x => x !== id)); return { do: 'soon' };
  }
  const DO = {
    dawn: (s, k) => ({ do: 'dawn', k }), seam: (s, id) => ({ do: 'seam', id }),
    log: s => L.unread(s) ? { do: 'log' } : L.seek(s) && U.open(s, 'divan') ? { do: 'go', to: 'divan' } : { do: 'soon' }, rubble: s => { const id = B.next(s); return id == null ? { do: 'soon' } : { do: 'rubble', id }; },
    samovar: (s, full) => { const a = V.ask(s), why = V.why(s); return why === 'busy' ? { do: 'heat' } : why === 'homes' ? full ? { do: 'soon' } : raise(s) : why === 'folk' ? U.open(s, 'divan') ? { do: 'go', to: 'divan' } : U.open(s, 'pohod') ? { do: 'go', to: 'pohod' } : { do: 'soon' } : why === 'poor' ? save(s, a.socks, 'samovar') : why ? { do: 'soon' } : { do: 'samovar' }; },
    home: (s, b) => raise(s, b), part: (s, p) => repair(s, p), parts: s => repair(s, (N.part(s) || { id: K.missing(s)[0] }).id), go: (s, to) => ({ do: 'go', to }), till: s => ({ do: 'till' }), gifts: s => ({ do: 'gifts' }), army: s => ({ do: M.friend(s) ? 'seat' : 'army' }), stars: () => ({ do: 'stars' }), post: () => ({ do: 'post' }), ears: () => ({ do: 'ears' }), pair: s => DO.more(s), more: s => { const a = raise(s); return a.do === 'soon' ? DO.parts(s) : a; }, /* строить пока нечего: чиним, глава не стоит */ fly: s => ({ do: 'fly' }), haul: s => ({ do: H.waiting(s).length ? 'haul' : 'tow' }),
    mob: (s, id) => { const a = M.ask(s, id, 0); return !a ? { do: 'soon' } : a.ok ? { do: 'mob', id } : a.what === 'socks' ? save(s, a.n, 'mob:' + id) : { do: 'soon', id }; },
    slick: s => { const a = G.look(s, 0); return !a || a.rest ? { do: 'soon' } : a.poor ? save(s, a.cost, 'slick:bush') : { do: 'slick' }; },
    wake: s => K.beds(s).free && K.asleep(s).length ? { do: 'up', n: Math.min(K.beds(s).free, K.asleep(s).length) } : raise(s),
    scout: s => { const st = C.look(s, 0).st; return st === 'away' ? { do: 'trek' } : ['idle', 'back'].includes(st) ? { do: 'scout', st } : { do: 'soon' }; }, // st: idle отправить, back забрать находку
  };
  const act = (s, r) => DO[r.act[0]](s, r.act[1]);
  // Чем заняться, пока ждём. Без каши в игры не зовём
  function meanwhile(s, now, live, saving) {
    const q = N.step(s), t = TL.look(s, now, live), fed = E.can(s, now, live); if (['up', 'mend', 'build', 'rubble'].includes(q.do)) return q; if (t && t.sum >= Math.max(3, t.rate / 2)) return { do: 'till' }; if (Y.waiting(s)) return { do: 'gifts' };
    if (fed && !saving && U.open(s, 'pohod') && !W.counted(s, 'trips', W.today(new Date(now)))) return { do: 'go', to: 'pohod' }; if (C.look(s, now, live).st === 'idle') return { do: 'scout', st: 'idle' }; if (fed && U.open(s, 'divan')) return { do: 'go', to: 'divan' }; return E.on(s) && !fed ? { do: 'meal' } : null;
  }
  // Главная цель сейчас. Ничего не меняет. Ответ: { ch, id, who, text, n, have, act, meanwhile, prize, k (сколько главы пройдено, 0..1), p (шкала ожидания или копилки, 0..1) }
  // Порядок: выросла новая вещь и цель про неё; то, что можно сделать; на что копим; долгое; что само дойдёт
  function look(s, now, live = 0) {
    const fed = E.can(s, now, live), c = chapter(s), left = c.rows.filter(r => !over(s, r)), fresh = U.pending(s), list = left.filter(r => !r.can || r.can(s)).map((r, i) => ({ r, a: act(s, r), i })), best = list.find(x => x.r.id === fresh || x.a.to === fresh && fresh) || list.sort((x, y) => rank(x.r, x.a, fed) - rank(y.r, y.a, fed) || x.i - y.i)[0], r = best?.r || left.find(r => !r.free) || c.rows.findLast(r => !r.free);
    const w = R.waiting(s)[0], f = K.waiting(s)[0], t = C.look(s, now, live), a = w ? { do: 'open', b: w.b } : f ? { do: 'fit', p: f.p } : H.waiting(s).length ? { do: 'haul' } : t.st === 'back' ? { do: 'scout', st: 'back' } : best?.a || { do: 'soon' }; // готовый дом, готовая деталь, приехавший кусок и вернувшийся отряд это подарок: он первый при любой цели
    const site = a.do === 'site' && R.look(s, now, live), q = a.do === 'part' && K.look(s, now, live), idle = a.do === 'save' || a.do === 'go' && !fed || rank(r, a) > 2 && !w && !f && !['scout', 'haul'].includes(a.do), must = c.rows.filter(r => !r.free && !r.skip?.(s)), done = must.filter(r => over(s, r)).length;
    return { ch: c, id: r.id, who: r.who, text: r.text, n: need(r), have: have(s, r), act: a, meanwhile: idle ? meanwhile(s, now, live, a.do === 'save') : null, prize: prize(s), k: done / must.length, p: site ? site.p : q ? q.done : a.do === 'trek' ? t.p : a.do === 'dawn' ? D.look(s, now, live)?.p ?? null : a.do === 'heat' ? V.look(s, now, live).p ?? 0 : a.do === 'tow' ? H.look(s, now, live)?.p ?? null : a.do === 'save' ? Math.min(1, a.have / a.cost) : null };
  }
  const say = (s, id) => { const q = shelf(s); if (q.said[id]) return false; q.said[id] = 1; return true; }; // герой сказал. Второй раз сам не повторит
  // Вернулся в город: насколько цель продвинулась с прошлого раза. Записывает, что игрок это увидел
  function news(s, q) { const o = shelf(s), was = o.told.id === q.id ? num(o.told.n) : null, up = was != null && q.have > was ? q.have - was : 0; if (o.told.id !== q.id || o.told.n !== q.have) o.told = { id: q.id, n: q.have }; return up; }
  return { FIRST, AGAIN, PEACE, chapters, chapter, row, shelf, land: shelf, look, prize, take, sweep, due, say, news };
})();
if (typeof module !== 'undefined') module.exports = Quest;
