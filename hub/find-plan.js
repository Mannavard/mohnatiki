// «Корабль нашёлся»: расписание короткой сцены. Устроено как crash-plan.js: всё от времени t, без DOM. Рисует find.js.
// Услышали храп, сбежались. Корабль приходит сам: стиральная машина на отжиме скачет и тащит его за собой. Допрыгал, столкнул шлюпку, машина отвалилась и ускакала дальше.
const FindPlan = (() => {
  const P = typeof CrashPlan !== 'undefined' ? CrashPlan : require('./crash-plan.js'), { clamp, ease, lerp, at, back, rnd } = P;
  const LEN = { hear: 2.1, come: 3.1, stop: 3.2 }, T = {}; let sum = 0; for (const k in LEN) { T[k] = +sum.toFixed(2); sum += LEN[k]; } T.end = +sum.toFixed(2);
  const ORDER = Object.keys(LEN), HEAR = { run: .25, there: 1.5 }, HOPS = 7, COME = { bump: 5.1 / 7 }, STOP = { rip: .4, gone: 1.9, title: .7, out: 2.6 }; // bump: доля пути, на которой корабль толкнул шлюпку
  const scene = t => ORDER.findLast(k => t >= T[k]) || ORDER[0], next = t => ORDER.map(k => T[k]).find(v => v > t + .001) ?? T.end, title = T.stop + STOP.title;
  const POPS = [T.come + LEN.come * COME.bump, T.stop + STOP.rip].map(v => +v.toFixed(2));
  const STILLS = { hear: [[0, .1], [1, 1.9]], come: [[0, 1.1], [1.6, 2.9]], stop: [[0, .2], [.8, 2.2]] }, still = t => { const k = scene(t), u = t - T[k]; return T[k] + STILLS[k].findLast(s => u >= s[0])[1]; };
  return { LEN, T, ORDER, HEAR, HOPS, COME, STOP, POPS, STILLS, title, scene, next, still, clamp, ease, lerp, at, back, rnd };
})();
if (typeof module !== 'undefined') module.exports = FindPlan;
