// Отлёт: расписание. Всё считается от времени t, без случая и без DOM, поэтому любой миг можно показать отдельно. Раскадровка: STORY.md. Рисует sail.js.
const SailPlan = (() => {
  const P = typeof CrashPlan !== 'undefined' ? CrashPlan : require('./crash-plan.js');
  const LEN = { sew: 4.8, bags: 5.2, wave: 5.6, lift: 5.2, star: 4.8, cabin: 6, land: 4.8 }, ORDER = Object.keys(LEN); // шесть кадров раскадровки и посадка на новой планете
  const SEW = { stitch: [.8, 1.75, 2.7], tug: 3.5, tight: 3.95 };                              // три стежка, последний рывок, затянули
  const BAGS = { toss: [.35, .95, 1.55, 2.25], run: 2.75, gap: .3, back: 4.1 };                // узелки летят в дверь, трое бегут по трапу, последняя оглянулась
  const WAVE = { glow: 1.3, go: 1.75, cut: 2.7, first: 3, last: 4.7, shut: 5 };                // шишки засветились, полетели, склейка к кораблю, стучат по борту, заплатку застегнули
  const LIFT = { spin: .2, hop: .95, sneeze: 1.9, go: 2.55, drop: 3.7 };                        // отжим, подскок, чих, полёт, последний отпустил верёвку
  const STAR = { orb: 2.7, star: 2.9 };
  const CABIN = { sigh: .9, thread: 2, look: 2.35, come: 2.6, bite: 3.1, pull: 3.3, pop: 4.35, dark: 4.6, puff: 5.35 };
  const LAND = { clear: .95, bump: [1.35, 1.6, 1.85], title: 1.5, out: 4 };
  const T = {}; let sum = 0; for (const k in LEN) { T[k] = +sum.toFixed(2); sum += LEN[k]; } T.end = +sum.toFixed(2);
  const scene = t => ORDER.findLast(k => t >= T[k]) || ORDER[0];
  // «Меньше движения»: стоящие кадры. [с какой секунды кадра, какой миг показать]
  const STILLS = { sew: [[0, 1.2], [1.8, 2.3], [3.5, 4.4]], bags: [[0, .75], [1.4, 2.5], [3, 4.5]], wave: [[0, .8], [1.4, 1.7], [2.7, 3.9], [4.6, 5.5]], lift: [[0, .6], [1.2, 2.1], [2.5, 3.2], [3.8, 4.1]], star: [[0, .1], [1, 1.7], [2, 2.5], [3.2, 4]], cabin: [[0, .5], [1.1, 1.6], [2.2, 2.5], [3.2, 4.1], [4.4, 4.5], [4.8, 5]], land: [[0, 2.6]] };
  const still = t => { const k = scene(t), u = t - T[k]; return T[k] + STILLS[k].findLast(s => u >= s[0])[1]; };
  // Пересмотр кончается темнотой: сажать корабль второй раз некуда
  const make = end => { const q = { ...T, end }; return { LEN, ORDER, T: q, scene, still, title: T.land + LAND.title, next: t => [...ORDER.map(k => T[k]).filter(v => v < end), end].find(v => v > t + .001) ?? end }; };
  const FULL = make(T.end), AGAIN = make(T.land);
  // Сколько шишек прыгнет на борт: видны все новые, но не меньше трёх и не больше десяти, иначе рябит
  const jumps = (was, now) => Math.max(3, Math.min(10, now - was));
  // Склейки и хлопки: всё, что меняет экран разом. Не чаще трёх в секунду
  const CUTS = [...ORDER.slice(1).map(k => T[k]), T.wave + WAVE.cut, T.cabin + CABIN.dark, T.cabin + CABIN.puff].sort((a, b) => a - b);
  return { ...P, LEN, ORDER, T, SEW, BAGS, WAVE, LIFT, STAR, CABIN, LAND, STILLS, FULL, AGAIN, scene, still, jumps, CUTS };
})();
if (typeof module !== 'undefined') module.exports = SailPlan;
