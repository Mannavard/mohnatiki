// Правила всех монстров: где живёт, чего хочет, сколько уже дали, когда подружились. Ни DOM, ни картинок. Кто они, сколько просят и что говорят: monster-config.js, LIST.
// Ужасий лежит там же, где всегда: s.monster = { st, need, band, at, shown, told, won, post, mute }. band: ключи ополченцев по порядку прихода, их пишет World.meet. mute: выключатель звука сцен, он общий.
// Остальные: s.beasts = { moth: { st, need, fed, n, at, shown, won } }. n: остров, где встретились. fed: сколько уже съел. Улетели, не подружившись: он снова 'none', а съеденное помнит, и догонит на следующем острове.
// st: 'none' ещё не встретили, 'here' ждёт, 'friend' подружились. Дружба навсегда: сам он живёт на своём острове, а помощь (World.aid) идёт за нами. Меняется только внутри db.change().
// Везде id можно не называть, тогда это Ужасий. Никто из них ничего не запирает: цели, отлёт и разведка их не ждут.
const Monster = (() => {
  const M = typeof MONSTER !== 'undefined' ? MONSTER : require('./monster-config.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), U = typeof Unlock !== 'undefined' ? Unlock : require('./unlock.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js'), E = typeof Energy !== 'undefined' ? Energy : require('../world/energy.js'), { CFG, LIST, of } = M, FIRST = LIST[0].id, WILD = LIST.filter(m => !m.walks);
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, isKey = k => typeof k === 'string' && /^[0-2]{4}$/.test(k), LAST = 10; // LAST: остров, с которого не улетают
  const isle = s => Math.max(int(s.space?.n), (Array.isArray(s.space?.worlds) ? s.space.worlds.length : 0) + 1);
  function shelf(s, id = FIRST) { // чинит битое, лишнего не выдумывает
    if (id === FIRST) { const m = s.monster = isObj(s.monster) ? s.monster : {}; if (!['here', 'friend'].includes(m.st)) m.st = 'none'; if (m.st === 'none') { m.band = []; return m; }
      m.need = int(m.need) || CFG.NEED; m.band = (Array.isArray(m.band) ? m.band : []).filter(isKey).slice(0, m.need); m.shown = m.shown === true; m.told = Math.min(int(m.told), m.band.length); return m; }
    const all = s.beasts = isObj(s.beasts) ? s.beasts : {}, q = all[id] = isObj(all[id]) ? all[id] : {}, { want } = of(id); if (!['here', 'friend'].includes(q.st)) q.st = 'none'; q.need = int(q.need) || want.n; q.fed = Math.min(int(q.fed), q.need); q.ate = int(q.ate); if (q.known !== true) delete q.known; q.n = int(q.n); q.shown = q.shown === true;
    if (q.st === 'here' && q.n !== isle(s)) { q.st = 'none'; q.shown = false; } /* улетели: остался голодным, догонит */ return q;
  }
  const is = (s, id, st) => id === FIRST || s.beasts?.[id] ? shelf(s, id).st === st : st === 'none'; // не встреченного в сохранение не пишем
  const here = (s, id = FIRST) => is(s, id, 'here'), friend = (s, id = FIRST) => is(s, id, 'friend'), count = (s, id = FIRST) => id === FIRST ? shelf(s).band.length : shelf(s, id).fed, ready = (s, id = FIRST) => here(s, id) && count(s, id) >= shelf(s, id).need;
  // ---- встреча ----
  const near = s => WILD.find(m => here(s, m.id)) || null; // кто сейчас ждёт
  const due = s => near(s) ? null : WILD.find(m => is(s, m.id, 'none') && isle(s) >= m.from) || null; // чья очередь
  const met = s => WILD.filter(m => !is(s, m.id, 'none') && shelf(s, m.id).n === isle(s)).length, lairs = s => isObj(s.scout) && s.scout.n === isle(s) && Array.isArray(s.scout.done) ? s.scout.done.filter(id => id === 'lair' || /^den\d$/.test(id)).length : 0;
  // Найдено логово, в котором ещё никто не живёт, и есть чья-то очередь: он тут. Зовут разведка и вход в город: в старом сохранении логово могли найти раньше, чем в нём появился хозяин. Ответ: id или null
  function call(s, now) { const m = due(s); if (!m || lairs(s) <= met(s)) return null; Object.assign(shelf(s, m.id), { st: 'here', n: isle(s), at: now, shown: false }); return m.id; }
  const dens = (s, max) => isle(s) < LAST ? 0 : Math.max(0, Math.min(max, met(s) + (due(s) ? 1 : 0) - 1)); // сколько логов нужно последнему острову сверх обычного
  // Ужасий приходит сам, как только город дорос и до него дошла очередь (unlock.js). С этой правки World.meet считает ополчение. Ответ: true, если именно сейчас
  function arrive(s, now) { const m = shelf(s); if (m.st !== 'none' || R.built(s) < CFG.FROM || !U.open(s, 'monster')) return false; Object.assign(m, { st: 'here', need: CFG.NEED, band: [], at: now, shown: false, told: 0 }); return true; }
  const seen = (s, id = FIRST) => { const m = shelf(s, id); if (m.st !== 'here' || m.shown) return false; m.shown = true; return true; }; // показали на карте
  // Сколько пополнения, о котором ещё не говорили
  function news(s) { const m = shelf(s), n = m.st === 'here' ? m.band.length - m.told : 0; if (n) m.told = m.band.length; return n; }
  // ---- подход ----
  // Нашли ли, как к нему подойти. Кого уже кормили с рук или с кем дружат, те давно знакомы. Сытости и сроков подход не меняет: это первое слово в окне
  const known = (s, id = FIRST) => { const q = shelf(s, id); return q.known === true || q.st === 'friend' || id !== FIRST && q.fed > q.ate; };
  function greet(s, id, way) { const w = of(id)?.ways.find(w => w[0] === way); if (!w || !w[3] || !here(s, id) || known(s, id)) return false; shelf(s, id).known = true; return true; }
  // ---- угощение ----
  const ship = () => typeof Ship !== 'undefined' ? Ship : require('./ship.js'); // спрашиваем в игре: ship.js грузится позже
  const purse = { socks: s => s.socks, rare: s => ship().space(s).rare, kasha: (s, now, live) => E.on(s) ? E.look(s, now, live).all : Infinity };
  const spend = { socks: (s, n) => W.pay(s, n), rare: (s, n) => { ship().space(s).rare -= n; return true; }, kasha: (s, n, id, now, live) => E.spend(s, id, now, live).ok }; // kasha: порция это одна миска
  // Что просит за одно нажатие. null: он не ждёт. n: сколько, have: сколько есть у игрока, ok: хватает, last: после этой порции подружимся
  function ask(s, id, now, live = 0) { const m = of(id); if (!m || m.walks || !here(s, id)) return null; const q = shelf(s, id), n = Math.min(m.want.by, q.need - q.fed), have = purse[m.want.what](s, now, live); return { what: m.want.what, n, have, ok: have >= n, fed: q.fed, need: q.need, last: q.fed + n >= q.need }; }
  // Дать одну порцию. at: сколько съедено на экране у игрока: вторая вкладка и повторное нажатие с тем же числом получат null и не заплатят. Последняя порция сразу дружба, в той же правке
  function give(s, id, now, live = 0, at = null) { const a = ask(s, id, now, live); if (!a || !a.ok || at !== null && at !== a.fed || !spend[a.what](s, a.n, `mob-${id}-${a.fed}`, now, live)) return null; const q = shelf(s, id); q.fed += a.n; if (q.fed >= q.need) Object.assign(q, { st: 'friend', won: now }); return { ...a, fed: q.fed, won: q.st === 'friend' }; }
  // Голодная Моль берёт из корзин, когда их собирают. Не больше доли part и не больше max за всё знакомство. Последнюю порцию оставляет игроку: дружат руками
  function bite(s, sum) { const m = near(s); if (!m?.eats) return 0; const q = shelf(s, m.id), n = Math.max(0, Math.min(Math.floor(sum * m.eats.part), m.eats.max - q.ate, q.need - q.fed - 1)); q.ate += n; q.fed += n; return n; }
  const slow = s => near(s)?.slow || 1; // во сколько раз дольше ходят отряды
  // Защекотали Ужасия. Досмотрел, пропустил, вторая вкладка: дорога одна, второй раз вернётся false
  function win(s, now) { if (!ready(s)) return false; const m = shelf(s); m.st = 'friend'; m.won = now; return true; }
  // ---- после дружбы ----
  const pals = (s, n = null) => WILD.filter(m => friend(s, m.id) && (n === null || shelf(s, m.id).n === n)); // все новые друзья, или те, кто живёт на острове n
  const around = s => { const m = near(s); return [...pals(s, isle(s)), ...(m && shelf(s, m.id).shown ? [m] : [])]; }; // кто сейчас стоит на карте
  // Посадить Ужасия, когда он летает с нами. Сколько раз за день пересядет, столько и пересядет
  const seat = (s, id) => { if (W.post(s) === null || !W.POSTS.some(p => p.id === id)) return false; if (s.monster.post !== id) s.monster.post = id; W.count(s, 'seats'); return true; };
  return { LIST, known, greet, seat, shelf, here, friend, count, ready, arrive, news, win, isle, near, due, call, dens, seen, ask, give, bite, slow, pals, around };
})();
if (typeof module !== 'undefined') module.exports = Monster;
