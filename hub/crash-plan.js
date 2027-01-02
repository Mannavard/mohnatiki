// Вступление «Крушение»: расписание. Всё считается от времени t, без случая и без DOM, поэтому любой миг можно показать отдельно.
// Сюжет и раскадровка: STORY.md. Рисует crash.js, картинки crash-art.js.
const CrashPlan = (() => {
  const LEN = { space: 4.2, cabin: 3.8, pass: 4.7, fall: 2.7, change: 3.4, boat: 4.6, away: 3.5, land: 2, fluff: 12.4, home: 6 }; // десять кадров без остановок на реплики. До pass всё всерьёз, ни одной шутки
  const T = {}; let sum = 0; for (const k in LEN) { T[k] = +sum.toFixed(2); sum += LEN[k]; } T.end = +sum.toFixed(2);
  const ORDER = Object.keys(LEN);
  // Внутри кадров, секунды от начала кадра
  const ALARM = 2.75;                                   // рубка: загорелась лампа, на неё посмотрели
  const PASS = { off: .55, k: .75, v: 1.4, g: 2.05, proud: 2.7, pop: 3.3, see: 3.5 }; // кто когда показал на другого, кнопка отжалась, все на неё посмотрели
  const FALL = { off: .35, tip: .95, hole: 1.25 };
  const SHOTS = [0, 1.15, 2.3], TOUCH = .5;           // три вещи меняются по очереди, облако касается через TOUCH после склейки
  const BOAT = { run: [0, .3, .6], go: .75, shut: 1.5, cut: 2, off: .35, chute: .95, pants: 2 }; // трое добежали до люка, дверь закрылась. После склейки cut: отстегнулись, парашют, парашют стал трусами
  const AWAY = { down: 2, smoke: 2.1 };               // корабль ушёл за горизонт, оттуда поднялся дым
  const LAND = { hit: .6, full: .86, clear: 1.95 };
  const FLUFF = { out: .1, helm: 1.5, inhale: 2, exhale: 2.6, sprout: 3.2, puff: [4.45, 6.75, 9.25], stare: 7.6, look: 10.1, take: 10.5, toss: 11.7 }; // между превращениями паузы: первый обернулся, двое вежливо молчат
  const HOME = { think: .8, wide: 2.1, kick: 3.05, swap: 3.45, box: 3.95, title: 4.1, fall: 5.2 };
  // Реплики: [ключ из lines.js, с какой секунды кадра, где сцена её ждёт, { stay: куда доиграть, когда слово подменилось, wild: насколько облачко лохматое до и после }]. Сцена не стоит зря: пока читают, она доигрывает до hold
  const SAID = {
    space: [['planet', 1.2, 4.15]], cabin: [['years', .2, .6], ['crew', .7, 1.1], ['apple', 1.2, 1.5], ['door', 1.6, 1.9], ['kasha', 2, 2.45]], pass: [['yours', .8, 1.35], ['lady', 1.5, 2], ['falling', 3.6, 4.65]], away: [['word', 1.1, 3.4]],
    fluff: [['breathe', 2.8, 3.1, { stay: 3.5, wild: [0, .3] }], ['meant', 3.7, 3.9], ['cutlet', 4.1, 4.35, { stay: 5.1, wild: [.3, 1] }], ['ears', 5.8, 6.2], ['order', 6.4, 6.65, { stay: 7.4, wild: [0, 1] }], ['socks', 8.9, 9.15, { stay: 9.9, wild: [0, 1] }], ['comb', 10.7, 11.4, { wild: [1, 1] }]],
    home: [['lost', .1, .3, { wild: [1, 1] }], ['fridge', .4, .5, { wild: [1, 1] }], ['ship', .6, .75, { wild: [1, 1] }], ['first', 2.25, 2.5, { wild: [1, 1] }]],
  };

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = q => { q = clamp(q); return q * q * (3 - 2 * q); }, lerp = (a, b, q) => a + (b - a) * q, at = (t, a, b) => clamp((t - a) / (b - a));
  const back = q => { q = clamp(q); const c = 2.2; return 1 + (c + 1) * (q - 1) ** 3 + c * (q - 1) ** 2; }; // выскочил, проскочил и вернулся
  const CUES = ORDER.flatMap(k => (SAID[k] || []).map(([key, at, hold, o = {}]) => ({ key, scene: k, at: +(T[k] + at).toFixed(2), hold: +(T[k] + hold).toFixed(2), stay: o.stay && +(T[k] + o.stay).toFixed(2), wild: o.wild || [0, 0] })));
  const scene = t => ORDER.findLast(k => t >= T[k]) || ORDER[0], local = t => t - T[scene(t)];
  const stops = ORDER.map(k => T[k]).concat(CUES.map(c => c.at)).sort((a, b) => a - b), next = t => stops.find(v => v > t + .001) ?? T.end; // куда ведёт нажатие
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
    space: [[0, .5], [1.8, 4]], cabin: [[0, 1], [2.7, 3.5]], pass: [[0, .5], [.7, 1.25], [1.45, 1.95], [2.1, 2.6], [3.3, 4.4]], fall: [[0, .8], [1.1, 2.1]],
    change: [[0, 1.05], [1.15, 2.2], [2.3, 3.3]], boat: [[0, .75], [1, 1.9], [2, 3.5], [3.7, 4.5]], away: [[0, .7], [1, 1.55], [2.2, 3.3]], land: [[0, .45], [.9, 1.95]],
    fluff: [[0, 1.45], [1.4, 1.98], [1.99, 2.55], [2.75, 3.05], [3.15, 3.6], [4.4, 5.2], [5.7, 6.3], [6.7, 7.4], [7.7, 8.7], [9.2, 9.9], [10.1, 10.4], [10.5, 11.3], [11.7, 12.3]], home: [[0, .6], [.78, 1.6], [2.1, 2.5], [3.45, 5], [5.3, 5.99]],
  };
  function still(t) { const k = scene(t), u = t - T[k]; return T[k] + STILLS[k].findLast(s => u >= s[0])[1]; }
  return { LEN, T, ORDER, ALARM, PASS, FALL, SHOTS, TOUCH, BOAT, AWAY, LAND, FLUFF, HOME, CUES, POPS, CUTS, STILLS, title, scene, local, next, up, turned, still, clamp, ease, lerp, at, back, rnd };
})();
if (typeof module !== 'undefined') module.exports = CrashPlan;
