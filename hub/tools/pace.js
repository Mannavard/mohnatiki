// node hub/tools/pace.js [seed ...]: общий баланс. Боты играют две недели, а если город ещё не готов, то дольше, в пяти режимах и трёх вариантах, партии идут параллельно.
//   голый: ни пользы домов, ни ежедневного, ни роликов. без роликов: обычная игра. с роликами: каждый день до потолка.
// Полёты настоящие (физика дивана), Оркестр играет бот, поход оценён по карте. Бонусы и стройка идут через настоящие правила bonus.js и rules.js.
// Пустой день: стройка идёт весь день, стадия не сменилась, а на следующий дом уже накоплено, то есть и копить не к чему.
const fs = require('fs'), path = require('path'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), src = f => fs.readFileSync(path.join(__dirname, '../../divan/js', f), 'utf8');
const { CFG, UPS, UP_MAX, upCost, OBJ, Flight, rng, heroXP, heroLevel, guestLevel } = new Function(src('../../world/world.js') + src('config.js') + src('sim.js') + ';return {CFG,UPS,UP_MAX,upCost,OBJ,Flight,rng,heroXP,heroLevel,guestLevel}')();
const W = require('../../world/world.js'), B = require('../../world/bonus.js'), P = require('../../games/purse.js'), { SONGS } = require('../../games/orkestr/js/rules.js'), { orkestr } = require('../../games/tools/bots.js'), T = require('../config.js'), R = require('../rules.js'), Y = require('../daily.js'), DTASK = require('../daily-config.js').task, M = require('../monster.js'), U = require('../unlock.js'), K = require('../ship.js'), DAY = 864e5, HOUR = 36e5, DAYS = 35, PERK = W.perk;
const MODES = [ // visits заходов в день, за день flights полётов, trips походов и rounds партий, share: доля носков в город, остальное в прокачку дивана
  { name: 'раз в день', visits: 1, flights: 2, trips: 1, rounds: 1, share: .5, skill: .2 }, { name: 'дважды в день', visits: 2, flights: 4, trips: 1, rounds: 2, share: .5, skill: .4 },
  { name: 'много', visits: 4, flights: 10, trips: 3, rounds: 4, share: .6, skill: .6 }, { name: 'раз в день, без похода', visits: 1, flights: 2, trips: 0, rounds: 2, share: .5, skill: .2 },
  { name: 'раз в день, одни мини-игры', visits: 1, flights: 0, trips: 0, rounds: 2, share: 1, skill: .2 } ]; // жителей почти нет, прокачивать нечего
const KINDS = [{ kind: 'голый', help: false, gifts: false, reels: false }, { kind: 'без роликов', help: true, gifts: true, reels: false }, { kind: 'с роликами', help: true, gifts: true, reels: true }];

