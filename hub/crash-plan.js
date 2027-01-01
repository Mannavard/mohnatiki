// Вступление «Крушение»: расписание. Всё считается от времени t, без случая и без DOM, поэтому любой миг можно показать отдельно.
// Сюжет и раскадровка: STORY.md. Рисует crash.js, картинки crash-art.js.
const CrashPlan = (() => {
  const LEN = { space: 4.2, cabin: 3.3, pass: 4.5, fall: 2.9, change: 3.5, boat: 4.9, away: 3.5, land: 2.2, fluff: 7.9, home: 5.5 }; // десять кадров. До pass всё всерьёз, ни одной шутки
  const T = {}; let sum = 0; for (const k in LEN) { T[k] = +sum.toFixed(2); sum += LEN[k]; } T.end = +sum.toFixed(2);
  const ORDER = Object.keys(LEN);
  // Внутри кадров, секунды от начала кадра
  const ALARM = 2;                                    // рубка: загорелась лампа, на неё посмотрели
  const PASS = { off: .55, k: .75, v: 1.4, g: 2.05, proud: 2.7, pop: 3.3, see: 3.5 }; // кто когда показал на другого, кнопка отжалась, все на неё посмотрели
  const FALL = { off: .35, tip: .95, hole: 1.25 };
  const SHOTS = [0, 1.15, 2.3], TOUCH = .5;           // три вещи меняются по очереди, облако касается через TOUCH после склейки
  const BOAT = { run: [0, .3, .6], go: .75, shut: 1.5, cut: 2, off: .35, chute: .95, pants: 2 }; // трое добежали до люка, дверь закрылась. После склейки cut: отстегнулись, парашют, парашют стал трусами
  const AWAY = { down: 2, smoke: 2.1 };               // корабль ушёл за горизонт, оттуда поднялся дым
  const LAND = { hit: .6, full: .86, clear: 1.95 };
  const FLUFF = { out: .1, helm: 1.5, inhale: 2.25, hold: 2.95, sprout: 3.2, puff: [3.7, 4.4, 5.95], stare: 4.7, look: 6.3, take: 6.75, toss: 7.35 };
  const HOME = { think: .2, wide: 1.5, kick: 2.1, swap: 2.5, box: 3, title: 3.15, fall: 4.6 };

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = q => { q = clamp(q); return q * q * (3 - 2 * q); }, lerp = (a, b, q) => a + (b - a) * q, at = (t, a, b) => clamp((t - a) / (b - a));
  const back = q => { q = clamp(q); const c = 2.2; return 1 + (c + 1) * (q - 1) ** 3 + c * (q - 1) ** 2; }; // выскочил, проскочил и вернулся
  const scene = t => ORDER.findLast(k => t >= T[k]) || ORDER[0], local = t => t - T[scene(t)];
  const next = t => ORDER.map(k => T[k]).find(v => v > t + .001) ?? T.end; // куда ведёт нажатие
  const title = T.home + HOME.title;
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

  // Насколько отжата кнопка «Не падать»: 0 держат, 1 совсем
  function up(t) {
    const k = scene(t), u = local(t);
    if (k === 'pass') return u < PASS.off ? 0 : Math.min(.86, .86 * ease(at(u, PASS.off, PASS.pop - .2))) + .14 * back(at(u, PASS.pop, PASS.pop + .18)); return ORDER.indexOf(k) > ORDER.indexOf('pass') ? 1 : 0;
  }
  // Превращение i (0 антенна, 1 двигатель, 2 парашют): 0 ещё прежнее, 1 уже нелепое
  const turned = (t, i) => at(t, T.change + SHOTS[i] + TOUCH - .1, T.change + SHOTS[i] + TOUCH + .3);

  // Хлопки: места, где картинка меняется рывком. Сплошных белых вспышек в сцене нет совсем, но и хлопки не чаще трёх в секунду
  const POPS = [T.fall + FALL.hole, ...SHOTS.map(s => T.change + s + TOUCH), T.boat + BOAT.cut + BOAT.pants, T.land + LAND.hit, ...FLUFF.puff.map(p => T.fluff + p), T.home + HOME.box, T.home + HOME.fall + .2].map(v => +v.toFixed(2));
  // Склейки и хлопки вместе: всё, что меняет экран разом
  const CUTS = ORDER.slice(1).map(k => T[k]).concat(SHOTS.slice(1).map(s => T.change + s), T.boat + BOAT.cut, T.home + HOME.wide);

  // «Меньше движения»: вместо ролика стоящие кадры. [с какой секунды кадра, какой миг показать]
  const STILLS = {
    space: [[0, .5], [1.8, 4]], cabin: [[0, 1], [1.9, 2.9]], pass: [[0, 1.25], [1.3, 1.85], [2.1, 2.5], [3, 4.2]], fall: [[0, .8], [1.1, 2.1]],
    change: [[0, 1.05], [1.15, 2.2], [2.3, 3.3]], boat: [[0, .75], [1, 1.9], [2, 3.5], [3.7, 4.8]], away: [[0, .7], [1, 1.55], [2.2, 3.3]], land: [[0, .45], [.9, 2.15]],
    fluff: [[0, 1.45], [1.4, 2.05], [2.2, 2.9], [3.1, 3.5], [3.8, 4.3], [4.9, 5.7], [6, 6.6], [6.9, 7.2]], home: [[0, 1.1], [1.5, 2], [2.5, 4.2], [4.8, 5.49]],
  };
  function still(t) { const k = scene(t), u = t - T[k]; return T[k] + STILLS[k].findLast(s => u >= s[0])[1]; }
  return { LEN, T, ORDER, ALARM, PASS, FALL, SHOTS, TOUCH, BOAT, AWAY, LAND, FLUFF, HOME, POPS, CUTS, STILLS, title, scene, local, next, up, turned, still, clamp, ease, lerp, at, back, rnd };
})();
if (typeof module !== 'undefined') module.exports = CrashPlan;
