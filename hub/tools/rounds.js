// node hub/tools/rounds.js [сколько кругов] [дома] [все]: весь круг от крушения до отлёта несколько раз подряд, в трёх режимах (все: ещё без похода и одни мини-игры). Без аргументов 3 круга и ещё одна партия на 10.
// Полёты и Оркестр те же, что в pace.js, город, корабль и отлёт идут через настоящие правила. Без роликов. Бот улетает сразу, как только готова последняя деталь.
// Падает с ошибкой, если круг не пройден, есть пустые дни, второй круг не быстрее первого или десятый слишком короткий.
const assert = require('assert'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), P0 = require('./pace.js'), { fly, neighbour, UPS, UP_MAX, upCost, heroXP, heroLevel } = P0;
const W = require('../../world/world.js'), P = require('../../games/purse.js'), { SONGS } = require('../../games/orkestr/js/rules.js'), { orkestr } = require('../../games/tools/bots.js'), T = require('../config.js'), R = require('../rules.js'), Y = require('../daily.js'), DTASK = require('../daily-config.js').task, M = require('../monster.js'), U = require('../unlock.js'), S = require('../ship-config.js'), K = require('../ship.js'), PAL = require('../pals.js'), EARS = require('../ears.js'), POST = require('../parcel.js'), E = require('../../world/energy.js'), TL = require('../till.js'), Q = require('../quest.js');
const OFF = isMainThread ? process.argv.includes('безчудес') : workerData.off; // сравнить: те же круги, но чудеса бот не трогает
const DAY = 864e5, HOUR = 36e5, MIN = 6e4, MAX_DAYS = 120, MODES = P0.MODES.slice(0, process.argv.includes('все') ? 5 : 3), T0 = Date.UTC(2026, 0, 1);

