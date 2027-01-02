// «Корабль нашёлся»: расписание короткой сцены. Устроено как crash-plan.js: всё от времени t, без DOM. Рисует find.js.
// Далеко в тумане храпят. Туман разошёлся: лежит корабль. Тянут за верёвку, он ни с места, но у стиральной машины вместо мотора начался отжим, и корабль растрясло на куски. Машина ускакала, спальню потащили в лагерь. Сам корабль остаётся лежать тут.
const FindPlan = (() => {
  const P = typeof CrashPlan !== 'undefined' ? CrashPlan : require('./crash-plan.js'), { clamp, ease, lerp, at, back, rnd } = P;
  const LEN = { hear: 2.1, see: 2.5, pull: 4.3 }, T = {}; let sum = 0; for (const k in LEN) { T[k] = +sum.toFixed(2); sum += LEN[k]; } T.end = +sum.toFixed(2);
  const ORDER = Object.keys(LEN), HEAR = { run: .1, there: 1.5 }, SEE = { open: .9, title: .45, out: 2.2 }, PULL = { grab: .5, spin: 1, crack: 2, gone: 1.7, drag: 2.5 }; // spin: машина пошла на отжим, crack: рассыпался, drag: спальню потащили
  const scene = t => ORDER.findLast(k => t >= T[k]) || ORDER[0], next = t => ORDER.map(k => T[k]).find(v => v > t + .001) ?? T.end, title = T.see + SEE.title;
  const POPS = [T.pull + PULL.crack].map(v => +v.toFixed(2));
  const STILLS = { hear: [[0, 1.9]], see: [[0, 1.5]], pull: [[0, .9], [PULL.crack, 3.6]] }, still = t => { const k = scene(t), u = t - T[k]; return T[k] + STILLS[k].findLast(s => u >= s[0])[1]; };
  return { LEN, T, ORDER, HEAR, SEE, PULL, POPS, STILLS, title, scene, next, still, clamp, ease, lerp, at, back, rnd };
})();
if (typeof module !== 'undefined') module.exports = FindPlan;