function fly(up, team, seed, skill, known, perks) { // тот же бот, что в divan/tools/balance.js
  const f = new Flight({ team, up, home: CFG.HOME, seed, known, perks }), r = rng(seed + 9); f.launch(30 + r() * 20, .85 + r() * .15); let next = 0;
  while (!f.done && f.t < 600) { if (f.t >= next) { next = f.t + .1; f.dive = false;
    if (r() < skill && f.vy < 5) { const g = CFG.G * CFG.DIVE, t = (f.vy + Math.sqrt(f.vy ** 2 + 2 * g * f.y)) / g, x = f.x + f.vx * t; f.dive = f.objs.some(o => !o.used && !OBJ[o.k].air && !OBJ[o.k].bad && Math.abs(o.x - x) < OBJ[o.k].r * .7); }
    if (f.kasha && f.vy < 0 && f.y < 8 && r() < .5 * skill + .05) f.boost(); } f.step(); f.ev.length = 0; } return f;
}
const neighbour = met => { const k = Object.keys(met).sort((a, b) => met[b] - met[a])[0]; return k ? { m: [...k].map(Number), l: guestLevel(met[k]) } : null; };
function play({ visits, flights, trips, rounds, share, skill, seed, help, gifts, reels, stop }) { // stop: закончить, как только город готов
  W.perk = help ? PERK : () => false; const db = W.open(null), s = db.s, met = {}, r = rng(seed), up = Object.fromEntries(UPS.map(u => [u.id, 0])), log = [], days = [], sum = { play: 0, daily: 0, reel: 0 }; K.land(s, 0); U.land(s); let ship = NaN, sofa = 0, xp = [0, 0, 0], n = 0, today = null, date = '', begun = 0, seen = '';
  const got = (v, from) => { sum[from] += v; const c = Math.round(v * share); W.earn(s, c); sofa += v - c; }, regot = (was, from) => { const v = s.socks - was; s.socks = was; if (v > 0) got(v, from); }; // часть любых носков уходит в прокачку дивана
  const bonus = (what, id, give) => { if (!reels || !B.offer(s, what, id, date)) return; const was = s.socks; if (B.take(db, { what, id }, give, date).ok) { today.reels++; regot(was, 'reel'); } };
  const pay = (what, v) => { got(v, 'play'); const id = 'r' + n++; B.slip(s, what, id, v, date); bonus(what, id); };
  const stage = now => { const q = R.look(s, now); return q ? q.b + q.stage : ''; };
  const build = (now, last) => {
    const was = R.built(s); for (const e of R.tick(s, now)) if (e.t === 'done') { R.open(s, e.b); if (help) M.arrive(s, now); log.push({ b: e.b, at: s.town.built.at(-1).at, long: s.town.built.at(-1).at - begun, n: s.residents.length }); today.did = true; }
    if (M.ready(s)) M.win(s, now); // Чинить корабль учится rounds.js, здесь только город. Поэтому Институт и Ужасий, которые ждут первую деталь, открываются тут вместе с четвёртым домом
    const opens = () => { U.all(s, { ship: () => { K.find(s); ship = now; } }); if (U.open(s, 'orkestr')) for (const id of ['institut', 'monster']) U.grow(s, id); if (help) M.arrive(s, now); }; opens();
    if (!s.town.site) { const b = T.BUILDS.filter(b => !R.has(s, b.id) && R.buildOpen(s, b)).sort((a, b) => a.cost - b.cost)[0], p = R.free(s)[0]; if (b && p && R.start(s, p.id, b.id, now)) { begun = now; today.did = true; opens(); } }
    const q = R.look(s, now); if (q && q.left > (last ? B.CFG.SITE_MIN : B.CFG.SITE)) { const had = B.left(s, 'site', date); bonus('site', q.b, s => R.hurry(s, q.b, now, B.CFG.SITE)); if (B.left(s, 'site', date) < had) build(now, last); }
  };
  const daily = (now, end) => { if (!gifts) return; let was = s.socks; Y.visit(s, now, date, ['orkestr', 'institut']); const had = Object.values(s.heroes); Y.takeGift(s); Y.takeCal(s); Object.values(s.heroes).forEach((x, i) => xp[i] += x - had[i]); if (end && Y.active(s)) { for (const q of s.daily.set || []) W.count(s, DTASK(q.id).key, q.n, date); Y.openChest(s); } regot(was, 'daily'); };
  for (let d = 0; d < DAYS && !(R.full(s) && (stop || d >= 14) && (stop || !help || M.friend(s))); d++) { date = W.today(new Date(2026, 0, 1 + d)); today = { did: false, reels: 0 }; const full = R.full(s); let now = 0;
    for (let v = 0; v < visits; v++) { now = d * DAY + (9 + v * 12 / visits) * HOUR; B.see(s, date); build(now); daily(now); const part = k => Math.round(k * (v + 1) / visits) - Math.round(k * v / visits);
      const sofas = part(flights) + (U.open(s, 'orkestr') ? 0 : part(rounds)) + (U.open(s, 'pohod') || v >= trips ? 0 : 1); // игры или похода ещё нет: вместо них летаем
      if (U.open(s, 'divan')) for (let k = sofas; k--;) {
        const f = fly(up, { heroes: xp.map(x => heroLevel(x).l), guest: null, guest2: W.perk(s, 'yarn') ? neighbour(met) : null }, seed * 1000 + n++, skill, new Set(s.residents.map(q => q.k)), { boot: W.perk(s, 'boot'), washer: W.perk(s, 'washer'), samovar: W.perk(s, 'samovar') }); W.count(s, 'flights', 1, date); pay('flight', f.s.pay); heroXP(f.s).forEach((x, i) => xp[i] += x); f.found.forEach(m => { W.meet(s, m); const k = m.join(''); met[k] = (met[k] || 0) + 1; }); now += 9e4; build(now);
        for (;;) { const u = UPS.filter(u => up[u.id] < UP_MAX).sort((a, b) => upCost(a, up[a.id]) - upCost(b, up[b.id]))[0]; if (!u || upCost(u, up[u.id]) > sofa) break; sofa -= upCost(u, up[u.id]); up[u.id]++; } }
      if (U.open(s, 'orkestr')) for (let k = part(rounds); k--;) { const bell = P.toBell(db, 'orkestr') === 0 ? P.BELL_MUL : 1, q = orkestr({ song: SONGS[1], seed: seed * 100 + n, jitter: .1 - skill * .08, skip: .3 - skill * .3, levels: xp.map(x => heroLevel(x).l) }), own = q.socks * bell; P.shelf(db, 'orkestr').rounds++; W.count(s, 'games', 1, date); pay('round', own + P.fans(s, own)); q.xp.forEach((x, i) => xp[i] += x); now += 9e4; }
      if (v < trips && U.open(s, 'pohod')) { now += 8 * 60000; got(W.perk(s, 'lamp') ? 84 : 28, 'play'); W.count(s, 'trips', 1, date); for (let i = 0; i < (W.perk(s, 'box') ? 8 : 7); i++) W.meet(s, [0, 0, 0, 0].map(() => r() * 3 | 0)); } // на пути 4 лёгких узла, доходит чуть больше половины отряда
      daily(now, v === visits - 1); build(now, v === visits - 1); }
    const next = T.BUILDS.filter(b => !R.has(s, b.id) && s.town.site?.b !== b.id).sort((a, b) => a.cost - b.cost)[0], moved = seen !== (seen = stage(now)), poor = next && s.socks < next.cost; if (!full) days.push({ empty: !today.did && !moved && !poor, idle: !s.town.site && !R.full(s) && poor, reels: today.reels }); }
  const at = log.length === T.BUILDS.length ? log.at(-1).at / DAY - 9 / 24 : NaN, mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), end = Math.min(DAYS, at || DAYS);
  return { done: at, ship: ship / DAY - 9 / 24, log: log.map(x => ({ b: x.b, day: x.at / DAY - 9 / 24, long: x.long / DAY, n: x.n })), empty: days.filter(d => d.empty).length, idle: days.filter(d => d.idle).length, long: Math.max(...log.map(x => x.long)) / DAY, reels: mean(days.map(d => d.reels)), band: M.count(s), came: s.monster.at / DAY - 9 / 24, won: s.monster.won / DAY - 9 / 24, left: s.socks, sum, folk: s.residents.length };
}
module.exports = { play, fly, neighbour, MODES, KINDS, UPS, UP_MAX, upCost, heroXP, heroLevel };
if (!isMainThread) workerData === 'pace' && parentPort.on('message', job => parentPort.postMessage({ job, res: play(job) }));
else if (require.main === module) {
  const t0 = Date.now(), seeds = process.argv.slice(2).map(Number).filter(Boolean), SEEDS = seeds.length ? seeds : Array.from({ length: 12 }, (_, i) => i + 1) /* на шести партиях доля роликов прыгает на 10% от случая */, jobs = MODES.flatMap((m, i) => KINDS.flatMap((k, j) => SEEDS.map(seed => ({ ...m, ...k, seed, i, j })))), out = MODES.map(() => KINDS.map(() => [])), total = jobs.length; let ready = 0;
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, f1 = x => x.toFixed(1).replace('.', ','), finish = () => {
    let bad = 0; const check = (ok, text) => { if (!ok) { bad++; console.log('НЕТ ' + text); } };
    console.log(`Дней до готового города, ${SEEDS.length} партий на клетку. Режим | вариант | дней (мин..макс) | самая долгая стройка, дней | пустых дней (худшая партия) | дней ждали носков | носков в кошельке в конце | роликов в день`);
    MODES.forEach((m, i) => { KINDS.forEach((k, j) => { const a = out[i][j], d = a.map(x => x.done), col = c => a.map(x => x[c]); console.log(`${m.name} | ${k.kind} | ${f1(mean(d))} (${f1(Math.min(...d))}..${f1(Math.max(...d))}) | ${f1(Math.max(...col('long')))} | ${Math.max(...col('empty'))} | ${Math.max(...col('idle'))} | ${Math.round(mean(col('left')))} | ${f1(mean(col('reels')))}`);
        if (process.argv.includes('дома')) console.log('   ' + a[0].log.map(x => `${x.b} ${f1(x.day)} (${f1(x.long)} д, ${x.n})`).join(', '), JSON.stringify(a[0].sum)); check(d.every(Number.isFinite), `${m.name}, ${k.kind}: город не достроен`); if (j) check(Math.max(...col('empty')) === 0, `${m.name}, ${k.kind}: есть пустые дни`); });
      const a = out[i][1], took = a.map(x => x.won - x.came); console.log(`   корабль нашёлся на ${f1(mean(a.map(x => x.ship)))} день, Ужасий пришёл на ${f1(mean(a.map(x => x.came)))} день, ополчение собрали за ${took.every(Number.isFinite) ? `${f1(mean(took))} дня (${f1(Math.min(...took))}..${f1(Math.max(...took))})` : `не собрали: ${Math.round(mean(a.map(x => x.band)))} за ${DAYS} дней`}`);
      const [, no, yes] = out[i].map(a => mean(a.map(x => x.done))), cut = 1 - yes / no; console.log(`   ролики ускоряют город на ${Math.round(cut * 100)}%`); check(a.every(x => x.ship >= 0), `${m.name}: корабль не нашёлся`); check(cut >= .05 && cut <= .255, `${m.name}: ролики ускоряют на ${Math.round(cut * 100)}%, а надо от 5 до 25`); });
    console.log(`${bad ? `Не сошлось: ${bad}` : 'Стен и пустых дней нет, ролики в коридоре'}. ${f1((Date.now() - t0) / 1000)} с`); process.exitCode = bad ? 1 : 0;
  };
  for (let i = 0; i < Math.min(total, Math.max(1, require('os').availableParallelism() - 2)); i++) { const w = new Worker(__filename, { workerData: 'pace' }), next = () => { const j = jobs.shift(); j ? w.postMessage(j) : w.terminate(); }; w.on('message', ({ job, res }) => { out[job.i][job.j].push(res); if (++ready === total) finish(); next(); }); w.on('error', e => { throw e; }); next(); }
}