function play({ visits, flights, trips, rounds, share, skill, seed, circles }) {
  const db = W.open(null), s = db.s, r = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(seed * 7919 + 1), up = Object.fromEntries(UPS.map(u => [u.id, 0])), out = []; let sofa = 0, n = 0, sets = 0, cur, seen = '', met = {};
  const begin = now => { cur = { from: now, first: null, had: K.space(s).rare, houses: {}, parts: {}, empty: 0, stuck: 0, slept: 0, sparks: 0, woke: 0, crew: 0, moves: 0, swaps: 0, posts: 0, glad: 0, hungry: 0, ch: {}, paid: 0, lost: 0 }; met = {}; };
  const maxed = () => UPS.every(u => up[u.id] >= UP_MAX), xp = () => W.HEROES.map(h => s.heroes[h.id]), train = list => list.forEach((x, i) => W.train(s, W.HEROES[i].id, x));
  const got = v => { const c = maxed() ? v : Math.round(v * share); W.earn(s, c); sofa += v - c; }, regot = was => { const v = s.socks - was; s.socks = was; if (v > 0) got(v); };
  const buy = () => { for (;;) { const u = UPS.filter(u => up[u.id] < UP_MAX).sort((a, b) => upCost(a, up[a.id]) - upCost(b, up[b.id]))[0]; if (!u || upCost(u, up[u.id]) > sofa) return; sofa -= upCost(u, up[u.id]); up[u.id]++; } };
  // Проводник, quest.js: забрать награды. Бот идёт своей дорогой, а цепочка обязана идти следом: главы закрываются по порядку, и в любой миг есть что делать или чего ждать
  const guide = now => { for (;;) { Q.sweep(s); const p = Q.take(s); if (!p) break; cur.paid += p.socks; if (p.end) cur.ch[p.end] = (now - cur.from) / DAY; } const q = Q.look(s, now); if (q.act.do === 'soon') cur.lost++; if (q.id === 'shop' && U.open(s, 'shop')) { const d = s.games.divan ??= {}; (d.up ??= {}).bot = 1; } };
  const flew = () => { const d = s.games.divan ??= {}; d.flights = (d.flights || 0) + 1; }, other = date => { const id = ['institut', 'katyshki', 'troyka', 'chemodan'].find(x => U.open(s, x) && !s.total['play:' + x]); if (id) W.count(s, 'play:' + id, 1, date); }; // новую игру один раз пробуют
  let did = false; const eat = now => { const ok = E.spend(s, 'p' + sets++, now).ok; if (!ok) cur.hungry++; return ok; };
  function city(now) { // всё, что игрок делает в городе, пока есть что делать. Первые дома строятся минутами, их он дожидается
    for (;;) {
      guide(now); TL.tick(s, now); if (!OFF) PAL.tick(s, now); for (const e of [...R.tick(s, now), ...K.tick(s, now)]) { did = true; if (e.t === 'done') { const at = s.town.built.at(-1).at; cur.first ??= at - cur.from; cur.houses[e.b] = (at - cur.from) / DAY; R.open(s, e.b); M.arrive(s, now); } if (e.t === 'part') { cur.parts[e.p] = (K.shelf(s).parts.at(-1).at - cur.from) / DAY; K.open(s, e.p); } }
      if (M.ready(s)) M.win(s, now); if (U.all(s, { ship: () => { assert(!K.asleep(s).length && !S.PARTS.some(p => !K.why(s, p.id)), 'корабль ещё не найден, а работа на нём есть'); K.find(s); cur.ship = now - cur.from; } }).length) { did = true; M.arrive(s, now); } // всё открывается по очереди, unlock.js
      const free = K.beds(s).free, who = K.asleep(s).slice(0, free); if (who.length) { K.wake(s, who, now); cur.woke += who.length; cur.slept = R.built(s); did = true; }
      if (K.ready(s)) { guide(now); cur.last = Q.chapter(s).id; cur.crew = R.crew(s); cur.built = R.built(s); const was = K.promise(s), d = K.depart(s, now, was.n); out.push({ ...cur, week: (K.space(s).rare - cur.had + cur.sparks * S.RARE.SPARK) / ((now - cur.from) / DAY) * 7, days: (now - cur.from) / DAY, bumps: d.bumps, boost: was.will, bag: d.colony.socks, friend: d.colony.friend }); did = true; if (out.length === circles) return now; begin(now); continue; }
      const next = T.BUILDS.filter(b => !R.has(s, b.id) && R.buildOpen(s, b)).sort((a, b) => a.cost - b.cost)[0], free1 = R.free(s), spot = next && free1.length && PAL.on(s) && !OFF ? T.PLOTS[PAL.best(s, next.id)] : free1[0], part = S.PARTS.find(p => !K.why(s, p.id));
      if (part && K.start(s, part.id, now)) did = true; else if (next && spot && !s.town.site && R.start(s, spot.id, next.id, now)) did = true; // деталь важнее: без неё не улететь
      if (K.look(s, now)?.left > S.RARE.SPARK_MS && K.spark(s, now)) { cur.sparks++; continue; }
      const wait = R.look(s, now)?.left; if (wait && wait < 10 * MIN) { now += Math.ceil(wait) + 1000; continue; } return now;
    }
  }
  // Чудеса: переставить дом, если подружится больше домов, поменять ушами тех, кого не хватает, открыть коробку. Гость нужнее носков, пока бригада мала
  function wonders(now) {
    const m = PAL.bestMove(s); if (m && PAL.move(s, m.b, m.plot)) { PAL.tick(s, now); cur.moves++; } const need = EARS.on(s) ? EARS.needs(s, now) : [], e = EARS.best(s, need); if (e?.worth > 0 && EARS.swap(s, e.a, e.b, e.t)) cur.swaps++;
    const p = POST.look(s, need), t = p && (p.boxes.find(x => x.t === 'guest' && R.crew(s) < 50) || p.boxes.find(x => x.t === 'silly' && !s.town.built.find(h => h.b === x.b)?.pal) || p.boxes[0]); if (t && POST.take(s, t.t, p.key, now, need)) cur.posts++;
    cur.glad = Math.max(cur.glad, s.town.built.filter(x => x.pal).length);
  }
  const daily = (now, date, end) => { const was = s.socks; TL.take(s, now); Y.visit(s, now, date, ['orkestr', 'institut', 'katyshki', 'troyka', 'chemodan']); Y.takeCal(s); if (!OFF) wonders(now); if (end && Y.active(s)) { for (const q of s.daily.set || []) W.count(s, DTASK(q.id).key, q.n, date); Y.openChest(s); } regot(was); };
  for (let d = 0; d < MAX_DAYS && out.length < circles; d++) {
    const date = W.today(new Date(2026, 0, 1 + d)); did = false; let now = 0;
    for (let v = 0; v < visits && out.length < circles; v++) {
      now = Math.max(now, T0 + d * DAY + (9 + v * 12 / visits) * HOUR); if (!cur) { begin(now); K.land(s, now); U.land(s); } now = city(now); if (out.length === circles) break; daily(now, date);
      const part = k => Math.round(k * (v + 1) / visits) - Math.round(k * v / visits);
      const sofas = part(flights) + (U.open(s, 'orkestr') ? 0 : part(rounds)) + (U.open(s, 'pohod') || v >= trips ? 0 : 1); // игры или похода ещё нет: вместо них летаем
      if (U.open(s, 'divan')) for (let k = sofas; k-- && out.length < circles && eat(now);) { const f = fly(up, { heroes: xp().map(x => heroLevel(x).l), guest: null, guest2: W.perk(s, 'yarn') && neighbour(met) ? { ...neighbour(met), x: W.perk(s, 'yarn') === 2 ? 2 : 1 } : null }, seed * 1000 + n++, skill, new Set(s.residents.map(q => q.k)), { boot: W.perk(s, 'boot'), washer: W.perk(s, 'washer'), samovar: W.perk(s, 'samovar') }); W.count(s, 'flights', 1, date); flew(); got(f.s.pay); train(heroXP(f.s)); for (const m of f.found) { W.meet(s, m); const k = m.join(''); met[k] = (met[k] || 0) + 1; } buy(); now = city(now + 9e4); }
      if (U.open(s, 'orkestr')) for (let k = part(rounds); k-- && out.length < circles && eat(now);) { const bell = P.toBell(db, 'orkestr') === 0 ? P.BELL_MUL : 1, q = orkestr({ song: SONGS[1], seed: seed * 100 + n++, jitter: .1 - skill * .08, skip: .3 - skill * .3, levels: xp().map(x => heroLevel(x).l) }), own = q.socks * bell; P.shelf(db, 'orkestr').rounds++; W.count(s, 'games', 1, date); other(date); got(own + P.fans(s, own)); train(q.xp); buy(); now = city(now + 9e4); }
      if (v < trips && U.open(s, 'pohod') && out.length < circles && eat(now)) { now += 8 * MIN; got(W.perk(s, 'lamp') ? W.perk(s, 'lamp') === 2 ? 140 : 84 : 28); W.count(s, 'trips', 1, date); for (let i = 0; i < 7 + +W.perk(s, 'box'); i++) W.meet(s, [0, 0, 0, 0].map(() => r() * 3 | 0)); now = city(now); }
      if (out.length < circles) { daily(now, date, v === visits - 1); now = city(now); }
    }
    const a = R.look(s, now), b = K.look(s, now), stage = [a?.b, a?.stage, b?.p, b?.stage].join(), saving = !a || !b; // копит носки: не пустой день
    if (!did && stage === seen && !saving) cur.empty++; if (!did && !a && !b) cur.stuck++; seen = stage;
  }
  return out;
}
if (!isMainThread) parentPort.on('message', job => parentPort.postMessage({ job, res: play(job) }));
else {
  const t0 = Date.now(), circles = Number(process.argv[2]) || 3, f1 = x => x.toFixed(1).replace('.', ','), mean = a => a.reduce((x, y) => x + y, 0) / a.length, names = process.argv.includes('дома');
  const jobs = MODES.flatMap((m, i) => [...[1, 2, 3, 4].map(seed => ({ ...m, seed, i, circles })), ...(process.argv[2] > 0 ? [] : [{ ...m, seed: 1, i, circles: 10, long: true }])]), total = jobs.length, runs = MODES.map(() => []), far = []; let ready = 0;
  const finish = () => {
    let bad = 0; const check = (ok, text) => { if (!ok) { bad++; console.log('НЕТ ' + text); } }; console.log('Режим | круг | дней до отлёта (мин..макс) | первый дом, мин | домов | жителей | из них разбудил | спящие кончились на доме | осенило раз | редких в неделю | шишек за круг | скорость потом | пустых дней | дней только копил | дружат домов | переставил | обменов | посылок | отказов из-за каши');
    MODES.forEach((m, i) => { const all = runs[i], days = []; check(all.every(x => x.length === circles), `${m.name}: круги не пройдены`); for (let c = 0; c < circles; c++) { const a = all.map(x => x[c]).filter(Boolean); if (!a.length) continue; const col = k => a.map(x => x[k]), d = col('days'); days.push(mean(d));
      console.log(`${m.name} | ${c + 1} | ${f1(mean(d))} (${f1(Math.min(...d))}..${f1(Math.max(...d))}) | ${f1(mean(col('first')) / MIN)} | ${f1(mean(col('built')))} | ${Math.round(mean(col('crew')))} | ${Math.round(mean(col('woke')))} | ${f1(mean(col('slept')))} | ${f1(mean(col('sparks')))} | ${f1(mean(col('week')))} | ${f1(mean(col('bumps')))} | ×${f1(mean(col('boost')))} | ${Math.max(...col('empty'))} | ${Math.max(...col('stuck'))} | ${['glad', 'moves', 'swaps', 'posts'].map(k => f1(mean(col(k)))).join(' | ')} | ${Math.max(...col('hungry'))}`);
      if (names) console.log('   ' + [a[0].houses, a[0].parts].map(o => Object.entries(o).map(([k, v]) => k + ' ' + f1(v)).join(', ')).join(' || ')); check(Math.max(...col('first')) < 10 * MIN, `${m.name}, круг ${c + 1}: первый дом дольше 10 минут`); check(Math.max(...col('empty')) === 0, `${m.name}, круг ${c + 1}: пустые дни`); check(Math.max(...col('hungry')) === 0, `${m.name}, круг ${c + 1}: каши не хватило`); }
      if (days.length > 1) check(days[1] <= days[0] * .7, `${m.name}: второй круг почти не быстрее`); if (days.length > 2) check(days[2] <= days[1] + .25, `${m.name}: третий круг дольше второго`) /* улететь можно только в свой заход, отсюда запас в четверть дня */; });
    console.log('Корабль нашёлся в первом круге, минут: ' + MODES.map((m, i) => `${m.name} ${Math.round(mean(runs[i].map(x => x[0].ship)) / MIN)}`).join(', ')); check(runs.every(a => a.every(x => x[0].ship > 0 && x.slice(1).every(c => c.ship === undefined))), 'корабль находится ровно один раз, в первом круге');
    for (const [i, a] of runs.entries()) { console.log(`Главы, ${MODES[i].name}: ` + Object.keys(a[0][0].ch).map(k => `${k} ${f1(mean(a.map(x => x[0].ch[k])))}`).join(', ') + `, отлёт ${f1(mean(a.map(x => x[0].days)))}. Наград ${Math.round(mean(a.map(x => x[0].paid)))} носков`); check(a.every(x => Object.keys(x[0].ch).join() === 'camp,settle,find,build' && x[0].last === 'fly' && x.slice(1).every(c => Object.keys(c.ch).join() === 'camp2,build2' && c.last === 'fly2')), `${MODES[i].name}: главы не по порядку: ` + JSON.stringify(a.map(x => x.map(c => [Object.keys(c.ch).join(), c.last])))); check(a.every(x => x.every(c => !c.lost)), `${MODES[i].name}: цель без дела, раз: ` + a.map(x => x.map(c => c.lost))); }
    for (const { i, res } of far.sort((a, b) => a.i - b.i)) { console.log(`10 кругов, ${MODES[i].name}: ${res.map(x => f1(x.days)).join(' ')} дней, скорость под конец ×${f1(res.at(-1)?.boost || 0)}`); check(res.length === 10, `${MODES[i].name}: 10 кругов не пройдены`); check(res.at(-1).days > res[0].days * .2, `${MODES[i].name}: десятый круг слишком короткий`); }
    console.log(`${bad ? `Не сошлось: ${bad}` : 'Все круги пройдены'}. ${f1((Date.now() - t0) / 1000)} с`); process.exitCode = bad ? 1 : 0;
  };
  for (let i = 0; i < Math.min(total, Math.max(1, require('os').availableParallelism() - 2)); i++) { const w = new Worker(__filename, { workerData: { off: OFF } }), next = () => { const j = jobs.shift(); j ? w.postMessage(j) : w.terminate(); }; w.on('message', ({ job, res }) => { if (job.long) far.push({ i: job.i, res }); else runs[job.i].push(res); if (++ready === total) finish(); next(); }); w.on('error', e => { throw e; }); next(); }
}
