// Общий мир мохнатиков: жители, носки, герои, счётчики за день. Ни DOM, ни картинок.
// Все игры читают db.s и меняют мир только через db.change(). На Flutter это обычный класс Dart.
const World = (() => {
  const KEY = 'mohnatiki-world', VERSION = 7;
  const TRAITS = [['Шкурка', ['сиреневая', 'мятная', 'песочная']], ['Уши', ['круглые', 'острые', 'длинные']], ['Глаза', ['один', 'два', 'три']], ['Ноги', ['лапки', 'сапожки', 'колёса']]];
  const HEROES = [{ id: 'kisel', name: 'Кисель', m: [0, 0, 1, 0] }, { id: 'valenok', name: 'Валенок', m: [1, 1, 2, 1] }, { id: 'glaz', name: 'Глазунья', m: [2, 2, 0, 2] }];
  const HERO_MAX = 15, heroNeed = l => 10 + l * 8; // опыта до следующего уровня
  function heroLevel(xp) { let l = 1; while (l < HERO_MAX && xp >= heroNeed(l)) xp -= heroNeed(l++); return { l, xp, need: heroNeed(l) }; }

  const trait = (k, i) => !i && HEROES.some(h => toKey(h.m) === k) ? ['малиновая', 'голубая', 'жёлтая'][k[0]] : TRAITS[i][1][k[i]]; // у героев свои яркие цвета
  const isKey = k => typeof k === 'string' && /^[0-2]{4}$/.test(k), toKey = m => Array.isArray(m) ? m.join('') : m, toMon = k => [...k].map(Number);
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  const parse = raw => { try { const o = JSON.parse(raw); return isObj(o) ? o : null; } catch (e) { return null; } };
  const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); // по местным часам

  // town: город. Что в нём лежит и как меняется, знает hub/rules.js. folk: 0, чтобы жители, пришедшие до города, не считались новенькими
  const freshTown = () => ({ built: [], site: null, folk: 0 });
  // monster: Ужасий и ополчение. beasts: остальные местные, появляется с первой встречей. slick: Гладкие (hub/slick.js), появляется с первым следом. Что внутри, знает hub/monster.js
  const freshMonster = () => ({ st: 'none', band: [] });
  // ship: корабль на этом острове, space: какой остров по счёту, шишки, редкий предмет и прошлые миры. Что внутри, знает hub/ship.js
  const freshSpace = () => ({ n: 1, bumps: 0, rare: 0, worlds: [], feats: [], album: {} });
  // energy: каша, пустая полка значит полная плита (energy.js). till: носки, которые насушили дома (hub/till.js)
  // residents в порядке прихода: { k: ключ вида, n: сколько раз встречен }. games: личное каждой мини-игры.
  const fresh = () => ({ v: VERSION, socks: 0, heroes: Object.fromEntries(HEROES.map(h => [h.id, 0])), residents: HEROES.map(h => ({ k: toKey(h.m), n: 1 })), day: { date: '', n: {} }, total: {}, town: freshTown(), samovar: { lv: 1 }, monster: freshMonster(), ship: {}, space: freshSpace(), daily: {}, bonus: {}, energy: {}, till: {}, games: {}, imported: {} });

  // ---- правила: функции меняют переданное состояние ----
  const has = (s, k) => s.residents.some(r => r.k === toKey(k));
  const met = (s, k) => s.residents.find(r => r.k === toKey(k))?.n || 0;
  // Записать встречу. Напрямую это зовут только переезд старых сохранений и починка: в ополчение они не идут
  function note(s, m, n = 1) { // true, если такого вида ещё не было
    const k = toKey(m); n = num(n); if (!isKey(k) || !n) return false;
    const r = s.residents.find(r => r.k === k); if (r) { r.n += n; return false; } s.residents.push({ k, n }); return true;
  }
  // Мохнатик пришёл: поход, диван, подарок, любая новая игра. Единственное место, где растёт ополчение против монстра
  function meet(s, m, n = 1) {
    const k = toKey(m), q = s.monster; if (isKey(k) && isObj(q) && q.st === 'here' && Array.isArray(q.band)) for (let i = num(n); i > 0 && q.band.length < q.need; i--) q.band.push(k);
    return note(s, m, n);
  }
  const earn = (s, n) => { s.socks += num(n); };
  function pay(s, n) { if (!(n >= 0) || s.socks < n) return false; s.socks -= n; return true; }
  const train = (s, id, xp) => { if (id in s.heroes) s.heroes[id] += num(xp); };
  const level = (s, id) => heroLevel(s.heroes[id]).l;
  // Счётчик за день и вечный (total). Вечный не зависит от часов, по нему считаются ежедневные задания: hub/daily.js
  function count(s, what, n = 1, date = today()) { if (s.day.date !== date) s.day = { date, n: {} }; s.day.n[what] = (s.day.n[what] || 0) + n; if (!isObj(s.total)) s.total = {}; s.total[what] = (Number.isFinite(s.total[what]) ? s.total[what] : 0) + n; }
  const counted = (s, what, date = today()) => s.day.date === date ? s.day.n[what] || 0 : 0;

  // ---- польза от домов ----
  // Игра не знает о городе, она спрашивает World.perk(s, 'boot'). at: кому помогает, gives: для карточки дома, short: напоминание в самой игре.
  // Насколько сильно помогает, решает сама игра: числа лежат рядом с её балансом.
  const PERKS = [
    { id: 'box',     at: 'pohod', gives: 'Привозит из похода одного отставшего', short: 'коробка подберёт отставшего' },
    { id: 'boot',    at: 'divan', gives: 'Пинает диван на старте: летишь дальше', short: 'сапог' },
    { id: 'teapot',  at: 'pohod', gives: 'Наливает чай на привале: ещё одна подсказка', short: 'чайник нальёт на привале' },
    { id: 'yarn',    at: 'divan', gives: 'Сажает на диван второго гостя', short: 'клубок' },
    { id: 'jar',     at: 'town',  gives: 'Знакомые мохнатики тоже ускоряют стройку', short: 'огурец' },
    { id: 'clock',   at: 'games', gives: 'Каждая третья мини-игра даёт вдвое больше носков', short: 'будильник' },
    { id: 'washer',  at: 'divan', gives: 'Первый удар дивана о пол не считается', short: 'баня' },
    { id: 'tv',      at: 'games', gives: 'В мини-играх зрители кидают носки', short: 'зрители' },
    { id: 'lamp',    at: 'pohod', gives: 'На карте похода видно носки, и их втрое больше', short: 'маяк светит на карту' },
    { id: 'samovar', at: 'divan', gives: 'Диван встал? Ратуша поддаст пару', short: 'ратуша' },
  ];
  // Ответ: false нет дома, true есть, 2 есть и дружит с соседом (ставит hub/pals.js). Во сколько раз друг усиливает пользу, решает сама игра
  const perk = (s, id) => { const x = isObj(s.town) && Array.isArray(s.town.built) && s.town.built.find(x => x?.b === id); return !!x && (x.pal === true ? 2 : true); };
  const perks = (s, at) => PERKS.filter(p => p.at === at && perk(s, p.id));

  // ---- то, что зависит от острова: место Ужасия и порядки. Спрашивают город, диван и поход, открывает hub/ship.js ----
  // Где сегодня сидит Ужасий: помогает он только там. SEAT: во сколько раз быстрее дом или деталь, LOOT: во сколько раз больше носков из похода. Диван он просто толкает, сила в divan/js/config.js
  const POSTS = [{ id: 'town', name: 'На стройке', gives: 'Дома быстрее на треть' }, { id: 'ship', name: 'У корабля', gives: 'Детали быстрее на треть' }, { id: 'pohod', name: 'В походе', gives: 'Носков вдвое больше' }, { id: 'sofa', name: 'На диване', gives: 'Толкает: летит дальше' }], SEAT = 1.35, LOOT = 2;
  const post = s => s.monster?.st === 'friend' && Array.isArray(s.space?.feats) && s.space.feats.includes('rider') ? (POSTS.some(p => p.id === s.monster.post) ? s.monster.post : 'town') : null; // null: он ещё не летает с нами
  // Порядки острова за дверью. Числа это множители: price цена дома, town и ship скорость дома и детали, part цена детали, sofa и till носки дивана и домов
  const DOORS = [
    { id: 'soup', name: 'Пахнет супом',       good: 'Сытые чинят корабль в полтора раза быстрее', bad: 'Дома сушат вдвое меньше носков', ship: 1.5, till: .5 },
    { id: 'nap',  name: 'Все спят до обеда',  good: 'Дома вполцены',                              bad: 'Строят дома в полтора раза дольше', price: .5, town: 2 / 3 },
    { id: 'wind', name: 'Форточка открыта',   good: 'Диван приносит вдвое больше носков',         bad: 'Дома на четверть дороже', sofa: 2, price: 1.25 },
    { id: 'damp', name: 'Мокро по колено',    good: 'Дома сушат втрое больше носков',             bad: 'Детали на четверть дороже', till: 3, part: 1.25 },
  ];
  // Чем помогают местные, с которыми подружились (hub/monster.js): во сколько раз больше носков с домов, короче путь отряда, быстрее варится каша. Кашу варят и страницы игр, поэтому числа лежат тут. Ужасий отдельно: HELP, SEAT и LOOT
  const AIDS = { till: { id: 'moth', k: 1.2 }, trek: { id: 'draft', k: .7 }, kasha: { id: 'hill', k: .85 } }, aid = (s, what) => isObj(s.beasts) && s.beasts[AIDS[what].id]?.st === 'friend' ? AIDS[what].k : 1;
  const law = s => DOORS.find(d => d.id === s.space?.order) || null, rule = (s, key) => law(s)?.[key] ?? 1;

  // ---- часы: одни правила для стройки, каши и носков с домов ----
  // q: { last, owed }. Сколько мс засчитать к моменту now. live: сколько мс игра была открыта с прошлого раза (по часам, которые не переводят).
  // Часы ушли назад: записываем долг. Пока он не отдан, засчитываем только время при открытой игре, поэтому туда-сюда ничего не дарит, но и не замирает.
  function clock(q, now, live) {
    if (q.last == null) return { add: 0, owed: 0 }; live = Number.isFinite(live) && live > 0 ? live : 0;
    const dt = now - q.last; if (dt < 0) return { add: live, owed: q.owed - dt + live };
    const add = q.owed ? Math.min(dt, Math.max(live, dt - q.owed)) : dt; return { add, owed: Math.max(0, q.owed - (dt - add)) };
  }

  // ---- версии: STEPS[1] превратит сохранение версии 1 в версию 2 и так далее ----
  // 1 → 2: появился город. Он начинается с пустыря, а жители, носки и герои остаются как были
  // 2 → 3: вечные счётчики и ежедневное. То, что наиграно сегодня до обновления, тоже засчитывается
  const seen = o => isObj(o.daily) && Number.isFinite(o.daily.seen) ? o.daily.seen : null, road = o => { const g = isObj(o.games) ? o.games : {}, p = g.pohod; return isObj(p) && isObj(p.road) ? { ...g, pohod: { ...p, road: { ...p.road, paid: true } } } : g; };
  const hot = o => Math.min(10, Math.max(1 + (isObj(o.town) && Array.isArray(o.town.built) ? o.town.built : []).filter(x => isObj(x) && x.wait !== true).length, isObj(o.space) && Array.isArray(o.space.worlds) && o.space.worlds.length ? 6 : 1)); // то же правило, что Samovar.from, за этим следит тест
  const STEPS = { 1: o => ({ ...o, town: isObj(o.town) ? o.town : freshTown() }), 2: o => ({ ...o, total: isObj(o.total) ? o.total : isObj(o.day) && isObj(o.day.n) ? { ...o.day.n } : {}, daily: isObj(o.daily) ? o.daily : {} }), 3: o => ({ ...o, monster: isObj(o.monster) ? o.monster : freshMonster() }), 4: o => ({ ...o, ship: isObj(o.ship) ? o.ship : {}, space: isObj(o.space) ? o.space : freshSpace() }), 5: o => ({ ...o, energy: {}, till: { last: seen(o) }, games: road(o) }), 6: o => ({ ...o, samovar: { lv: hot(o) } }) };
  // 3 → 4: монстр. Считаются только те, кто придёт после него, поэтому старые жители ополчение не наполняют
  // 4 → 5: корабль. Город, жители и носки не меняются. Спящих рассадит Ship.land: рядом со старым городом спят только те, кого в нём ещё нет
  // 5 → 6: каша и носки с домов. Плита полная, поход, который уже начат, каши не просит. Дома сушат носки с той минуты, когда город видели в последний раз: раньше за это время был подарок за отсутствие
  // 6 → 7: самовар, главное здание. Уровень по числу домов: кто строил, тот и грел. Остальное не меняется
  function migrate(o, steps = STEPS, to = VERSION) { while (o.v < to) { const v = o.v; o = steps[v](o); o.v = v + 1; } return o; }
  function tidy(o) { // чинит недостающие и битые поля, незнакомые не трогает
    const s = { ...fresh(), ...o }, list = Array.isArray(o.residents) ? o.residents : [];
    s.socks = num(o.socks); s.heroes = { ...(isObj(o.heroes) ? o.heroes : {}) }; for (const h of HEROES) s.heroes[h.id] = num(s.heroes[h.id]);
    s.residents = []; for (const r of list) if (isObj(r)) note(s, r.k, num(r.n) || 1);
    for (const h of HEROES) if (!has(s, h.m)) note(s, h.m);
    s.day = isObj(o.day) && isObj(o.day.n) ? o.day : fresh().day;
    if (!isObj(s.town)) s.town = freshTown(); if (!isObj(s.samovar)) s.samovar = { lv: 1 }; if (!isObj(s.monster)) s.monster = freshMonster(); if (!isObj(s.space)) s.space = freshSpace();
    for (const k of ['games', 'imported', 'total', 'daily', 'bonus', 'ship', 'energy', 'till']) if (!isObj(s[k])) s[k] = {};
    return s;
  }

  // ---- старые сохранения. Сами ключи не трогаем: это запасная копия ----
  const tally = list => { const n = {}; for (const m of Array.isArray(list) ? list : []) { const k = toKey(m); if (isKey(k)) n[k] = (n[k] || 0) + 1; } return n; };
  const OLD = {
    divan: { key: 'divan-domoy', take(s, o) {
      const album = Array.isArray(o.album) ? o.album : [], seen = isObj(o.seen) ? o.seen : {};
      for (const k of new Set([...album, ...Object.keys(seen)])) if (isKey(k)) note(s, k, (num(seen[k]) || 1) - (HEROES.some(h => toKey(h.m) === k) ? 1 : 0)); // герои в новом мире уже встречены по разу
      earn(s, o.socks); HEROES.forEach((h, i) => train(s, h.id, o.xp?.[i]));
      const { socks, album: _a, seen: _s, xp, crew, ...own } = o; s.games.divan = { ...own, ...s.games.divan }; return true;
    } },
    // home: дошедшие до деревни, они жители. camp: ещё в лагере, ждут следующего похода.
    // Отметка помнит, кого уже забрали: шаг 3 сможет добавить только новых.
    pohod: { key: 'mohnatiki', take(s, o) { const home = tally(o.home), camp = tally(o.camp); for (const k in home) note(s, k, home[k]); return { home, camp }; } },
    // Старая деревня считала безымянных додиков и энергию. Здесь только снимок, в город они переезжают в settle().
    village: { key: 'mohnatiki-vil', take: (s, o) => o },
  };
  // Каждый источник забираем один раз. read(key) отдаёт строку или null
  function importOld(s, read) {
    let did = false;
    for (const [id, { key, take }] of Object.entries(OLD)) {
      if (Object.hasOwn(s.imported, id)) continue;
      const raw = read(key), o = raw == null ? null : parse(raw);
      if (o) s.imported[id] = take(s, o); else if (raw == null && id !== 'divan') s.imported[id] = take(s, {}); else continue; // битое не отмечаем: вдруг починят
      did = true;
    }
    return catchUp(s, read) || did;
  }
  // Поход переехал в папку pohod/ и пишет прямо в мир. Старый ключ mohnatiki мог подрасти между импортом и переездом:
  // добираем разницу по дошедшим, а лагерь отдаём новому походу один раз.
  function catchUp(s, read) {
    const was = s.imported.pohod, o = parse(read(OLD.pohod.key) ?? ''); if (!isObj(was)) return false; // старое сохранение битое, ждём
    let did = false; if (!isObj(was.home)) { was.home = {}; did = true; }
    const list = o && Array.isArray(o.home) ? o.home : null, now = tally(list), mine = isObj(s.games.pohod) ? s.games.pohod : null; let extra = 0;
    for (const k in now) { const d = now[k] - num(was.home[k]); if (d > 0) { note(s, k, d); was.home[k] = now[k]; extra += d; did = true; } }
    if (list && !list.length && Object.keys(was.home).length) { was.home = {}; did = true; } // «Начать деревню заново»: жители остаются, счёт с нуля
    if (mine && Array.isArray(mine.camp)) { if (extra) mine.home = num(mine.home) + extra; return did; }
    const camp = o && Array.isArray(o.camp) ? o.camp.map(toKey).filter(isKey) : Object.entries(isObj(was.camp) ? was.camp : {}).flatMap(([k, n]) => isKey(k) ? Array(num(n)).fill(k) : []);
    s.games.pohod = { ...mine, camp, home: Object.values(now).reduce((a, n) => a + n, 0) }; return true;
  }

  // Додики старой деревни переезжают в город: один раз и с потолком. Числа берём из живого ключа, снимок нужен, только если ключ пропал.
  // Вида у додиков не было, поэтому очередь из 81 вида перемешана одним и тем же seed: сколько ни перезагружай, придут те же.
  const VILLAGE = { PER: 30, FOLK: 12, SOCKS: 150, SEED: 412 }; // один житель на 30 додиков, не больше 12; носок за единицу энергии, не больше 150
  function queue(seed = VILLAGE.SEED) {
    const a = Array.from({ length: 81 }, (_, i) => i.toString(3).padStart(4, '0')); let n = seed; const next = () => (n = n * 16807 % 2147483647) / 2147483647; next();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
  }
  // Ответ: { pop, energy, folk: [ключи новеньких], socks } или null, если уже переехали или переезжать некому
  function settle(s, read) {
    if (Object.hasOwn(s.imported, 'crowd')) return null;
    const raw = read(OLD.village.key), o = raw == null ? null : parse(raw), v = o || (isObj(s.imported.village) ? s.imported.village : {}), pop = num(v.pop), energy = num(v.energy);
    if (raw != null && !o && !pop) return null; // битое не отмечаем: вдруг починят
    const n = Math.min(VILLAGE.FOLK, Math.ceil(pop / VILLAGE.PER)), folk = queue().filter(k => !has(s, k)).slice(0, n), socks = pop ? Math.min(VILLAGE.SOCKS, energy) : 0;
    const crowd = s.imported.crowd = { pop, energy, folk, socks }; if (!pop) return null;
    for (const k of folk) note(s, k); earn(s, socks); return crowd;
  }

  // ---- хранилище ----
  function open(storage) {
    if (storage === undefined) try { storage = globalThis.localStorage; } catch (e) {}
    const read = k => { try { return storage.getItem(k); } catch (e) { return null; } };
    const write = (k, v) => { try { storage.setItem(k, v); return true; } catch (e) { return false; } };
    const db = { s: null, saved: true, locked: false };
    const save = () => { db.saved = !db.locked && write(KEY, JSON.stringify(db.s)); };
    function load() {
      const raw = read(KEY), o = raw == null ? null : parse(raw);
      if (o && o.v > VERSION) { db.locked = true; db.saved = false; db.s = db.s || tidy({ ...o, v: VERSION }); return; } // мир из будущей версии: показываем, но не портим
      db.locked = false;
      if (o && Number.isInteger(o.v) && o.v > 0) { db.s = tidy(migrate(o)); if (importOld(db.s, read) || o.v !== VERSION) save(); return; }
      if (raw != null) write(KEY + '-broken', raw);
      db.s = fresh(); importOld(db.s, read); save();
    }
    db.reload = () => { if (db.saved) load(); return db.s; }; // запись не удалась, значит свежее то, что в памяти
    // Перед каждой правкой перечитываем: мир мог измениться в соседней вкладке
    db.change = fn => { db.reload(); const r = fn(db.s); save(); return r; };
    db.game = (id, defaults) => { const g = db.s.games[id] ??= {}; for (const k in defaults) if (!Object.hasOwn(g, k)) g[k] = defaults[k]; return g; };
    // Переезд старой деревни. also: что ещё поправить той же записью. Мир из будущей версии не трогаем
    db.settle = also => { db.reload(); if (db.locked || Object.hasOwn(db.s.imported, 'crowd')) return null; return db.change(s => { const c = settle(s, read); if (c && also) also(s, c); return c; }); };
    load(); return db;
  }
  return { trait, KEY, VERSION, TRAITS, HEROES, HERO_MAX, heroNeed, heroLevel, toKey, toMon, today, fresh, PERKS, perk, perks, POSTS, SEAT, LOOT, post, DOORS, law, rule, AIDS, aid, VILLAGE, queue, settle, has, met, meet, earn, pay, train, level, count, counted, clock, migrate, tidy, importOld, open };
})();
if (typeof module !== 'undefined') module.exports = World;
