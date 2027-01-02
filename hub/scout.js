// Правила разведки: куда идёт отряд, сколько это стоит, когда он вернётся и что принесёт. Ни DOM, ни картинок, время приходит снаружи. Меняется только внутри db.change().
// Лежит в мире: s.scout = { v: 1, n, done: [id], sent, trip }. n: номер острова, на новом всё сначала. done: что уже нашли. sent: сколько отрядов ушло.
// trip: { id, need, done, last, owed, paid }: отряд в пути, часы как у стройки (World.clock): идут и при закрытой игре, назад переведённые ничего не дарят. Дошёл: done = need, и отряд стоит у лагеря, пока находку не заберут.
// Что видно, решает Isles.steps: найденное, одно следующее место под туманом и одно облако за ним. Сколько мест всего, не отдаёт никто.
const Scout = (() => {
  const C = typeof SCOUT !== 'undefined' ? SCOUT : require('./scout-config.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), K = typeof Ship !== 'undefined' ? Ship : require('./ship.js'), U = typeof Unlock !== 'undefined' ? Unlock : require('./unlock.js'), I = typeof Isles !== 'undefined' ? Isles : require('./isles.js'), H = typeof Haul !== 'undefined' ? Haul : require('./haul.js'), M = typeof Monster !== 'undefined' ? Monster : require('./monster.js'), G = typeof Slick !== 'undefined' ? Slick : require('./slick.js');
  const { CFG } = C, MIN = 60000, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0;
  const lap = s => K.space(s).worlds.length;
  // Лишние логова встают перед чужим следом: за него платят. Если к нему уже идут или сходили, то после
  const list = s => { const all = lap(s) ? C.AGAIN : C.FIRST, n = M.dens(s, C.DENS.length); if (!n) return all; const q = isObj(s.scout) ? s.scout : {}, at = q.trip?.id === 'trace' || Array.isArray(q.done) && q.done.includes('trace') ? all.length : all.findIndex(p => p.id === 'trace'); return [...all.slice(0, at), ...C.DENS.slice(0, n), ...all.slice(at)]; };
  const spot = (s, id) => list(s).find(p => p.id === id) || null;
  // Чинит битое. Полки ещё нет или остров сменился: начинает новый. Что сюжет уже нашёл без разведки, считается найденным
  function shelf(s) {
    const n = K.space(s).n; let q = s.scout; if (!isObj(q) || q.n !== n) q = s.scout = { v: 1, n, done: [], sent: 0, trip: null };
    const ids = list(s).map(p => p.id), was = new Set(Array.isArray(q.done) ? q.done : []); if (!lap(s)) { if (K.found(s)) was.add('ship').add('trail'); if (U.open(s, 'pohod')) was.add('trail'); }
    q.done = ids.filter(id => was.has(id)); q.sent = Math.floor(num(q.sent)); const t = q.trip, p = isObj(t) && !q.done.includes(t.id) && ids.includes(t.id); if (!p) q.trip = null;
    else { t.need = num(t.need) || spot(s, t.id).min * MIN; t.done = Math.min(num(t.done), t.need); t.owed = num(t.owed); t.last = Number.isFinite(t.last) ? t.last : null; t.paid = t.paid === true; } return q;
  }
  const has = (s, id) => shelf(s).done.includes(id);
  // Вход в город. Старому сохранению цель «Разведай округу» закрываем молча
  function land(s) { const q = shelf(s); if (q.done.includes('trail') && isObj(s.quest?.done)) s.quest.done.trail ||= 2; }
  // Первый отряд на острове и оба сюжетных места даром: остаться без редкого предмета и без дороги нельзя
  const price = (s, p) => p.free || !shelf(s).sent || p.kind === 'lair' && M.due(s) /* хозяин шумит на весь туман, дорогу искать не надо */ ? 0 : CFG.PRICE;
  // Сколько идти. Сквозняк, пока не подружились, не пускает напрямик, потом дует в спину
  const long = (s, p) => Math.round(p.min * MIN * M.slow(s) * W.aid(s, 'trek'));
  const steps = s => I.steps(list(s), p => shelf(s).done.includes(p.id), C.EDGE);
  // Почему нельзя: null значит можно. rare: нечем платить, none: искать больше нечего
  function why(s) { const q = shelf(s), p = steps(s).next; return !U.open(s, 'scout') ? 'shut' : q.trip ? 'busy' : !p ? 'none' : K.space(s).rare < price(s, p) ? 'rare' : null; }
  // Отправить. id: место, которое игрок видел: второе нажатие и соседняя вкладка получат false
  function send(s, id, now) {
    const p = steps(s).next; if (why(s) || p.id !== id) return false; const c = price(s, p), q = shelf(s); K.space(s).rare -= c; U.use(s, 'scout');
    q.sent++; q.trip = { id, need: long(s, p), done: 0, last: now, owed: 0, paid: c > 0 }; W.count(s, 'scouts', 1, W.today(new Date(now))); return true;
  }
  // Довести отряд до now. Ответ: [{ t: 'scout', id }], если он вернулся именно сейчас
  function tick(s, now, live = 0) { const t = shelf(s).trip; if (!t || t.done >= t.need) return []; const { add, owed } = W.clock(t, now, live); t.owed = owed; t.last = now; t.done = Math.min(t.need, t.done + add); return t.done < t.need ? [] : [{ t: 'scout', id: t.id }]; }
  // Для экрана, ничего не меняет. st: idle можно отправлять, rare нечем платить, away в пути, back ждёт с находкой, none всё найдено, shut ещё не открыта
  function look(s, now, live = 0) {
    const q = shelf(s), t = q.trip, { open, next, cloud } = steps(s), out = { open, next, cloud, price: next ? price(s, next) : 0, need: next ? long(s, next) : 0, plain: next ? next.min * MIN : 0, p: 0, left: 0 };
    if (!t) return { ...out, st: why(s) || 'idle' }; const done = t.done >= t.need ? t.need : Math.min(t.need, t.done + W.clock(t, now, live).add); return { ...out, st: done < t.need ? 'away' : 'back', p: done / t.need, left: t.need - done };
  }
  // Мелочь решает случай, но честный: число зависит только от острова и места, перезагрузка его не меняет
  const luck = (n, i) => { const x = Math.sin(n * 127.1 + i * 311.7) * 43758.5453; return 1 + (x - Math.floor(x) - .5) * 2 * CFG.LUCK; };
  const stray = s => { const bunk = new Set(K.shelf(s).asleep || []); return W.queue(W.VILLAGE.SEED + 97 * K.space(s).n).filter(k => !W.has(s, k) && !bunk.has(k)); }; // кого раскидало: ещё не в городе и не спит на корабле
  // Забрать находку: один раз, одним нажатием. Ответ: { id, kind, socks, who, mob, slick } или null. mob: кого из местных нашли в логове. slick: чем кончился гладкий след, slick.js. Корабль и поход открываются этой же правкой
  function take(s, now, live = 0) {
    tick(s, now, live); const q = shelf(s), t = q.trip; if (!t || t.done < t.need) return null; const p = spot(s, t.id), i = (lap(s) ? C.AGAIN : C.FIRST).indexOf(p), who = stray(s).slice(0, p.folk || 0), lone = (p.folk || 0) - who.length;
    const socks = (p.socks ? Math.round(p.socks * luck(q.n, i) / 5) * 5 : 0) + lone * CFG.LONE; q.trip = null; q.done.push(p.id); for (const k of who) W.meet(s, k); if (socks) W.earn(s, socks);
    if (p.kind === 'ship' && K.find(s)) H.begin(s, now); /* остаётся лежать там, где нашли, и едет по кускам: haul.js */ if (p.kind === 'trail') U.grow(s, 'pohod'); const mob = p.kind === 'lair' ? M.call(s, now) : null, slick = p.kind === 'trace' ? G.call(s, now) : null; return { id: p.id, kind: p.kind, socks, who, ...(mob && { mob }), ...(slick && { slick }) };
  }
  // Улетаем, а отряд ещё в пути: плата возвращается. owed(s): сколько вернётся
  const owed = s => { const t = shelf(s).trip; return t?.paid && t.done < t.need ? CFG.PRICE : 0; };
  return { list, shelf, land, has, price, steps, why, send, tick, look, take, owed };
})();
if (typeof module !== 'undefined') module.exports = Scout;
