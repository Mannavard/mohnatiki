// Правила корабля: кто спит, кого будят, какие детали готовы, отлёт и шишки. Ни DOM, ни картинок, время приходит снаружи.
// Меняется только внутри db.change(). Вход в город: Ship.land(s, now), потом Ship.tick(s, now, live) рядом с Town.tick.
// s.ship = { found, asleep, woke, up, cots, told, seen, at, parts: [{ p, at, wait }], work, friend }: корабль на этом острове.
//   asleep: ключи тех, кто спал после посадки. Встретился такой в походе или на диване, значит вышел во сне: в списке он остаётся, но asleep(s) его уже не считает.
//   found: корабль найден. Пока нет, на карте шлюпка, а всё корабельное молчит: asleep, walkers и guests пустые, why отвечает 'lost'. Ставит только find(s).
//   woke: скольких разбудил игрок, столько занято кроватей. up: кого именно. Остальные, кто из asleep уже в городе, вышли во сне сами: walkers(s).
//   haul, hauled: корабль едет в лагерь по кускам, правила в haul.js. Пока спальня не у города, спящих не видно: bunk(s). Пока не довезли всё, деталей не делают, why отвечает 'apart': whole(s). Полки haul нет, значит корабль целый.
//   told, seen: о скольких таких уже сказали на карте и скольких игрок видел на экране корабля. cots: раскладушки. friend: находка за дружбу с Ужасием на этом острове уже выдана.
//   work: { p, need, done, last, owed, folk }, как стройка в rules.js. wait: деталь готова, но игрок её ещё не поставил.
// s.space = { n, bumps, rare, paid: { week, trip }, worlds, feats, album }: rare: редкий предмет, что это за вещь, знает только rare.js. order: порядки острова за выбранной дверью (World.DOORS). stripes: от каких колоний взяли полоску на последний носок. end: { at, seen }: слетали в космос, seen: концовку показали. hello: номер острова, на который упали, но встречу ещё не показали. found: находил ли хоть раз, до этого счётчика не видно. paid: за сколько недель календаря и походов он уже посчитан, n номер острова, worlds покинутые колонии по порядку, album сколько раз кого встречали в прошлых мирах.
const Ship = (() => {
  const S = typeof SHIP !== 'undefined' ? SHIP : require('./ship-config.js'), T = typeof TOWN !== 'undefined' ? TOWN : require('./config.js'), R = typeof Town !== 'undefined' ? Town : require('./rules.js'), D = typeof Daily !== 'undefined' ? Daily : require('./daily.js'), W = typeof World !== 'undefined' ? World : require('../world/world.js');
  const { CFG, BUMPS, RARE, PARTS, FEATS, ISLES, STARTS } = S, MIN = 60000, CUTS = [CFG.THINK, 1], ROLES = ['sci', 'eng'];
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = v => Number.isFinite(v) && v > 0 ? v : 0, int = v => Math.floor(num(v)), isKey = k => typeof k === 'string' && /^[0-2]{4}$/.test(k);
  function shelf(s) { // чинит битое, лишнего не выдумывает
    const h = s.ship = isObj(s.ship) ? s.ship : {}, seen = new Set(); if (h.asleep !== undefined) h.asleep = Array.isArray(h.asleep) ? [...new Set(h.asleep.filter(isKey))] : undefined; if (h.asleep === undefined) delete h.asleep;
    h.woke = int(h.woke); h.up = Array.isArray(h.up) ? [...new Set(h.up.filter(isKey))] : []; h.told = int(h.told); h.seen = int(h.seen); h.cots = int(h.cots); h.parts = (Array.isArray(h.parts) ? h.parts : []).filter(x => isObj(x) && S.part(x.p) && !seen.has(x.p) && seen.add(x.p)); for (const x of h.parts) if (x.wait !== true) delete x.wait; if (typeof h.found !== 'boolean') delete h.found;
    const q = h.work; if (!isObj(q) || !S.part(q.p) || seen.has(q.p)) h.work = null;
    else { q.need = num(q.need) || S.part(q.p).min * MIN; q.done = Math.min(num(q.done), q.need); q.owed = num(q.owed); q.last = Number.isFinite(q.last) ? q.last : null; q.folk = int(q.folk) || R.crew(s); }
    if (h.woke || h.up.length || h.cots || h.parts.length || h.work) h.found = true; // кораблём уже пользовались: потерять его нельзя
    const t = h.haul, ids = S.HAUL.map(p => p.id), list = a => ids.filter(id => Array.isArray(a) && a.includes(id)); if (h.hauled !== true) delete h.hauled; if (t === undefined) return h;
    if (!isObj(t) || h.found !== true || h.hauled || h.parts.length || h.work) { delete h.haul; return h; } // битая полка или корабль уже чинят: значит, он целый
    t.got = list(t.got); if ((h.woke || h.up.length || h.cots) && !t.got.includes(ids[0])) t.got.unshift(ids[0]); t.here = list(t.here).filter(id => !t.got.includes(id)); const c = S.HAUL.find(p => !t.got.includes(p.id) && !t.here.includes(p.id)); if (t.got.length === ids.length) { delete h.haul; h.hauled = true; return h; }
    t.done = c ? Math.min(num(t.done), c.min * MIN) : 0; t.owed = num(t.owed); t.last = Number.isFinite(t.last) ? t.last : null; t.folk = int(t.folk) || R.crew(s);
    return h;
  }
  function space(s) {
    const o = s.space = isObj(s.space) ? s.space : {}; o.worlds = (Array.isArray(o.worlds) ? o.worlds : []).filter(isObj); o.n = Math.max(int(o.n), o.worlds.length + 1); o.bumps = int(o.bumps); o.rare = int(o.rare) + int(o.pelmen); delete o.pelmen; /* прежнее имя ключа */ if (o.rare) o.found = true; else if (o.found !== true) delete o.found; if (isObj(o.paid)) o.paid = { week: int(o.paid.week), trip: int(o.paid.trip) }; else delete o.paid;
    o.feats = [...new Set(Array.isArray(o.feats) ? o.feats : [])].filter(id => FEATS.some(f => f.id === id)); for (const f of FEATS) if (o.feats.length < Math.min(o.worlds.length, FEATS.length) && !o.feats.includes(f.id)) o.feats.push(f.id); // улетал раньше, чем улучшение появилось: догоняет
    if (!o.feats.includes('choice') || !W.DOORS.some(d => d.id === o.order)) delete o.order; if (Array.isArray(o.stripes)) o.stripes = [...new Set(o.stripes)].filter(i => Number.isInteger(i) && o.worlds[i]); else delete o.stripes; if (isObj(o.end)) o.end = { at: num(o.end.at), ...(o.end.seen === true && { seen: true }) }; else delete o.end; if (!isObj(o.album)) o.album = {}; if (o.hello !== o.n) delete o.hello; return o;
  }
  const slick = () => typeof Slick !== 'undefined' ? Slick : require('./slick.js'); // Гладкие: остаются ('stay') или летят ('fly')
  const dug = () => typeof Rubble !== 'undefined' ? Rubble : require('./rubble.js');
  const scout = () => typeof Scout !== 'undefined' ? Scout : require('./scout.js'); // спрашиваем только при отлёте: разведка сама стоит на корабле
  const island = n => { const i = n - 1, lap = Math.floor(i / ISLES.length); return ISLES[i % ISLES.length] + (lap ? '-' + (lap + 1) : ''); };
  const boost = bumps => 1 + CFG.BOOST * num(bumps) / (num(bumps) + CFG.HALF); // во сколько раз быстрее с такими шишками
  const keys = s => s.residents.map(r => r.k);

  // ---- найден ли корабль ----
  // Поля нет в сохранениях до этого правила: там корабль лежал у города с первой минуты. Домов хватает или остров не первый, значит он на месте
  const found = s => shelf(s).found ?? (space(s).worlds.length > 0 || R.built(s) >= CFG.FIND);
  function find(s) { /* зовёт разведка, scout.js, когда забрали находку */ if (found(s)) return false; const h = shelf(s); h.found = true; h.told = walkers(s).length; return true; } // один раз. О тех, кто давно вышел сам, отдельно не объявляем
  // Целый ли корабль и стоит ли у города спальня: в ней капсулы
  const whole = s => found(s) && !shelf(s).haul, bunk = s => found(s) && (!shelf(s).haul || shelf(s).haul.got.includes(S.HAUL[0].id));
  const befriend = s => ({ st: 'friend', need: 1, band: [], shown: true, told: 0, ...(s.monster?.mute === true && { mute: true }) });
  // Пассажиры расписаны по капсулам, даже если корабль ещё не найден. Корабль лёг рядом с городом, каким бы тот ни был. Спят только те, кого в городе ещё нет. Второй раз вернёт false
  function land(s, now) {
    trim(s); const h = shelf(s), o = space(s), t = R.shelf(s); if (o.feats.includes('rider') && s.monster?.st !== 'friend') { s.monster = { ...befriend(s), post: 'town' }; h.friend = true; } /* летает с нами: злиться и собирать ополчение больше незачем */ if (o.bumps && !t.swift) t.swift = boost(o.bumps); h.found = found(s); if (h.asleep) return false; o.paid ??= { week: weeks(s), trip: trips(s) }; // за походы и недели до корабля не платим
    h.asleep = W.queue(W.VILLAGE.SEED + 97 * o.n).filter(k => !W.has(s, k)).slice(0, CFG.SLEEP); h.at = Math.min(now, ...t.built.map(x => num(x.at) || now)); return true;
  }
  // ---- спящие ----
  const asleep = s => bunk(s) ? (shelf(s).asleep || []).filter(k => !W.has(s, k)) : [];
  // Кровати нужны только тем, кого разбудили: они из капсул, нежные. Кто пришёл сам, тот привык спать в траве
  // Дом под одеялом ещё никто не открыл: кроватей из него пока не видно
  const homes = s => R.shelf(s).built.filter(x => !x.wait);
  function beds(s) { const all = homes(s).reduce((n, x) => n + T.build(x.b).seats, shelf(s).cots), used = Math.min(all, shelf(s).woke); return { all, used, free: all - used }; }
  // Кто из спавших вышел сам, в порядке прихода в город
  const walkers = s => { if (!found(s)) return []; const h = shelf(s), was = new Set(h.asleep); return keys(s).filter(k => was.has(k) && !h.up.includes(k)); };
  const news = s => { const h = shelf(s), all = walkers(s), list = all.slice(h.told); h.told = all.length; return list; }; // о ком на карте ещё не говорили
  // Кто из спящих достанется дому: сначала займут то, что свободно уже сейчас
  const guests = (s, b) => asleep(s).slice(beds(s).free, beds(s).free + T.build(b).seats);
  // Открытые дома по порядку и сколько в каждом занято. Раскладушки заняты последними и стоят в последнем доме
  function rooms(s) { let n = shelf(s).woke; const list = homes(s).map(x => { const seats = T.build(x.b).seats, used = Math.min(seats, n); n -= used; return { b: x.b, plot: x.plot, seats, used }; }), last = list.at(-1); if (last) last.cots = shelf(s).cots; return list; }
  // Куда бежать следующим n разбуженным: номера участков
  function way(s, n) { const list = rooms(s), out = []; for (const r of list) for (let i = r.used; i < r.seats && out.length < n; i++) out.push(r.plot); while (list.length && out.length < n) out.push(list.at(-1).plot); return out; }
  // Разбудить: всех можно или никого. Новенькие делают стройку быстрее, но рывка не дают: сначала завтрак. events: что успело случиться в городе и на корабле, покажи их
  function wake(s, list, now, live = 0) {
    const who = [...new Set(list)], can = asleep(s); if (!who.length || who.length > beds(s).free || who.some(k => !can.includes(k))) return null;
    const events = [...R.tick(s, now, live), ...tick(s, now, live)], h = shelf(s); for (const k of who) W.meet(s, k); h.woke += who.length; h.up.push(...who);
    R.shelf(s).folk = R.crew(s); if (h.work) h.work.folk = R.crew(s); W.count(s, 'woken', who.length, W.today(new Date(now))); return { who, events };
  }
  // ---- редкий предмет ----
  const weeks = s => Math.floor(int(s.daily?.cal) / 7), trips = s => int(s.total?.trips);
  const lucky = n => { const b = Math.floor((n - 1) / RARE.TRIPS); return (n - 1) % RARE.TRIPS === (b * 7 + b * b * 3 + 4) % RARE.TRIPS; }; // в каждой десятке походов один удачный. Зависит только от номера: перезагрузка его не меняет
  // Находки за события, которые уже случились. Считается по вечным счётчикам, поэтому календарь и поход о них не знают, а дважды не заплатят
  function treats(s) {
    const o = space(s), h = shelf(s), out = [], give = (n, why) => { if (n > 0) { o.rare += n; out.push({ t: 'rare', n, why }); } };
    if (!h.friend && s.monster?.st === 'friend') { h.friend = true; give(RARE.FRIEND, 'friend'); }
    const w = weeks(s), t = trips(s); o.paid ??= { week: w, trip: t }; give((w - o.paid.week) * RARE.WEEK, 'week'); let n = 0; for (let i = o.paid.trip + 1; i <= t; i++) n += lucky(i); give(n * RARE.TRIP, 'trip'); o.paid = { week: w, trip: t }; return out;
  }
  const spend = (s, n) => { const o = space(s); if (o.rare < n) return false; o.rare -= n; return true; };
  const cot = s => asleep(s).length > beds(s).free && spend(s, RARE.COT) && !!++shelf(s).cots; // раскладушка нужна, только если кому-то не хватает кровати
  // Учёных осенило: деталь ближе на SPARK_MS, но не дальше конца. Ответ: { saved } или null. Деталь запишет обычный tick
  function spark(s, now, live = 0) {
    const q = look(s, now, live); if (!q || q.left <= MIN || !spend(s, RARE.SPARK)) return null; tick(s, now, live); const w = shelf(s).work, v = speeds(keys(s), S.part(w.p), R.aid(s, 'ship'), of(s)), saved = Math.min(RARE.SPARK_MS, q.left);
    w.done = saved < q.left ? R.push(w, saved, v, CUTS).done : w.need; return { saved };
  }
  // ---- детали ----
  const jobs = (p, i) => p[ROLES[i]].map(S.job), of = s => R.lent(s); // i: 0 придумать, 1 собрать. of: у кого чужие уши, у тех дело спорится
  const crewFor = (folk, p, i, of) => jobs(p, i).map(c => ({ ...c, have: R.count(folk, c, of), want: p.team }));
  const power = (folk, p, i, of) => T.CFG.ALONE + (1 - T.CFG.ALONE) * crewFor(folk, p, i, of).reduce((n, c) => n + Math.min(1, c.have / c.want), 0) / 2;
  const speeds = (folk, p, help = 1, of) => CUTS.map((_, i) => help * (1 + Math.max(0, folk.length - T.CFG.CREW) * T.CFG.PER) * power(folk, p, i, of));
  const team = (s, p, i) => crewFor(keys(s), p, i, of(s)), lack = (s, p, i) => team(s, p, i).filter(c => c.have < c.want).sort((a, b) => a.have / a.want - b.have / b.want);
  // Ничего дольше ночи: деталь, начатую по прежним долгим часам, при входе в город укорачиваем до её нынешнего most
  function trim(s) { const q = shelf(s).work; if (!q) return; const p = S.part(q.p), t = R.rest(q, speeds(keys(s), p, 1, of(s)), CUTS), top = p.most * 60 * MIN; if (t <= top + 1) return; const k = top / t; q.need *= k; q.done *= k; }
  const has = (s, id) => shelf(s).parts.some(x => x.p === id);
  const work = (s, p) => { const need = p.min * MIN, t = R.rest({ need, done: 0 }, speeds(keys(s), p, 1, of(s)), CUTS), top = p.most * 60 * MIN; return t > top ? need * top / t : need; }; // как у домов: мало жителей, значит работы меньше
  const time = (s, p) => R.rest({ need: work(s, p), done: 0 }, speeds(keys(s), p, R.aid(s, 'ship'), of(s)), CUTS), cost = (s, p) => dug().found(s) === p.id ? 0 /* нашли под завалом */ : Math.round(p.cost * W.rule(s, 'part'));
  // Почему нельзя: null значит можно. lost: корабль не найден, house: нет нужного дома, apart: корабль ещё не весь привезли, last: сначала все остальные детали
  function why(s, id) {
    const p = S.part(id), h = shelf(s); if (!p) return 'nothing'; if (!found(s)) return 'lost';
    return h.work ? 'busy' : has(s, id) ? 'have' : !R.has(s, p.house) ? 'house' : !whole(s) ? 'apart' : p.last && h.parts.length < PARTS.length - 1 ? 'last' : s.socks < cost(s, p) ? 'poor' : null;
  }
  function start(s, id, now) {
    if (why(s, id)) return false; const p = S.part(id); if (!W.pay(s, cost(s, p))) return false;
    shelf(s).work = { p: id, need: work(s, p), done: 0, last: now, owed: 0, folk: R.crew(s) }; W.count(s, 'parts', 1, W.today(new Date(now))); return true;
  }
  // Довести деталь до now. Часы назад не дарят времени: счёт тот же, что у стройки. Ответ: события { t: 'part', p } и { t: 'rare', n, why }
  function tick(s, now, live = 0) {
    const h = shelf(s), q = h.work, out = treats(s);
    if (!q) return out; const p = S.part(q.p), { add, owed } = R.clock(q, now, live), gone = R.push(q, add, speeds(keys(s).slice(0, q.folk), p, R.aid(s, 'ship'), of(s)), CUTS);
    q.owed = owed; q.last = now; q.done = gone.done; q.folk = R.crew(s); if (q.done < q.need) return out;
    h.work = null; h.parts.push({ p: p.id, at: Math.round(now - gone.spare), wait: true }); return [...out, { t: 'part', p: p.id }];
  }
  const waiting = s => shelf(s).parts.filter(x => x.wait);
  const open = (s, id) => { const x = shelf(s).parts.find(x => x.p === id && x.wait); if (!x) return null; delete x.wait; space(s).rare += RARE.PART; return { p: id, left: PARTS.length - shelf(s).parts.length, rare: RARE.PART }; }; // поставить на корабль, один раз. Внутри каждой детали находка
  // Для экрана: ничего не меняет
  function look(s, now, live = 0) {
    const q = shelf(s).work; if (!q) return null; const p = S.part(q.p), v = speeds(keys(s), p, R.aid(s, 'ship'), of(s)), { add, owed } = R.clock(q, now, live), { done } = R.push(q, add, v, CUTS), i = done / q.need < CFG.THINK ? 0 : 1;
    return { p: q.p, done: done / q.need, stage: i, role: ROLES[i], left: R.rest({ need: q.need, done }, v, CUTS), speed: v[i], power: power(keys(s), p, i, of(s)), rewound: owed > MIN };
  }
  // ---- отлёт ----
  const missing = s => PARTS.filter(p => !has(s, p.id)).map(p => p.id), whole1 = s => !missing(s).length;
  // ---- десять стартов ----
  // Какой старт следующий: строка из STARTS. Сделанные отлёты и есть старты. Девять позади: следующий в космос, сколько бы их ни было в старом сохранении. null: уже слетали
  const LAST = STARTS.length - 1, gone = s => space(s).worlds.length, last = s => gone(s) >= LAST, ended = s => !!space(s).end, next = s => ended(s) ? null : STARTS[Math.min(gone(s), LAST)], high = i => i < 0 ? 0 : STARTS[Math.min(i, LAST - 1)].high; // high: докуда долетела колония номер i
  // Последний носок: каждая колония даёт полоску, если к ней заглянуть. Полоски складываются в o.stripes номерами колоний
  const stripes = s => space(s).stripes || [], sock = s => last(s) && stripes(s).length >= S.STRIPES, sockless = s => last(s) && !ended(s) && whole1(s) && !sock(s), ready = s => whole1(s) && !ended(s) && (!last(s) || sock(s));
  function stripe(s, i) { const o = space(s); if (!last(s) || o.end || !o.worlds[i] || sock(s) || stripes(s).includes(i)) return false; o.stripes = [...stripes(s), i]; return true; }
  // Три двери на следующем старте. Суп есть всегда, одна из остальных сегодня заперта
  const doors = s => { if (!space(s).feats.includes('choice') || last(s)) return []; const rest = W.DOORS.filter(d => d.id !== 'soup'), skip = gone(s) % rest.length; return [W.DOORS.find(d => d.id === 'soup'), ...rest.filter((d, i) => i !== skip)]; };
  const mates = s => space(s).feats.includes('mates') ? keys(s).filter(k => !W.HEROES.some(h => W.toKey(h.m) === k)).slice(0, S.MATES) : []; // кто летит с нами. Гладкие летят с ними же, но в счёт не идут: slick.js
  // Сколько шишек и за что. Складывается из того, что видно в городе
  function gain(s) {
    const t = R.shelf(s), list = [{ id: 'fly', n: BUMPS.FLY }, { id: 'house', n: t.built.length * BUMPS.HOUSE }, { id: 'folk', n: Math.min(BUMPS.FOLK_MAX, Math.floor(R.crew(s) / BUMPS.FOLK)) }, { id: 'friend', n: s.monster?.st === 'friend' ? BUMPS.FRIEND : 0 }, { id: 'socks', n: Math.min(BUMPS.SOCKS_MAX, Math.floor(Math.max(0, s.socks - CFG.BAG) / BUMPS.SOCKS)) }];
    return { list, all: list.reduce((n, x) => n + x.n, 0) };
  }
  // Что ещё прибавит шишек, если остаться. need: сколько до следующей, max: больше за это не дают. Ничего не советует, только считает
  function more(s) {
    const g = Object.fromEntries(gain(s).list.map(x => [x.id, x.n])), n = R.crew(s), over = Math.max(0, s.socks - CFG.BAG), out = [], all = W.TRAITS.reduce((m, t) => m * t[1].length, 1);
    const homes = T.BUILDS.length - R.built(s); if (homes) out.push({ id: 'house', n: homes * BUMPS.HOUSE, need: homes }); if (!g.friend) out.push({ id: 'friend', n: BUMPS.FRIEND, need: 1 });
    if (g.folk < BUMPS.FOLK_MAX && n < all) out.push({ id: 'folk', n: 1, need: (g.folk + 1) * BUMPS.FOLK - n }); if (g.socks < BUMPS.SOCKS_MAX) out.push({ id: 'socks', n: 1, need: (g.socks + 1) * BUMPS.SOCKS - over }); return out;
  }
  const seen = s => { const o = space(s); if (!o.end || o.end.seen) return false; o.end.seen = true; return true; }; // концовку досмотрели или пропустили
  const welcomed = s => { const o = space(s); if (!o.hello) return false; delete o.hello; return true; }; // новый остров показали
  const nextFeat = s => FEATS.find(f => !space(s).feats.includes(f.id)) || null, feat = (s, id) => space(s).feats.includes(id);
  // Всё для экрана подтверждения. n отдай потом в depart
  function promise(s) { const o = space(s), g = gain(s); const m = mates(s).length, on = next(s); return { n: o.n, start: on, high: on?.high || 0, was0: high(gone(s) - 1), space: !!on?.space, doors: doors(s), mates: m, slick: slick().place(s) !== 'home' ? null : slick().flies(s) ? 'fly' : 'stay', rider: o.feats.includes('rider'), from: island(o.n), to: on?.space ? null : island(o.n + 1), bumps: g, was: boost(o.bumps), will: boost(o.bumps + g.all), bag: Math.min(s.socks, CFG.BAG), rare: RARE.FLY, rolls: o.rare + RARE.FLY + scout().owed(s), feat: on?.space ? null : nextFeat(s), site: R.shelf(s).site?.b || null, asleep: asleep(s).length, more: more(s), folk: R.crew(s) - W.HEROES.length - m, built: R.built(s), friend: s.monster?.st === 'friend', left: s.socks - Math.min(s.socks, CFG.BAG) }; }
  const album = s => { const a = { ...space(s).album }; const was = R.lent(s); for (const r of s.residents) a[r.k] = int(a[r.k]) + r.n - int(was[r.k]?.p); return a; }; // все, кого встречали, во всех мирах
  // Улететь. n: номер острова, который игрок видел, когда подтверждал: второе нажатие и соседняя вкладка получат null.
  // Колония целиком ложится в worlds той же правкой, что начинает новый остров. door: какую дверь выбрали, без выбора первая
  // Десятый старт ничего не отнимает: город остаётся, где стоял, пишется только отметка o.end. Она же не даёт улететь второй раз из соседней вкладки
  function depart(s, now, n, live = 0, door) {
    const o = space(s); if (n !== o.n || !ready(s)) return null; if (last(s)) { o.end = { at: now }; o.rare += RARE.END; W.count(s, 'departs', 1, W.today(new Date(now))); return { space: true, colony: snap(s, now), bumps: 0, rare: RARE.END, feat: null, n: o.n, name: island(o.n) }; } R.tick(s, now, live); tick(s, now, live); scout().take(s, now, live); o.rare += scout().owed(s); /* отряд успел вернуться: находка наша. Не успел: плата вернулась, а сами догонят */ for (const x of R.waiting(s)) R.open(s, x.b); for (const x of waiting(s)) open(s, x.p); // достроенное и неоткрытое колония откроет сама
    const t = R.shelf(s), g = gain(s), f = nextFeat(s), heroes = W.HEROES.map(h => ({ k: W.toKey(h.m), n: 1 })), bag = Math.min(s.socks, CFG.BAG), with1 = mates(s), rode = o.feats.includes('rider') || f?.id === 'rider', list = doors(s);
    const colony = { ...snap(s, now), ...(slick().place(s) === 'home' && slick().flies(s) && { slick: 'fly' }), folk: keys(s).filter(k => !with1.includes(k)), friend: s.monster?.st === 'friend' && !rode, socks: s.socks - bag, bumps: g.all };
    o.album = album(s); o.worlds.push(colony); o.bumps += g.all; o.rare += RARE.FLY; o.n++; if (f) o.feats.push(f.id); delete o.order; if (list.length) o.order = (list.find(d => d.id === door) || list[0]).id;
    s.socks = bag; s.residents = [...heroes, ...with1.map(k => ({ k, n: 1 }))]; s.town = { built: [], site: null, folk: 0, swift: boost(o.bumps) }; s.monster = rode ? { ...befriend(s), post: W.post(s) || 'town' } : { st: 'none', band: [], ...(s.monster?.mute === true && { mute: true }) /* звук сцен выключает игрок, а не остров */ }; s.ship = { found: true, ...(rode && { friend: true }) /* за дружбу уже заплатили */ }; delete s.scout; /* туман на каждом острове свой */ s.till = {}; /* корзины у домов остались там, каша летит с нами */ /* упали вместе с ним */ o.hello = o.n;
    const d = s.games?.divan, p = s.games?.pohod; if (isObj(d)) { d.guest = null; if ('guest2' in d) d.guest2 = null; } if (isObj(p)) { p.camp = []; p.last = []; if (p.road) p.gone = p.road.seed; delete p.road; } // гости и лагерь остались на том острове
    if (isObj(s.bonus)) s.bonus.slips = []; D.move(s, heroes[0].k); // записки сняли с холодильника, а подарок, который ещё не забрали, привезёт Кисель
    W.count(s, 'departs', 1, W.today(new Date(now))); land(s, now); return { colony, bumps: g.all, feat: f?.id || null, n: o.n, name: island(o.n) };
  }
  // Город как он есть: для записи колонии и для сцены последнего старта
  const snap = (s, now) => { const t = R.shelf(s); return { n: space(s).n, name: island(space(s).n), from: num(shelf(s).at) || now, at: now, built: t.built.map(({ b, plot }) => ({ b, plot })), wear: isObj(t.wear) ? t.wear : {}, site: t.site ? { b: t.site.b, plot: t.site.plot } : null, folk: keys(s), friend: s.monster?.st === 'friend', mobs: isObj(s.beasts) ? Object.keys(s.beasts).filter(id => s.beasts[id]?.st === 'friend' && s.beasts[id].n === space(s).n) : [], ...(slick().place(s) === 'home' && { slick: 'stay' }), socks: 0, bumps: 0 }; };
  return { next, last, ended, high, stripes, stripe, sock, sockless, doors, mates, seen, snap, cost, shelf, space, island, boost, found, find, whole, bunk, land, asleep, walkers, news, beds, guests, rooms, way, wake, cot, spark, team, lack, power, has, time, why, start, tick, waiting, open, look, missing, ready, gain, more, welcomed, nextFeat, feat, promise, album, depart };
})();
if (typeof module !== 'undefined') module.exports = Ship;
