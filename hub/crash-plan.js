// Вступление «Крушение»: расписание. Всё считается от времени t, без случая и без DOM, поэтому любой миг можно показать отдельно.
// Сюжет и раскадровка: STORY.md. Рисует crash.js, картинки crash-art.js.
const CrashPlan = (() => {
  const LEN = { space: 3.8, cabin: 4.2, pass: 5.2, fall: 2.8, change: 4.8, land: 2.4, fluff: 10.2, home: 6.4 }; // восемь кадров
  const T = {}; let sum = 0; for (const k in LEN) { T[k] = +sum.toFixed(2); sum += LEN[k]; } T.end = +sum.toFixed(2);
  const ORDER = Object.keys(LEN);
  // Внутри кадров, секунды от начала кадра
  const SLIP = 1.7;                                   // рубка: палец соскользнул, всё накренилось
  const PASS = { ring: .1, off: 1, k: 1.25, v: 1.95, g: 2.65, proud: 3.3, pop: 4, see: 4.2 }; // кто когда показал на другого, кнопка отжалась, все на неё посмотрели
  const FALL = { off: .35, tip: .95, hole: 1.25 };
  const SHOTS = [0, 1.2, 2.4, 3.55], TOUCH = .5;      // четыре вещи меняются по очереди, облако касается через TOUCH после склейки
  const LAND = { hit: .72, full: .98, clear: 2.1 };
  const FLUFF = { out: .15, helm: 1.7, comb: 2.45, inhale: 3.2, hold: 4, sprout: 4.3, puff: [4.9, 5.65, 7.45], stare: 6, look: 7.9, take: 8.5, toss: 9.6 };
  const HOME = { knock: .25, peek: .6, wide: 1.5, kick: 2.15, swap: 2.6, box: 3.15, title: 3.35, fall: 5.3 };

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = q => { q = clamp(q); return q * q * (3 - 2 * q); }, lerp = (a, b, q) => a + (b - a) * q, at = (t, a, b) => clamp((t - a) / (b - a));
  const back = q => { q = clamp(q); const c = 2.2; return 1 + (c + 1) * (q - 1) ** 3 + c * (q - 1) ** 2; }; // выскочил, проскочил и вернулся
  const scene = t => ORDER.findLast(k => t >= T[k]) || ORDER[0], local = t => t - T[scene(t)];
  const next = t => ORDER.map(k => T[k]).find(v => v > t + .001) ?? T.end; // куда ведёт нажатие
  const title = T.home + HOME.title;
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

  // Насколько отжата кнопка «Не падать»: 0 держат, 1 совсем
  function up(t) {
    const k = scene(t), u = local(t); if (k === 'cabin') return u < SLIP ? 0 : u < SLIP + .9 ? .5 * ease((u - SLIP) / .7) : .5 * (1 - at(u, SLIP + .9, SLIP + 1));
    if (k === 'pass') return u < PASS.off ? 0 : Math.min(.86, .86 * ease(at(u, PASS.off, PASS.pop - .2))) + .14 * back(at(u, PASS.pop, PASS.pop + .18)); return ORDER.indexOf(k) > 2 ? 1 : 0;
  }
  // Превращение i (0 антенна, 1 двигатель, 2 парашют, 3 кнопка): 0 ещё прежнее, 1 уже нелепое
  const turned = (t, i) => at(t, T.change + SHOTS[i] + TOUCH - .1, T.change + SHOTS[i] + TOUCH + .3);

  // Хлопки: места, где картинка меняется рывком. Сплошных белых вспышек в сцене нет совсем, но и хлопки не чаще трёх в секунду
  const POPS = [T.fall + FALL.hole, ...SHOTS.map(s => T.change + s + TOUCH), T.land + LAND.hit, ...FLUFF.puff.map(p => T.fluff + p), T.home + HOME.box, T.home + HOME.fall + .2].map(v => +v.toFixed(2));
  // Склейки и хлопки вместе: всё, что меняет экран разом
  const CUTS = ORDER.slice(1).map(k => T[k]).concat(SHOTS.slice(1).map(s => T.change + s), T.home + HOME.wide);

  // «Меньше движения»: вместо ролика стоящие кадры. [с какой секунды кадра, какой миг показать]
  const STILLS = {
    space: [[0, .5], [1.8, 3.6]], cabin: [[0, .9], [2, SLIP + .75]], pass: [[0, 1.5], [1.7, 2.3], [2.8, 3], [3.9, 4.6]], fall: [[0, .8], [1.1, 1.95]],
    change: [[0, 1.05], [1.2, 2.25], [2.4, 3.4], [3.55, 4.35]], land: [[0, .5], [.9, 2.35]],
    fluff: [[0, 1.65], [1.5, 2.25], [2.7, 3.9], [4.1, 4.6], [5, 5.5], [6.1, 6.9], [7.5, 8.2], [8.6, 9.3]], home: [[0, 1.2], [1.5, 2.05], [2.6, 4.4], [5.6, 6.39]],
  };
  function still(t) { const k = scene(t), u = t - T[k]; return T[k] + STILLS[k].findLast(s => u >= s[0])[1]; }
  return { LEN, T, ORDER, SLIP, PASS, FALL, SHOTS, TOUCH, LAND, FLUFF, HOME, POPS, CUTS, STILLS, title, scene, local, next, up, turned, still, clamp, ease, lerp, at, back, rnd };
})();
if (typeof module !== 'undefined') module.exports = CrashPlan;
