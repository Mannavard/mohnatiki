// Каждый день: три задания, сундук, календарь, подарок за отсутствие. Ни DOM, ни картинок, время и дата приходят снаружи.
// Лежит в мире: s.daily. Меняется только внутри db.change(), награда и отметка о ней пишутся одной правкой.
// date: день, за который висит набор. clock: какую дату часы показывали в прошлый раз. used: даты, которые уже что-то подарили или были пройдены назад.
// set: [{ id, n, base }], base: сколько было в вечном счётчике, когда задание появилось. chest: сундук за этот день открыт. due: сундуки прошлых дней, которые не успели открыть.
// cal: сколько подарков календаря забрано за всё время, calDate: за какой день забран последний.
// seen: часы, когда город видели в последний раз, top: самое позднее время, за которое уже дарили. gift: { ms, who, why } ждёт, пока заберут.
// told: о скольких выполненных заданиях город уже сказал. shown: день, когда окно открывалось само.
const Daily = (() => {
  const D = typeof DAILY !== 'undefined' ? DAILY : require('./daily-config.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), U = typeof Unlock !== 'undefined' ? Unlock : require('./unlock.js');
  const { CFG, DAYS } = D, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, time = v => Number.isFinite(v) ? v : null, isDate = v => typeof v === 'string' && /^\d{4,}-\d\d-\d\d$/.test(v);
  function shelf(s) { // чинит битое, лишнего не выдумывает
    const d = s.daily = isObj(s.daily) ? s.daily : {}; for (const k of ['date', 'clock', 'calDate', 'shown']) if (!isDate(d[k])) d[k] = '';
    d.used = (Array.isArray(d.used) ? d.used : []).filter(isDate); if (d.date && !d.used.includes(d.date)) d.used.push(d.date);
    d.set = (Array.isArray(d.set) ? d.set : []).filter(q => isObj(q) && D.task(q.id) && int(q.n) && Number.isFinite(q.base)); if (d.set.length !== CFG.TASKS) d.set = []; // битый набор turn() соберёт заново, отметки о наградах останутся
    d.chest = d.chest === true; for (const k of ['due', 'cal', 'told']) d[k] = int(d[k]); d.seen = time(d.seen); d.top = time(d.top);
    if (!isObj(d.gift) || !int(d.gift.ms) || !W.has(s, d.gift.who)) d.gift = null; else d.gift = { ms: Math.min(int(d.gift.ms), CFG.AWAY_MAX), who: d.gift.who, why: int(d.gift.why) % D.WHY.length };
    return d;
  }
  // Случай от даты: одна и та же дата даёт одно и то же
  function rng(text) { let a = 2166136261; for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const active = s => R.built(s) >= CFG.FROM && U.open(s, 'daily'), tier = s => Math.max(0, CFG.TIERS.findLastIndex(n => R.built(s) >= n));
  // Что сейчас возможно в мире. games: какие мини-игры есть в городе
  function about(s, games = []) {
    const t = R.shelf(s), place = !t.site && R.free(s)[0], best = Number(s.games.divan?.best); return { tier: tier(s), built: t.built.length, best: best > 0 ? best : 0, games: games.filter(id => U.open(s, id)), shut: ['divan', 'pohod'].filter(id => !U.open(s, id)) /* туда записки не зовут */, canBuild: !!place && T.BUILDS.some(b => R.why(s, place.id, b.id) === null) };
  }
  // Три задания из трёх разных мест, без вчерашних
  function choose(date, c, before = []) {
    const r = rng(date), can = D.TASKS.filter(t => !c.shut?.includes(t.at) && (!t.ok || t.ok(c))), fresh = can.filter(t => !before.includes(t.id)), out = [];
    for (const list of [fresh, can]) for (const at of shuffle(['divan', 'pohod', 'games', 'town', 'any'], r)) { if (out.length === CFG.TASKS || out.some(t => t.at === at)) continue; const mine = list.filter(t => t.at === at); if (mine.length) out.push(mine[Math.floor(r() * mine.length)]); }
    return out.map(t => ({ id: t.id, n: t.n(c) }));
  }
  const total = (s, key) => Number.isFinite(s.total?.[key]) ? s.total[key] : 0;
  const tasks = s => shelf(s).set.map(q => { const t = D.task(q.id), have = Math.max(0, Math.min(q.n, total(s, t.key) - q.base)); return { id: q.id, at: t.at, n: q.n, have, done: have >= q.n, short: t.short, text: t.text(q.n), joke: t.joke }; });
  const allDone = s => { const l = tasks(s); return l.length === CFG.TASKS && l.every(t => t.done); };

  // Каждая дата дарит один раз. Часы ушли назад: дата просто отмечается, набор остаётся прежним. Следующий новый день снова настоящий, поэтому никто не застревает
  function deal(s, date, games) { // сыграл после полуночи, а в город зашёл потом: это уже сегодняшнее, поэтому base меньше на счётчик дня
    const d = shelf(s); d.set = choose(date, about(s, games), d.set.map(q => q.id)).map(q => { const { key } = D.task(q.id); return { ...q, base: total(s, key) - W.counted(s, key, date) }; });
  }
  function turn(s, date, games) {
    const d = shelf(s), back = d.clock && date < d.clock; d.clock = date; if (d.used.includes(date)) { if (!d.set.length) { d.date ||= date; deal(s, date, games); } return false; }
    d.used = [...d.used, date].slice(-CFG.KEEP); if (back && d.date) return false;
    if (allDone(s) && !d.chest) d.due++; // вчерашний сундук не пропадает
    d.date = date; d.chest = false; d.told = 0; deal(s, date, games); return true;
  }
  // Переехали на другую планету. Записки про старый город снимаем, turn() повесит новые, когда встанет первый дом. Сундук за новый набор будет новый, а выполненный, но не открытый не пропадает. Подарок привезёт who
  function move(s, who) { if (!isObj(s.daily)) return; if (isObj(s.daily.gift)) s.daily.gift.who = who; const d = shelf(s); if (allDone(s) && !d.chest) d.due++; d.chest = false; d.set = []; d.told = 0; }
  // Сколько времени игрока не было. now считается от 1970 года, поэтому ни часовой пояс, ни летнее время его не трогают
  function away(s, now, isNew) {
    const d = shelf(s), gap = d.seen == null ? 0 : now - d.seen, top = Math.max(d.top ?? now, d.seen ?? now); d.seen = now; d.top = Math.max(top, now);
    if (gap < CFG.AWAY_MIN) return null; const ms = Math.min(gap, CFG.AWAY_MAX, now > top || !isNew ? now - top : gap); // часы ходили назад: за уже оплаченное время дарим не чаще раза в новый день
    if (ms < CFG.AWAY_MIN) return null; const r = rng(d.date + Math.floor(now / 6e4)), folk = s.residents;
    return d.gift = { ms: Math.min(CFG.AWAY_MAX, ms + (d.gift?.ms || 0)), who: folk[Math.floor(r() * folk.length)].k, why: Math.floor(r() * D.WHY.length) };
  }
  // Игрок в городе. Зовётся при входе и раз в минуту. Ответ: { day: новый день, gift: принесли подарок }
  function visit(s, now, date, games) { if (!active(s)) return { day: false, gift: false }; const day = turn(s, date, games), gift = !!away(s, now, day); return { day, gift }; }

  // Игрок уходит: с этой минуты считается отсутствие. Долгий пропуск здесь не трогаем, о нём расскажет visit()
  function leave(s, now) { if (!active(s)) return; const d = shelf(s), gap = now - d.seen; if (d.seen != null && gap > 0 && gap < CFG.AWAY_MIN) { d.seen = now; d.top = Math.max(d.top ?? now, now); } }

  // ---- награды: сколько лежит и забрать. Второй раз вернётся null ----
  const chestSocks = s => CFG.CHEST[tier(s)], giftSocks = s => { const g = shelf(s).gift; return g ? Math.max(1, Math.round(g.ms / 36e5 * CFG.PER_HOUR[tier(s)])) : 0; };
  const ready = s => { const d = shelf(s); return { chest: d.due > 0 || !d.chest && allDone(s), late: d.due > 0, cal: !!d.date && d.calDate !== d.date, gift: !!d.gift }; };
  const waiting = s => { if (!active(s)) return 0; const r = ready(s); return r.chest + r.cal + r.gift; };
  function openChest(s) {
    const d = shelf(s); if (!ready(s).chest) return null; const late = d.due > 0; if (late) d.due--; else d.chest = true;
    const socks = chestSocks(s); W.earn(s, socks); return { socks, late, loot: D.LOOT[Math.floor(rng(d.date + (late ? 'late' + d.due : 'chest'))() * D.LOOT.length)] };
  }
  // Гость недели: кого в городе ещё нет. Порядок постоянный
  const newcomer = s => shuffle(Array.from({ length: 81 }, (_, i) => i.toString(3).padStart(4, '0')), rng('календарь')).find(k => !W.has(s, k)) || null;
  function prize(s, i) { const p = DAYS[i % DAYS.length], socks = Math.round(CFG.CAL[tier(s)] * (p.x || 1) / 5) * 5; if (p.t === 'guest') { const k = newcomer(s); return k ? { t: 'guest', k } : { t: 'socks', socks }; } return p.t === 'hero' ? { t: 'hero', id: p.id, xp: CFG.XP } : { t: 'socks', socks }; }
  // Неделя для показа: что забрано, что сегодня, что впереди
  function week(s) { const d = shelf(s), can = ready(s).cal, i0 = !can && d.cal && d.cal % DAYS.length === 0 ? d.cal - DAYS.length : d.cal - d.cal % DAYS.length; return DAYS.map((p, i) => ({ day: i + 1, got: i0 + i < d.cal, now: can && i0 + i === d.cal, ...(i0 + i < d.cal ? { t: p.t, id: p.id } : prize(s, i0 + i)) })); }
  function takeCal(s) {
    const d = shelf(s); if (!ready(s).cal) return null; const p = prize(s, d.cal); d.cal++; d.calDate = d.date;
    if (p.t === 'socks') W.earn(s, p.socks); else if (p.t === 'hero') W.train(s, p.id, p.xp); else W.meet(s, p.k); return p;
  }
  function takeGift(s) { const d = shelf(s), g = d.gift, socks = giftSocks(s); if (!g) return null; d.gift = null; W.earn(s, socks); return { ...g, socks }; }
  // Забрать всё, что ждёт, одной правкой: находки, подарок дня и сундуки (вчерашний тоже). socks: сколько носков прибавилось всего
  function takeAll(s) {
    const was = s.socks, gift = takeGift(s), cal = takeCal(s), chests = []; for (let c; c = openChest(s);) chests.push(c);
    return gift || cal || chests.length ? { gift, cal, chests, socks: s.socks - was } : null;
  }
  return { shelf, active, tier, about, choose, move, tasks, allDone, visit, leave, ready, waiting, chestSocks, giftSocks, openChest, prize, week, takeCal, takeGift, takeAll };
})();
if (typeof module !== 'undefined') module.exports = Daily;
