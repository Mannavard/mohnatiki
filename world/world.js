// Общий мир мохнатиков: жители, носки, герои, счётчики за день. Ни DOM, ни картинок.
// Все игры читают db.s и меняют мир только через db.change(). На Flutter это обычный класс Dart.
const World = (() => {
  const KEY = 'mohnatiki-world', VERSION = 1;
  const TRAITS = [['Шкурка', ['малиновая', 'голубая', 'жёлтая']], ['Уши', ['круглые', 'острые', 'длинные']], ['Глаза', ['один', 'два', 'три']], ['Ноги', ['лапки', 'сапожки', 'колёса']]];
  const HEROES = [{ id: 'kisel', name: 'Кисель', m: [0, 0, 1, 0] }, { id: 'valenok', name: 'Валенок', m: [1, 1, 2, 1] }, { id: 'glaz', name: 'Глазунья', m: [2, 2, 0, 2] }];
  const HERO_MAX = 15, heroNeed = l => 10 + l * 8; // опыта до следующего уровня
  function heroLevel(xp) { let l = 1; while (l < HERO_MAX && xp >= heroNeed(l)) xp -= heroNeed(l++); return { l, xp, need: heroNeed(l) }; }

  const isKey = k => typeof k === 'string' && /^[0-2]{4}$/.test(k), toKey = m => Array.isArray(m) ? m.join('') : m, toMon = k => [...k].map(Number);
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  const parse = raw => { try { const o = JSON.parse(raw); return isObj(o) ? o : null; } catch (e) { return null; } };
  const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); // по местным часам

  // residents в порядке прихода: { k: ключ вида, n: сколько раз встречен }. games: личное каждой мини-игры.
  const fresh = () => ({ v: VERSION, socks: 0, heroes: Object.fromEntries(HEROES.map(h => [h.id, 0])), residents: HEROES.map(h => ({ k: toKey(h.m), n: 1 })), day: { date: '', n: {} }, games: {}, imported: {} });

  // ---- правила: функции меняют переданное состояние ----
  const has = (s, k) => s.residents.some(r => r.k === toKey(k));
  const met = (s, k) => s.residents.find(r => r.k === toKey(k))?.n || 0;
  function meet(s, m, n = 1) { // true, если такого вида ещё не было
    const k = toKey(m); n = num(n); if (!isKey(k) || !n) return false;
    const r = s.residents.find(r => r.k === k); if (r) { r.n += n; return false; } s.residents.push({ k, n }); return true;
  }
  const earn = (s, n) => { s.socks += num(n); };
  function pay(s, n) { if (!(n >= 0) || s.socks < n) return false; s.socks -= n; return true; }
  const train = (s, id, xp) => { if (id in s.heroes) s.heroes[id] += num(xp); };
  const level = (s, id) => heroLevel(s.heroes[id]).l;
  function count(s, what, n = 1, date = today()) { if (s.day.date !== date) s.day = { date, n: {} }; s.day.n[what] = (s.day.n[what] || 0) + n; }
  const counted = (s, what, date = today()) => s.day.date === date ? s.day.n[what] || 0 : 0;

  // ---- версии: STEPS[1] превратит сохранение версии 1 в версию 2 и так далее ----
  const STEPS = {};
  function migrate(o, steps = STEPS, to = VERSION) { while (o.v < to) { const v = o.v; o = steps[v](o); o.v = v + 1; } return o; }
  function tidy(o) { // чинит недостающие и битые поля, незнакомые не трогает
    const s = { ...fresh(), ...o }, list = Array.isArray(o.residents) ? o.residents : [];
    s.socks = num(o.socks); s.heroes = { ...(isObj(o.heroes) ? o.heroes : {}) }; for (const h of HEROES) s.heroes[h.id] = num(s.heroes[h.id]);
    s.residents = []; for (const r of list) if (isObj(r)) meet(s, r.k, num(r.n) || 1);
    for (const h of HEROES) if (!has(s, h.m)) meet(s, h.m);
    s.day = isObj(o.day) && isObj(o.day.n) ? o.day : fresh().day;
    for (const k of ['games', 'imported']) if (!isObj(s[k])) s[k] = {};
    return s;
  }

  // ---- старые сохранения. Сами ключи не трогаем: это запасная копия ----
  const tally = list => { const n = {}; for (const m of Array.isArray(list) ? list : []) { const k = toKey(m); if (isKey(k)) n[k] = (n[k] || 0) + 1; } return n; };
  const OLD = {
    divan: { key: 'divan-domoy', take(s, o) {
      const album = Array.isArray(o.album) ? o.album : [], seen = isObj(o.seen) ? o.seen : {};
      for (const k of new Set([...album, ...Object.keys(seen)])) if (isKey(k)) meet(s, k, (num(seen[k]) || 1) - (HEROES.some(h => toKey(h.m) === k) ? 1 : 0)); // герои в новом мире уже встречены по разу
      earn(s, o.socks); HEROES.forEach((h, i) => train(s, h.id, o.xp?.[i]));
      const { socks, album: _a, seen: _s, xp, crew, ...own } = o; s.games.divan = { ...own, ...s.games.divan }; return true;
    } },
    // home: дошедшие до деревни, они жители. camp: ещё в лагере, ждут следующего похода.
    // Отметка помнит, кого уже забрали: шаг 3 сможет добавить только новых.
    pohod: { key: 'mohnatiki', take(s, o) { const home = tally(o.home), camp = tally(o.camp); for (const k in home) meet(s, k, home[k]); return { home, camp }; } },
    // Старая деревня считала безымянных додиков и энергию. В мире им пары нет, поэтому просто храним до шага 4.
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
    for (const k in now) { const d = now[k] - num(was.home[k]); if (d > 0) { meet(s, k, d); was.home[k] = now[k]; extra += d; did = true; } }
    if (list && !list.length && Object.keys(was.home).length) { was.home = {}; did = true; } // «Начать деревню заново»: жители остаются, счёт с нуля
    if (mine && Array.isArray(mine.camp)) { if (extra) mine.home = num(mine.home) + extra; return did; }
    const camp = o && Array.isArray(o.camp) ? o.camp.map(toKey).filter(isKey) : Object.entries(isObj(was.camp) ? was.camp : {}).flatMap(([k, n]) => isKey(k) ? Array(num(n)).fill(k) : []);
    s.games.pohod = { ...mine, camp, home: Object.values(now).reduce((a, n) => a + n, 0) }; return true;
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
    load(); return db;
  }
  return { KEY, VERSION, TRAITS, HEROES, HERO_MAX, heroNeed, heroLevel, toKey, toMon, today, fresh, has, met, meet, earn, pay, train, level, count, counted, migrate, tidy, importOld, open };
})();
if (typeof module !== 'undefined') module.exports = World;
