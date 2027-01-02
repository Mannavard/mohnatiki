// Правила города: что построено, что строится, когда закончится. Ни DOM, ни картинок, время приходит снаружи.
// Лежит в мире: s.town = { built: [{ b, plot, at }], site, folk }. Меняется только внутри db.change().
// site: { b, plot, need, done, last, owed }: сколько работы нужно и сделано (в мс бригады из трёх героев),
// more: { b, plot, need, done }: дом второй бригады, ship.js открывает её улучшением 'twin'. Часы у него общие с site, а когда site готов, он сам становится site.
// built[].wait: дом стоит, работает и считается построенным, но игрок его ещё не открыл. Подарок на новоселье отдаёт open(), один раз.
// swift: во сколько раз город строит быстрее благодаря шишкам прошлых миров (ship.js). Нет поля: обычная скорость.
// last: часы при последнем подсчёте, owed: на сколько часы отмотали назад. folk: сколько жителей стройка уже посчитала, twins: сколько повторных встреч.
const Town = (() => {
  const T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), I = typeof Isles !== 'undefined' ? Isles : require('./isles.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), HELP = (typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js')).CFG.HELP, { CFG, BUILDS, PLOTS, LANDS } = T, MIN = 60000;
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0;
  function shelf(s) { // чинит битое, лишнего не выдумывает
    const o = isObj(s.town) ? s.town : {}, t = s.town = o, seen = new Set(), used = new Set();
    t.built = (Array.isArray(t.built) ? t.built : []).filter(x => isObj(x) && T.build(x.b) && PLOTS[x.plot] && !seen.has(x.b) && !used.has(x.plot) && (seen.add(x.b), used.add(x.plot))); for (const x of t.built) if (x.wait !== true) delete x.wait;
    const q = t.site, n = t.built.length; if (!isObj(q) || !T.build(q.b) || !PLOTS[q.plot] || seen.has(q.b) || used.has(q.plot)) t.site = null;
    else { cap(q, n); q.owed = num(q.owed); q.last = Number.isFinite(q.last) ? q.last : null; }
    const m = t.more; if (m !== undefined) { if (!isObj(m) || !T.build(m.b) || !PLOTS[m.plot] || seen.has(m.b) || used.has(m.plot) || t.site && (t.site.b === m.b || t.site.plot === m.plot)) delete t.more; else { cap(m, n + 1); if (!t.site) { t.site = { ...m, last: null, owed: 0 }; delete t.more; } } }
    t.folk = Math.floor(num(t.folk)) || (t.site ? crew(s) : 0); // счёт пропал посреди стройки: старых жителей за новеньких не выдаём
    if (!Number.isFinite(t.twins) || t.twins < 0) t.twins = twins(s); if ('swift' in t && !(t.swift >= 1 && t.swift <= 3)) delete t.swift; if (t.built.length || t.site || t.lands) t.lands = lands(s, t); return t;
  }
  // Сколько строится дом номер n. Начатая по старым правилам стройка дольше этого не тянется: сделанная доля остаётся
  const long = n => CFG.TIMES[Math.min(n, CFG.TIMES.length - 1)] * 1000;
  function cap(q, n) { const top = long(n); q.need = num(q.need) || top; q.done = Math.min(num(q.done), q.need); if (q.need > top) { q.done *= top / q.need; q.need = top; } }
  const crew = s => s.residents.length;
  const twins = s => s.residents.reduce((n, r) => n + r.n - 1, 0); // сколько раз приходили уже знакомые виды
  // ---- роли: на каждой стадии свои четыре дела, и на каждое нужно team умельцев ----
  const CUTS = CFG.STAGES.map((x, i) => CFG.STAGES[i + 1]?.from ?? 1), keys = s => s.residents.map(r => r.k);
  const count = (folk, w, of = {}) => folk.reduce((n, k) => n + (+k[w.t] !== w.v ? 0 : of[k]?.t.includes(w.t) ? CFG.BORROW : 1), 0); // сколько умельцев. of: у кого какие черты чужие, в чужом стараются
  const crewFor = (folk, b, stage, of) => T.WORK.filter(w => w.stage === stage).map(w => ({ ...w, have: count(folk, w, of), want: b.team }));
  // Кто ходит с чужими ушами (ears.js): { day, of: { ключ: { t: '13', p } } }
  function ears(s) { const t = isObj(s.town) ? s.town : {}, q = t.ears; if (!isObj(q) || !isObj(q.of) || typeof q.day !== 'string') { const o = isObj(q) ? q : {}; t.ears = { day: typeof o.day === 'string' ? o.day : '', of: isObj(o.of) ? o.of : {} }; } const of = t.ears.of; for (const k in of) if (!isObj(of[k]) || !/^[0-3]{1,4}$/.test(of[k].t) || !W.has(s, k)) delete of[k]; else of[k].p = Math.floor(num(of[k].p)); return t.ears; }
  const lent = s => isObj(s.town?.ears) ? ears(s).of : {};
  const fill = list => list.reduce((n, w) => n + Math.min(1, w.have / w.want), 0) / list.length;
  const power = (folk, b, stage, of) => CFG.ALONE + (1 - CFG.ALONE) * fill(crewFor(folk, b, stage, of)); // 1: умельцев хватает
  // Во сколько раз быстрее. what: 'town' дома, 'ship' детали. Добрый монстр держит крышу одной лапой, а когда летает с нами, помогает только там, куда посадили. Шишки помнят, как надо, у острова свои порядки
  const beast = (s, what) => { const p = W.post(s); return s.monster?.st !== 'friend' ? 1 : p === null ? HELP : p === what ? W.SEAT : 1; };
  const aid = (s, what = 'town') => beast(s, what) * W.rule(s, what) * (s.town?.swift >= 1 && s.town.swift <= 3 ? s.town.swift : 1);
  const speeds = (folk, b, help = 1, of) => { const all = help * (1 + Math.max(0, folk.length - CFG.CREW) * CFG.PER); return CUTS.map((_, i) => all * power(folk, b, i, of)); };
  const team = (s, b, stage) => crewFor(keys(s), b, stage, lent(s));
  const lack = (s, b, stage) => team(s, b, stage).filter(w => w.have < w.want).sort((p, q) => p.have / p.want - q.have / q.want); // кого не хватает, самое нужное первым
  // Сколько станет сделано за ms, если у стадий скорости v. spare: сколько времени осталось, когда всё готово. cuts: где кончаются стадии, у деталей корабля они свои
  function push(q, ms, v, cuts = CUTS) { let done = q.done; cuts.forEach((c, i) => { const end = c === 1 ? q.need : q.need * c; if (done >= end || ms <= 0) return; const t = (end - done) / v[i]; if (t <= ms) { done = end; ms -= t; } else { done += ms * v[i]; ms = 0; } }); return { done, spare: ms }; }
  const rest = (q, v, cuts = CUTS) => cuts.reduce((n, c, i) => n + Math.max(0, (c === 1 ? q.need : q.need * c) - Math.max(q.done, i ? q.need * cuts[i - 1] : 0)) / v[i], 0);
  const built = s => shelf(s).built.length, has = (s, b) => shelf(s).built.some(x => x.b === b);
  // Сколько земель открыто: по порядку, домов не меньше open и самовар не холоднее heat. Открытое назад не закрывается
  const lands = (s, t = shelf(s)) => { const lv = Math.floor(num(s.samovar?.lv)) || 1; let n = I.known(t); while (n < LANDS.length && t.built.length >= LANDS[n].open && lv >= LANDS[n].heat) n++; return n; };
  const landOpen = (s, id) => LANDS.findIndex(l => l.id === id) < lands(s);
  const buildOpen = (s, b) => built(s) >= b.open;
  const heap = (s, id) => Array.isArray(s.rubble?.left) && !s.space?.worlds?.length && s.rubble.left.includes(id); // место завалено: rubble.js
  const free = s => { const t = shelf(s); return PLOTS.filter(p => landOpen(s, p.land) && !heap(s, p.id) && !t.built.some(x => x.plot === p.id) && t.site?.plot !== p.id && t.more?.plot !== p.id); };
  const pair = s => Array.isArray(s.space?.feats) && s.space.feats.includes('twin'), idle = s => { const t = shelf(s); return !t.site || pair(s) && !t.more; }; // idle: есть кому начать дом
  const taken = (s, id) => { const t = shelf(s); return has(s, id) || t.site?.b === id || t.more?.b === id; }; // стоит или уже строится
  const price = (s, b) => built(s) ? Math.round(b.cost * W.rule(s, 'price')) : 0; // первую складывают из хлама с пустыря, она ничего не стоит
  // Сколько работы закажут. Мало жителей: проект попроще, чтобы ни одна стройка не тянулась дольше, чем в TIMES. Помощь монстра сюда не входит, с ним быстрее любая
  const work = (s, b) => { const need = long(built(s) + (s.town.site ? 1 : 0)), t = rest({ need, done: 0 }, speeds(keys(s), b, 1, lent(s))); return t > need ? need * need / t : need; };
  const time = (s, b) => rest({ need: work(s, b), done: 0 }, speeds(keys(s), b, aid(s), lent(s))); // сколько займёт с нынешними жителями, мс
  // Почему нельзя: null значит можно
  function why(s, plot, id) {
    const t = shelf(s), b = T.build(id); if (!b || !PLOTS[plot]) return 'nothing';
    return !idle(s) ? 'busy' : taken(s, id) ? 'have' : !free(s).some(p => p.id === plot) ? 'plot' : !buildOpen(s, b) ? 'early' : s.socks < price(s, b) ? 'poor' : null;
  }
  function start(s, plot, id, now) {
    if (why(s, plot, id)) return false; const t = shelf(s), b = T.build(id);
    s.socks -= price(s, b); W.count(s, 'builds', 1, W.today(new Date(now))); if (t.site) { t.more = { b: id, plot, need: work(s, b), done: 0 }; W.count(s, 'second', 1, W.today(new Date(now))); return true; } t.site = { b: id, plot, need: work(s, b), done: 0, last: now, owed: 0 }; t.folk = crew(s); t.twins = twins(s); return true;
  }
  const { clock } = W; // сколько времени засчитать, если часы переводили: world.js
  // Довести стройку до now. Ответ: события { t: 'folk', n, saved, fit }, { t: 'twins', n, saved } и { t: 'done', b, plot, land }
  function tick(s, now, live = 0) {
    const t = shelf(s), m = t.more, q = t.site; if (!m || !q) return one(s, now, live); const { add } = clock(q, now, live), v = speeds(keys(s), T.build(m.b), aid(s) * CFG.PAIR, lent(s)), out = one(s, now, live), end = out.some(e => e.t === 'done'), spare = end ? Math.max(0, now - t.built.at(-1).at) : 0;
    m.done = Math.min(m.need * .95, push(m, Math.max(0, add - spare), v).done); if (!end) return out; t.site = { ...m, last: now - spare, owed: 0 }; delete t.more; return [...out, ...tick(s, now)]; // первый готов: вся бригада переходит на второй. Совсем готовым он без неё не станет
  }
  function one(s, now, live) {
    const t = shelf(s), q = t.site, n = crew(s), again = twins(s) - t.twins, out = []; t.twins += again;
    if (!q) { if (t.folk && n > t.folk) out.push({ t: 'folk', n: n - t.folk, saved: 0 }); t.folk = n; return out; }
    const house = T.build(q.b), folk = keys(s), old = folk.slice(0, t.folk || n), { add, owed } = clock(q, now, live), help = aid(s), of = lent(s), was = speeds(old, house, help, of), gone = push(q, add, was); q.owed = owed; q.last = now; q.done = gone.done;
    let at = now - (q.done >= q.need ? gone.spare : 0);
    if (n > t.folk && q.done < q.need) { // пришли новенькие: сразу впряглись, и дальше бригада быстрее. Нужный умелец делает больше
      const fresh = folk.slice(t.folk), before = rest(q, was), need = crewFor(old, house, stageAt(q.done / q.need), of).filter(w => w.have < w.want), fits = fresh.map(k => need.find(w => +k[w.t] === w.v)), rush = fits.reduce((r, w) => r + (w ? CFG.RUSH_FIT : CFG.RUSH), 0);
      q.done = Math.min(q.need, q.done + q.need * Math.min(CFG.RUSH_MAX, rush)); at = now; out.push({ t: 'folk', n: fresh.length, saved: before - rest(q, speeds(folk, house, help, of)), fit: fits.filter(Boolean).at(-1)?.id || null });
    }
    if (again > 0 && q.done < q.need && W.perk(s, 'jar')) { // Огуречная контора: знакомые виды идут на подработку
      const x = W.perk(s, 'jar') === 2 ? CFG.TWIN_PAL : 1, v = speeds(folk, house, help, of), before = rest(q, v); q.done = Math.min(q.need, q.done + x * Math.min(again * CFG.TWIN * MIN, q.need * CFG.TWIN_MAX)); at = now; out.push({ t: 'twins', n: again, saved: before - rest(q, v) });
    }
    t.folk = n;
    if (q.done >= q.need) { // стройка убирается той же правкой, что записывает дом. Дальше бригада свободна, а подарок ждёт нажатия
      const b = house, stood = t.built.length; t.site = null; t.built.push({ b: b.id, plot: q.plot, at: Math.round(at), wait: true });
      out.push({ t: 'done', b: b.id, plot: q.plot, land: LANDS.find(l => l.open === stood + 1)?.id || null });
    }
    return out;
  }
  // Готовые, но ещё не открытые дома, старшие первыми
  const waiting = s => shelf(s).built.filter(x => x.wait);
  // Открыть готовый дом. Отметка снимается той же правкой, что кладёт подарок: второе нажатие, перезагрузка и соседняя вкладка получат null
  // land: земля, которую открыл именно этот дом (самовар уже согрел), если на ней ещё есть место
  function open(s, id) {
    const t = shelf(s), i = t.built.findIndex(x => x.b === id && x.wait); if (i < 0) return null; const x = t.built[i], gift = Math.max(CFG.GIFT_MIN, Math.round(T.build(id).cost * CFG.GIFT)), land = LANDS.find(l => l.open === i + 1)?.id;
    delete x.wait; s.socks += gift; return { b: id, plot: x.plot, gift, land: free(s).some(p => p.land === land) ? land : null };
  }
  // Подтолкнуть стройку дома id на ms вперёд, но не дальше конца. Ответ: { saved, done } или null, если толкать уже нечего. Дом запишет обычный tick, с праздником и подарком
  function hurry(s, id, now, ms, live = 0) {
    const t = shelf(s), q = t.site; if (!q || q.b !== id) return null; const house = T.build(id), folk = keys(s), { add, owed } = clock(q, now, live), done = push(q, add, speeds(folk.slice(0, t.folk || folk.length), house, aid(s), lent(s))).done; if (done >= q.need) return null;
    q.owed = owed; q.last = now; q.done = done; const v = speeds(folk, house, aid(s), lent(s)), saved = Math.min(ms, rest(q, v)), all = saved < ms; q.done = all ? q.need : push(q, saved, v).done; return { saved, done: all };
  }
  // Пинок Валенка: даром и только в последние FREE секунд. Ответ: { saved, events } или null
  function kick(s, now, live = 0) { const q = look(s, now, live), r = q?.free ? hurry(s, q.b, now, q.kick, live) : null; return r && { saved: r.saved, events: r.done ? tick(s, now) : [] }; }
  // Наряды: трата, когда город уже стоит. t.wear: { дом: номер наряда }, t.worn: сколько куплено всего. shown: цена, которую видел игрок
  const full = s => built(s) === BUILDS.length, worn = t => Math.floor(num(t.worn)), wearing = (s, id) => { const w = shelf(s).wear; return isObj(w) && T.WEAR[w[id]] || null; };
  const wearPrice = s => Math.min(CFG.WEAR_MAX, CFG.WEAR + CFG.WEAR_STEP * worn(shelf(s))), nextWear = (s, id) => (T.WEAR.indexOf(wearing(s, id)) + 1) % T.WEAR.length;
  function dress(s, id, shown = wearPrice(s)) {
    const t = shelf(s); if (!full(s) || !T.build(id) || shown !== wearPrice(s) || !W.pay(s, shown)) return null; const i = nextWear(s, id); t.wear = { ...(isObj(t.wear) ? t.wear : {}), [id]: i }; t.worn = worn(t) + 1; return T.WEAR[i];
  }
  const stageAt = p => p >= 1 ? CFG.STAGES.length : CFG.STAGES.findLastIndex(x => p >= x.from);
  // Для экрана: ничего не меняет
  function look(s, now, live = 0) {
    const q = shelf(s).site; if (!q) return null; const b = T.build(q.b), v = speeds(keys(s), b, aid(s), lent(s)), { add, owed } = clock(q, now, live), { done } = push(q, add, v), p = done / q.need, i = stageAt(p), k = Math.min(i, CFG.STAGES.length - 1), left = rest({ need: q.need, done }, v);
    return { b: q.b, plot: q.plot, p, stage: i, name: CFG.STAGES[k].name, left, free: left > 0 && left <= CFG.FREE * 1000, kick: Math.min(rest({ need: q.need, done: 0 }, v), CFG.FREE * 1000) / CFG.KICKS, speed: v[k], power: power(keys(s), b, k, lent(s)), rewound: owed > MIN };
  }
  // Дом второй бригады для экрана: { b, plot, p, stage } или null
  function second(s, now, live = 0) { const t = shelf(s), m = t.more; if (!m || !t.site) return null; const { done } = push(m, clock(t.site, now, live).add, speeds(keys(s), T.build(m.b), aid(s) * CFG.PAIR, lent(s))), p = Math.min(.95, done / m.need); return { b: m.b, plot: m.plot, p, stage: Math.min(stageAt(p), CFG.STAGES.length - 1) }; }
  return { pair, idle, taken, second, shelf, crew, count, ears, lent, speeds, team, lack, power, built, has, lands, landOpen, buildOpen, free, price, time, why, start, tick, waiting, open, hurry, kick, long, full, wearing, wearPrice, nextWear, dress, look, stageAt, aid, clock, push, rest };
})();
if (typeof module !== 'undefined') module.exports = Town;
