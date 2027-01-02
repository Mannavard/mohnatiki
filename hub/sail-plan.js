// Отлёт: расписание. Всё считается от времени t, без случая и без DOM, поэтому любой миг можно показать отдельно. Раскадровка: STORY.md. Рисуют sail.js и sail-stops.js.
// Планы собраны из одних кусков. FIRST: первый старт, его провожают целиком. NEXT: следующие, покороче. SPACE: последний, с космосом, титрами и дорогой домой. У каждого свой пересмотр (.again): он кончается до посадки.
const SailPlan = (() => {
  const P = typeof CrashPlan !== 'undefined' ? CrashPlan : require('./crash-plan.js'), L = typeof LINES !== 'undefined' ? LINES : require('./lines.js');
  const LEN = { sew: 4.8, bags: 5.2, wave: 5.6, plug: 4.6, lift: 5.2, up: 4.4, stop: 5.2, fall: 2.8, edge: 8.5, cabin: 6.2, hush: 8.5, sock: 7.5, credits: 19.2, land: 4.8 };
  const SEW = { stitch: [.8, 1.75, 2.7], tug: 3.5, tight: 3.95 };                              // три стежка, последний рывок, затянули
  const BAGS = { toss: [.35, .95, 1.55, 2.25], run: 2.75, gap: .3, back: 4.1 };                // узелки летят в дверь, трое бегут по трапу, последняя оглянулась
  const WAVE = { glow: 1.3, go: 1.75, cut: 2.7, first: 3, last: 4.7, shut: 5 };                // шишки засветились, полетели, склейка к кораблю, стучат по борту, заплатку застегнули
  const PLUG = { carry: 1.9, on: 2.5, tug: 3.1 };                                              // несут носок, натянули на нос, хлопнули
  const LIFT = { spin: .2, hop: .95, sneeze: 1.9, go: 2.55, drop: 3.7 };                        // отжим, подскок, чих, полёт, последний отпустил верёвку
  const UP = { from: .2, to: 4 };                                                              // высота растёт между этими мигами
  const STOP = { hit: 1.6, react: 2.5, go: 3.7 };                                              // помеха сделала своё, все поняли, полетели вниз
  const FALL = { dark: 2.1 };
  const EDGE = { in: 1, out: 6.6 };                                                            // граница вошла в корабль и вышла
  const CABIN = { in: .5, glass: 2, pickle: 2.5, talk: 3.2, gap: .5 };                          // граница прошла по экрану, огурец стал компьютером, заговорили
  const HUSH = { in: 1.2 }, SOCK = { down: 1.6, feet: 3.6, lift: 4.3, dark: 6.6 }, CARDS = 6;
  const LAND = { clear: .95, bump: [1.35, 1.6, 1.85], title: 1.5, out: 4 };
  // «Меньше движения»: стоящие кадры. [с какой секунды кадра, какой миг показать]
  const STILLS = { sew: [[0, 1.2], [1.8, 2.3], [3.5, 4.4]], bags: [[0, .75], [1.4, 2.5], [3, 4.5]], wave: [[0, .8], [1.4, 1.7], [2.7, 3.9], [4.6, 5.5]], plug: [[0, 1], [2.3, 4.2]], lift: [[0, .6], [1.2, 2.1], [2.5, 3.2], [3.8, 4.1]], up: [[0, .1], [1.4, 2], [2.8, 4.2]], stop: [[0, 1.2], [1.6, 2.2], [2.6, 3.5], [4, 4]], fall: [[0, .8], [1.6, 1.7]],
    edge: [[0, .5], [2, 2.6], [4, 4.4], [6.4, 7.4]], cabin: [[0, .2], [1, 1.9], [2.5, 2.9], [3.2, 6]], hush: [[0, 1.5], [3.5, 7]], sock: [[0, 1], [2.2, 3.9], [4.4, 5.6]], credits: Array.from({ length: CARDS }, (_, i) => [i * LEN.credits / CARDS, (i + .5) * LEN.credits / CARDS]), land: [[0, 2.6]] };
  const INSIDE = { wave: [WAVE.cut] };
  function build(order, short) {
    const ORDER = short ? order.filter(k => k !== 'land') : order, T = {}; let sum = 0; for (const k of ORDER) { T[k] = +sum.toFixed(2); sum += LEN[k]; } T.end = +sum.toFixed(2);
    const scene = t => ORDER.findLast(k => t >= T[k] - 1e-9) || ORDER[0], still = t => { const k = scene(t), u = t - T[k]; return T[k] + STILLS[k].findLast(s => u >= s[0] - 1e-9)[1]; };
    // Слова встают на место: cue.wild [1, 0]. Говорящий после подмены снова человек
    const CUES = ORDER.includes('cabin') ? L.end.map((r, i) => ({ key: r[0], scene: 'cabin', at: +(T.cabin + CABIN.talk + i * CABIN.gap).toFixed(2), hold: +(T.cabin + CABIN.talk + i * CABIN.gap + .15).toFixed(2), wild: [1, 0] })) : [];
    const stops = [...ORDER.map(k => T[k]), ...CUES.map(c => c.at), T.end].sort((a, b) => a - b);
    return { LEN, ORDER, T, CUES, scene, still, short: !!short, title: T.land === undefined ? T.end : T.land + LAND.title, next: t => stops.find(v => v > t + .001) ?? T.end, CUTS: [...ORDER.slice(1).map(k => T[k]), ...ORDER.flatMap(k => (INSIDE[k] || []).map(v => T[k] + v))].sort((a, b) => a - b) };
  }
  const plan = order => Object.assign(build(order), { again: build(order, true) });
  const FLY = ['wave', 'lift', 'up', 'stop', 'fall', 'land'], FIRST = plan(['sew', 'bags', ...FLY]), NEXT = plan(FLY), SPACE = plan(['plug', 'lift', 'up', 'edge', 'cabin', 'hush', 'sock', 'credits', 'land']);
  // trip: который старт по счёту, с нуля
  const of = (trip, short, space) => { const p = space ? SPACE : trip ? NEXT : FIRST; return short ? p.again : p; };
  // Сколько шишек прыгнет на борт: видны все новые, но не меньше трёх и не больше десяти, иначе рябит
  const jumps = (was, now) => Math.max(3, Math.min(10, now - was));
  // Высота в миг u подъёма. Начинаем чуть ниже прошлой отметки, поэтому видно, как её проходим, и небо едет не быстро
  const climb = (u, was, high) => { const a = was ? was - 70 : 0, q = P.at(u, UP.from, UP.to); return a + (high - a) * (1 - (1 - q) ** 1.7); };
  return { ...P, LEN, SEW, BAGS, WAVE, PLUG, LIFT, UP, STOP, FALL, EDGE, CABIN, HUSH, SOCK, CARDS, LAND, STILLS, FIRST, NEXT, SPACE, of, jumps, climb };
})();
if (typeof module !== 'undefined') module.exports = SailPlan;
